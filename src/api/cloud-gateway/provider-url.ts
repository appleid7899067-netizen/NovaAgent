const LOCAL_HOSTS = ["localhost", "127.0.0.1", "::1"];

/** Provider endpoints must be HTTPS; plain HTTP is allowed only for loopback. */
export function normalizeProviderBaseUrl(input: string): URL {
  let url: URL;
  try {
    url = new URL(input);
  } catch {
    throw new Error("Provider base URL must be a valid absolute URL.");
  }
  const local = LOCAL_HOSTS.includes(url.hostname);
  if (url.protocol !== "https:" && !(local && url.protocol === "http:")) {
    throw new Error(
      "Provider endpoints must use HTTPS, except localhost HTTP endpoints.",
    );
  }
  if (url.username || url.password)
    throw new Error("Credentials must not be embedded in provider URLs.");
  url.hash = "";
  url.search = "";
  url.pathname = url.pathname.replace(/\/+$/, "");
  return url;
}
