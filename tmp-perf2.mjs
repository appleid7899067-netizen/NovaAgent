import { chromium } from "playwright";
const b = await chromium.launch();
const p = await (await b.newContext({ viewport: { width: 1440, height: 900 } })).newPage();
await p.goto("https://work-1-spfrjrgtupxckusv.prod-runtime.all-hands.dev/", { waitUntil: "load", timeout: 90000 });
await p.waitForTimeout(3000);
const top = await p.evaluate(() =>
  performance.getEntriesByType("resource")
    .map((r) => ({ n: r.name.replace(location.origin, "").slice(0, 70), kb: Math.round((r.transferSize || 0) / 1024), t: Math.round(r.duration) }))
    .sort((a, b) => b.kb - a.kb).slice(0, 14)
);
console.log(top.map((r) => `${String(r.kb).padStart(5)}KB ${String(r.t).padStart(5)}ms ${r.n}`).join("\n"));
await b.close();
