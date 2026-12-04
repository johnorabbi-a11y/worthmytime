"use strict";
const fs = require("node:fs");
const path = require("node:path");
const { pages } = require("./catalogue");

const root = path.resolve(process.argv[2] || path.join(__dirname, ".."));
const site = "https://worthmytime.co.uk";
const read = file => fs.readFileSync(path.join(root, file), "utf8");
const locs = text => [...text.matchAll(/<loc>([^<]+)<\/loc>/g)].map(match => match[1]);
const issues = [];
const index = read("sitemap.xml");
const sitemap = new Map();
const children = locs(index);
if (!/<sitemapindex\b/.test(index) || !children.length || new Set(children).size !== children.length) issues.push("Invalid sitemap index");
for (const url of children) {
  if (!url.startsWith(site + "/") || !/^\/sitemaps\/[a-z-]+\.xml$/.test(url.slice(site.length))) {
    issues.push("Invalid child sitemap " + url);
    continue;
  }
  const file = url.slice(site.length + 1);
  const content = read(file);
  if (!/<urlset\b/.test(content) || !locs(content).length) issues.push(file + ": invalid sitemap");
  for (const canonical of locs(content)) {
    const route = canonical.slice(site.length);
    if (!canonical.startsWith(site + "/") || !/^\/(?:[a-z0-9-]+\/)*$/.test(route) || sitemap.has(route)) {
      issues.push("Invalid or repeated canonical: " + canonical);
    } else sitemap.set(route, file);
  }
}
if (locs(read("sitemaps/established.xml")).length !== 115) issues.push("Original 115 URLs not present");
if (read("robots.txt").trim() !== "User-agent: *\nAllow: /\n\nSitemap: " + site + "/sitemap.xml") issues.push("Unexpected robots directives");
const local = new Map();
function walk(directory, route) {
  for (const entry of fs.readdirSync(directory, { withFileTypes: true })) {
    const dest = path.join(directory, entry.name);
    if (entry.isDirectory() && ![".git", "assets", "docs", "scripts", "sitemaps", "node_modules"].includes(entry.name)) {
      if (!fs.existsSync(dest + ".inventory.csv")) walk(dest, route + entry.name + "/");
    } else if (entry.isFile() && entry.name === "index.html") local.set(route, fs.readFileSync(dest, "utf8"));
  }
}
walk(root, "/");
for (const route of local.keys()) if (!sitemap.has(route)) issues.push(route + " not in sitemap");
const titles = new Map(), metas = new Map(), headings = new Map(), fingerprints = new Map();
const inbound = new Map([...sitemap.keys()].map(route => [route, 0]));
const graph = new Map();
function unique(map, key, route, label) {
  if (!key) issues.push(route + " missing " + label);
  else if (map.has(key)) issues.push(route + " duplicate " + label + ": " + map.get(key));
  else map.set(key, route);
}
const ids = new Map([...local].map(([route, text]) => [route, new Set([...text.matchAll(/\sid="([^"]+)"/g)].map(m => m[1]))]));
for (const route of sitemap.keys()) {
  const text = local.get(route);
  if (!text) { issues.push(route + " missing output file"); continue; }
  const canonical = [...text.matchAll(/<link rel="canonical" href="([^"]+)"/g)];
  const heading = [...text.matchAll(/<h1(?:\s[^>]*)?>([\s\S]*?)<\/h1>/gi)];
  if (canonical.length !== 1 || canonical[0]?.[1] !== site + route) issues.push(route + " canonical mismatch");
  if (heading.length !== 1) issues.push(route + " should have one H1");
  if (!text.includes('<meta property="og:url" content="' + site + route + '">')) issues.push(route + " Open Graph URL mismatch");
  if (!text.includes('<main') || /<meta[^>]*(?:noindex|nofollow)/i.test(text)) issues.push(route + " unexpected noindex or missing main");
  if (/data-work-commercial|googlesyndication|googletagmanager|doubleclick\.net/i.test(text)) issues.push(route + " active commercial markup");
  unique(titles, text.match(/<title>([^<]+)<\/title>/)?.[1], route, "title");
  unique(metas, text.match(/<meta name="description" content="([^"]+)"/)?.[1], route, "meta description");
  unique(headings, heading[0]?.[1].replace(/<[^>]*>/g, "").trim(), route, "H1");
  for (const match of text.matchAll(/<script[^>]+type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/g)) {
    try {
      const data = JSON.parse(match[1]);
      const all = data["@graph"] || [data];
      for (const item of all) {
        if (item["@type"] === "BreadcrumbList" && item.itemListElement.some((crumb, i) =>
          crumb.position !== i + 1 || typeof crumb.item !== "string" || !sitemap.has(crumb.item.slice(site.length)))) {
          issues.push(route + " invalid breadcrumb route");
        }
        if (item["@type"] === "WebApplication" && !text.includes("data-work-model")) issues.push(route + " inappropriate WebApplication markup");
      }
    } catch (error) { issues.push(route + " invalid structured data: " + error.message); }
  }
  const to = new Set();
  for (const match of text.matchAll(/<(a|link|img|script)\b[^<>]*?\s(href|src)="([^"]+)"/gi)) {
    let url;
    try { url = new URL(match[3].replaceAll("&amp;", "&"), site + route); } catch { issues.push(route + " invalid link " + match[3]); continue; }
    if (url.origin !== site) {
      if (match[1].toLowerCase() === "script") issues.push(route + " external script: " + match[3]);
      continue;
    }
    if (sitemap.has(url.pathname)) {
      if (match[1].toLowerCase() === "a") {
        if (url.search) issues.push(route + " parameter link " + match[3]);
        if (url.hash && !ids.get(url.pathname)?.has(decodeURIComponent(url.hash.slice(1)))) {
          issues.push(route + " unresolved section " + match[3]);
        }
        to.add(url.pathname);
      }
    } else if (url.pathname.endsWith("/") || !fs.existsSync(path.join(root, url.pathname.slice(1)))) {
      issues.push(route + " missing or noncanonical destination " + match[3]);
    } else if (url.pathname.endsWith("/index.html")) {
      issues.push(route + " links to noncanonical index.html");
    }
  }
  for (const target of to) inbound.set(target, inbound.get(target) + 1);
  graph.set(route, to);
}
for (const page of pages.filter(item => !item.existing && sitemap.has(item.route))) {
  unique(fingerprints, page.model + JSON.stringify(Object.entries(page.values).sort()) +
    JSON.stringify(Object.entries(page.alternative || {}).sort()), page.route, "worked input question");
}
const depths = new Map([["/", 0]]);
const pending = ["/"];
for (let i = 0; i < pending.length; i++) {
  for (const route of graph.get(pending[i]) || []) if (!depths.has(route)) {
    depths.set(route, depths.get(pending[i]) + 1);
    pending.push(route);
  }
}
const unreachable = [...sitemap.keys()].filter(route => !depths.has(route));
const orphans = [...inbound].filter(([route, count]) => route !== "/" && !count).map(([route]) => route);
const maxDepth = Math.max(...depths.values());
if (maxDepth > 4) issues.push("Crawl depth exceeds four");
if (unreachable.length) issues.push("Unreachable: " + unreachable.join(" "));
if (orphans.length) issues.push("Orphaned: " + orphans.join(" "));
if (!/<meta name="robots" content="noindex">/.test(read("404.html")) || sitemap.has("/404.html")) issues.push("Invalid custom 404");
console.log(JSON.stringify({ canonical: sitemap.size, reachable: depths.size, orphans: orphans.length, maxDepth,
  children: children.length, checkedNewIntentFingerprints: fingerprints.size, issues }, null, 2));
if (issues.length) process.exitCode = 1;
