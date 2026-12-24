import { describe, expect, it } from "vitest";
import {
  COW_BACKEND_NAME,
  COW_DEFAULT_PORT,
  cowBackendFromPayload,
  isPublicCowHost,
  parseCowConnectionPayload,
} from "#/api/backend-registry/cow-endpoint";

function expectOrigin(raw: string, host: string) {
  const payload = parseCowConnectionPayload(raw);
  if (!payload.ok) {
    throw new Error(
      `expected ${JSON.stringify(raw)} to parse, got ${payload.error.code}`,
    );
  }
  expect(payload.host).toBe(host);
  return payload;
}

function expectError(raw: string, code: string) {
  expect(parseCowConnectionPayload(raw)).toEqual({
    ok: false,
    error: { code },
  });
}

describe("parseCowConnectionPayload — plain addresses", () => {
  it("gives a bare LAN address http on the Cow port", () => {
    expectOrigin("192.168.1.20", `http://192.168.1.20:${COW_DEFAULT_PORT}`);
    expectOrigin("cow.local:8000", "http://cow.local:8000");
    expectOrigin("cow.local:", "http://cow.local:8000");
  });

  it("keeps a public host on https without the Cow port", () => {
    expectOrigin("cow.example.com", "https://cow.example.com");
    expectOrigin(
      "https://cow.example.com:8443",
      "https://cow.example.com:8443",
    );
  });

  it("honours an explicit https scheme for a LAN host", () => {
    expectOrigin("https://192.168.1.20:8443", "https://192.168.1.20:8443");
    expectOrigin("https://192.168.1.20", "https://192.168.1.20");
    expectOrigin("https://cow.local", "https://cow.local");
  });

  it("refuses an explicit http scheme for a public host", () => {
    expectError("http://cow.example.com", "insecure-remote");
    expectError("http://100.128.0.1", "insecure-remote");
  });

  it("treats the Tailscale CGNAT range as a LAN host", () => {
    expectOrigin("100.64.1.2:8000", "http://100.64.1.2:8000");
    expectOrigin("http://100.100.100.100", "http://100.100.100.100");
  });

  it("accepts IPv6 with brackets and without", () => {
    expectOrigin("http://[::1]:8000", "http://[::1]:8000");
    expectOrigin("[::1]:8000", "http://[::1]:8000");
    expectOrigin("fd12:3456::1", "http://[fd12:3456::1]:8000");
  });

  it("rejects malformed hosts and ports", () => {
    expectError("", "empty");
    expectError("hello world", "no-host");
    expectError("http://user@192.168.1.20", "no-host");
    expectError("192.168.1.20:notaport", "invalid-port");
    expectError("[::1", "no-host");
  });
});

describe("parseCowConnectionPayload — deep links", () => {
  it("reads host, port, key and name from the query", () => {
    const payload = expectOrigin(
      "cowagent://connect?host=192.168.1.20&port=9000&key=secret&name=Desk",
      "http://192.168.1.20:9000",
    );
    expect(payload.apiKey).toBe("secret");
    expect(payload.name).toBe("Desk");
  });

  it("keeps a literal + in a base64 API key", () => {
    const payload = expectOrigin(
      "cowagent://connect?host=192.168.1.20&key=ab+cd/ef==",
      "http://192.168.1.20:8000",
    );
    expect(payload.apiKey).toBe("ab+cd/ef==");
  });

  it("reads the host from the path when the query has none", () => {
    expectOrigin(
      "cowagent://192.168.1.20:8000?key=k",
      "http://192.168.1.20:8000",
    );
  });

  it("reports malformed percent-encoding instead of throwing", () => {
    // decodeURIComponent("%E0%A4%A") throws URIError; the parser must return.
    expectError("cowagent://%E0%A4%A", "no-host");
    expectError("cowagent://connect?host=192.168.1.20&key=%E0%A4%A", "no-host");
  });

  it("rejects non-Cow schemes and invalid ports", () => {
    expectError("ftp://192.168.1.20", "invalid-scheme");
    expectError(
      "cowagent://connect?host=192.168.1.20&port=abc",
      "invalid-port",
    );
  });
});

describe("parseCowConnectionPayload — JSON payloads", () => {
  it("parses JSON and lets an explicit port win", () => {
    const payload = expectOrigin(
      '{"host":"192.168.1.20","port":9000,"apiKey":"k","name":"Desk"}',
      "http://192.168.1.20:9000",
    );
    expect(payload.apiKey).toBe("k");
    expect(payload.name).toBe("Desk");
  });

  it("keeps https in a JSON host field", () => {
    expectOrigin(
      '{"host":"https://192.168.1.20:8443"}',
      "https://192.168.1.20:8443",
    );
  });

  it("returns no-host for malformed JSON", () => {
    expectError("{not json", "no-host");
  });
});

describe("cowBackendFromPayload", () => {
  it("falls back to the default name and the local kind", () => {
    const backend = cowBackendFromPayload({
      ok: true,
      host: "http://192.168.1.20:8000",
      apiKey: "",
      name: null,
    });
    expect(backend).toEqual({
      name: COW_BACKEND_NAME,
      host: "http://192.168.1.20:8000",
      apiKey: "",
      kind: "local",
    });
  });
});

describe("isPublicCowHost", () => {
  it.each([
    "localhost",
    "127.0.0.1",
    "10.0.0.5",
    "172.16.0.1",
    "172.31.255.255",
    "192.168.1.1",
    "169.254.1.1",
    "100.64.0.1",
    "100.127.255.254",
    "0.0.0.0",
    "::1",
    "fd12:3456::1",
    "fe80::1",
    "::ffff:192.168.1.20",
    "cow.local",
    "printer",
  ])("treats %s as a LAN host", (host) => {
    expect(isPublicCowHost(host)).toBe(false);
  });

  it.each([
    "8.8.8.8",
    "172.15.0.1",
    "172.32.0.1",
    "100.128.0.1",
    "cow.example.com",
    "2001:4860:4860::8888",
    "::ffff:8.8.8.8",
  ])("treats %s as a public host", (host) => {
    expect(isPublicCowHost(host)).toBe(true);
  });
});
