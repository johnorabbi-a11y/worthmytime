const fs = require("fs");
const path = require("path");
const { execFileSync } = require("child_process");

const ROOT = __dirname;
const BASE = "https://worthmytime.co.uk";
const DOCS = path.join(ROOT, "docs");

const htmlFiles = walk(ROOT).filter((file) => file.endsWith(".html") && !file.includes(`${path.sep}.git${path.sep}`) && !file.includes(`${path.sep}docs${path.sep}`));
const sitemapUrls = readSitemap();
const issues = [];
const warnings = [];
const titles = new Map();
const metas = new Map();
const h1s = new Map();
const graph = new Map();
const inbound = new Map();
const wordRows = [["url", "word_count", "body_prefix_hash"]];
const bodies = [];

for (const url of sitemapUrls) inbound.set(pathname(url), 0);

for (const file of htmlFiles) {
  const txt = fs.readFileSync(file, "utf8");
  const urlPath = urlForFile(file);
  const isIndexable = sitemapUrls.includes(BASE + urlPath);
  const title = one(txt.match(/<title>([\s\S]*?)<\/title>/i), `${urlPath} title count`);
  const meta = one(txt.match(/<meta name="description" content="([^"]*)"/i), `${urlPath} meta description count`);
  const h1 = [...txt.matchAll(/<h1[^>]*>([\s\S]*?)<\/h1>/gi)].map((m) => strip(m[1]));
  const canonical = one(txt.match(/<link rel="canonical" href="([^"]*)"/i), `${urlPath} canonical count`);
  if (h1.length !== 1) issues.push(`${urlPath} h1 count ${h1.length}`);
  if (isIndexable && canonical !== BASE + urlPath) issues.push(`${urlPath} canonical mismatch ${canonical}`);
  if (isIndexable && title) addDup(titles, title, urlPath);
  if (isIndexable && meta) addDup(metas, meta, urlPath);
  if (isIndexable && h1[0]) addDup(h1s, h1[0], urlPath);
  if (/lorem ipsum|TODO|placeholder|scaffold|remediation/i.test(txt)) issues.push(`${urlPath} placeholder/scaffold wording`);
  if (/\?\d{1,3},\d{3}|ï¿½|Ã‚Â£|Â£/.test(txt)) issues.push(`${urlPath} encoding artefact`);
  if (/<meta[^>]+noindex/i.test(txt)) issues.push(`${urlPath} noindex`);
  for (const block of txt.matchAll(/<script[^>]+type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi)) {
    try { JSON.parse(block[1]); } catch (error) { issues.push(`${urlPath} malformed JSON-LD: ${error.message}`); }
  }
  const links = [...txt.matchAll(/<(?:a|script|link|img)\b[^>]+(?:href|src)="([^"]+)"/gi)].map((m) => m[1]);
  const out = [];
  for (let href of links) {
    if (href.startsWith("#") || href.startsWith("mailto:") || href.startsWith("tel:")) continue;
    if (href.startsWith("http://") || href.startsWith("https://")) {
      if (!href.startsWith(BASE)) continue;
      href = new URL(href).pathname;
    }
    if (!href.startsWith("/")) href = "/" + href;
    if (href.includes("#")) href = href.split("#")[0];
    if (!targetExists(href)) issues.push(`${urlPath} broken internal link ${href}`);
    if (sitemapUrls.includes(BASE + href)) {
      out.push(href);
      inbound.set(href, (inbound.get(href) || 0) + 1);
    }
  }
  graph.set(urlPath, [...new Set(out)]);
  if (isIndexable) {
    const body = substantive(txt);
    bodies.push([urlPath, body]);
    wordRows.push([urlPath, body.split(/\s+/).filter(Boolean).length, hash(body.slice(0, 1200))]);
  }
}

for (const [label, map] of [["title", titles], ["meta", metas], ["h1", h1s]]) {
  for (const [value, urls] of map.entries()) {
    if (urls.length > 1) issues.push(`duplicate ${label}: ${value.slice(0, 90)} (${urls.length})`);
  }
}

for (const url of sitemapUrls) {
  const p = pathname(url);
  if (!targetExists(p)) issues.push(`sitemap target missing ${p}`);
}
if (sitemapUrls.length !== new Set(sitemapUrls).size) issues.push("duplicate sitemap URL");

const seen = new Map([["/", 0]]);
const queue = ["/"];
while (queue.length) {
  const cur = queue.shift();
  for (const next of graph.get(cur) || []) {
    if (!seen.has(next)) {
      seen.set(next, seen.get(cur) + 1);
      queue.push(next);
    }
  }
}
const sitemapPaths = sitemapUrls.map(pathname);
const unreachable = sitemapPaths.filter((u) => !seen.has(u));
const orphans = sitemapPaths.filter((u) => u !== "/" && (inbound.get(u) || 0) === 0);
const weak = sitemapPaths.filter((u) => u !== "/" && (inbound.get(u) || 0) <= 2);
const depths = sitemapPaths.filter((u) => seen.has(u)).map((u) => seen.get(u)).sort((a, b) => a - b);
if (unreachable.length) issues.push(`unreachable URLs ${unreachable.length}`);
if (orphans.length) issues.push(`orphan URLs ${orphans.length}`);

const simRows = [["url_a", "url_b", "jaccard_similarity", "verdict"]];
let highSimilarity = 0;
for (let i = 0; i < bodies.length; i++) {
  for (let j = i + 1; j < bodies.length; j++) {
    const a = tokenSet(bodies[i][1]);
    const b = tokenSet(bodies[j][1]);
    const sim = jaccard(a, b);
    if (sim >= 0.82) {
      highSimilarity++;
      simRows.push([bodies[i][0], bodies[j][0], sim.toFixed(3), sim >= 0.9 ? "review" : "watch"]);
    }
  }
}
if (highSimilarity > 20) warnings.push(`high similarity pairs ${highSimilarity}`);

const jsFiles = walk(path.join(ROOT, "assets", "js")).filter((file) => file.endsWith(".js"));
for (const js of jsFiles) {
  try { execFileSync(process.execPath, ["--check", js], { stdio: "pipe" }); } catch (error) { issues.push(`${path.relative(ROOT, js)} JS syntax failed`); }
}

fs.mkdirSync(DOCS, { recursive: true });
fs.writeFileSync(path.join(DOCS, "worthmytime-cohort2-similarity.csv"), simRows.map((r) => r.map(csv).join(",")).join("\n") + "\n");
fs.writeFileSync(path.join(DOCS, "worthmytime-cohort2-wordcounts-audit.csv"), wordRows.map((r) => r.map(csv).join(",")).join("\n") + "\n");

const report = {
  canonical_urls: sitemapUrls.length,
  html_files: htmlFiles.length,
  issues,
  warnings,
  sitemap_count: sitemapUrls.length,
  reachable_count: sitemapPaths.length - unreachable.length,
  unreachable_count: unreachable.length,
  orphan_count: orphans.length,
  weak_inbound_count: weak.length,
  average_depth: round(depths.reduce((a, b) => a + b, 0) / depths.length),
  median_depth: depths[Math.floor(depths.length / 2)] ?? null,
  p95_depth: depths[Math.floor(depths.length * 0.95) - 1] ?? null,
  max_depth: Math.max(...depths),
  high_similarity_pairs: highSimilarity,
  minimum_inbound_sample: sitemapPaths
    .filter((u) => u !== "/")
    .map((u) => ({ url: u, inbound: inbound.get(u) || 0, depth: seen.get(u) ?? null }))
    .sort((a, b) => a.inbound - b.inbound || a.depth - b.depth)
    .slice(0, 12)
};
fs.writeFileSync(path.join(DOCS, "worthmytime-cohort2-similarity-summary.json"), JSON.stringify(report, null, 2));
console.log(JSON.stringify(report, null, 2));
process.exit(issues.length ? 1 : 0);

function readSitemap() {
  const sitemap = fs.readFileSync(path.join(ROOT, "sitemap.xml"), "utf8");
  return [...sitemap.matchAll(/<loc>(.*?)<\/loc>/g)].map((m) => m[1]);
}
function walk(dir) {
  let out = [];
  for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, ent.name);
    if (ent.isDirectory()) {
      if (ent.name === ".git") continue;
      out = out.concat(walk(p));
    } else out.push(p);
  }
  return out;
}
function urlForFile(file) {
  const rel = path.relative(ROOT, file).replaceAll("\\", "/");
  if (rel === "index.html") return "/";
  if (rel.endsWith("/index.html")) return "/" + rel.slice(0, -10);
  return "/" + rel;
}
function pathname(url) { return new URL(url).pathname; }
function targetExists(href) {
  if (href === "/") return fs.existsSync(path.join(ROOT, "index.html"));
  const clean = href.replace(/^\/+/, "");
  return fs.existsSync(path.join(ROOT, clean, "index.html")) || fs.existsSync(path.join(ROOT, clean));
}
function one(match, label) {
  if (!match) issues.push(label);
  return match ? match[1] : "";
}
function strip(s) { return s.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim(); }
function addDup(map, key, url) {
  if (!map.has(key)) map.set(key, []);
  map.get(key).push(url);
}
function substantive(txt) {
  return strip(txt.replace(/<header[\s\S]*?<\/header>/gi, " ").replace(/<footer[\s\S]*?<\/footer>/gi, " ").replace(/<script[\s\S]*?<\/script>/gi, " "));
}
function tokenSet(txt) {
  return new Set(txt.toLowerCase().split(/[^a-z0-9£]+/).filter((w) => w.length > 3 && !["worthmytime", "calculator", "financial", "advice", "salary", "value", "compare"].includes(w)));
}
function jaccard(a, b) {
  const inter = [...a].filter((x) => b.has(x)).length;
  const union = new Set([...a, ...b]).size;
  return union ? inter / union : 0;
}
function hash(s) {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = Math.imul(31, h) + s.charCodeAt(i) | 0;
  return String(h);
}
function round(n) { return Number.isFinite(n) ? Math.round(n * 100) / 100 : null; }
function csv(v) {
  const s = String(v ?? "");
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}
