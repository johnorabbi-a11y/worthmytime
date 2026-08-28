(function () {
  "use strict";
  const utils = window.WorthMyTimeCalculator;
  const tax = window.WorthMyTimeTax2026;
  if (!utils || !tax) return;
  const money = utils.formatters.gbp;
  const rate = utils.formatters.gbpRate;
  const number = utils.formatters.number;

  function annualTakeHome(form, salaryName) {
    return tax.estimateEmploymentDeductions({
      grossSalary: utils.getNumber(form, salaryName),
      bonus: 0,
      employeePensionPercent: utils.getNumber(form, "employeePensionPercent"),
      pensionMethod: utils.getValue(form, "pensionMethod") || "relief-at-source",
      undergraduateLoanPlan: utils.getValue(form, "undergraduateLoanPlan") || "none",
      hasPostgraduateLoan: utils.getChecked(form, "hasPostgraduateLoan")
    }).annualTakeHome;
  }

  function calculate(form) {
    const salaryA = utils.getNumber(form, "salaryA");
    const salaryB = utils.getNumber(form, "salaryB");
    const hours = utils.getNumber(form, "hours") || 37.5;
    const weeks = utils.getNumber(form, "weeks") || 46.4;
    const days = utils.getNumber(form, "days");
    const dailyCost = utils.getNumber(form, "dailyCost");
    const minutes = utils.getNumber(form, "minutes");
    const benefitPercent = utils.getNumber(form, "benefitPercent") / 100;
    const takeA = annualTakeHome(form, "salaryA");
    const takeB = annualTakeHome(form, "salaryB");
    const directCost = dailyCost * days * weeks;
    const timeHours = minutes / 60 * days * weeks;
    const benefitValue = salaryB * benefitPercent;
    const difference = takeB - takeA - directCost + benefitValue;
    const monthly = difference / 12;
    const hourly = difference / Math.max(1, (hours * weeks) + timeHours);
    return { difference, monthly, timeHours, hourly, takeA, takeB, directCost, benefitValue };
  }

  document.querySelectorAll("[data-decision-tool]").forEach((form) => {
    const result = form.closest(".calculator-layout").querySelector("[data-decision-result]");
    const title = result.querySelector("[data-result-title]");
    const summary = result.querySelector("[data-result-summary]");
    form.addEventListener("submit", (event) => {
      event.preventDefault();
      const out = calculate(form);
      title.textContent = out.difference >= 0 ? "This option may be worth more financially" : "This option may cost more financially";
      summary.textContent = "This estimate combines take-home difference, recurring work costs, committed time and employer benefit value where entered.";
      utils.setManyResults({
        main: money.format(out.difference),
        monthly: money.format(out.monthly),
        time: number.format(out.timeHours) + " hours/year",
        hourly: rate.format(out.hourly)
      }, result);
    });
  });
})();