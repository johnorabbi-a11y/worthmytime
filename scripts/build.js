"use strict";
const fs = require("node:fs");
const path = require("node:path");
const { groups, sources, pages } = require("./catalogue");
const work = require("../assets/js/work-value");
const { placements } = require("./commercial");

const source = path.resolve(__dirname, "..");
const base = "https://worthmytime.co.uk";
const currency = new Intl.NumberFormat("en-GB", { style: "currency", currency: "GBP" });
const number = new Intl.NumberFormat("en-GB", { maximumFractionDigits: 2 });
const escape = text => String(text).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
const formatted = (value, unit) => value === null ? "Not applicable or outside range" :
  unit === "money" ? currency.format(value === 0 ? 0 : value) : number.format(value) + (unit === "%" ? "%" : unit ? " " + unit : "");
const xml = body => '<?xml version="1.0" encoding="UTF-8"?>\n' + body + "\n";
const ns = 'xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"';
const fileFor = route => route.slice(1) + "index.html";
const read = file => fs.readFileSync(path.join(source, file), "utf8");
const existingSitemap = fs.existsSync(path.join(source, "sitemaps/established.xml")) ? "sitemaps/established.xml" : "sitemap.xml";
const established = [...read(existingSitemap).matchAll(/<loc>([^<]+)<\/loc>/g)].map(match => {
  if (!match[1].startsWith(base + "/")) throw new Error("Unexpected canonical host");
  return match[1].slice(base.length);
});
if (new Set(established).size !== 115 || established.length !== 115) throw new Error("Cannot identify the 115 established routes.");
const establishedSet = new Set(established);
const known = new Set(established);
const approved = new Set();
for (const page of pages) {
  if (!/^\/(?:[a-z0-9-]+\/)+$/.test(page.route) || establishedSet.has(page.route) !== page.existing || approved.has(page.route)) {
    throw new Error("Route conflict: " + page.route);
  }
  approved.add(page.route);
  known.add(page.route);
  work.evaluate(page.model, page.values);
  if (page.alternative) work.evaluate(page.model, { ...page.values, ...page.alternative });
}

const args = process.argv.slice(2);
const opts = {};
for (let i = 0; i < args.length; i++) {
  const option = args[i];
  if (!["--write", "--output", "--cohorts"].includes(option) || Object.hasOwn(opts, option)) throw new Error("Invalid build option: " + option);
  opts[option] = option === "--write" ? true : args[++i];
  if (!opts[option] || String(opts[option]).startsWith("--")) throw new Error("Missing value for " + option);
}
if (Boolean(opts["--write"]) === Boolean(opts["--output"])) throw new Error("Use --write for full checkout output or --output NEW_DIRECTORY for an isolated build.");
if (opts["--write"] && opts["--cohorts"]) throw new Error("Staged builds require an isolated --output directory.");
const out = opts["--write"] ? source : path.resolve(opts["--output"]);
if (!opts["--write"] && fs.existsSync(out)) throw new Error("Output directory already exists: " + out);
const active = new Set(opts["--cohorts"] === "established" ? [] :
  !opts["--cohorts"] || opts["--cohorts"] === "all" ? Object.keys(groups) : opts["--cohorts"].split(","));
for (const id of active) if (!Object.hasOwn(groups, id)) throw new Error("Unknown publication cohort: " + id);

const enabled = pages.filter(p => p.existing || active.has(p.group));
const hubRoutes = [...active].map(id => groups[id].hub).filter(route => !establishedSet.has(route));
const live = new Set([...established, ...enabled.map(p => p.route), ...hubRoutes]);
const pageByUrl = new Map(enabled.map(item => [item.route, item]));
const home = read("index.html");
const header = home.match(/<header class="site-header">[\s\S]*?<\/header>/)?.[0];
const footer = home.match(/<footer class="site-footer">[\s\S]*?<\/footer>/)?.[0]
  .replace(/<nav aria-label="Related tools">[\s\S]*?<\/nav>/, "");
if (!header || !footer) throw new Error("Cannot identify the existing site chrome.");
const stylesheet = '<link rel="stylesheet" href="/assets/css/work-value.css">';
const calculatorScripts = [
  "/assets/js/uk-tax-2026-27.js", "/assets/js/work-value.js", "/assets/js/work-value-ui.js"
].map(url => `<script src="${url}" defer></script>`).join("\n");
const a = (route, label) => `<a href="${escape(route)}">${escape(label)}</a>`;
const list = entries => `<ul class="work-value-nav">${entries.map(([route, label]) => `<li>${a(route, label)}</li>`).join("")}</ul>`;
function modelOwner(page) {
  const matches = enabled.filter(test => test.route !== page.route && test.model === page.model && test.mode === "calculator");
  if (page.model === "leave" && /unpaid-leave/.test(page.route)) {
    return matches.find(test => test.route === "/tools/unpaid-leave-worth/") || matches[0];
  }
  return matches.find(test => test.group === page.group && !test.existing) ||
    matches.find(test => test.group === page.group) || matches.find(test => !test.existing) || matches[0];
}
const section = (title, body) => `<section><h2>${escape(title)}</h2>${body}</section>`;

function field(key, spec, value) {
  const input = spec.choices ? `<select name="${key}">${spec.choices.map(([id, label]) =>
    `<option value="${escape(id)}"${id === value ? " selected" : ""}>${escape(label)}</option>`).join("")}</select>` :
    `<input name="${key}" type="number" inputmode="decimal" min="${spec.min}" max="${spec.max}" step="${spec.step}" required value="${value}">`;
  return `<label><span>${escape(spec.label)}</span>${input}</label>`;
}

function fields(page) {
  const model = work.defs[page.model];
  const grouped = new Map();
  for (const [key, spec] of Object.entries(model.fields)) {
    if (!spec) continue;
    const group = page.model === "offers" && /^[AB]/.test(key) ? "Offer " + key[0] :
      Object.hasOwn(work.payroll, key) || model.hasPayroll && ["method", "region", "loan", "pg"].includes(key) ? "Payroll assumptions" : "Decision inputs";
    if (!grouped.has(group)) grouped.set(group, []);
    grouped.get(group).push(field(key, spec, page.values[key] ?? spec.value));
  }
  return [...grouped].map(([label, items]) => {
    const block = `<fieldset><legend${label === "Payroll assumptions" ? ' class="sr-only"' : ""}>${label}</legend><div class="form-grid">${items.join("\n")}</div></fieldset>`;
    return label === "Payroll assumptions" ? '<details class="work-payroll"><summary>Payroll assumptions</summary>' + block + "</details>" : block;
  }).join("\n");
}

function rows(metrics) {
  return metrics.map(([label, value, unit]) => `<div><dt>${escape(label)}</dt><dd>${escape(formatted(value, unit))}</dd></div>`).join("");
}

function calculator(page) {
  const output = work.evaluate(page.model, page.values);
  return `<section class="section calculator-section"><div class="container calculator-layout">
    <form class="calculator-form work-form" data-work-model="${page.model}" aria-controls="work-estimate">
      <h2>Enter your figures</h2><p>Example inputs are editable and are not quotes. Figures stay in this browser.</p>
      ${fields(page)}
      <div class="form-actions"><button class="button primary" type="submit" disabled>Calculate</button>
      <button class="button secondary" type="reset">Reset</button></div>
      <p class="validation-box" data-work-error role="alert" hidden></p>
      <noscript><p>JavaScript is needed to change the inputs. The example result is shown below.</p></noscript>
    </form>
    <aside class="results-panel work-results" id="work-estimate" aria-labelledby="work-estimate-title">
      <h2 id="work-estimate-title">Estimated result</h2>
      <dl class="work-value-rows" data-work-rows aria-live="polite">${rows(output)}</dl>
      <div class="work-copy"><button class="button secondary" type="button" data-work-copy hidden>Copy result</button><span class="work-copy-status" data-work-copy-status role="status"></span></div>
    </aside></div></section>`;
}

function assumptionList(page, values) {
  const spec = work.defs[page.model].fields;
  return Object.entries(values).map(([key, value]) => `<li>${escape(spec[key].label)}: ${escape(spec[key].choices?.find(([id]) => id === value)?.[1] ?? value)}</li>`).join("");
}

function workedExample(page) {
  const spec = work.defs[page.model].fields;
  const preset = Object.fromEntries(Object.entries(spec).filter(([, value]) => value).map(([key, value]) => [key, page.values[key] ?? value.value]));
  const v1 = work.evaluate(page.model, preset);
  const v2 = page.alternative && work.evaluate(page.model, { ...preset, ...page.alternative });
  const headers = v2 ? "<th scope=\"col\">Alternative</th>" : "";
  const body = v1.map(([label, val, unit], i) => `<tr><th scope="row">${escape(label)}</th><td>${escape(formatted(val, unit))}</td>${
    v2 ? "<td>" + escape(formatted(v2[i][1], v2[i][2])) + "</td>" : ""}</tr>`).join("");
  return `<section class="container content"><h2>Worked example</h2>
    <p><strong>${escape(v1[0][0])}: ${escape(formatted(v1[0][1], v1[0][2]))}.</strong> This is an illustration, not a quote.</p>
    <div class="work-value-table" role="region" aria-label="Scenario comparison" tabindex="0"><table>
    <thead><tr><th scope="col">Measure</th><th scope="col">Example</th>${headers}</tr></thead><tbody>${body}</tbody></table></div>
    ${v2 ? "<h3>What changes in the alternative</h3><ul>" + assumptionList(page, page.alternative) + "</ul>" : ""}
    <details><summary>All example assumptions</summary><ul>${assumptionList(page, preset)}</ul></details></section>`;
}

function references(page) {
  const model = work.defs[page.model];
  const group = groups[page.group];
  const citations = [...new Set([page.source || group.source, ...(model.hasPayroll ? ["tax", "loan"] : [])])].map(id => {
    const [label, url] = sources[id];
    return a(url, label);
  }).join(" &middot; ");
  const owner = modelOwner(page);
  const siblings = enabled.filter(item => item.route !== page.route && item.route !== owner?.route && item.group === page.group && item.model === page.model).slice(0, 3);
  const related = new Map([
    ...(owner ? [[owner.route, page.mode === "example" ? "Use the " + owner.title : owner.title]] : []),
    ...siblings.map(item => [item.route, item.title]),
    [group.main, pageByUrl.get(group.main)?.title || "Main " + group.title.toLowerCase() + " calculator"],
    [group.hub, group.title]
  ].filter(([url]) => live.has(url) && url !== page.route));
  return `<article class="container content calculator-content">
    ${section("What to check before deciding", `<p>${escape(page.action)}</p>`)}
    ${section("Assumptions and sources", `<p>${escape(model.note)}</p>${model.hasPayroll ? "<p>" + escape(work.payNote) + "</p>" : ""}<p>${citations}</p>
    <p>${a("/methodology/", "Calculation methodology")} &middot; ${a("/disclaimer/", "Limits of the estimate")}</p>`)}
    ${related.size ? section("Related decisions", list([...related])) : ""}</article>`;
}

function schema(route, title, crumbs, interactive) {
  const uri = base + route;
  return `<script type="application/ld+json" data-wmt-schema>${JSON.stringify({ "@context": "https://schema.org", "@graph": [
    { "@type": "WebPage", url: uri, name: title, inLanguage: "en-GB", isPartOf: { "@id": base + "/#website" } },
    { "@type": "BreadcrumbList", itemListElement: crumbs.map(([r, name], i) => ({ "@type": "ListItem", position: i + 1, item: base + r, name })) },
    ...(interactive ? [{ "@type": "WebApplication", name: title, url: uri, applicationCategory: "FinanceApplication", browserRequirements: "JavaScript" }] : [])
  ] })}</script>`;
}

function shell(route, title, desc, crumbs, content, interactive) {
  const text = escape(title), meta = escape(desc);
  return `<!doctype html>
<html lang="en-GB">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${text} | WorthMyTime</title>
  <meta name="description" content="${meta}">
  <link rel="canonical" href="${base + route}">
  <meta property="og:title" content="${text} | WorthMyTime">
  <meta property="og:description" content="${meta}">
  <meta property="og:url" content="${base + route}">
  <meta property="og:type" content="website">
  <meta property="og:site_name" content="WorthMyTime">
  <meta name="theme-color" content="#17463a">
  <link rel="icon" href="/assets/icons/favicon.svg" type="image/svg+xml">
  <link rel="stylesheet" href="/assets/css/styles.css">
  ${stylesheet}
  ${schema(route, title, crumbs, interactive)}
</head>
<body>
  <a class="skip-link" href="#main">Skip to content</a>
  ${header}
  <main id="main">
    <div class="container"><nav class="breadcrumbs" aria-label="Breadcrumb">${crumbs.slice(0, -1).map(([r, label]) => a(r, label)).join(" / ")} / <span aria-current="page">${text}</span></nav></div>
    <section class="page-hero calculator-hero"><div class="container"><h1>${text}</h1><p class="hero-lede">${meta}</p></div></section>
    ${content}${placements(route, escape)}
  </main>
  ${footer}
  <script src="/assets/js/main.js" defer></script>
  ${interactive ? calculatorScripts : ""}
</body>
</html>\n`;
}

const append = (html, name, content, marker = "</main>") => {
  const start = "<!-- wmt:" + name + ":start -->", end = "<!-- wmt:" + name + ":end -->";
  const left = html.indexOf(start);
  if (left !== -1) {
    const right = html.indexOf(end, left);
    if (right === -1) throw new Error("Unclosed build block: " + name);
    const resume = right + end.length;
    if (!content) return html.slice(0, left) + html.slice(resume).replace(/^\r?\n/, "");
    return html.slice(0, left) + `${start}\n${content}\n${end}` + html.slice(resume);
  }
  if (!content) return html;
  if (!html.includes(marker)) throw new Error("Cannot locate " + name + " insertion point.");
  return html.replace(marker, `${start}\n${content}\n${end}\n${marker}`);
};

function categoryPanel(id) {
  const group = groups[id];
  const available = enabled.filter(p => p.group === id && !p.existing);
  const items = mode => list(available.filter(p => p.mode === mode).map(p => [p.route, p.title]));
  return `<section class="section"><div class="container content"><h2>Compare ${escape(group.title.toLowerCase())}</h2>
    <p>${escape(group.lead)}</p><p>${a(group.main, pageByUrl.get(group.main)?.title || "Open the main calculator")}</p>
${available.some(p => p.mode === "calculator") ? "<h3>Calculators</h3>" + items("calculator") : ""}${available.some(p => p.mode === "example") ?
    "<h3>Worked decisions</h3>" + items("example") : ""}</div></section>`;
}

const trust = {
  "/about/": '<section class="container content" id="contact"><h2>Contact and error reports</h2><p><a href="https://github.com/johnorabbi-a11y/worthmytime/issues/new">Open a public issue on GitHub</a>. Include the page address, tax year and hypothetical inputs that reproduce the problem. A GitHub account is required. Do not share names, payslips or other private information.</p></section>',
  "/methodology/": '<section class="container content"><h2>Shared decision models</h2><p>Editable tools and worked examples use the same code. The new employment estimates support England, Wales, Northern Ireland and Scotland for 2026/27. Older tools retain the region stated on each page. Household tools use your actual out-of-pocket costs and do not calculate benefit entitlement. Employer schemes use the values you provide.</p><p>PAYE and Great Britain holiday assumptions checked against official guidance on <time datetime="2026-12-04">4 December 2026</time>. See the specific source and limitations on each tool.</p></section>',
  "/editorial-standards/": '<section class="container content" id="corrections"><h2>Corrections and example selection</h2><p>Use the <a href="/about/#contact">contact route</a> to report a reproducible calculation issue. Material errors should be checked against the applicable official rules, fixed with an independent regression example and rebuilt on every affected page. Where a model is not verified, the affected page is not eligible for publication. Worked pages are selected for a distinct practical question, not for another spelling or an amount alone.</p></section>',
  "/privacy/": '<section class="container content" id="cookies"><h2>Cookies and calculator data</h2><p>Worked estimates are computed on your device. This release does not store your calculator inputs, set WorthMyTime cookies or load nonessential tracking or ad scripts. GitHub Pages can receive ordinary request information; outside websites have their own privacy policies. Future nonessential commercial tracking must wait for consent and updated disclosures.</p></section>',
  "/disclaimer/": '<section class="container content" id="terms"><h2>Terms and commercial disclosure</h2><p>Examples are educational estimates for comparing employment decisions. Do not use them to run payroll, establish statutory rights or decide benefit eligibility. WorthMyTime does not sell access to the calculators. No live advertisements or affiliate offers are enabled in this release. Any future sponsored resources will be labelled next to the links and will not affect calculation results.</p></section>'
};

const crosslinks = {
  "/tools/reduced-hours/": ["/reduced-hours-budget-floor/", "/full-time-or-part-time-after-childcare/", "/reduced-hours-losing-a-travel-pass/", "/pension-increase-take-home-calculator/", "/holiday-when-reducing-hours-midyear/"],
  "/dropping-one-day-a-week/": ["/five-days-to-three-childcare-and-pay/", "/reduced-hours-budget-floor/"],
  "/reduced-hours-take-home-impact/": ["/reduced-hours-same-office-days/", "/reducing-hours-and-a-postgraduate-loan/"],
  "/compare-two-job-offers/": ["/first-year-job-offer-break-even/", "/three-offers-two-stage-comparison/"],
  "/shift-allowance-vs-higher-base-salary/": ["/shift-allowance-per-night-vs-per-month/", "/shift-calendar-calculator/"],
  "/remote-hybrid-work/": ["/door-to-door-commute-comparison/", "/return-to-office-cash-impact/", "/hybrid-work-and-parking-contract/"],
  "/tools/true-hourly-rate/": ["/annual-time-committed-to-work/", "/split-shift-gap-true-hourly-pay/"],
  "/tools/overtime-worth/": ["/overtime-with-unpaid-travel/", "/overtime-crossing-a-student-loan-threshold/"]
};

function establishedPage(route) {
  let html = read(fileFor(route)).replace(/\r\n/g, "\n");
  const page = pageByUrl.get(route);
  if (page) {
    html = html.replace(/<h2>Worked example<\/h2>\s*<p>Imagine one option improves estimated take-home pay by [\s\S]*?<\/p>\s*/i, "");
    const support = "<!-- wmt:calculator:start -->";
    if (!html.includes(support)) {
      html = html.replace(/<section class="section calculator-section">[\s\S]*?<\/section>\s*/, "");
      html = html.replace(/\s*<script src="\/assets\/js\/(?:decision-calculators|calculator-utils|uk-tax-2026-27)\.js" defer><\/script>/g, "");
    }
    html = append(html, "calculator", calculator(page) + references(page) + placements(route, escape),
      html.includes('<article class="container content calculator-content">') ? '<article class="container content calculator-content">' : "</main>");
    html = append(html, "calculator-assets", calculatorScripts, "</body>");
    html = append(html, "calculator-head", stylesheet + "\n" + `<script type="application/ld+json" data-wmt-tool>${JSON.stringify({
      "@context": "https://schema.org", "@type": "WebApplication", name: page.title, url: base + route, applicationCategory: "FinanceApplication"
    })}</script>`, "</head>");
  }
  if (route === "/") {
    html = append(html, "site-schema", `<script type="application/ld+json">${JSON.stringify({
      "@context": "https://schema.org", "@graph": [
        { "@type": "Organization", "@id": base + "/#organization", name: "WorthMyTime", url: base + "/" },
        { "@type": "WebSite", "@id": base + "/#website", name: "WorthMyTime", url: base + "/", inLanguage: "en-GB",
          publisher: { "@id": base + "/#organization" } }
      ]
    })}</script>`, "</head>");
    const hubs = [...active].map(id => [groups[id].hub, groups[id].title]);
    html = append(html, "categories", hubs.length ? '<section class="section"><div class="container content"><h2>Explore employment decisions</h2>' + list(hubs) + "</div></section>" : "");
  }
  for (const [id, group] of Object.entries(groups)) if (group.hub === route) html = append(html, "category", active.has(id) ? categoryPanel(id) : "");
  const connected = (crosslinks[route] || []).filter(url => live.has(url)).map(url => [url, pageByUrl.get(url).title]);
  if (Object.hasOwn(crosslinks, route)) html = append(html, "decisions", connected.length ?
    '<section class="container content"><h2>Related calculations and examples</h2>' + list(connected) + "</section>" : "");
  if (trust[route]) html = append(html, "trust", trust[route]);
  return html;
}

function write(file, data) {
  const dest = path.join(out, file);
  if (fs.existsSync(dest) && fs.readFileSync(dest, "utf8").replace(/\r\n/g, "\n") === data) return;
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  fs.writeFileSync(dest, data);
}

function segment(segmentName, routes) {
  write("sitemaps/" + segmentName + ".xml", xml(`<urlset ${ns}>\n${routes.map(route => {
    const verifiedRevision = trust[route] || pageByUrl.get(route)?.existing;
    return `  <url><loc>${base + route}</loc>${verifiedRevision ? "<lastmod>2026-12-04</lastmod>" : ""}</url>`;
  }).join("\n")}\n</urlset>`));
}

for (const route of established) write(fileFor(route), establishedPage(route));
for (const page of enabled.filter(p => !p.existing)) {
  const group = groups[page.group], interactive = page.mode === "calculator";
  const crumbs = [["/", "Home"], [group.hub, group.title], [page.route, page.title]];
  write(fileFor(page.route), shell(page.route, page.title, page.lead, crumbs, (interactive ? calculator(page) : workedExample(page)) + references(page), interactive));
}
for (const id of active) {
  const g = groups[id];
  if (!establishedSet.has(g.hub)) write(fileFor(g.hub), shell(g.hub, g.title, g.lead, [["/", "Home"], [g.hub, g.title]], categoryPanel(id), false));
}
segment("established", established);
for (const id of active) segment(id, [
  ...(!establishedSet.has(groups[id].hub) ? [groups[id].hub] : []),
  ...enabled.filter(p => p.group === id && !p.existing).map(page => page.route)
]);
write("sitemap.xml", xml(`<sitemapindex ${ns}>\n${["established", ...active].map(id =>
  `  <sitemap><loc>${base}/sitemaps/${id}.xml</loc></sitemap>`).join("\n")}\n</sitemapindex>`));
write("robots.txt", "User-agent: *\nAllow: /\n\nSitemap: " + base + "/sitemap.xml\n");
write("404.html", '<!doctype html><html lang="en-GB"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="robots" content="noindex"><title>Page not found | WorthMyTime</title><link rel="stylesheet" href="/assets/css/styles.css"></head><body><main class="container content"><h1>Page not found</h1><p>This page is not available.</p><p><a href="/">Go to WorthMyTime</a></p></main></body></html>\n');
if (!opts["--write"]) {
  fs.cpSync(path.join(source, "assets"), path.join(out, "assets"), { recursive: true });
  for (const file of fs.readdirSync(source).filter(n => /^(?:CNAME|\.nojekyll|google[a-z0-9]+\.html|BingSiteAuth\.xml)$/.test(n))) {
    fs.copyFileSync(path.join(source, file), path.join(out, file));
  }
}
const catalogue = "route,canonical,cohort,category,segment\n" + [...live].map(route => {
  const page = pageByUrl.get(route);
  const id = page?.group || Object.keys(groups).find(g => groups[g].hub === route);
  const cohort = establishedSet.has(route) ? "established" : id;
  return [route, base + route, cohort, id || "established", cohort].join(",");
}).join("\n") + "\n";
if (opts["--write"]) write("docs/publication-inventory.csv", catalogue);
else fs.writeFileSync(out + ".inventory.csv", catalogue, { flag: "wx" });
console.log(JSON.stringify({ canonical: live.size, established: established.length,
  added: enabled.filter(p => !p.existing).length, newHubs: hubRoutes.length,
  upgraded: enabled.filter(p => p.existing).length, children: ["established", ...active] }, null, 2));
