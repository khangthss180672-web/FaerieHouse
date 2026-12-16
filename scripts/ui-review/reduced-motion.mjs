// Verifies the prefers-reduced-motion experience.
// node scripts/ui-review/reduced-motion.mjs <baseUrl> <outDir>
import { mkdir, writeFile } from "node:fs/promises";
import { chromium } from "playwright";

const [base = "http://localhost:5173", outDir = "outputs/ui-review/after/reduced-motion"] = process.argv.slice(2);
await mkdir(outDir, { recursive: true });
const browser = await chromium.launch();
const results = [];

for (const [name, viewport] of [["desktop", { width: 1440, height: 900 }], ["mobile", { width: 390, height: 844 }]]) {
  const context = await browser.newContext({ viewport, reducedMotion: "reduce", bypassCSP: true });
  const page = await context.newPage();
  await page.goto(`${base}/?campus=hcm`, { waitUntil: "load", timeout: 60000 });
  await page.addStyleTag({ content: ".event-promo-dialog{display:none!important}" });
  await page.waitForTimeout(600);
  const report = await page.evaluate(() => {
    const running = document.getAnimations().filter((animation) => animation.playState === "running");
    const longRunning = running.filter((animation) => {
      const timing = animation.effect?.getComputedTiming?.();
      return timing && (timing.iterations === Infinity || Number(timing.activeDuration) > 50);
    });
    const opacityOf = (selector) => [...document.querySelectorAll(selector)].map((node) => Number(getComputedStyle(node).opacity));
    const particles = [...document.querySelectorAll(".magic-particles")].map((node) => getComputedStyle(node).display);
    return {
      matchesReduce: window.matchMedia("(prefers-reduced-motion: reduce)").matches,
      runningAnimations: running.length,
      longOrInfiniteAnimations: longRunning.map((animation) => animation.animationName ?? animation.constructor.name),
      heroStepOpacity: opacityOf(".hero-step"),
      revealHidden: [...document.querySelectorAll("[data-reveal]")].filter((node) => Number(getComputedStyle(node).opacity) < 1).length,
      particleDisplay: [...new Set(particles)],
      parallaxVar: getComputedStyle(document.querySelector(".realm-hero") ?? document.body).getPropertyValue("--px") || "unset",
    };
  });
  // Scroll the whole page and make sure nothing stays hidden behind a reveal.
  await page.evaluate(async () => {
    for (let y = 0; y < document.body.scrollHeight; y += 700) { window.scrollTo({ top: y, behavior: "instant" }); await new Promise((r) => setTimeout(r, 60)); }
  });
  report.revealHiddenAfterScroll = await page.evaluate(() => [...document.querySelectorAll("[data-reveal]")].filter((node) => Number(getComputedStyle(node).opacity) < 1).length);
  await page.evaluate(() => window.scrollTo({ top: 0, behavior: "instant" }));
  await page.screenshot({ path: `${outDir}/home--${name}--reduced-motion.png` });
  results.push({ viewport: name, ...report });
  await context.close();
}
await browser.close();
await writeFile(`${outDir}/reduced-motion.json`, JSON.stringify(results, null, 2));
console.log(JSON.stringify(results, null, 2));
