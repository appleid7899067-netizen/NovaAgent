const SESSION_SECONDS=2592000, ITERATIONS=310000, COOKIE="panuphan_session", enc=new TextEncoder();
const json=(data,status=200,headers={})=>new Response(JSON.stringify(data),{status,headers:{"content-type":"application/json; charset=utf-8","cache-control":"no-store",...headers}});
const b64=b=>btoa(String.fromCharCode(...b));
const unb64=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0));
const sha=async s=>b64(new Uint8Array(await crypto.subtle.digest("SHA-256",enc.encode(s))));
async function hashPassword(password,salt){const key=await crypto.subtle.importKey("raw",enc.encode(password),"PBKDF2",false,["deriveBits"]);return b64(new Uint8Array(await crypto.subtle.deriveBits({name:"PBKDF2",hash:"SHA-256",salt,iterations:ITERATIONS},key,256)));}
function tokenFrom(req){const pair=(req.headers.get("cookie")||"").split(";").map(x=>x.trim()).find(x=>x.startsWith(COOKIE+"="));return pair?decodeURIComponent(pair.slice(COOKIE.length+1)):null;}
const setCookie=t=>`${COOKIE}=${encodeURIComponent(t)}; Path=/api/auth; Max-Age=${SESSION_SECONDS}; HttpOnly; Secure; SameSite=Lax`;
const clearCookie=()=>`${COOKIE}=; Path=/api/auth; Max-Age=0; HttpOnly; Secure; SameSite=Lax`;
async function newSession(env,userId){const raw=crypto.getRandomValues(new Uint8Array(32)),token=b64(raw).replaceAll("+","-").replaceAll("/","_").replaceAll("=",""),now=Math.floor(Date.now()/1000);await env.DB.prepare("INSERT INTO sessions(id,user_id,token_hash,expires_at,created_at) VALUES(?,?,?,?,?)").bind(crypto.randomUUID(),userId,await sha(token),now+SESSION_SECONDS,now).run();return token;}
async function getUser(req,env){const token=tokenFrom(req);if(!token)return null;return await env.DB.prepare("SELECT users.id,users.email,users.display_name FROM sessions JOIN users ON users.id=sessions.user_id WHERE sessions.token_hash=? AND sessions.expires_at>? LIMIT 1").bind(await sha(token),Math.floor(Date.now()/1000)).first();}
export default {async fetch(req,env){
 const path=new URL(req.url).pathname;
 if(path==="/health"&&req.method==="GET")return json({ok:true,service:"panuphan-auth"});
 if(path==="/session"&&req.method==="GET"){const user=await getUser(req,env);return user?json({authenticated:true,user}):json({authenticated:false},401);}
 if(path==="/logout"&&req.method==="POST"){const token=tokenFrom(req);if(token)await env.DB.prepare("DELETE FROM sessions WHERE token_hash=?").bind(await sha(token)).run();return json({ok:true},200,{"set-cookie":clearCookie()});}
 if((path==="/register"||path==="/login")&&req.method==="POST"){
  let data;try{data=await req.json();}catch{return json({error:"ข้อมูลไม่ถูกต้อง"},400);}
  const email=typeof data.email==="string"?data.email.trim().toLowerCase():"",password=typeof data.password==="string"?data.password:"",name=typeof data.displayName==="string"?data.displayName.trim().slice(0,80):"";
  if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)||email.length>254)return json({error:"กรุณากรอกอีเมลให้ถูกต้อง"},400);
  if(password.length<12||password.length>128)return json({error:"รหัสผ่านต้องมีความยาว 12–128 ตัวอักษร"},400);
  if(path==="/register"&&name.length<2)return json({error:"กรุณากรอกชื่ออย่างน้อย 2 ตัวอักษร"},400);
  const now=Math.floor(Date.now()/1000),key=await sha((req.headers.get("cf-connecting-ip")||"unknown")+":"+email),rate=await env.DB.prepare("SELECT attempts,window_started_at,blocked_until FROM auth_rate_limits WHERE key_hash=?").bind(key).first();
  if(rate&&rate.blocked_until>now)return json({error:"พยายามหลายครั้งเกินไป กรุณารอสักครู่"},429);
  if(path==="/register"){
   const salt=crypto.getRandomValues(new Uint8Array(16)),id=crypto.randomUUID();
   try{await env.DB.prepare("INSERT INTO users(id,email,display_name,password_hash,password_salt,created_at) VALUES(?,?,?,?,?,?)").bind(id,email,name,await hashPassword(password,salt),b64(salt),now).run();}
   catch{return json({error:"อีเมลนี้มีบัญชีแล้ว หรือไม่สามารถสร้างบัญชีได้"},409);}
   await env.DB.prepare("DELETE FROM auth_rate_limits WHERE key_hash=?").bind(key).run();const token=await newSession(env,id);
   return json({ok:true,user:{id,email,display_name:name}},201,{"set-cookie":setCookie(token)});
  }
  const user=await env.DB.prepare("SELECT id,email,display_name,password_hash,password_salt FROM users WHERE email=? LIMIT 1").bind(email).first(),valid=user?await hashPassword(password,unb64(user.password_salt))===user.password_hash:false;
  if(!user||!valid){const attempts=rate&&now-rate.window_started_at<900?rate.attempts+1:1,window=rate&&now-rate.window_started_at<900?rate.window_started_at:now;await env.DB.prepare("INSERT INTO auth_rate_limits(key_hash,attempts,window_started_at,blocked_until) VALUES(?,?,?,?) ON CONFLICT(key_hash) DO UPDATE SET attempts=excluded.attempts,window_started_at=excluded.window_started_at,blocked_until=excluded.blocked_until").bind(key,attempts,window,attempts>=8?now+900:0).run();return json({error:"อีเมลหรือรหัสผ่านไม่ถูกต้อง"},401);}
  await env.DB.prepare("DELETE FROM auth_rate_limits WHERE key_hash=?").bind(key).run();const token=await newSession(env,user.id);return json({ok:true,user:{id:user.id,email:user.email,display_name:user.display_name}},200,{"set-cookie":setCookie(token)});
 }
 return json({error:"ไม่พบเส้นทางที่ร้องขอ"},404);
}};
