import {
  INVALID_BACKEND_API_KEY_ERROR,
  validateLocalBackend,
} from "#/api/agent-server-compatibility";
import type { Backend } from "./types";

/**
 * The Cow agent connection channel.
 *
 * A Cow workspace ("the disk the agent lives on") publishes an ordinary
 * agent-server endpoint. The app learns that endpoint in exactly two ways:
 * scanning the QR code the Cow host shows, or typing the address it prints.
 * Both feed {@link parseCowConnectionPayload}, so a QR, a pasted payload and a
 * hand-typed address produce the same `Backend` record — one place decides
 * what a Cow endpoint looks like, and a malformed QR can never create a
 * backend the manual form would have refused.
 */

/** Port a Cow workspace serves its agent-server on when the payload omits one. */
export const COW_DEFAULT_PORT = 8000;

/** Display name for a Cow backend whose payload carries no label. */
export const COW_BACKEND_NAME = "Cow agent";

/** Schemes a Cow QR may carry, accepted case-insensitively. */
const COW_QR_SCHEMES = ["cowagent", "cow", "panucow"];

export type CowErrorCode =
  "empty" | "invalid-scheme" | "no-host" | "invalid-port" | "insecure-remote";

export type CowPayload =
  | { ok: true; host: string; apiKey: string; name: string | null }
  | { ok: false; error: CowError };

export type CowError = { code: CowErrorCode };

function fail(code: CowErrorCode): CowPayload {
  return { ok: false, error: { code } };
}

/**
 * A host as the user or a QR expressed it, before any scheme is chosen.
 * `scheme` is null when the input was a bare `host[:port]`, which is the usual
 * case for a typed LAN address.
 */
interface HostInput {
  hostname: string;
  port: number | null;
  scheme: string | null;
}

/** Three-state port read: absent, malformed, or a usable number. */
type PortRead =
  { kind: "absent" } | { kind: "invalid" } | { kind: "ok"; port: number };

function readPortValue(value: unknown): PortRead {
  if (value === null || value === undefined || value === "")
    return { kind: "absent" };
  if (typeof value === "number") {
    return isPortNumber(value)
      ? { kind: "ok", port: value }
      : { kind: "invalid" };
  }
  if (typeof value === "string") {
    const trimmed = value.trim();
    if (!/^\d+$/.test(trimmed)) return { kind: "invalid" };
    const port = Number(trimmed);
    return isPortNumber(port) ? { kind: "ok", port } : { kind: "invalid" };
  }
  return { kind: "invalid" };
}

function isPortNumber(port: number): boolean {
  return Number.isInteger(port) && port > 0 && port <= 65535;
}

const DNS_LABEL = /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/i;

function isValidIPv4(host: string): boolean {
  const parts = host.split(".");
  return (
    parts.length === 4 &&
    parts.every((part) => /^\d{1,3}$/.test(part) && Number(part) <= 255)
  );
}

function isValidIPv6(host: string): boolean {
  if (!/^[0-9a-f:.]+$/i.test(host) || !host.includes(":")) return false;
  try {
    new URL(`http://[${host}]/`);
    return true;
  } catch {
    return false;
  }
}

/** A hostname the browser could actually dial: IPv4, IPv6 or DNS labels. */
function isValidHostname(hostname: string): boolean {
  if (!hostname) return false;
  if (hostname.includes(":")) return isValidIPv6(hostname);
  if (isValidIPv4(hostname)) return true;
  const withoutTrailingDot = hostname.replace(/\.$/, "");
  if (!withoutTrailingDot || withoutTrailingDot.length > 253) return false;
  return withoutTrailingDot.split(".").every((label) => DNS_LABEL.test(label));
}

/** Split `host:port` off the end of a authority string, IPv6 brackets included. */
function splitHostPort(value: string): { authority: string; port: PortRead } {
  const trimmed = value.trim().replace(/\/+$/, "");
  if (!trimmed) return { authority: "", port: { kind: "absent" } };

  const bracketed = /^\[[^\]]+\]/.exec(trimmed);
  // More than one colon without brackets is a bare IPv6 literal
  // (`fd12:3456::1`), not `host:port`; splitting at the last colon would turn
  // the tail of the address into a port.
  if (!bracketed && (trimmed.match(/:/g)?.length ?? 0) > 1) {
    return { authority: trimmed, port: { kind: "absent" } };
  }
  const tail = bracketed ? trimmed.slice(bracketed[0].length) : trimmed;
  const colon = tail.lastIndexOf(":");
  if (colon === -1) return { authority: trimmed, port: { kind: "absent" } };

  const host = bracketed
    ? `${bracketed[0]}${tail.slice(0, colon)}`
    : tail.slice(0, colon);
  const port = readPortValue(tail.slice(colon + 1));
  // A colon with nothing usable after it is a typo, not an absent port — but a
  // trailing ":" on a bare host is treated as absent so `cow.local:` works.
  if (port.kind === "invalid" && tail.slice(colon + 1).trim() === "") {
    return { authority: host, port: { kind: "absent" } };
  }
  return { authority: host, port };
}

/**
 * Read any host form into hostname / port / scheme.
 *
 * Returns null only when there is no hostname at all, which is the one case
 * the user can fix by retyping rather than by changing a port.
 */
function readHostInput(value: string): HostInput | null {
  const trimmed = value.trim();
  if (!trimmed) return null;

  const schemeMatch = /^([a-zA-Z][a-zA-Z\d+\-.]*):\/\/(.*)$/s.exec(trimmed);
  const scheme = schemeMatch ? schemeMatch[1].toLowerCase() : null;
  const authority = (schemeMatch ? schemeMatch[2] : trimmed)
    // strip path / query / fragment from a pasted URL
    .replace(/[/?#].*$/s, "")
    .trim();
  // `user@host` carries credentials, not a host; refuse it rather than
  // leaking userinfo into the origin.
  if (!authority || authority.includes("@")) return null;

  const { authority: hostPart, port } = splitHostPort(authority);
  // Brackets are only valid as a matched pair around an IPv6 literal.
  const hasBracket = hostPart.includes("[") || hostPart.includes("]");
  if (hasBracket && !/^\[[^\]]+\]$/.test(hostPart)) return null;
  const hostname = hostPart
    .replace(/^\[|\]$/g, "")
    .trim()
    .toLowerCase();
  if (port.kind === "invalid") return null;
  if (!isValidHostname(hostname)) return null;

  return {
    hostname,
    port: port.kind === "ok" ? port.port : null,
    scheme,
  };
}

/**
 * Whether a hostname is on the public internet, and therefore must be https.
 *
 * Mirrors the private-range tests the manual backend form applies, plus the
 * `.local` / single-label names a Cow host usually advertises over mDNS and
 * the CGNAT range Tailscale uses for the tailnet.
 */
export function isPublicCowHost(hostname: string): boolean {
  const host = hostname.toLowerCase().replace(/^\[|\]$/g, "");
  // IPv4-mapped IPv6 (`::ffff:192.168.1.20`) follows the IPv4 rules.
  const mapped = /^::ffff:(\d{1,3}(?:\.\d{1,3}){3})$/.exec(host);
  if (mapped) return isPublicCowHost(mapped[1]);

  if (
    host === "localhost" ||
    host === "::1" ||
    host === "::" ||
    host === "0.0.0.0"
  )
    return false;
  if (isValidIPv4(host)) {
    const [a, b] = host.split(".").map(Number);
    if (a === 0 || a === 10 || a === 127) return false;
    if (a === 192 && b === 168) return false;
    if (a === 172 && b >= 16 && b <= 31) return false;
    if (a === 169 && b === 254) return false;
    // 100.64.0.0/10 is carrier-grade NAT, handed out to Tailscale devices.
    if (a === 100 && b >= 64 && b <= 127) return false;
    return true;
  }
  if (/^fe[89ab][0-9a-f]:/i.test(host)) return false;
  if (/^f[cd][0-9a-f]{2}:/i.test(host)) return false;
  if (host.endsWith(".local")) return false;
  // A single label with no separator is an mDNS/bonjour name on the LAN.
  return host.includes(".") || host.includes(":");
}

/**
 * Resolve a host form into the origin the SDK will talk to, or a failure code.
 *
 * Rule: a bare LAN or loopback address is plain http on the Cow port (a
 * self-hosted Cow on a home network has no certificate, and the Capacitor
 * shell allows mixed content); a bare public host is https on the scheme's
 * default port. An explicit scheme is honoured as written —
 * `https://192.168.1.20:8443` stays TLS on 8443 — and an explicit `http://`
 * public address is refused rather than silently upgraded, so the user knows
 * their endpoint is reached in the clear instead of having that decision made
 * for them.
 */
function resolveOrigin(
  input: HostInput,
): { origin: string } | { error: CowErrorCode } {
  if (
    input.scheme !== null &&
    input.scheme !== "http" &&
    input.scheme !== "https"
  ) {
    return { error: "invalid-scheme" };
  }
  const publicHost = isPublicCowHost(input.hostname);
  if (input.scheme === "http" && publicHost)
    return { error: "insecure-remote" };

  const protocol = input.scheme ?? (publicHost ? "https" : "http");
  const host = input.hostname.includes(":")
    ? `[${input.hostname}]`
    : input.hostname;
  // Only a bare LAN address gets the implied Cow port; a public host or an
  // explicit scheme keeps the scheme's default unless a port was named.
  const impliedPort =
    input.scheme === null && !publicHost ? COW_DEFAULT_PORT : null;
  const port = input.port ?? impliedPort;
  const isSchemeDefault =
    port !== null && port === (protocol === "https" ? 443 : 80);
  const suffix = port === null || isSchemeDefault ? "" : `:${port}`;
  return { origin: `${protocol}://${host}${suffix}` };
}

function readString(record: Record<string, unknown>, keys: string[]): string {
  for (const key of keys) {
    const value = record[key];
    if (typeof value === "string" && value.trim()) return value.trim();
  }
  return "";
}

function isCowScheme(scheme: string | null): boolean {
  return scheme !== null && COW_QR_SCHEMES.includes(scheme);
}

/**
 * Turn anything a QR decoder or the address field hands back into a payload.
 *
 * Accepted shapes, in the order a Cow host emits them:
 *  - deep link: `cowagent://connect?host=192.168.1.20&port=8000&key=…&name=…`
 *  - JSON: `{"host": "192.168.1.20", "port": 8000, "apiKey": "…", "name": "…"}`
 *  - a plain origin typed by hand: `192.168.1.20`, `cow.local:8000`,
 *    `http://[::1]:8000`, `https://cow.example.com`
 */
export function parseCowConnectionPayload(rawText: string): CowPayload {
  const text = rawText.trim();
  if (!text) return fail("empty");

  if (text.startsWith("{")) return parseJsonPayload(text);
  if (
    /^[a-zA-Z][a-zA-Z\d+\-.]*:\/\/.*/s.test(text) &&
    !/^https?:\/\//i.test(text)
  ) {
    return parseDeepLink(text);
  }
  return parsePlainAddress(text);
}

function parseJsonPayload(text: string): CowPayload {
  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch {
    return fail("no-host");
  }
  if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
    return fail("no-host");
  }

  const record = parsed as Record<string, unknown>;
  const hostValue = readString(record, [
    "host",
    "url",
    "uri",
    "endpoint",
    "address",
  ]);
  const input = readHostInput(hostValue);
  if (!input) return fail("no-host");

  const explicitPort = readPortValue(record.port);
  if (explicitPort.kind === "invalid") return fail("invalid-port");
  if (explicitPort.kind === "ok") input.port = explicitPort.port;

  const resolved = resolveOrigin(input);
  if ("error" in resolved) return fail(resolved.error);

  return {
    ok: true,
    host: resolved.origin,
    apiKey: readString(record, [
      "apiKey",
      "api_key",
      "sessionApiKey",
      "token",
      "key",
    ]),
    name: readString(record, ["name", "label", "workspace"]) || null,
  };
}

/**
 * Parse a deep link's query string without turning `+` into a space.
 *
 * `URLSearchParams` applies form decoding, which corrupts base64 API keys that
 * carry an unescaped `+`. Percent-decoding only keeps `+` literal; a malformed
 * escape returns null so the caller reports a bad payload instead of throwing.
 */
function parseQueryPairs(raw: string): Array<[string, string]> | null {
  const pairs: Array<[string, string]> = [];
  if (!raw) return pairs;
  for (const part of raw.split("&")) {
    if (!part) continue;
    const separator = part.indexOf("=");
    const rawKey = separator === -1 ? part : part.slice(0, separator);
    const rawValue = separator === -1 ? "" : part.slice(separator + 1);
    try {
      pairs.push([decodeURIComponent(rawKey), decodeURIComponent(rawValue)]);
    } catch {
      return null;
    }
  }
  return pairs;
}

function parseDeepLink(text: string): CowPayload {
  const match = /^([a-zA-Z][a-zA-Z\d+\-.]*):\/\/(.*)$/s.exec(text);
  if (!match) return fail("invalid-scheme");
  if (!isCowScheme(match[1].toLowerCase())) return fail("invalid-scheme");

  // A fragment is never part of the payload, so drop it before splitting off
  // the query.
  const rest = match[2].split("#", 1)[0];
  const queryIndex = rest.indexOf("?");
  const path = (queryIndex === -1 ? rest : rest.slice(0, queryIndex)).trim();
  const pairs = parseQueryPairs(
    queryIndex === -1 ? "" : rest.slice(queryIndex + 1),
  );
  if (!pairs) return fail("no-host");
  const query: Record<string, string> = Object.fromEntries(pairs);

  let hostValue = readString(query, [
    "host",
    "url",
    "uri",
    "endpoint",
    "address",
  ]);
  if (!hostValue) {
    try {
      hostValue = decodeURIComponent(path);
    } catch {
      return fail("no-host");
    }
  }
  const input = readHostInput(hostValue);
  const explicitPort = readPortValue(query.port);
  if (!input)
    return explicitPort.kind === "invalid"
      ? fail("invalid-port")
      : fail("no-host");

  if (explicitPort.kind === "invalid") return fail("invalid-port");
  if (explicitPort.kind === "ok") input.port = explicitPort.port;

  const resolved = resolveOrigin(input);
  if ("error" in resolved) return fail(resolved.error);

  return {
    ok: true,
    host: resolved.origin,
    apiKey: readString(query, ["key", "apiKey", "api_key", "token"]),
    name: readString(query, ["name", "label", "workspace"]) || null,
  };
}

function parsePlainAddress(text: string): CowPayload {
  const input = readHostInput(text);
  if (!input) {
    // Distinguish "no host" from "host with a broken port" so the error names
    // the field the user actually has to fix.
    const { port } = splitHostPort(
      text.replace(/^[a-zA-Z][a-zA-Z\d+\-.]*:\/\//, ""),
    );
    return port.kind === "invalid" ? fail("invalid-port") : fail("no-host");
  }
  const resolved = resolveOrigin(input);
  if ("error" in resolved) return fail(resolved.error);

  return { ok: true, host: resolved.origin, apiKey: "", name: null };
}

/** Build the registry record a Cow connection adds. */
export function cowBackendFromPayload(
  payload: Extract<CowPayload, { ok: true }>,
): Omit<Backend, "id" | "connectionRevision"> {
  return {
    name: payload.name?.trim() || COW_BACKEND_NAME,
    host: payload.host,
    apiKey: payload.apiKey,
    // A Cow endpoint is an ordinary self-hosted agent-server, so it takes the
    // same probe path (/api/settings then /server_info) and the same auth
    // semantics as any backend added by hand.
    kind: "local",
  };
}

/**
 * Probe a Cow endpoint before it is saved, so a typo never becomes a stored
 * backend. Delegates to the shared local-backend validation, which means a Cow
 * speaks the same contract as any self-hosted agent server:
 *
 *   GET {host}/api/settings   with `Authorization: Bearer <apiKey>` (or the
 *                             `X-Session-API-Key` header the SDK adds)
 *   GET {host}/server_info    for the version floor check
 *
 * A host that answers 200 is accepted; 401 surfaces as
 * {@link INVALID_BACKEND_API_KEY_ERROR}, and an agent-server older than
 * `minimumAgentServer` throws the unsupported-version error the modal maps to
 * `COW$ERR_OLD_SERVER`. Nothing here is Cow-proprietary — the Cow side only has
 * to expose an agent-server, which is what `openhands local` already does.
 */
export async function testCowEndpoint(
  backend: Pick<Backend, "host" | "apiKey">,
  timeoutMs = 4000,
): Promise<string | null> {
  return validateLocalBackend(backend, timeoutMs);
}

export { INVALID_BACKEND_API_KEY_ERROR };
