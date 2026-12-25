import type { IncomingMessage, ServerResponse } from "node:http";

export const config = { api: { bodyParser: false } };

async function readBody(req: IncomingMessage): Promise<Uint8Array | undefined> {
  if (req.method === "GET" || req.method === "HEAD") return undefined;
  const chunks: Uint8Array[] = [];
  for await (const chunk of req) chunks.push(typeof chunk === "string" ? new TextEncoder().encode(chunk) : chunk);
  const size = chunks.reduce((total, chunk) => total + chunk.byteLength, 0);
  const body = new Uint8Array(size);
  let offset = 0;
  for (const chunk of chunks) { body.set(chunk, offset); offset += chunk.byteLength; }
  return body;
}

export default async function handler(req: IncomingMessage, res: ServerResponse) {
  const host = req.headers["x-forwarded-host"] ?? req.headers.host;
  const origin = req.headers.origin;
  if (req.method !== "GET" && req.method !== "HEAD" && (!host || !origin || origin !== `https://${host}`)) {
    res.statusCode = 403; res.end(JSON.stringify({ error: "Invalid request origin" })); return;
  }
  const incoming = new URL(req.url ?? "/", "https://app.invalid");
  const path = incoming.pathname.replace(/^\/api\/auth/, "") || "/";
  if (path.includes("..")) { res.statusCode = 400; res.end(); return; }
  const upstreamUrl = `https://panuphan-auth.panuphan-ai.workers.dev${path}${incoming.search}`;
  const headers = new Headers();
  for (const name of ["content-type","cookie","accept","user-agent","cf-connecting-ip"]) {
    const value = req.headers[name];
    if (typeof value === "string") headers.set(name, value);
  }
  if (req.headers["x-forwarded-for"]) headers.set("x-forwarded-for", String(req.headers["x-forwarded-for"]).split(",")[0].trim());
  try {
    const requestBytes = await readBody(req);
    const requestBody = requestBytes
      ? (requestBytes.buffer.slice(
          requestBytes.byteOffset,
          requestBytes.byteOffset + requestBytes.byteLength,
        ) as ArrayBuffer)
      : undefined;
    const upstream = await fetch(upstreamUrl, {
      method: req.method,
      headers,
      body: requestBody,
      redirect: "manual",
    });
    res.statusCode = upstream.status;
    upstream.headers.forEach((value, name) => {
      if (!["transfer-encoding","connection","content-encoding"].includes(name.toLowerCase()) && name.toLowerCase() !== "set-cookie") res.setHeader(name, value);
    });
    const cookies = upstream.headers.getSetCookie?.() ?? [];
    if (cookies.length) res.setHeader("Set-Cookie", cookies);
    res.end(Buffer.from(await upstream.arrayBuffer()));
  } catch {
    res.statusCode = 502; res.setHeader("content-type","application/json; charset=utf-8"); res.end(JSON.stringify({ error: "Authentication service is temporarily unavailable" }));
  }
}
