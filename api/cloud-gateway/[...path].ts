import type { IncomingMessage, ServerResponse } from "node:http";
import { createCloudGatewayProxy } from "../../scripts/cloud-gateway/proxy.mjs";

// Public deployments fail closed until CLOUD_GATEWAY_ACCESS_TOKEN is set, so
// visitor traffic can never spend the deployment's provider keys.
const proxy = createCloudGatewayProxy({
  env: process.env,
  allowAnonymous: false,
});

export default function handler(
  req: IncomingMessage,
  res: ServerResponse,
): void {
  // vercel.json rewrites /cloud-gateway/* onto this function's /api path; the
  // proxy's routes are defined relative to /cloud-gateway. `Object.create`
  // keeps the request stream intact without mutating the parameter.
  const normalized =
    typeof req.url === "string" && req.url.startsWith("/api/cloud-gateway")
      ? (Object.create(req, {
          url: { value: req.url.slice("/api".length), enumerable: true },
        }) as IncomingMessage)
      : req;
  if (proxy.handleHttp(normalized, res)) return;
  const response = res;
  response.statusCode = 404;
  response.setHeader("Content-Type", "application/json; charset=utf-8");
  response.end(
    JSON.stringify({
      error: { code: "not_found", message: "Not found." },
    }),
  );
}
