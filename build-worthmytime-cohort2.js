const fs = require("fs");
const path = require("path");

const ROOT = __dirname;
const BASE = "https://worthmytime.co.uk";
const DOCS = path.join(ROOT, "docs");

if (fs.readFileSync(path.join(ROOT, "sitemap.xml"), "utf8").includes("<sitemapindex")) {
  throw new Error("This archived cohort script does not support the current inventory. Use node scripts/build.js --write.");
}

const existingUrls = new Set(readSitemap());
const existingPaths = new Set([...existingUrls].map((u) => new URL(u).pathname));

const clusters = {
  annualLeave: {
    hub: "/annual-leave-value/",
    eyebrow: "Annual leave value",
    description: "Annual leave decisions are not just about days off. The useful question is how the time, gross salary effect, take-home effect and employer policy fit together.",
    links: [
      ["/annual-leave-value/", "Annual leave value hub"],
      ["/buying-annual-leave-calculator/", "Buying annual leave calculator"],
      ["/tools/annual-leave-value/", "Annual leave value calculator"],
      ["/value-of-extra-holiday-days/", "Value of extra holiday days"],
      ["/extra-annual-leave-vs-higher-salary/", "Extra annual leave vs higher salary"]
    ]
  },
  shift: {
    hub: "/shift-work-value/",
    eyebrow: "Shift work value",
    description: "Shift pay only makes sense when it is compared with the hours, pattern, regularity, pension treatment and personal disruption involved.",
    links: [
      ["/shift-work-value/", "Shift work value hub"],
      ["/tools/shift-allowance/", "Shift allowance calculator"],
      ["/tools/extra-shift/", "Extra shift calculator"],
      ["/night-shift-premium-worth-it/", "Night shift premium"],
      ["/weekend-shift-premium/", "Weekend shift premium"]
    ]
  },
  pension: {
    hub: "/total-compensation-value/",
    eyebrow: "Total reward",
    description: "Employer pension and benefit value can change the real value of a job without changing the salary headline.",
    links: [
      ["/total-compensation-value/", "Total compensation value"],
      ["/tools/total-compensation/", "Total compensation calculator"],
      ["/employer-pension-contribution-value/", "Employer pension contribution value"],
      ["/better-pension-vs-higher-salary/", "Better pension vs higher salary"],
      ["/salary-sacrifice-impact-on-work-value/", "Salary sacrifice impact"]
    ]
  },
  commute: {
    hub: "/commuting/",
    eyebrow: "Commute value",
    description: "Commuting affects a job through direct cost, unpaid time, reliability and the working pattern required to earn the salary.",
    links: [
      ["/commuting/", "Commuting and work value"],
      ["/tools/commute-cost/", "Commute cost calculator"],
      ["/tools/commute-vs-salary/", "Commute vs salary calculator"],
      ["/annual-commute-cost/", "Annual commute cost"],
      ["/commute-time-cost/", "Commute time cost"]
    ]
  },
  remote: {
    hub: "/remote-hybrid-work/",
    eyebrow: "Remote and hybrid work",
    description: "Remote and hybrid work can change both spendable income and committed time, so the useful comparison is wider than travel cost alone.",
    links: [
      ["/remote-hybrid-work/", "Remote and hybrid work hub"],
      ["/tools/working-from-home-savings/", "Working from home savings"],
      ["/tools/hybrid-working/", "Hybrid working calculator"],
      ["/tools/remote-vs-office/", "Remote vs office calculator"],
      ["/working-from-home-vs-commuting/", "Working from home vs commuting"]
    ]
  },
  reduced: {
    hub: "/reduced-hours-and-four-day-week/",
    eyebrow: "Reduced hours",
    description: "Reduced-hours decisions work best when salary, take-home pay, pension, hours saved and workload expectations are kept separate.",
    links: [
      ["/reduced-hours-and-four-day-week/", "Reduced hours hub"],
      ["/tools/reduced-hours/", "Reduced hours calculator"],
      ["/tools/four-day-week/", "Four-day week calculator"],
      ["/dropping-one-day-a-week/", "Dropping one day a week"],
      ["/going-from-five-days-to-four/", "Going from five days to four"]
    ]
  },
  job: {
    hub: "/job-change-decisions/",
    eyebrow: "Job comparison",
    description: "A stronger job offer should be tested against take-home pay, commute, hours, pension, benefits, annual leave and the extra demands of the role.",
    links: [
      ["/job-change-decisions/", "Job change decisions"],
      ["/tools/compare-jobs/", "Compare jobs calculator"],
      ["/tools/job-change-break-even/", "Job change break-even"],
      ["/compare-two-job-offers/", "Compare two job offers"],
      ["/salary-required-to-change-jobs/", "Salary required to change jobs"]
    ]
  },
  extraWork: {
    hub: "/tools/overtime-worth/",
    eyebrow: "Extra work value",
    description: "Extra hours, overtime and responsibility should be judged by the retained pay, added time, work costs and ongoing expectations they create.",
    links: [
      ["/tools/overtime-worth/", "Overtime worth calculator"],
      ["/tools/pay-rise-worth/", "Pay rise worth calculator"],
      ["/tools/extra-shift/", "Extra shift calculator"],
      ["/tools/bonus-vs-salary/", "Bonus vs salary increase"],
      ["/promotion-vs-current-job/", "Promotion vs current job"]
    ]
  }
};

const pages = [
  tool("tools/unpaid-leave-worth", "Unpaid Leave Worth Calculator", "Estimate the take-home cost of unpaid leave and compare it with the time gained.", "annualLeave", "annual-leave"),
  tool("tools/night-shift-pay", "Night Shift Pay Calculator", "Estimate the yearly and hourly value of a night shift premium against the extra time and pattern change.", "shift", "shift"),
  tool("tools/weekend-premium", "Weekend Premium Calculator", "Compare weekend premium pay with the hours, travel and working-pattern trade-off.", "shift", "shift"),
  tool("tools/commute-time-cost", "Commute Time Cost Calculator", "Put a salary value on commuting time and combine it with direct travel costs.", "commute", "commute"),
  tool("tools/wfh-salary-tradeoff", "WFH Salary Trade-Off Calculator", "Estimate whether a lower remote salary may be offset by travel savings and time gained.", "remote", "remote"),
  tool("tools/pension-match-value", "Pension Match Value Calculator", "Estimate the employment value of an employer pension match or contribution.", "pension", "pension"),
  tool("tools/on-call-allowance", "On-Call Allowance Calculator", "Estimate whether an on-call allowance is worthwhile once standby time and disruption are counted.", "extraWork", "extra-work"),
  tool("tools/bonus-vs-salary", "Bonus vs Salary Calculator", "Compare a bonus with salary when reliability, tax estimate and monthly planning value differ.", "extraWork", "extra-work"),

  guide("buying-vs-unpaid-leave", "Buying Annual Leave vs Taking Unpaid Leave", "Compare buying annual leave with taking unpaid leave by looking at take-home pay, days gained and employer rules.", "annualLeave"),
  guide("value-of-one-day-annual-leave", "Value of One Day Annual Leave", "Estimate what one extra day of annual leave is worth in salary, take-home pay and personal time.", "annualLeave"),
  guide("annual-leave-purchase-salary-impact", "Annual Leave Purchase Salary Impact", "Understand how buying annual leave can reduce gross salary and why the monthly effect may be smaller than the headline cost.", "annualLeave"),
  guide("annual-leave-purchase-take-home-impact", "Annual Leave Purchase Take-Home Impact", "Work through the take-home pay impact of buying annual leave and the assumptions that change the result.", "annualLeave"),
  guide("annual-leave-allowance-comparison", "Annual Leave Allowance Comparison", "Compare job offers with different annual leave allowances without reducing the decision to salary alone.", "annualLeave"),
  guide("bank-holidays-and-annual-leave-value", "Bank Holidays and Annual Leave Value", "Understand how bank holidays and contractual leave interact when comparing the real time value of UK jobs.", "annualLeave"),
  guide("compressed-hours-vs-extra-annual-leave", "Compressed Hours vs Extra Annual Leave", "Compare compressed hours with extra annual leave when both options change time away from work differently.", "annualLeave"),

  guide("shift-allowance-vs-higher-base-salary", "Shift Allowance vs Higher Base Salary", "Compare a shift allowance with a higher base salary by separating regular pay, premium pay and working-pattern cost.", "shift"),
  guide("permanent-nights-vs-days", "Permanent Nights vs Days", "Decide whether permanent nights are worth it compared with day shifts by weighing premium pay against the pattern change.", "shift"),
  guide("unsocial-hours-premium", "Unsocial-Hours Premium", "Understand what an unsocial-hours premium is worth after considering frequency, reliability and time cost.", "shift"),
  guide("shift-premium-percentage", "Shift Premium Percentage", "Convert a shift premium percentage into annual, monthly and hourly value for a clearer work decision.", "shift"),
  guide("shift-pattern-annual-hours", "Shift Pattern Annual Hours", "Estimate annual hours for a shift pattern so pay can be compared with ordinary weekly work.", "shift"),
  guide("four-on-four-off-shift-pattern", "4 On 4 Off Shift Pattern Value", "Compare a 4-on-4-off shift pattern with a standard pattern using annual hours, leave and premium pay.", "shift"),
  guide("twelve-hour-shifts-vs-eight-hour-shifts", "12-Hour Shifts vs 8-Hour Shifts", "Compare longer shifts with shorter shifts by looking at annual hours, commute days and recovery time.", "shift"),
  guide("shift-allowance-pension-impact", "Shift Allowance Pension Impact", "Check whether a shift allowance changes pensionable pay and why that can affect total reward.", "shift"),

  guide("pension-match-value", "Pension Match Value", "Estimate the value of a pension match as part of total compensation rather than treating salary alone as the job value.", "pension"),
  guide("total-employer-pension-value", "Total Employer Pension Value", "Understand how employer pension contributions can change the yearly and hourly value of a job.", "pension"),
  guide("pension-contribution-increase-impact", "Pension Contribution Increase Impact", "Compare a higher employee pension contribution with the take-home pay it gives up today.", "pension"),
  guide("salary-sacrifice-pension-value", "Salary Sacrifice Pension Value", "Understand the work-value impact of salary sacrifice pension contributions without treating it as pension advice.", "pension"),
  guide("employer-contribution-comparison", "Employer Contribution Comparison", "Compare two jobs with different employer pension contributions, salary and benefit structures.", "pension"),
  guide("salary-plus-pension-comparison", "Salary Plus Pension Comparison", "Compare job offers by combining salary and employer pension value before looking at time and costs.", "pension"),
  guide("benefits-package-value", "Benefits Package Value", "Estimate which parts of a benefits package have real employment value and which are less useful for the decision.", "pension"),

  guide("commute-cost-per-working-day", "Commute Cost Per Working Day", "Calculate commute cost per working day and use it to compare jobs with different travel patterns.", "commute"),
  guide("salary-required-for-longer-commute", "Salary Required for a Longer Commute", "Estimate how much extra salary may be needed before a longer commute becomes worthwhile.", "commute"),
  guide("train-commute-vs-driving", "Train Commute vs Driving", "Compare train commuting with driving by looking at cost, time, reliability and flexibility.", "commute"),
  guide("parking-cost-impact", "Parking Cost Impact on Take-Home Pay", "Understand how regular parking costs reduce the real value of a salary or job offer.", "commute"),
  guide("hybrid-commute-savings", "Hybrid Commute Savings", "Estimate how much hybrid working saves when fewer office days reduce travel costs and commuting time.", "commute"),
  guide("commute-break-even-calculator", "Commute Break-Even Calculator", "Work out when a higher salary offsets added commute cost and unpaid travel time.", "commute"),
  guide("relocation-vs-commuting", "Relocation vs Commuting", "Compare moving closer to work with continuing a commute by separating money, time and uncertainty.", "commute"),
  guide("commute-percentage-of-take-home-pay", "Commute as a Percentage of Take-Home Pay", "See how much of take-home pay is absorbed by commuting before judging a salary increase.", "commute"),

  guide("value-of-one-extra-wfh-day", "Value of One Extra WFH Day", "Estimate the value of one extra working-from-home day through commute savings and time gained.", "remote"),
  guide("two-vs-three-office-days", "2 vs 3 Office Days", "Compare two and three office days by looking at weekly commute cost, annual travel time and work pattern.", "remote"),
  guide("remote-working-time-savings", "Remote Working Time Savings", "Estimate how much time remote working saves over a year and how it changes true hourly value.", "remote"),
  guide("home-working-energy-cost-adjustment", "Home-Working Energy Cost Adjustment", "Account for home energy and workspace costs when comparing remote and office work.", "remote"),

  guide("reduced-hours-take-home-impact", "Reduced Hours Take-Home Impact", "Estimate how reducing hours may affect take-home pay, pension value and hourly work value.", "reduced"),
  guide("five-days-vs-four-days", "5 Days vs 4 Days", "Compare five-day and four-day work patterns using pay, hours, time gained and affordability.", "reduced"),
  guide("forty-hours-vs-thirty-two-hours", "40 Hours vs 32 Hours", "Compare 40 hours with 32 hours by looking at salary, take-home pay and hourly value.", "reduced"),
  guide("value-of-an-extra-day-off", "Value of an Extra Day Off", "Estimate what an extra day off is worth when it comes from reduced hours, annual leave or compressed work.", "reduced"),
  guide("salary-required-to-compensate-for-five-day-working", "Salary Required to Compensate for Five-Day Working", "Estimate how much more salary may be needed to make a five-day job worthwhile against a shorter week.", "reduced"),
  guide("pension-impact-of-reduced-hours", "Pension Impact of Reduced Hours", "Understand how reduced hours may affect employer pension value and total compensation.", "reduced"),

  guide("salary-difference-after-commute", "Salary Difference After Commute", "Compare two salaries after commute costs and travel time so the headline increase is not misleading.", "job"),
  guide("job-benefits-comparison", "Job Benefits Comparison", "Compare job benefits by practical value rather than counting every perk as equal.", "job"),
  guide("pension-adjusted-salary-comparison", "Pension-Adjusted Salary Comparison", "Compare salaries after adding employer pension contributions and considering take-home pay.", "job"),
  guide("total-compensation-comparison", "Total Compensation Comparison", "Compare jobs by combining salary, pension, bonus, benefits, hours and commuting cost.", "job"),
  guide("annual-leave-adjusted-job-comparison", "Annual Leave Adjusted Job Comparison", "Compare jobs with different holiday allowances by translating annual leave into salary and time value.", "job"),
  guide("hours-adjusted-salary-comparison", "Hours-Adjusted Salary Comparison", "Compare salaries after adjusting for contracted hours and realistic unpaid time.", "job"),
  guide("shift-job-vs-day-job", "Shift Job vs Day Job", "Compare a shift job with a day job by testing premium pay against working pattern and hours.", "job"),

  guide("overtime-break-even", "Overtime Break-Even", "Estimate when overtime stops being worthwhile because the retained pay is too small for the extra time.", "extraWork"),
  guide("saturday-overtime-value", "Saturday Overtime Value", "Compare Saturday overtime with normal pay, personal time and any extra travel cost.", "extraWork"),
  guide("sunday-overtime-value", "Sunday Overtime Value", "Estimate whether Sunday overtime is worth it after considering premium pay and time cost.", "extraWork"),
  guide("overtime-vs-time-off", "Overtime vs Time Off", "Compare taking overtime with keeping time off when the decision is about more than pay.", "extraWork"),
  guide("pay-rise-real-hourly-value", "Pay Rise Real Hourly Value", "Translate a pay rise into an hourly view after added responsibility, extra hours or commute changes.", "extraWork"),
  guide("management-responsibility-vs-pay-rise", "Management Responsibility vs Pay Rise", "Judge whether a management pay rise is worth the added responsibility and time pressure.", "extraWork"),
  guide("extra-hours-vs-higher-hourly-rate", "Extra Hours vs Higher Hourly Rate", "Compare earning more through extra hours with earning more through a higher hourly rate.", "extraWork"),
  guide("on-call-allowance-value", "On-Call Allowance Value", "Estimate whether on-call pay fairly compensates for standby time and disruption.", "extraWork")
];

const rejected = [
  ["buying-5-days-annual-leave", "Rejected", "Quantity-only variant; calculator input handles day count."],
  ["three-office-days-vs-four-office-days", "Rejected", "Quantity-only hybrid pattern; covered by two-vs-three-office-days and hybrid tool inputs."],
  ["commute-10-miles-vs-20-miles", "Rejected", "Distance-only variant; commute calculators cover this."],
  ["pension-growth-calculator", "Rejected", "Drifts into investment planning rather than employment value."],
  ["best-jobs-for-work-life-balance", "Rejected", "Too generic and career-advice led for WorthMyTime."],
  ["salary-after-tax-by-amount", "Rejected", "Belongs to SalaryDecoded portfolio boundary."],
  ["car-finance-and-commuting", "Rejected", "Too close to credit/finance content outside WorthMyTime scope."],
  ["remote-work-tax-relief", "Rejected", "Narrow tax claim risk; better handled in tax-focused sites."]
];

function tool(slug, title, description, cluster, kind) {
  return { slug, title, description, cluster, type: "tool", kind };
}

function guide(slug, title, description, cluster) {
  return { slug, title, description, cluster, type: "guide" };
}

function readSitemap() {
  const sitemap = fs.readFileSync(path.join(ROOT, "sitemap.xml"), "utf8");
  return [...sitemap.matchAll(/<loc>(.*?)<\/loc>/g)].map((m) => m[1]);
}

function esc(s) {
  return String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
}

function titleCaseFromPath(slug) {
  return slug.split("/").pop().split("-").map((w) => w === "wfh" ? "WFH" : w === "vs" ? "vs" : w.charAt(0).toUpperCase() + w.slice(1)).join(" ");
}

function pageUrl(page) {
  return `/${page.slug}/`;
}

function canonical(page) {
  return `${BASE}${pageUrl(page)}`;
}

function header() {
  return `<header class="site-header">
    <div class="container header-inner">
      <a class="brand" href="/" aria-label="WorthMyTime home"><span class="brand-mark" aria-hidden="true">W</span><span>WorthMyTime</span></a>
      <button class="nav-toggle" type="button" aria-expanded="false" aria-controls="site-nav"><span class="nav-toggle-line"></span><span class="sr-only">Menu</span></button>
      <nav class="site-nav" id="site-nav" aria-label="Primary navigation">
        <a href="/tools/true-hourly-rate/">True hourly rate</a>
        <a href="/tools/compare-jobs/">Compare jobs</a>
        <a href="/commuting/">Commuting</a>
        <a href="/job-change-decisions/">Job decisions</a>
        <a href="/methodology/">Methodology</a>
        <a href="/about/">About</a>
      </nav>
    </div>
  </header>`;
}

function footer() {
  return `<footer class="site-footer">
    <div class="container footer-grid">
      <div><a class="brand footer-brand" href="/"><span class="brand-mark" aria-hidden="true">W</span><span>WorthMyTime</span></a><p>Know what your work is really worth.</p></div>
      <nav aria-label="Footer navigation"><h2>Site</h2><a href="/about/">About</a><a href="/methodology/">Methodology</a><a href="/editorial-standards/">Editorial Standards</a></nav>
      <nav aria-label="Legal navigation"><h2>Legal</h2><a href="/privacy/">Privacy</a><a href="/disclaimer/">Disclaimer</a></nav>
      <nav aria-label="Related tools"><h2>Related tools</h2><a href="https://salarydecoded.com/">SalaryDecoded</a><a href="https://creditroadmap.co.uk/">CreditRoadmap</a></nav>
    </div>
    <div class="container footer-bottom"><span>&copy; <span data-current-year>2026</span> WorthMyTime.</span><span>Information only. Not financial advice.</span></div>
  </footer>`;
}

function breadcrumb(page, cluster) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    "itemListElement": [
      { "@type": "ListItem", "position": 1, "name": "Home", "item": BASE + "/" },
      { "@type": "ListItem", "position": 2, "name": cluster.eyebrow, "item": BASE + cluster.hub },
      { "@type": "ListItem", "position": 3, "name": page.title, "item": canonical(page) }
    ]
  };
}

function faq(page) {
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    "mainEntity": [
      { "@type": "Question", "name": `What does ${page.title.toLowerCase()} help with?`, "acceptedAnswer": { "@type": "Answer", "text": `It helps you compare pay, time, costs and employment value so ${page.title.toLowerCase()} can be treated as a practical work decision, not just a salary headline.` } },
      { "@type": "Question", "name": "Is this financial advice?", "acceptedAnswer": { "@type": "Answer", "text": "No. WorthMyTime provides general educational calculators and explanations. It does not give personalised financial, tax, pension, investment, debt, legal or employment advice." } },
      { "@type": "Question", "name": "Why can the answer differ from my payslip or contract?", "acceptedAnswer": { "@type": "Answer", "text": "Employer policy, pension method, tax code, student loan plan, unpaid time, commute pattern and benefit rules can all change the real result." } }
    ]
  };
}

function relatedCards(page, cluster) {
  const own = pageUrl(page);
  const links = [...cluster.links, ["/tools/true-hourly-rate/", "True hourly rate calculator"], ["/tools/compare-jobs/", "Compare jobs"], ["/methodology/", "Methodology"]];
  return links.filter(([href]) => href !== own).slice(0, 8).map(([href, label]) => `<a class="tool-card" href="${href}"><span class="card-kicker">Related</span><h3>${esc(label)}</h3><p>Use this route to keep salary, time, deductions and working costs in the same decision.</p></a>`).join("\n");
}

function tables(page, cluster) {
  return `<h2>What to compare</h2>
      <table class="comparison-table"><thead><tr><th>Factor</th><th>Why it matters</th><th>Practical check</th></tr></thead><tbody>
        <tr><td>Take-home pay</td><td>The gross change can feel different after tax, pension and student-loan deductions.</td><td>Compare monthly take-home, not only annual salary.</td></tr>
        <tr><td>Committed time</td><td>Commute, standby, extra hours or schedule disruption can reduce the real hourly value.</td><td>Convert repeated time into annual hours.</td></tr>
        <tr><td>Employer policy</td><td>Holiday, pensionable pay, bonus reliability and allowance rules can change the answer.</td><td>Check the contract or policy before relying on a headline figure.</td></tr>
      </tbody></table>
      <h2>Decision signals</h2>
      <table class="comparison-table"><thead><tr><th>Signal</th><th>Usually positive</th><th>Needs caution</th></tr></thead><tbody>
        <tr><td>Monthly budget</td><td>The change improves monthly headroom after direct work costs.</td><td>The change looks strong annually but weak monthly.</td></tr>
        <tr><td>Time value</td><td>The option gives meaningful time back or pays clearly for extra time.</td><td>The extra pay depends on unpaid or unreliable hours.</td></tr>
        <tr><td>Total reward</td><td>Pension, leave or benefits are useful and likely to be used.</td><td>Perks are counted at full value even if they do not help you.</td></tr>
      </tbody></table>`;
}

function calculator(page) {
  return `<section class="section calculator-section">
      <div class="container calculator-layout">
        <form class="calculator-form" data-decision-tool="${esc(page.kind)}">
          <div class="form-intro"><h2>Enter your assumptions</h2><p>Use realistic figures. Leave fields as zero if they do not apply.</p></div>
          <div class="validation-box" data-validation hidden></div>
          <fieldset><legend>Pay and pattern</legend><div class="form-grid">
            <label><span>Current annual salary</span><input name="salaryA" type="number" min="0" step="100" value="35000" inputmode="decimal"></label>
            <label><span>Alternative annual salary</span><input name="salaryB" type="number" min="0" step="100" value="40000" inputmode="decimal"></label>
            <label><span>Hours per week</span><input name="hours" type="number" min="1" max="120" step="0.5" value="37.5" inputmode="decimal"></label>
            <label><span>Weeks worked per year</span><input name="weeks" type="number" min="1" max="52" step="0.1" value="46.4" inputmode="decimal"></label>
          </div></fieldset>
          <fieldset><legend>Time and costs</legend><div class="form-grid">
            <label><span>Work cost per relevant day</span><input name="dailyCost" type="number" min="0" step="1" value="12" inputmode="decimal"></label>
            <label><span>Relevant days per week</span><input name="days" type="number" min="0" max="7" step="0.5" value="3" inputmode="decimal"></label>
            <label><span>Extra or saved time per day (minutes)</span><input name="minutes" type="number" min="0" max="300" step="5" value="60" inputmode="decimal"></label>
            <label><span>Employer pension or benefit value (%)</span><input name="benefitPercent" type="number" min="0" max="80" step="0.1" value="3" inputmode="decimal"></label>
          </div></fieldset>
          <fieldset><legend>Deductions</legend><div class="form-grid">
            <label><span>Employee pension contribution (%)</span><input name="employeePensionPercent" type="number" min="0" max="80" step="0.1" value="5" inputmode="decimal"></label>
            <label><span>Pension method</span><select name="pensionMethod"><option value="relief-at-source">Relief at source</option><option value="salary-sacrifice">Salary sacrifice</option><option value="none">No employee pension</option></select></label>
            <label><span>Student loan plan</span><select name="undergraduateLoanPlan"><option value="none">None</option><option value="plan1">Plan 1</option><option value="plan2">Plan 2</option><option value="plan4">Plan 4</option><option value="plan5">Plan 5</option></select></label>
            <label class="checkbox-label"><input name="hasPostgraduateLoan" type="checkbox"><span>Also repay a Postgraduate Loan</span></label>
          </div></fieldset>
          <div class="form-actions"><button class="button primary" type="submit">Calculate</button><button class="button secondary" type="reset">Reset</button></div>
          <p class="privacy-note">This static calculator runs in your browser. It does not send your inputs to WorthMyTime.</p>
        </form>
        <aside class="results-panel" data-decision-result aria-live="polite">
          <div class="results-heading"><p class="eyebrow">Estimated result</p><h2 data-result-title>Enter your details</h2><p data-result-summary>Use the calculator to compare money, time and working costs.</p></div>
          <div class="result-card featured"><span>Main annual value</span><strong data-result="main">-</strong><p data-result-main-note>The central work-value result.</p></div>
          <div class="result-card"><span>Monthly value</span><strong data-result="monthly">-</strong><p>Useful for budget decisions.</p></div>
          <div class="result-card"><span>Time effect</span><strong data-result="time">-</strong><p>Estimated annual hours gained, lost or committed.</p></div>
          <div class="result-card"><span>Hourly view</span><strong data-result="hourly">-</strong><p>Value divided by relevant hours where useful.</p></div>
        </aside>
      </div>
    </section>`;
}

function html(page) {
  const cluster = clusters[page.cluster];
  const isTool = page.type === "tool";
  const meta = page.description.length > 155 ? page.description.slice(0, 152) + "..." : page.description;
  return `<!doctype html>
<html lang="en-GB">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${esc(page.title)} | WorthMyTime</title>
  <meta name="description" content="${esc(meta)}">
  <link rel="canonical" href="${canonical(page)}">
  <meta property="og:title" content="${esc(page.title)} | WorthMyTime">
  <meta property="og:description" content="${esc(meta)}">
  <meta property="og:url" content="${canonical(page)}">
  <meta property="og:type" content="website">
  <meta property="og:site_name" content="WorthMyTime">
  <link rel="icon" href="/assets/icons/favicon.svg" type="image/svg+xml">
  <link rel="stylesheet" href="/assets/css/styles.css">
  <script type="application/ld+json">${JSON.stringify(breadcrumb(page, cluster), null, 2)}</script>
  <script type="application/ld+json">${JSON.stringify(faq(page), null, 2)}</script>
</head>
<body>
  <a class="skip-link" href="#main">Skip to content</a>
  ${header()}
  <main id="main">
    <section class="page-hero calculator-hero">
      <div class="container">
        <p class="eyebrow">${esc(cluster.eyebrow)}</p>
        <h1>${esc(page.title)}</h1>
        <p class="hero-lede">${esc(page.description)}</p>
        <p class="small-note">Built for UK work-value decisions. Figures are estimates and should not be treated as payroll, tax, pension or employment advice.</p>
      </div>
    </section>
    ${isTool ? calculator(page) : ""}
    <article class="container content calculator-content">
      <h2>Direct answer</h2>
      <p>${esc(page.description)} The practical answer depends on the trade-off between money, time, reliability and the employer rules behind the offer.</p>
      <p>${esc(cluster.description)} WorthMyTime keeps those factors visible so you can compare the decision without pretending a single salary number tells the whole story.</p>
      <h2>How to think about it</h2>
      <p>Start with the change in take-home pay, then subtract repeated costs and add the time impact. If the option creates more commuting, unpaid hours, standby time or schedule pressure, those should be treated as part of the job cost. If it creates more usable time, extra annual leave, stronger pension value or lower travel, those benefits should be counted cautiously rather than ignored.</p>
      <p>The cleanest comparison is usually monthly cash impact plus annual hours gained or lost. That keeps the decision grounded in everyday budgeting while still recognising that time has value.</p>
      ${tables(page, cluster)}
      <h2>Worked example</h2>
      <p>Imagine one option improves take-home pay by &pound;160 a month but adds &pound;70 of recurring work costs and five hours of committed time each month. The cash improvement is closer to &pound;90 before valuing the time. If the same option also weakens pension contributions, annual leave or flexibility, the headline improvement may be less persuasive than it first appears.</p>
      <p>Now imagine a different option pays slightly less but removes two commute days each week. Even if the salary headline is weaker, the saved travel cost and annual hours returned may make the job feel more valuable in practical terms.</p>
      <h2>Useful next steps</h2>
      <div class="tool-grid">${relatedCards(page, cluster)}</div>
      <h2>Methodology and limits</h2>
      <p>WorthMyTime separates salary, estimated take-home pay, pension and benefit value, work costs, commute time and unpaid work time. The calculations are educational planning estimates and cannot model every payroll code, employment contract, Scottish tax variation, benefit rule or personal preference.</p>
      <ul>
        <li><a href="/methodology/">WorthMyTime methodology</a></li>
        <li><a href="/editorial-standards/">Editorial standards</a></li>
        <li><a href="https://salarydecoded.com/uk/salary-calculator/">SalaryDecoded UK salary calculator</a></li>
      </ul>
      <h2>FAQ</h2>
      <details><summary>What does ${esc(page.title.toLowerCase())} help with?</summary><p>It helps you compare pay, time, costs and employment value so the decision is not reduced to the headline salary alone.</p></details>
      <details><summary>Is this financial advice?</summary><p>No. WorthMyTime provides educational decision support and calculators. It does not provide personalised financial, tax, pension, investment, debt, legal or employment advice.</p></details>
      <details><summary>What assumptions should I check?</summary><p>Check gross salary, pension method, student loan plan, commute days, unpaid hours, employer policy and whether allowances or bonuses are reliable and pensionable.</p></details>
    </article>
  </main>
  ${footer()}
  <script src="/assets/js/main.js" defer></script>
  ${isTool ? '<script src="/assets/js/calculator-utils.js" defer></script>\n  <script src="/assets/js/uk-tax-2026-27.js" defer></script>\n  <script src="/assets/js/decision-calculators.js" defer></script>' : ""}
</body>
</html>
`;
}

function writePage(page) {
  const dir = path.join(ROOT, page.slug);
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, "index.html"), html(page));
}

function updateSitemap(newPages) {
  const allUrls = readSitemap();
  for (const page of newPages) {
    const url = canonical(page);
    if (!allUrls.includes(url)) allUrls.push(url);
  }
  const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${allUrls.map((u) => `  <url><loc>${u}</loc></url>`).join("\n")}\n</urlset>\n`;
  fs.writeFileSync(path.join(ROOT, "sitemap.xml"), xml);
}

function insertBefore(file, marker, block, id) {
  let txt = fs.readFileSync(file, "utf8");
  if (txt.includes(id)) return false;
  const idx = txt.indexOf(marker);
  if (idx === -1) return false;
  txt = txt.slice(0, idx) + block + "\n" + txt.slice(idx);
  fs.writeFileSync(file, txt);
  return true;
}

function card(page) {
  return `<a class="tool-card" href="${pageUrl(page)}"><span class="card-kicker">${page.type === "tool" ? "Tool" : "Guide"}</span><h3>${esc(page.title)}</h3><p>${esc(page.description)}</p></a>`;
}

function integrateHome(newPages) {
  const chosen = [
    "tools/unpaid-leave-worth", "tools/night-shift-pay", "tools/commute-time-cost", "tools/wfh-salary-tradeoff",
    "tools/pension-match-value", "commute-break-even-calculator", "shift-allowance-vs-higher-base-salary", "overtime-break-even"
  ].map((slug) => newPages.find((p) => p.slug === slug)).filter(Boolean);
  const block = `\n    <!-- COHORT2_EXPANSION_ROUTES_START -->\n    <section class="section muted">\n      <div class="container section-heading">\n        <p class="eyebrow">New work-value routes</p>\n        <h2>Sharper decisions around time, commute, shifts and total reward</h2>\n        <p>These focused tools and guides extend WorthMyTime into the next questions users ask after comparing salary: whether the hours, pattern, travel and benefits are actually worth it.</p>\n      </div>\n      <div class="container tool-grid">\n        ${chosen.map(card).join("\n        ")}\n      </div>\n    </section>\n    <!-- COHORT2_EXPANSION_ROUTES_END -->\n`;
  insertBefore(path.join(ROOT, "index.html"), '<section class="section muted">', block, "COHORT2_EXPANSION_ROUTES_START");
}

function integrateHub(hubPath, pageList) {
  const file = path.join(ROOT, hubPath.replace(/^\/|\/$/g, ""), "index.html");
  if (!fs.existsSync(file)) return false;
  const block = `\n      <!-- COHORT2_CLUSTER_ROUTES_START -->\n      <h2>More focused ${esc(titleCaseFromPath(hubPath.replace(/^\/|\/$/g, "")))} routes</h2>\n      <p>Use these newer routes when the decision needs a more specific comparison, but keep the same work-value frame: salary, take-home pay, hours, costs and employer policy.</p>\n      <div class="tool-grid">${pageList.slice(0, 8).map(card).join("\n        ")}</div>\n      <!-- COHORT2_CLUSTER_ROUTES_END -->\n`;
  return insertBefore(file, "<h2>Decision framework</h2>", block, "COHORT2_CLUSTER_ROUTES_START");
}

function improveWinner(slug, links) {
  const file = path.join(ROOT, slug.replace(/^\/|\/$/g, ""), "index.html");
  if (!fs.existsSync(file)) return false;
  const block = `\n      <!-- COHORT2_EVIDENCE_NEXT_STEPS_START -->\n      <h2>Related next-step routes</h2>\n      <p>These follow-on pages keep the same decision practical when the question becomes more specific.</p>\n      <div class="tool-grid">${links.map((slug) => pages.find((p) => p.slug === slug)).filter(Boolean).slice(0, 4).map(card).join("\n        ")}</div>\n      <!-- COHORT2_EVIDENCE_NEXT_STEPS_END -->\n`;
  return insertBefore(file, "<h2>Methodology", block, "COHORT2_EVIDENCE_NEXT_STEPS_START");
}

function ensureDocs() {
  fs.mkdirSync(DOCS, { recursive: true });
}

function wordCountFor(file) {
  const txt = fs.readFileSync(file, "utf8").replace(/<script[\s\S]*?<\/script>/gi, " ").replace(/<style[\s\S]*?<\/style>/gi, " ").replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
  return txt ? txt.split(/\s+/).length : 0;
}

function run() {
  ensureDocs();
  const created = [];
  const skipped = [];
  for (const page of pages) {
    const url = pageUrl(page);
    if (existingPaths.has(url)) {
      skipped.push(page);
      continue;
    }
    writePage(page);
    created.push(page);
  }
  updateSitemap(created);
  integrateHome(created);
  const byCluster = {};
  for (const p of created) (byCluster[p.cluster] ||= []).push(p);
  for (const [key, list] of Object.entries(byCluster)) integrateHub(clusters[key].hub, list);
  const improved = [
    ["/buying-annual-leave-calculator/", ["buying-vs-unpaid-leave", "annual-leave-purchase-take-home-impact", "value-of-one-day-annual-leave"]],
    ["/tools/total-compensation/", ["pension-match-value", "benefits-package-value", "total-compensation-comparison"]],
    ["/employer-pension-contribution-value/", ["pension-match-value", "total-employer-pension-value", "salary-plus-pension-comparison"]],
    ["/tools/shift-allowance/", ["tools/night-shift-pay", "shift-allowance-vs-higher-base-salary", "shift-premium-percentage"]],
    ["/tools/commute-cost/", ["tools/commute-time-cost", "commute-cost-per-working-day", "commute-break-even-calculator"]],
    ["/compare-two-job-offers/", ["total-compensation-comparison", "annual-leave-adjusted-job-comparison", "hours-adjusted-salary-comparison"]],
    ["/night-shift-premium-worth-it/", ["tools/night-shift-pay", "permanent-nights-vs-days", "shift-job-vs-day-job"]],
    ["/dropping-one-day-a-week/", ["reduced-hours-take-home-impact", "value-of-an-extra-day-off", "pension-impact-of-reduced-hours"]],
    ["/weekend-shift-premium/", ["tools/weekend-premium", "saturday-overtime-value", "sunday-overtime-value"]],
    ["/job-closer-to-home-vs-higher-paying-job/", ["salary-difference-after-commute", "commute-break-even-calculator", "salary-required-for-longer-commute"]],
    ["/tools/four-day-week/", ["five-days-vs-four-days", "forty-hours-vs-thirty-two-hours", "salary-required-to-compensate-for-five-day-working"]],
    ["/tools/overtime-worth/", ["overtime-break-even", "overtime-vs-time-off", "extra-hours-vs-higher-hourly-rate"]],
    ["/better-pension-vs-higher-salary/", ["pension-match-value", "salary-plus-pension-comparison", "employer-contribution-comparison"]],
    ["/annual-commute-cost/", ["commute-cost-per-working-day", "parking-cost-impact", "commute-percentage-of-take-home-pay"]],
    ["/going-from-five-days-to-four/", ["five-days-vs-four-days", "reduced-hours-take-home-impact", "value-of-an-extra-day-off"]]
  ];
  const improvedSlugs = improved.filter(([slug, links]) => improveWinner(slug, links)).map(([slug]) => slug);

  const oppRows = [
    ["url", "cluster", "type", "decision", "reason"],
    ...created.map((p) => [pageUrl(p), p.cluster, p.type, "Created", "Distinct work-value intent adjacent to current evidence."]),
    ...skipped.map((p) => [pageUrl(p), p.cluster, p.type, "Skipped", "Equivalent URL already existed."]),
    ...rejected.map((r) => ["/" + r[0] + "/", "", "", r[1], r[2]])
  ];
  fs.writeFileSync(path.join(DOCS, "worthmytime-cohort2-opportunities.csv"), oppRows.map((r) => r.map(csv).join(",")).join("\n") + "\n");

  const wordRows = [["url", "words"], ...created.map((p) => [pageUrl(p), wordCountFor(path.join(ROOT, p.slug, "index.html"))])];
  fs.writeFileSync(path.join(DOCS, "worthmytime-cohort2-wordcounts.csv"), wordRows.map((r) => r.join(",")).join("\n") + "\n");

  const report = {
    before_urls: existingUrls.length,
    created_urls: created.length,
    skipped_existing: skipped.length,
    after_sitemap_urls: readSitemap().length,
    new_tools: created.filter((p) => p.type === "tool").length,
    new_guides: created.filter((p) => p.type === "guide").length,
    existing_pages_improved: improvedSlugs.length,
    improved_pages: improvedSlugs,
    created_by_cluster: Object.fromEntries(Object.entries(byCluster).map(([k, v]) => [k, v.length])),
    rejected_count: rejected.length
  };
  fs.writeFileSync(path.join(DOCS, "worthmytime-cohort2-build-summary.json"), JSON.stringify(report, null, 2));
  console.log(JSON.stringify(report, null, 2));
}

function csv(v) {
  const s = String(v ?? "");
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

run();
