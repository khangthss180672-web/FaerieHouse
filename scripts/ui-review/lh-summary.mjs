// Summarise Lighthouse JSON reports: node scripts/ui-review/lh-summary.mjs <dir>
import { readdirSync, readFileSync } from "node:fs";
const dir = process.argv[2] ?? "outputs/ui-review/lighthouse";
const rows = [];
for (const file of readdirSync(dir).filter((f) => f.endsWith(".json")).sort()) {
  const report = JSON.parse(readFileSync(`${dir}/${file}`, "utf8"));
  const a = report.audits; const c = report.categories;
  const score = (k) => (c[k] ? Math.round(c[k].score * 100) : "–");
  const bytes = (a["network-requests"]?.details?.items ?? []).reduce((s, i) => s + i.transferSize, 0);
  rows.push({
    run: file.replace(/(\.report)?\.json$/, ""), perf: score("performance"), a11y: score("accessibility"), bp: score("best-practices"), seo: score("seo"),
    fcp: a["first-contentful-paint"].displayValue, lcp: a["largest-contentful-paint"].displayValue, tbt: a["total-blocking-time"].displayValue,
    cls: a["cumulative-layout-shift"].displayValue, si: a["speed-index"].displayValue, kb: Math.round(bytes / 1024), dom: a["dom-size"]?.numericValue ?? "–",
  });
}
console.table(rows);
