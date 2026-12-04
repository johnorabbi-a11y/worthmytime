"use strict";
const assert = require("node:assert/strict");
const fs = require("node:fs");
const http = require("node:http");
const path = require("node:path");
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || "playwright");

const root = path.resolve(process.argv[2] || path.join(__dirname, ".."));
const types = { ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8", ".svg": "image/svg+xml", ".xml": "application/xml", ".txt": "text/plain" };
const server = http.createServer((req, res) => {
  try {
    const url = new URL(req.url, "http://localhost");
    const route = decodeURIComponent(url.pathname);
    const target = path.resolve(root, "." + route);
    if (target !== root && !target.startsWith(root + path.sep)) throw new Error("Path outside site");
    if (!route.endsWith("/") && fs.existsSync(target) && fs.statSync(target).isDirectory()) {
      res.writeHead(301, { Location: route + "/" }).end();
      return;
    }
    const file = route.endsWith("/") ? path.join(target, "index.html") : target;
    const data = fs.readFileSync(file);
    res.writeHead(200, { "Content-Type": types[path.extname(file)] || "application/octet-stream" }).end(data);
  } catch {
    res.writeHead(404, { "Content-Type": types[".html"] }).end(fs.readFileSync(path.join(root, "404.html")));
  }
});

async function run() {
  await new Promise((resolve, reject) => { server.once("error", reject); server.listen(0, "127.0.0.1", resolve); });
  const base = "http://127.0.0.1:" + server.address().port;
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined });
  try {
    const page = await browser.newPage();
    const errors = [];
    page.on("pageerror", error => errors.push(error.message));
    page.on("console", message => { if (message.type() === "error") errors.push(message.text()); });
    await page.addInitScript(() => {
      window.workLab = { lcp: null, cls: 0 };
      new PerformanceObserver(list => { window.workLab.lcp = list.getEntries().at(-1)?.startTime ?? null; })
        .observe({ type: "largest-contentful-paint", buffered: true });
      new PerformanceObserver(list => {
        window.workLab.cls += list.getEntries().filter(entry => !entry.hadRecentInput).reduce((sum, entry) => sum + entry.value, 0);
      }).observe({ type: "layout-shift", buffered: true });
    });
    async function open(route) {
      assert.equal((await page.goto(base + route)).status(), 200, route);
      assert.equal(await page.locator("h1").count(), 1, route);
    }
    const groups = [
      "/", "/buying-annual-leave-calculator/", "/tools/unpaid-leave-worth/", "/annual-leave-value/",
      "/tools/reduced-hours/", "/reduced-hours-budget-floor/", "/tools/commute-cost/", "/ev-commuting-cost-calculator/",
      "/tools/compare-jobs/", "/guaranteed-salary-vs-commission/", "/shift-calendar-calculator/", "/overtime-with-unpaid-travel/",
      "/tools/total-compensation/", "/pension-increase-take-home-calculator/",
      "/working-patterns-and-personal-time/", "/annual-time-committed-to-work/", "/working-after-childcare/",
      "/returning-to-work-after-maternity-leave/", "/tools/overtime-worth/", "/tools/pay-rise-worth/", "/tools/true-hourly-rate/"
    ];
    const labs = [];
    for (const width of [375, 768, 1280]) {
      await page.setViewportSize({ width, height: 900 });
      for (const route of groups) {
        await open(route);
        const wide = await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth ? [] :
          [...document.querySelectorAll("body *")].filter(node => node.getBoundingClientRect().right > innerWidth + 1)
            .slice(0, 12).map(node => node.tagName + "." + String(node.className).slice(0, 50)));
        assert.deepEqual(wide, [], route + " overflows at " + width);
        assert.equal(await page.locator("[data-work-commercial]").count(), 0);
        const bad = await page.evaluate(() => [...document.querySelectorAll("[data-work-model] input, [data-work-model] select")]
          .filter(control => !control.labels.length).map(control => control.name));
        assert.deepEqual(bad, [], route);
        await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
        labs.push(await page.evaluate(() => window.workLab));
      }
    }
    async function submit(expected) {
      await page.getByRole("button", { name: "Calculate", exact: true }).click();
      assert.match(await page.locator("[data-work-rows]").textContent(), expected);
      assert.equal(await page.locator("[data-work-error]").isVisible(), false);
    }
    await page.setViewportSize({ width: 375, height: 850 });
    await open("/buying-annual-leave-calculator/");
    await page.locator("[name=salary]").fill("40000");
    await page.locator("[name=days]").fill("2");
    await page.locator("[name=price]").fill("150");
    await submit(/Estimated take-home cost£216\.00/);
    await page.locator("[name=treatment]").selectOption("net");
    await submit(/Estimated take-home cost£300\.00/);
    await page.getByRole("button", { name: "Reset", exact: true }).click();
    await page.waitForFunction(() => document.querySelector("[name=days]").value === "5" &&
      document.querySelector("[data-work-rows]").textContent.includes("£498.4"));
    if (process.env.WMT_SCREENSHOT) await page.screenshot({ path: process.env.WMT_SCREENSHOT, fullPage: true });
    await open("/tools/commute-cost/");
    await submit(/Cash commute cost per year£1,518\.00/);
    await open("/tools/compare-jobs/");
    await page.locator("[name=Agross]").fill("40000");
    await page.locator("[name=Bgross]").fill("45000");
    await page.locator("[name=Bbonus]").fill("0");
    await page.locator("[name=Acost]").fill("100");
    await page.locator("[name=Bcost]").fill("250");
    await submit(/Spendable cash change from A to B per year£1,800\.00/);
    await open("/shift-calendar-calculator/");
    await page.locator("[name=year]").fill("2027");
    await page.locator("[name=month]").fill("2");
    await page.locator("[name=date]").fill("29");
    await page.getByRole("button", { name: "Calculate", exact: true }).click();
    assert.match(await page.locator("[data-work-error]").textContent(), /valid date/);
    await open("/working-after-childcare/?income=99999");
    assert.equal(await page.locator("[rel=canonical]").getAttribute("href"), "https://worthmytime.co.uk/working-after-childcare/");
    await submit(/Childcare cost per year£8,178\.00/);

    for (const route of ["/tools/reduced-hours/", "/tools/overtime-worth/", "/tools/pay-rise-worth/", "/tools/true-hourly-rate/"]) {
      await open(route);
      assert.equal(await page.locator("main form").first().evaluate(form => form.checkValidity()), true, route + " example fields");
      await page.locator("main form [type=submit]").first().click();
      await page.locator("[data-results-panel]").first().waitFor({ state: "visible", timeout: 5000 });
    }
    const missing = await page.request.get(base + "/not-published/");
    assert.equal(missing.status(), 404);
    assert.match(await missing.text(), /content="noindex"/);
    const redirect = await page.request.get(base + "/tools/commute-cost", { maxRedirects: 0 });
    assert.equal(redirect.status(), 301);
    assert.equal(redirect.headers().location, "/tools/commute-cost/");
    const staticPage = await browser.newPage({ javaScriptEnabled: false });
    await staticPage.goto(base + "/buying-annual-leave-calculator/");
    assert.equal(await staticPage.getByRole("button", { name: "Calculate", exact: true }).isDisabled(), true);
    assert.match(await staticPage.locator("[data-work-rows]").textContent(), /Estimated take-home cost/);
    await staticPage.close();
    assert.deepEqual(errors, []);
    const lcp = labs.filter(entry => entry.lcp !== null);
    console.log(JSON.stringify({ sampleRoutes: groups.length, widths: [375, 768, 1280], errors,
      maxLocalLcpMs: Math.max(0, ...lcp.map(entry => entry.lcp)), lcpObservations: lcp.length,
      maxObservedCls: Math.max(0, ...labs.map(entry => entry.cls)) }, null, 2));
  } finally { await browser.close(); }
}

run().catch(error => { console.error(error); process.exitCode = 1; }).finally(() => server.close());
