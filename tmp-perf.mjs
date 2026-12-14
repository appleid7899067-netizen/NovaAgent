import { chromium } from "playwright";
const URL = "https://work-1-spfrjrgtupxckusv.prod-runtime.all-hands.dev/";
const b = await chromium.launch();
const ctx = await b.newContext({ viewport: { width: 1440, height: 900 } });
const p = await ctx.newPage();
let bytes = 0, count = 0;
p.on("response", async (r) => {
  count++;
  const len = Number(r.headers()["content-length"] || 0);
  bytes += len;
});
const t0 = Date.now();
await p.goto(URL, { waitUntil: "load", timeout: 90000 });
const loadMs = Date.now() - t0;
const perf = await p.evaluate(() => {
  const nav = performance.getEntriesByType("navigation")[0];
  const fcp = performance.getEntriesByName("first-contentful-paint")[0];
  const res = performance.getEntriesByType("resource");
  return {
    ttfb: Math.round(nav.responseStart),
    domContentLoaded: Math.round(nav.domContentLoadedEventEnd),
    loadEvent: Math.round(nav.loadEventEnd),
    fcp: fcp ? Math.round(fcp.startTime) : null,
    resources: res.length,
    transferKB: Math.round(res.reduce((s, r) => s + (r.transferSize || 0), 0) / 1024),
    fontRequests: res.filter((r) => r.name.includes("fonts.g")).length,
  };
});
console.log(JSON.stringify({ loadMs, responses: count, ...perf }, null, 0));
await b.close();
