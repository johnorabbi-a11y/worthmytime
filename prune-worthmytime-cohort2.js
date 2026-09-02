const fs = require("fs");
const path = require("path");

const ROOT = __dirname;
const BASE = "https://worthmytime.co.uk";
const PRUNE = [
  "annual-leave-purchase-salary-impact",
  "shift-premium-percentage",
  "pension-match-value",
  "benefits-package-value",
  "hybrid-commute-savings",
  "commute-break-even-calculator",
  "five-days-vs-four-days",
  "total-compensation-comparison"
];

for (const slug of PRUNE) {
  const dir = path.join(ROOT, slug);
  if (fs.existsSync(dir)) fs.rmSync(dir, { recursive: true, force: true });
}

const sitemapPath = path.join(ROOT, "sitemap.xml");
let sitemap = fs.readFileSync(sitemapPath, "utf8");
for (const slug of PRUNE) {
  sitemap = sitemap.replace(new RegExp(`\\s*<url><loc>${BASE}/${slug}/<\\/loc><\\/url>`, "g"), "");
}
fs.writeFileSync(sitemapPath, sitemap);

const hrefs = PRUNE.map((slug) => `/${slug}/`);
for (const file of walk(ROOT)) {
  if (!file.endsWith(".html")) continue;
  if (file.includes(`${path.sep}.git${path.sep}`) || file.includes(`${path.sep}docs${path.sep}`)) continue;
  let txt = fs.readFileSync(file, "utf8");
  let changed = false;
  for (const href of hrefs) {
    const before = txt;
    txt = txt.replace(new RegExp(`\\s*<a class="tool-card" href="${escapeRegex(href)}">[\\s\\S]*?<\\/a>`, "g"), "");
    if (txt !== before) changed = true;
  }
  if (changed) fs.writeFileSync(file, txt);
}

const summary = {
  pruned: PRUNE.length,
  sitemap_urls: (fs.readFileSync(sitemapPath, "utf8").match(/<loc>/g) || []).length,
  remaining_pruned_dirs: PRUNE.filter((slug) => fs.existsSync(path.join(ROOT, slug)))
};
fs.writeFileSync(path.join(ROOT, "docs", "worthmytime-cohort2-pruned.json"), JSON.stringify(summary, null, 2));
console.log(JSON.stringify(summary, null, 2));

function walk(dir) {
  let out = [];
  for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, ent.name);
    if (ent.isDirectory()) {
      if (ent.name === ".git") continue;
      out = out.concat(walk(p));
    } else {
      out.push(p);
    }
  }
  return out;
}

function escapeRegex(s) {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}
