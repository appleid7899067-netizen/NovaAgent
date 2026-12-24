interface Env { DB: D1Database }
const SESSION_SECONDS = 60 * 60 * 24 * 30;
const PASSWORD_ITERATIONS = 310_000;
const COOKIE = "panuphan_session";
const encoder = new TextEncoder();

function json(data: unknown, status = 200, headers: HeadersInit = {}) {
  return new Response(JSON.stringify(data), { status, headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store", ...Object.fromEntries(new Headers(headers).entries()) } });
}
function bytesToBase64(bytes: Uint8Array) { let binary = ""; for (const byte of bytes) binary += String.fromCharCode(byte); return btoa(binary); }
function base64ToBytes(value: string) { return Uint8Array.from(atob(value), (c) => c.charCodeAt(0)); }
async function digest(value: string) { return bytesToBase64(new Uint8Array(await crypto.subtle.digest("SHA-256", encoder.encode(value)))); }
async function passwordHash(password: string, salt: Uint8Array) {
  const key = await crypto.subtle.importKey("raw", encoder.encode(password), "PBKDF2", false, ["deriveBits"]);
  const bits = await crypto.subtle.deriveBits({ name: "PBKDF2", hash: "SHA-256", salt, iterations: PASSWORD_ITERATIONS }, key, 256);
  return bytesToBase64(new Uint8Array(bits));
}
function cookieValue(request: Request) {
  const cookies = request.headers.get("cookie") ?? "";
  const match = cookies.split(";").map((part) => part.trim()).find((part) => part.startsWith(COOKIE + "="));
  return match ? decodeURIComponent(match.slice(COOKIE.length + 1)) : null;
}
function sessionCookie(token: string) { return `${COOKIE}=${encodeURIComponent(token)}; Path=/api/auth; Max-Age=${SESSION_SECONDS}; HttpOnly; Secure; SameSite=Lax`; }
function clearCookie() { return `${COOKIE}=; Path=/api/auth; Max-Age=0; HttpOnly; Secure; SameSite=Lax`; }
async function createSession(env: Env, userId: string) {
  const tokenBytes = crypto.getRandomValues(new Uint8Array(32));
  const token = bytesToBase64(tokenBytes).replaceAll("+", "-").replaceAll("/", "_").replaceAll("=", "");
  const now = Math.floor(Date.now() / 1000);
  await env.DB.prepare("INSERT INTO sessions (id,user_id,token_hash,expires_at,created_at) VALUES (?,?,?,?,?)").bind(crypto.randomUUID(), userId, await digest(token), now + SESSION_SECONDS, now).run();
  return token;
}
async function currentUser(request: Request, env: Env) {
  const token = cookieValue(request);
  if (!token) return null;
  const row = await env.DB.prepare("SELECT users.id, users.email, users.display_name FROM sessions JOIN users ON users.id=sessions.user_id WHERE sessions.token_hash=? AND sessions.expires_at>? LIMIT 1").bind(await digest(token), Math.floor(Date.now() / 1000)).first<{id:string;email:string;display_name:string}>();
  return row ?? null;
}
export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);
    if (request.method === "OPTIONS") return new Response(null, { status: 204 });
    if (url.pathname === "/health" && request.method === "GET") return json({ ok: true, service: "panuphan-auth" });
    if (url.pathname === "/session" && request.method === "GET") {
      const user = await currentUser(request, env);
      return user ? json({ authenticated: true, user }) : json({ authenticated: false }, 401);
    }
    if (url.pathname === "/logout" && request.method === "POST") {
      const token = cookieValue(request);
      if (token) await env.DB.prepare("DELETE FROM sessions WHERE token_hash=?").bind(await digest(token)).run();
      return json({ ok: true }, 200, { "set-cookie": clearCookie() });
    }
    if ((url.pathname === "/register" || url.pathname === "/login") && request.method === "POST") {
      let input: Record<string, unknown>;
      try { input = await request.json() as Record<string, unknown>; } catch { return json({ error: "ข้อมูลไม่ถูกต้อง" }, 400); }
      const email = typeof input.email === "string" ? input.email.trim().toLowerCase() : "";
      const password = typeof input.password === "string" ? input.password : "";
      const displayName = typeof input.displayName === "string" ? input.displayName.trim().slice(0, 80) : "";
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254) return json({ error: "กรุณากรอกอีเมลให้ถูกต้อง" }, 400);
      if (password.length < 12 || password.length > 128) return json({ error: "รหัสผ่านต้องมีความยาว 12–128 ตัวอักษร" }, 400);
      if (url.pathname === "/register" && displayName.length < 2) return json({ error: "กรุณากรอกชื่ออย่างน้อย 2 ตัวอักษร" }, 400);
      const ip = request.headers.get("cf-connecting-ip") ?? "unknown";
      const rateKey = await digest(`${ip}:${email}`);
      const now = Math.floor(Date.now() / 1000);
      const rate = await env.DB.prepare("SELECT attempts,window_started_at,blocked_until FROM auth_rate_limits WHERE key_hash=?").bind(rateKey).first<{attempts:number;window_started_at:number;blocked_until:number}>();
      if (rate && rate.blocked_until > now) return json({ error: "พยายามเข้าสู่ระบบหลายครั้งเกินไป กรุณารอสักครู่" }, 429);
      if (url.pathname === "/register") {
        const salt = crypto.getRandomValues(new Uint8Array(16));
        const userId = crypto.randomUUID();
        try {
          await env.DB.prepare("INSERT INTO users (id,email,display_name,password_hash,password_salt,created_at) VALUES (?,?,?,?,?,?)").bind(userId,email,displayName,await passwordHash(password,salt),bytesToBase64(salt),now).run();
        } catch {
          return json({ error: "อีเมลนี้มีบัญชีแล้ว หรือไม่สามารถสร้างบัญชีได้" }, 409);
        }
        await env.DB.prepare("DELETE FROM auth_rate_limits WHERE key_hash=?").bind(rateKey).run();
        const token = await createSession(env,userId);
        return json({ ok:true, user:{id:userId,email,display_name:displayName} },201,{"set-cookie":sessionCookie(token)});
      }
      const user = await env.DB.prepare("SELECT id,email,display_name,password_hash,password_salt FROM users WHERE email=? LIMIT 1").bind(email).first<{id:string;email:string;display_name:string;password_hash:string;password_salt:string}>();
      const valid = user ? await passwordHash(password,base64ToBytes(user.password_salt)) === user.password_hash : false;
      if (!user || !valid) {
        const attempts = rate && now - rate.window_started_at < 900 ? rate.attempts + 1 : 1;
        const blockedUntil = attempts >= 8 ? now + 900 : 0;
        await env.DB.prepare("INSERT INTO auth_rate_limits (key_hash,attempts,window_started_at,blocked_until) VALUES (?,?,?,?) ON CONFLICT(key_hash) DO UPDATE SET attempts=excluded.attempts,window_started_at=excluded.window_started_at,blocked_until=excluded.blocked_until").bind(rateKey,attempts,rate && now-rate.window_started_at<900 ? rate.window_started_at : now,blockedUntil).run();
        return json({ error: "อีเมลหรือรหัสผ่านไม่ถูกต้อง" }, 401);
      }
      await env.DB.prepare("DELETE FROM auth_rate_limits WHERE key_hash=?").bind(rateKey).run();
      const token = await createSession(env,user.id);
      return json({ ok:true, user:{id:user.id,email:user.email,display_name:user.display_name} },200,{"set-cookie":sessionCookie(token)});
    }
    return json({ error: "ไม่พบเส้นทางที่ร้องขอ" },404);
  },
};
