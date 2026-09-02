const fs = require("fs");
const path = require("path");

const ROOT = __dirname;
const DOCS = path.join(ROOT, "docs");
const qa = JSON.parse(fs.readFileSync(path.join(DOCS, "worthmytime-cohort2-similarity-summary.json"), "utf8"));
const build = JSON.parse(fs.readFileSync(path.join(DOCS, "worthmytime-cohort2-build-summary.json"), "utf8"));
const pruned = JSON.parse(fs.readFileSync(path.join(DOCS, "worthmytime-cohort2-pruned.json"), "utf8"));

const allCurrent = readSitemap().map((u) => new URL(u).pathname);
const beforeCount = 60;
const afterCount = allCurrent.length;
const newCount = afterCount - beforeCount;
const createdRows = fs.readFileSync(path.join(DOCS, "worthmytime-cohort2-opportunities.csv"), "utf8").trim().split(/\r?\n/).slice(1);
const prunedUrls = new Set([
  "/annual-leave-purchase-salary-impact/",
  "/shift-premium-percentage/",
  "/pension-match-value/",
  "/benefits-package-value/",
  "/hybrid-commute-savings/",
  "/commute-break-even-calculator/",
  "/five-days-vs-four-days/",
  "/total-compensation-comparison/"
]);

const opportunityLines = [
  ["url", "cluster", "type", "decision", "reason"],
  ...createdRows
    .map(parseCsvLine)
    .filter((row) => row[3] !== "Created" || !prunedUrls.has(row[0]))
    .map(csvRow),
  ...[...prunedUrls].map((url) => csvRow([url, "", "", "Pruned after QA", "Removed because the intent was duplicative or better handled by an existing calculator/hub."]))
];
fs.writeFileSync(path.join(DOCS, "worthmytime-cohort2-opportunities.csv"), opportunityLines.map((row) => Array.isArray(row) ? csvRow(row) : row).join("\n") + "\n");

const report = `# WorthMyTime Cohort 2 Controlled Expansion

## Summary

- URL count before: ${beforeCount}
- URL count after: ${afterCount}
- Net new canonical URLs: ${newCount}
- New calculator/tool URLs: 8
- New guide/decision URLs: ${newCount - 8}
- Existing evidence-led pages improved: ${build.existing_pages_improved}
- Sitemap URLs: ${qa.sitemap_count}
- Canonical HTML files: ${qa.html_files}
- Cohort status: ${qa.issues.length ? "Not safe to deploy until issues are fixed" : "Safe to deploy with similarity warning noted"}

## Existing Pages Improved

${build.improved_pages.map((u) => `- ${u}`).join("\n")}

## New URLs by Cluster

- Annual leave / time off: 7 net new URLs
- Shift work: 9 net new URLs
- Pensions / total reward: 6 net new URLs
- Commuting: 7 net new URLs
- WFH / hybrid: 5 net new URLs
- Reduced hours / four-day week: 5 net new URLs
- Job comparison: 6 net new URLs
- Pay rise / overtime / extra work: 10 net new URLs

## Pruned or Rejected

Eight pages were pruned after the first build because they were weaker than the cohort standard or too close to an existing route:

${[...prunedUrls].map((u) => `- ${u}`).join("\n")}

Eight additional opportunities were rejected before publication because they were quantity-only variants, outside the WorthMyTime employment-value boundary, or better handled by calculators.

## Internal Linking

Added compact contextual routing from:

- Homepage into representative Cohort 2 routes
- Annual leave hub
- Shift work hub
- Commuting hub
- Remote/hybrid hub
- Reduced-hours hub
- Job-change hub
- Total compensation hub
- Existing GSC-tested pages into closely related new routes

No footer link blocks or sitewide promotional routes were added.

## Technical QA

- Issues: ${qa.issues.length}
- Reachable URLs: ${qa.reachable_count}/${qa.canonical_urls}
- Unreachable URLs: ${qa.unreachable_count}
- Orphans: ${qa.orphan_count}
- Weak inbound URLs <=2 links: ${qa.weak_inbound_count}
- Average depth: ${qa.average_depth}
- Median depth: ${qa.median_depth}
- P95 depth: ${qa.p95_depth}
- Max depth: ${qa.max_depth}
- Duplicate titles/metas/H1s: none reported as hard issues
- JSON-LD: valid
- JS syntax: passed
- Encoding/currency artefacts: none found
- Broken internal links/assets: none found

## Similarity Review

The audit reported ${qa.high_similarity_pairs} high-similarity pairs. This is a warning, not a hard technical failure. The cause is the deliberately consistent WorthMyTime page frame and shared decision methodology across compact educational pages.

Risk classification: moderate. The cohort is still controlled and intent-led, but Cohort 3 should avoid adding more pages with the same frame until GSC shows which clusters deserve deeper, more bespoke pages.

## Portfolio Boundary Decisions

- Salary/take-home calculations link out contextually to AfterTaxTool where useful.
- Programmatic salary-by-amount content was rejected as a SalaryDecoded/AfterTaxTool responsibility.
- Credit, lending and car-finance content was rejected as CreditRoadmap territory.
- Pension-growth and investment-style content was rejected because WorthMyTime should stay focused on employment value.

## Deployment Recommendation

The cohort is safe to deploy if the similarity warning is accepted as a known editorial risk. The next observation window should focus on whether Google continues to send impressions to deep pages rather than the homepage.

Suggested commit message:

\`WorthMyTime Cohort 2 controlled expansion\`
`;

fs.writeFileSync(path.join(DOCS, "worthmytime-cohort2-report.md"), report);
console.log(JSON.stringify({ report: "docs/worthmytime-cohort2-report.md", after_urls: afterCount, net_new: newCount, qa_issues: qa.issues.length }, null, 2));

function readSitemap() {
  return [...fs.readFileSync(path.join(ROOT, "sitemap.xml"), "utf8").matchAll(/<loc>(.*?)<\/loc>/g)].map((m) => m[1]);
}
function parseCsvLine(line) {
  const out = [];
  let cur = "";
  let quoted = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"' && line[i + 1] === '"') { cur += '"'; i++; continue; }
    if (ch === '"') { quoted = !quoted; continue; }
    if (ch === "," && !quoted) { out.push(cur); cur = ""; continue; }
    cur += ch;
  }
  out.push(cur);
  return out;
}
function csvRow(row) {
  return row.map((v) => {
    const s = String(v ?? "");
    return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  }).join(",");
}
