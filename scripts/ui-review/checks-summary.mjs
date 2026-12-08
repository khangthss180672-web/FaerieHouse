// Summarise capture checks: node scripts/ui-review/checks-summary.mjs <dir> [<dir> ...]
import { existsSync, readFileSync } from "node:fs";
const isCors = (message) => /CORS policy|net::ERR_FAILED|Failed to load resource|Cross-Origin Request Blocked|not allowed by Access-Control-Allow-Origin|due to access control checks|NetworkError when attempting to fetch/.test(message);
for (const dir of process.argv.slice(2)) {
  const file = `${dir}/checks.json`;
  if (!existsSync(file)) { console.log(dir, "— no checks.json"); continue; }
  const { browser, baseUrl, report } = JSON.parse(readFileSync(file, "utf8"));
  const total = { views: report.length, overflow: 0, broken: 0, smallTargets: 0, consoleOther: 0, consoleCors: 0 };
  const detail = [];
  for (const row of report) {
    if (row.overflow) { total.overflow += 1; detail.push(`overflow ${row.view}/${row.viewport} +${row.overflow}px`); }
    if (row.broken?.length) { total.broken += row.broken.length; detail.push(`broken ${row.view}/${row.viewport}: ${row.broken.join(", ").slice(0, 120)}`); }
    total.smallTargets += row.smallTargets ?? 0;
    for (const message of row.consoleErrors ?? []) {
      if (isCors(message)) total.consoleCors += 1;
      else { total.consoleOther += 1; detail.push(`console ${row.view}/${row.viewport}: ${message.slice(0, 140)}`); }
    }
  }
  console.log(`${dir} [${browser} @ ${baseUrl}]`, JSON.stringify(total));
  for (const line of [...new Set(detail)].slice(0, 12)) console.log("   ", line);
  const targets = report.filter((row) => row.smallTargets).map((row) => `${row.view}/${row.viewport}:${row.smallTargets}`);
  if (targets.length) console.log("    small targets:", targets.join(" "));
}
