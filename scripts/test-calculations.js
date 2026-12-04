"use strict";
const assert = require("node:assert/strict");
const tax = require("../assets/js/uk-tax-2026-27");
const work = require("../assets/js/work-value");
const { pages } = require("./catalogue");
const { placements } = require("./commercial");
const { performance, compare, indexing, parseCsv } = require("./analyze-gsc-export");
const calc = (model, values, label) => {
  const row = work.evaluate(model, values).find(([key]) => key === label);
  assert.ok(row, "Unknown result: " + label);
  return row[1];
};
const close = (actual, expected) => assert.ok(Math.abs(actual - expected) < 0.011, `Expected ${expected}; got ${actual}`);

// Expected annual amounts come from the published bands and arithmetic, not a second engine run.
close(work.net(0, {}), 0);
close(work.net(12570, {}), 12570);
close(work.net(50270, {}), 39714);
close(tax.calculateNationalInsurance(50370), 3018);
close(tax.calculatePersonalAllowance(110000), 7570);
close(tax.calculatePersonalAllowance(125140), 0);
close(tax.calculateIncomeTax(125140).total, 42516);
close(work.net(50000, { region: "scotland" }), 38023.55);
close(work.net(60000, { method: "net-pay", pension: 5 }), 43557.4);
close(work.net(60000, { method: "salary-sacrifice", pension: 5 }), 43617.4);
close(work.net(40000, { method: "relief-at-source", pension: 5 }), 30719.6);
close(work.pay(30000, { loan: "plan2", pg: "yes" }).studentLoan, 595.35);
close(work.pay(30000, { loan: "plan5" }).studentLoan, 450);
close(work.grossNeeded(33000, {}), 40945);
assert.equal(work.grossNeeded(0, {}), 0);
assert.equal(work.grossNeeded(9999999, {}), null);

close(calc("leave", { salary: 40000, days: 2, price: 150 }, "Estimated take-home cost"), 216);
close(calc("leave", { salary: 40000, days: 2, price: 150, treatment: "net", months: 3 }, "Average cost per deduction month"), 100);
assert.throws(() => work.evaluate("leave", { salary: 0, price: 1 }), RangeError);
assert.equal(calc("entitlement", { days: 6, hours: 42 }, "Minimum full-year holiday"), 28);
close(calc("entitlement", { days: 4, hours: 37.5 }, "Minimum in hours"), 210);
close(calc("accrual", { worked: 68 }, "Holiday accrued after rounding"), 8);
close(calc("accrual", { worked: 4 }, "Holiday accrued after rounding"), 0);
close(calc("rolledLeave", { pay: 100 }, "Estimated separate holiday-pay line"), 12.07);
close(calc("leavePay", { salary: 40000, units: 5, rate: 140 }, "Estimated take-home addition"), 504);
close(calc("leaveOffers", { salary: 40000, days: 5, purchase: 150, unpaid: 180 }, "Take-home saving from buying rather than unpaid leave"), 108);
close(calc("calendar", { year: 2028, on: 4, off: 4 }, "Shifts starting within the calendar year"), 184);
close(calc("calendar", { year: 2028, on: 1, off: 6 }, "Weekends with at least one shift start"), 53);
close(calc("calendar", { year: 2028, on: 4, off: 4, nights: 2 }, "Night shift starts"), 92);
assert.throws(() => work.evaluate("calendar", { year: 2027, month: 2, date: 29 }), RangeError);
assert.throws(() => work.evaluate("calendar", { on: 0 }), RangeError);
close(calc("drive", { miles: 100, mpg: 50, fuel: 1.5, wear: 0.1, trips: 2, weeks: 10, parking: 2 }, "Total cash cost per year"), 512.7654);
close(calc("ev", { miles: 40, efficiency: 4, trips: 2, weeks: 10, losses: 20, homeShare: 100 }, "Annual charging cost"), 60);
close(calc("pass", { fare: 12, extra: 2, pass: 100 }, "Return trips to at least break even"), 10);
assert.equal(calc("pass", { fare: 2, extra: 2 }, "Return trips to at least break even"), null);
const offer = { Agross: 40000, Bgross: 45000, Bbonus: 0, Acost: 100, Bcost: 250 };
close(calc("offers", offer, "Spendable cash change from A to B per year"), 1800);
close(calc("offers", offer, "B cash break-even gross"), 42500);
close(calc("bonus", { salary: 35000, bonus: 3000, raise: 1500 }, "Months of raise needed to match the bonus"), 24);
close(calc("match", { pay: 30000, employee: 6, match: 4, ratio: 0.5 }, "Employer matching only"), 600);
close(calc("patterns", { newDays: 4.5, weeks: 46 }, "Workdays avoided"), 23);
close(calc("reduced", { salary: 40000, current: 40, proposed: 32, weeks: 46, trips: 1, journey: 10, care: 1000 }, "Spendable income change per year"), -4300);
close(calc("childcare", { salary: 30000, sessions: 3, chargedWeeks: 40, session: 40, fixed: 120, work: 1800 },
  "Employment cash after childcare and work costs per year"), 18399.60);
close(calc("family", { salary: 30000, proposed: 30000, careA: 500, careB: 500, costsA: 100, costsB: 100,
  second: 1000, otherOption: "different", next: 900 }, "Household cash change from A to B per year"), -1200);
assert.equal(calc("timeChoice", { days: 0 }, "Cash foregone per day"), null);
assert.throws(() => work.evaluate("annualised", { busyWeeks: 40, quietWeeks: 40 }), RangeError);
assert.throws(() => work.evaluate("ev", { efficiency: 0 }), RangeError);
assert.throws(() => work.evaluate("drive", { mpg: Infinity }), RangeError);
assert.throws(() => work.evaluate("childcare", { region: "unknown" }), RangeError);
assert.throws(() => work.evaluate("offers", { Bbonus: -1 }), RangeError);
assert.throws(() => work.evaluate("reduced", { proposed: 90 }), RangeError);
for (const page of pages) {
  assert.ok(work.evaluate(page.model, page.values).length > 1);
  if (page.alternative) {
    const a = work.evaluate(page.model, page.values), b = work.evaluate(page.model, { ...page.values, ...page.alternative });
    assert.notDeepEqual(a, b, "Alternative must make a difference: " + page.route);
  }
}

assert.equal(placements("/tools/compare-jobs/", s => s), "");
const commercialExample = placements("/test/", s => s, { ads: true, adRoutes: ["/test/"], affiliates: true, engagement: false,
  offers: [{ route: "/test/", href: "https://example.test/", label: "Fixture" }] });
assert.match(commercialExample, /rel="sponsored noopener"/);
assert.match(commercialExample, /hidden data-work-ad/);
assert.equal(placements("/anything/", s => s, { ads: true, adRoutes: ["/test/"] }), "");
assert.throws(() => placements("/test/", s => s, { affiliates: true, offers: [{ route: "/test/", href: "javascript:alert(1)" }] }), /HTTPS/);
assert.deepEqual(parseCsv('\ufeffA,B\n"one, two",12\n'), [{ A: "one, two", B: "12" }]);
const canonical = "https://worthmytime.co.uk/about/";
const catalogue = new Map([[canonical, { cohort: "established", category: "trust" }]]);
const charts = (days, offset) => Array.from({ length: days }, (_, i) => ({
  Date: new Date(Date.UTC(2026, 7, 1 + i + offset)).toISOString().slice(0, 10), Clicks: "3", Impressions: "90", Position: "8"
}));
for (const days of [7, 28]) {
  const run = (offset, clicks) => performance(new Map([["chart.csv", charts(days, offset)], ["pages.csv",
    [{ "Top pages": canonical, Clicks: clicks, Impressions: "800", Position: "5.8" }]], ["devices.csv",
    [{ Device: "Mobile", Clicks: clicks, Impressions: "800", Position: "5.8" }]]]), catalogue);
  const current = run(days, "3"), previous = run(0, "5");
  assert.equal(current.devices[0].device, "Mobile");
  assert.equal(compare(current, previous, days).establishedPagesLosingClicks[0].clickChange, -2);
}
const indexed = indexing(new Map([["chart.csv", [{ Date: "2026-12-01", Indexed: "30", "Not indexed": "8" }]],
  ["critical issues.csv", [{ Reason: "Crawled – currently not indexed", Pages: "2" }]]]), catalogue);
assert.equal(indexed.snapshot.indexed, 30);
assert.equal(indexed.exclusions.crawled, 2);
console.log("Financial, calendar, scenario, commercial and Search Console fixtures passed.");
