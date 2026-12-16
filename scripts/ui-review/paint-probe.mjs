// Probe first paint / LCP of a build: node scripts/ui-review/paint-probe.mjs <baseUrl> <label> [nofonts|noapi|cpu4]
import { chromium } from "playwright";
const [base, label = "", mode = ""] = process.argv.slice(2);
const browser = await chromium.launch();
const results = [];
for (let run = 0; run < 3; run += 1) {
  const context = await browser.newContext({ viewport: { width: 412, height: 823 }, deviceScaleFactor: 1.75, isMobile: true, hasTouch: true, bypassCSP: true });
  const page = await context.newPage();
  if (mode.includes("nofonts")) await page.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());
  if (mode.includes("noapi")) await page.route(/onrender\.com|ipwho\.is/, (r) => r.abort());
  await page.addInitScript(() => {
    window.__lcp = []; window.__paint = [];
    new PerformanceObserver((l) => l.getEntries().forEach((e) => window.__lcp.push([Math.round(e.startTime), e.element?.tagName + "." + (e.element?.className || "").toString().slice(0, 40), e.size]))).observe({ type: "largest-contentful-paint", buffered: true });
    new PerformanceObserver((l) => l.getEntries().forEach((e) => window.__paint.push([e.name, Math.round(e.startTime)]))).observe({ type: "paint", buffered: true });
  });
  const cdp = await context.newCDPSession(page);
  if (mode.includes("cpu4")) await cdp.send("Emulation.setCPUThrottlingRate", { rate: 4 });
  await page.goto(base + "/?campus=hcm", { waitUntil: "load" });
  await page.waitForTimeout(3500);
  const r = await page.evaluate(() => ({ paint: window.__paint, lcp: window.__lcp, dcl: Math.round(performance.getEntriesByType("navigation")[0].domContentLoadedEventEnd) }));
  results.push(r);
  await context.close();
}
await browser.close();
for (const r of results) console.log(label, mode, "DCL", r.dcl, "paint", JSON.stringify(r.paint), "LCP", JSON.stringify(r.lcp));
