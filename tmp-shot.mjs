import { chromium } from "playwright";
const BASE = "http://127.0.0.1:12000";
const backends = JSON.stringify([{ id: "mock", name: "Mock Server", host: BASE, kind: "local", apiKey: "" }]);
const store = { i18nextLng: "th", "openhands-backends": backends, "openhands-active-backend": "mock", "openhands-onboarded": "true" };
const b = await chromium.launch();
const ctx = await b.newContext({ viewport: { width: 1440, height: 950 }, deviceScaleFactor: 2 });
await ctx.addInitScript((d) => { for (const [k, v] of Object.entries(d)) localStorage.setItem(k, v); }, store);
const p = await ctx.newPage();
await p.goto(BASE + "/", { waitUntil: "domcontentloaded" });
await p.waitForTimeout(13000);
const c = p.locator('form[data-testid="telemetry-consent-form"] button').first();
if (await c.count()) { await c.click().catch(()=>{}); await p.waitForTimeout(1200); }
const banner = p.locator('[data-testid="home-llm-not-configured-banner"]');
console.log("banner count", await banner.count());
if (await banner.count()) await banner.screenshot({ path: "/tmp/preview/banner.png" });
await p.screenshot({ path: "/tmp/preview/01-home.png" });
await b.close();
