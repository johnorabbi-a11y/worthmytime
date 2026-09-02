const fs = require("fs");
const path = require("path");

const ROOT = __dirname;

const repairs = [
  {
    file: "shift-work-value/index.html",
    marker: "<!-- COHORT2_CLUSTER_ROUTES_END -->",
    cards: [
      ["/twelve-hour-shifts-vs-eight-hour-shifts/", "12-Hour Shifts vs 8-Hour Shifts", "Compare longer shifts with shorter shifts by looking at annual hours, commute days and recovery time."],
      ["/shift-allowance-pension-impact/", "Shift Allowance Pension Impact", "Check whether a shift allowance changes pensionable pay and why that can affect total reward."]
    ]
  },
  {
    file: "index.html",
    marker: "<!-- COHORT2_EXPANSION_ROUTES_END -->",
    cards: [
      ["/tools/on-call-allowance/", "On-Call Allowance Calculator", "Estimate whether on-call pay is worthwhile once standby time and disruption are counted."],
      ["/tools/bonus-vs-salary/", "Bonus vs Salary Calculator", "Compare a bonus with salary when reliability, tax estimate and monthly planning value differ."]
    ]
  },
  {
    file: "job-change-decisions/index.html",
    marker: "<!-- COHORT2_CLUSTER_ROUTES_END -->",
    cards: [
      ["/pay-rise-real-hourly-value/", "Pay Rise Real Hourly Value", "Translate a pay rise into an hourly view after added responsibility, extra hours or commute changes."],
      ["/management-responsibility-vs-pay-rise/", "Management Responsibility vs Pay Rise", "Judge whether a management pay rise is worth the added responsibility and time pressure."],
      ["/on-call-allowance-value/", "On-Call Allowance Value", "Estimate whether on-call pay fairly compensates for standby time and disruption."]
    ]
  }
];

for (const repair of repairs) {
  const file = path.join(ROOT, repair.file);
  let html = fs.readFileSync(file, "utf8");
  for (const [href, title, desc] of repair.cards) {
    if (html.includes(`href="${href}"`)) continue;
    const card = `\n        <a class="tool-card" href="${href}"><span class="card-kicker">Related</span><h3>${title}</h3><p>${desc}</p></a>`;
    html = html.replace(repair.marker, card + "\n      " + repair.marker);
  }
  fs.writeFileSync(file, html);
}

console.log(JSON.stringify({ repaired_files: repairs.map((r) => r.file) }, null, 2));
