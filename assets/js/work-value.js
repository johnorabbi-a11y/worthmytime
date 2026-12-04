(function (root, factory) {
  "use strict";
  if (typeof module === "object" && module.exports) module.exports = factory(require("./uk-tax-2026-27"));
  else root.WorthMyTimeWork = factory(root.WorthMyTimeTax2026);
})(typeof window === "undefined" ? globalThis : window, function (tax) {
  "use strict";

  const number = (label, value, max = 1000000, step = "any", min = 0) => ({ label, value, max, step, min });
  const select = (label, value, choices) => ({ label, value, choices });
  const divide = (n, d) => d > 0 ? n / d : null;
  const money = (label, value) => [label, value, "money"];
  const qty = (label, value, unit = "") => [label, value, unit];
  const pair = (label, annual) => [money(label + " per year", annual), money(label + " per month", annual / 12)];
  const expect = (condition, message) => { if (!condition) throw new RangeError(message); };
  const regions = [["rest-uk", "England, Wales and Northern Ireland"], ["scotland", "Scotland"]];
  const methods = [["net-pay", "Net pay"], ["salary-sacrifice", "Salary sacrifice"], ["relief-at-source", "Relief at source (no extra relief claimed)"]];
  const plans = [["none", "None"], ["plan1", "Plan 1"], ["plan2", "Plan 2"], ["plan4", "Plan 4"], ["plan5", "Plan 5"]];
  const payroll = {
    region: select("Income Tax region", "rest-uk", regions),
    pension: number("Employee pension (% of whole gross pay)", 0, 50),
    method: select("Pension arrangement", "net-pay", methods),
    loan: select("Undergraduate student loan", "none", plans),
    pg: select("Postgraduate loan", "no", [["no", "No"], ["yes", "Yes"]])
  };
  const salary = number("Annual gross salary", 36000, 2000000);
  const weeks = number("Working weeks per year (exclude time off)", 46, 53, "any", 0.01);
  const days = number("Days per week", 5, 7, "any", 0.01);
  const hours = number("Hours per week", 37.5, 168, "any", 0.01);
  const price = (label, value) => number(label, value, 100000, "any");
  const share = (label, value) => number(label, value, 100);
  const pay = (gross, v, extra = {}) => tax.estimateEmploymentDeductions({
    grossSalary: gross, region: v.region, employeePensionPercent: v.pension,
    pensionMethod: v.method, undergraduateLoanPlan: v.loan,
    hasPostgraduateLoan: v.pg === "yes", ...extra
  });
  const net = (gross, v) => pay(gross, v).annualTakeHome;
  const payNote = "Annualised 2026/27 employee Income Tax, Class 1 NI and selected pension and loan deductions. Assumes one employment, standard tax allowances and pension on whole gross pay. No other income, individual tax codes or extra relief-at-source claims; payroll and irregular pay can differ.";
  const holidayNote = "Great Britain statutory minimum for eligible regular-hours workers on a stable full-year pattern. A contract can give more and can include bank holidays. Check the applicable rules separately in Northern Ireland.";
  const careNote = "Enter the cost you will actually pay after any support. This is a cash-flow comparison, not a Universal Credit, Tax-Free Childcare or funded-hours eligibility calculation. It does not calculate statutory family pay.";
  const timeNote = "Only time you enter is counted. A chosen value for personal time is not a payment or a cash saving.";
  const defs = {};
  function model(key, fields, calculate, note, hasPayroll = false) {
    defs[key] = { fields, calculate, note, hasPayroll };
  }

  function grossNeeded(target, v, max = 2000000) {
    if (target <= 0) return 0;
    if (net(max, v) < target) return null;
    let low = 0, high = Math.round(max * 100);
    while (high - low > 1) {
      const mid = Math.floor((low + high) / 2);
      if (net(mid / 100, v) >= target) high = mid;
      else low = mid;
    }
    return high / 100;
  }

  model("leave", { salary, days: number("Leave days", 5, 365), basis: number("Employer's paid-day divisor", 260, 366, "any", 1),
    price: price("Quoted charge per day (zero uses salary divided by divisor)", 0),
    treatment: select("How the employer applies the charge", "gross", [["gross", "Reduces gross pay"], ["net", "Deducted from net pay"]]),
    months: number("Months over which cost is spread", 12, 12, 1, 1), ...payroll },
  v => {
    const charge = (v.price || v.salary / v.basis) * v.days;
    expect(v.days <= v.basis, "Leave days cannot exceed the paid days used for this estimate.");
    expect(charge <= (v.treatment === "gross" ? v.salary : net(v.salary, v)), "Charge exceeds the selected annual gross or net pay.");
    const reduction = v.treatment === "gross" ? net(v.salary, v) - net(v.salary - charge, v) : charge;
    return [money("Estimated take-home cost", reduction), money("Cost per leave day", divide(reduction, v.days)),
      money("Average cost per deduction month", reduction / v.months), money("Employer charge before any tax effect", charge),
      money("Estimated take-home after charge for the year", net(v.salary, v) - reduction)];
  }, "Use the divisor, price, tax treatment and deduction period your employer confirms. This is not a universal leave pricing rule. In gross mode the model assumes the charge reduces pensionable pay along with gross pay; some contracts protect pensionable pay.", true);

  model("leaveOffers", { salary, days: number("Days of leave", 5, 60), purchase: price("Leave purchase charge per day", 145),
    unpaid: price("Unpaid day salary deduction", 172), ...payroll }, v => {
    const purchase = v.purchase * v.days, unpaid = v.unpaid * v.days;
    expect(Math.max(purchase, unpaid) <= v.salary, "Both total deductions must fit within annual gross pay.");
    const base = net(v.salary, v);
    const a = base - net(v.salary - purchase, v), b = base - net(v.salary - unpaid, v);
    return [money("Buy leave: estimated take-home cost", a), money("Take unpaid leave: estimated take-home cost", b),
      money("Take-home saving from buying rather than unpaid leave", b - a), qty("Days off in either option", v.days, "days")];
  }, "Both prices are assumed to reduce gross and pensionable pay. A post-tax charge, a different pension basis, or restrictions on either option can change the decision.", true);

  model("entitlement", { days, hours, bank: number("Bank holidays deducted from annual allowance (in hours)", 0, 500) }, v => {
    expect(v.hours >= v.days * 0.25 && v.hours <= v.days * 24, "Check the weekly hours against the number of working days.");
    const entitlement = Math.min(v.days * 5.6, 28), entitlementHours = entitlement * v.hours / v.days;
    return [qty("Minimum full-year holiday", entitlement, "days"), qty("Minimum in hours", entitlementHours, "hours"),
      qty("Hours left after entered bank holidays", Math.max(0, entitlementHours - v.bank), "hours"),
      qty("Bank holiday hours above this minimum", Math.max(0, v.bank - entitlementHours), "hours")];
  }, holidayNote + " The hours conversion uses an average day; deduct the actual hours for each booked day if your shifts differ.");

  model("leaveBalance", { entitlement: number("Accrued or confirmed holiday allowance", 24, 4000), used: number("Holiday already used", 17, 4000),
    carry: number("Carry-over confirmed by employer", 2, 4000), booked: number("Future holiday already booked", 4, 4000) }, v => {
    const balance = v.entitlement + v.carry - v.used;
    return [qty("Holiday left before future bookings", balance, "units"), qty("Holiday left after bookings", balance - v.booked, "units"),
      qty("Already used or booked", v.used + v.booked, "units")];
  }, "Use one unit throughout: days or hours. Enter only carry-over you know applies. This is a balance check, not an entitlement or legal assessment.");

  model("accrual", { worked: number("Actual hours worked in this pay period", 68, 744), enhanced: share("Employer's accrual rate (%)", 12.07) }, v => {
    expect(v.enhanced >= 12.07, "Use at least 12.07% for the statutory method covered here.");
    const exact = v.worked * v.enhanced / 100;
    return [qty("Holiday accrued after rounding", Math.round(exact), "hours"), qty("Before rounding", exact, "hours")];
  }, "Great Britain irregular-hours and part-year workers, for leave years starting on or after 1 April 2024: 12.07% of hours worked, rounded each pay period. This single-period estimate does not calculate accrual during sickness or statutory leave, or the full-year statutory cap.");

  model("leavePay", { salary, units: number("Payable unused leave (days or hours)", 4, 3000), rate: price("Confirmed gross pay per day or hour", 148),
    ...payroll }, v => {
    const gross = v.units * v.rate;
    return [money("Gross holiday pay", gross), money("Estimated take-home addition", net(v.salary + gross, v) - net(v.salary, v)),
      qty("Confirmed balance used", v.units, "units")];
  }, "Use your employer's payable balance and correct holiday-pay rate in the same units. Does not decide what pay components legally count or whether excess holiday can be deducted. Combining a final payslip with other employment can alter payroll deductions.", true);

  model("rolledLeave", { pay: price("Gross pay in this pay period before holiday pay", 364.70), percent: share("Holiday pay percentage", 12.07) }, v => {
    expect(v.percent >= 12.07, "Use at least 12.07% for the statutory method covered here.");
    const extra = v.pay * v.percent / 100;
    return [money("Estimated separate holiday-pay line", extra), money("Total gross including holiday pay", v.pay + extra)];
  }, "Great Britain: only for eligible irregular-hours and part-year workers for leave years starting on or after 1 April 2024, where the employer uses this method. Check the separate payslip line and contracted rate. This tool rounds the final estimate only.");

  model("reduced", { salary, current: number("Current weekly contracted hours", 37.5, 168, "any", 0.01),
    proposed: number("Proposed weekly contracted hours", 30, 168),
    offer: price("Proposed annual gross salary (zero uses pro rata)", 0), weeks,
    trips: number("Fewer return journeys per week", 1, 7), journey: price("Cost saved per avoided journey", 9),
    journeyMinutes: number("Minutes per avoided return journey", 50, 1440),
    care: price("Annual childcare cost saved", 0), dayHours: number("Hours in your typical working day", 7.5, 24, "any", 0.25), ...payroll }, v => {
    expect(v.proposed <= v.current, "Proposed hours must not exceed current hours in this reduction model.");
    const gross = v.offer || v.salary * v.proposed / v.current;
    const saved = v.trips * v.weeks * v.journey + v.care;
    const loss = net(v.salary, v) - net(gross, v);
    const time = (v.current - v.proposed) * v.weeks + v.trips * v.weeks * v.journeyMinutes / 60;
    return [money("Proposed annual gross pay", gross), money("Annual gross reduction", v.salary - gross),
      money("Current annual take-home", net(v.salary, v)), money("Proposed annual take-home", net(gross, v)),
      money("Annual work and childcare savings", saved), ...pair("Spendable income change", saved - loss),
      qty("Time returned", time, "hours/year"), qty("Equivalent personal time", time / v.dayHours, "typical days/year"),
      money("Spendable-income cost per hour gained", divide(loss - saved, time)),
      money("Cost per typical day of time gained", divide((loss - saved) * v.dayHours, time))];
  }, "Pro rata assumes pay changes with contracted hours unless an actual offer is entered. Commute and childcare savings reduce the cash cost; hours gained include avoided commute. Enter actual avoided trips, not every scheduled workday.", true);

  model("budget", { salary, monthly: price("Essential monthly spending", 1800), work: price("Monthly work and childcare costs", 220),
    buffer: price("Monthly buffer you want to keep", 200), ...payroll }, v => {
    const target = (v.monthly + v.work + v.buffer) * 12;
    const maxDrop = v.salary - (grossNeeded(target, v) ?? v.salary);
    return [money("Estimated monthly pay after listed costs", net(v.salary, v) / 12 - v.monthly - v.work),
      money("Monthly margin after desired buffer", (net(v.salary, v) - target) / 12),
      money("Gross salary needed for budget", grossNeeded(target, v)),
      money("Gross room to reduce pay (negative means shortfall)", grossNeeded(target, v) === null ? null : maxDrop)];
  }, "An affordability boundary using your own outgoings, not a recommendation. Do not double count work costs in the essential spending figure.", true);

  model("target", { salary, current: price("Current monthly work costs", 210), future: price("Proposed monthly work costs", 315),
    gap: price("Extra monthly spendable pay you want", 0), oneOff: price("First-year switching cost", 0), ...payroll }, v => {
    const required = net(v.salary, v) + 12 * (v.future - v.current + v.gap) + v.oneOff;
    const target = grossNeeded(required, v);
    return [money("Gross salary needed", target), money("Gross change against current pay", target === null ? null : target - v.salary),
      money("Required annual take-home", Math.max(0, required)),
      money("Current monthly pay after work costs", net(v.salary, v) / 12 - v.current)];
  }, "Gross-to-net inversion holds deductions and hours constant and solves for cash income. Include only actual recurring expenses and first-year switching costs; noncash benefits are separate.", true);

  model("calendar", { year: number("Calendar year", 2027, 2100, 1, 1900),
    month: number("Month of first on-day in the rota cycle", 1, 12, 1, 1), date: number("Day of month of first on-day", 1, 31, 1, 1),
    on: number("Consecutive working days in cycle", 4, 60, 1, 1), off: number("Consecutive non-working days in cycle", 4, 60, 1),
    nights: number("Night starts at the end of the work block", 0, 60, 1),
    duration: number("Paid hours per shift", 12, 24, "any", 0.25), rate: price("Gross pay per paid hour", 16) }, v => {
    const anchor = Date.UTC(v.year, v.month - 1, v.date);
    expect(new Date(anchor).getUTCMonth() === v.month - 1, "Choose a valid date in the selected year.");
    expect(v.nights <= v.on, "Night shifts cannot exceed working days in the cycle.");
    const dayMs = 86400000, start = Date.UTC(v.year, 0, 1), end = Date.UTC(v.year + 1, 0, 1);
    const cycle = v.on + v.off, weekends = new Map();
    let shifts = 0, weekendShifts = 0, nightShifts = 0;
    for (let d = start; d < end; d += dayMs) {
      const phase = (((d - anchor) / dayMs % cycle) + cycle) % cycle;
      if (phase >= v.on) continue;
      shifts++;
      if (phase >= v.on - v.nights) nightShifts++;
      const weekday = new Date(d).getUTCDay();
      if (weekday === 0 || weekday === 6) {
        weekendShifts++;
        const saturday = weekday === 0 ? d - dayMs : d;
        weekends.set(saturday, (weekends.get(saturday) || 0) + 1);
      }
    }
    const yearDays = (end - start) / dayMs;
    return [qty("Shifts starting within the calendar year", shifts, "shifts"), qty("Night shift starts", nightShifts, "shifts"),
      qty("Other shift starts", shifts - nightShifts, "shifts"), qty("Annual paid shift hours", shifts * v.duration, "hours"),
      qty("Average weekly hours across this year", shifts * v.duration * 7 / yearDays, "hours"),
      qty("Days without a shift start", yearDays - shifts, "days"), qty("Saturday or Sunday shift starts", weekendShifts, "shifts"),
      qty("Weekends with at least one shift start", weekends.size, "weekends"),
      qty("Weekends with both days worked", [...weekends.values()].filter(count => count === 2).length, "weekends"),
      money("Gross shift pay at entered rate", shifts * v.duration * v.rate)];
  }, "Counts shift starts on exact dates, including leap years, repeating in both directions from the anchor date. Does not deduct holidays or sickness, split overnight shifts across days, or decide Working Time Regulations compliance.");

  model("extraPay", { salary, rate: price("Base hourly rate", 17), multiplier: number("Paid multiplier", 1.5, 10),
    duration: number("Paid hours each time", 4, 24), frequency: number("Times per year", 24, 366, 1),
    costs: price("Additional expense each time", 0), travel: number("Unpaid travel or waiting time each time (hours)", 0.5, 24),
    ...payroll }, v => {
    const extra = v.rate * v.multiplier * v.duration * v.frequency;
    const retained = net(v.salary + extra, v) - net(v.salary, v);
    const gain = retained - v.costs * v.frequency;
    return [money("Additional gross pay", extra), money("Estimated extra take-home before expenses", retained), ...pair("Extra money after expenses", gain),
      qty("Total extra time", v.frequency * (v.duration + v.travel), "hours"),
      money("After costs per extra hour committed", divide(gain, v.frequency * (v.duration + v.travel)))];
  }, "Use the actual premium and frequency your contract offers. There is no general statutory right to an overtime premium. This adds extra pay to one employment, not a separate job on its own NI or tax code.", true);

  model("allowance", { salary, allowance: price("Gross allowance per paid period", 175), periods: number("Paid periods per year", 12, 366, 1),
    extra: price("Extra annual work expenses", 0), hours: number("Additional hours of commitment per year", 250, 8760), ...payroll }, v => {
    const gross = v.allowance * v.periods, gain = net(v.salary + gross, v) - net(v.salary, v);
    return [money("Annual gross allowance", gross), ...pair("Estimated take-home addition", gain),
      money("Net cash addition after expenses", gain - v.extra), money("Net addition per extra committed hour", divide(gain - v.extra, v.hours))];
  }, "Assumes the allowance is taxable, NIable and pensionable within the same job. Check hours, eligibility and whether an allowance continues during leave with the employer.", true);

  const frequency = number("Return trips per week", 3, 7), travel = number("Minutes per return trip", 60, 1440);
  const distance = number("Return distance (miles)", 25, 2000);
  function commuteResults(daily, v) {
    const trips = v.trips * v.weeks, time = trips * v.minutes / 60, cost = trips * daily;
    const take = net(v.salary, v);
    return [...pair("Cash commute cost", cost), money("Cash cost per return trip", daily), qty("Annual return trips", trips, "trips"),
      qty("Annual commute time", time, "hours"), money("Estimated take-home per hour before commute", divide(take, v.hours * v.weeks)),
      money("After commute cost per hour committed", divide(take - cost, v.hours * v.weeks + time))];
  }
  model("commute", { salary, hours, weeks, trips: frequency, minutes: travel, fare: price("Fare or fuel cost per return trip", 7),
    parking: price("Parking and tolls per return trip", 4), other: price("Other cost per return trip", 0), ...payroll },
  v => commuteResults(v.fare + v.parking + v.other, v),
  "Enter cash cost for a return trip, not both a season ticket and its fares. This is cash spending; use the other vehicle cost field only for costs not already in the fare or fuel figure.", true);

  model("drive", { miles: distance, mpg: number("Fuel economy (UK miles per imperial gallon)", 42, 200, "any", 1),
    fuel: price("Fuel price per litre (illustrative, editable)", 1.48), wear: price("Additional non-fuel cost per mile", 0.12),
    parking: price("Parking and tolls per return trip", 4), trips: frequency, weeks, minutes: travel }, v => {
    const annualMiles = v.miles * v.trips * v.weeks;
    const litres = annualMiles * 4.54609 / v.mpg, fuel = litres * v.fuel;
    return [money("Annual fuel only", fuel), qty("Annual fuel used", litres, "litres"), money("Annual wear or mileage costs entered", annualMiles * v.wear),
      ...pair("Total cash cost", fuel + annualMiles * v.wear + v.trips * v.weeks * v.parking),
      qty("Annual mileage", annualMiles, "miles"), qty("Annual travel time", v.trips * v.weeks * v.minutes / 60, "hours")];
  }, "UK imperial gallons (4.54609 litres), not US gallons. Only entered non-fuel costs are included; estimates are not market fuel quotes or HMRC tax relief.");

  model("ev", { miles: distance, efficiency: number("Miles per kWh delivered to the battery", 3.7, 20, "any", 0.1),
    home: price("Home tariff per kWh", 0.24), public: price("Public tariff per kWh", 0.58), homeShare: share("Home charging share (%)", 80),
    losses: number("Charging energy lost (%)", 10, 80), wear: price("Other cost per mile", 0.08), parking: price("Parking per return trip", 3),
    trips: frequency, weeks }, v => {
    const miles = v.miles * v.trips * v.weeks;
    const kwh = miles / v.efficiency / (1 - v.losses / 100);
    const cost = kwh * (v.home * v.homeShare + v.public * (100 - v.homeShare)) / 100;
    return [money("Annual charging cost", cost), qty("Annual electricity billed", kwh, "kWh"),
      money("Charging cost per mile", divide(cost, miles)), ...pair("Total cash cost", cost + miles * v.wear + v.parking * v.trips * v.weeks)];
  }, "Enter your own tariffs and efficiency. Charging losses are applied to purchased electricity; costs of vehicle purchase and depreciation are included only if you enter them.");

  model("pass", { fare: price("Pay-as-you-go return fare", 13.40), pass: price("Fixed pass cost for the comparison period", 1150),
    extra: price("Per journey add-on not covered by pass", 1.50), trips: number("Return journeys in the comparison period", 130, 5000, 1) }, v => {
    const a = v.fare * v.trips, b = v.pass + v.extra * v.trips;
    const threshold = divide(v.pass, v.fare - v.extra);
    return [money("Pay as you go", a), money("Pass plus uncovered costs", b), money("Saving from using the pass", a - b),
      qty("Return trips to at least break even", threshold === null ? null : Math.ceil(threshold), "trips")];
  }, "Use prices and journeys over the same validity period. Rainy-day trips, refund terms, seasonal changes and split tickets are not assumed.");

  model("travelChoice", { trips: frequency, weeks,
    costA: price("Option A variable cost per return trip", 12), costB: price("Option B variable cost per return trip", 7.50),
    fixedA: price("Option A annual fixed costs", 0), fixedB: price("Option B annual fixed costs", 240),
    minutesA: number("Option A total return minutes", 65, 1440), minutesB: number("Option B total return minutes", 85, 1440),
    timePrice: price("Optional personal time value per hour", 0) }, v => {
    const n = v.trips * v.weeks;
    const cash = (v.costA - v.costB) * n + v.fixedA - v.fixedB;
    const h = (v.minutesA - v.minutesB) * n / 60;
    return [money("Option A annual cash cost", v.costA * n + v.fixedA), money("Option B annual cash cost", v.costB * n + v.fixedB),
      ...pair("Cash saving by choosing B", cash), qty("Time saved by choosing B", h, "hours/year"), money("Cash plus chosen time value", cash + h * v.timePrice)];
  }, "Use door-to-door minutes for both options, including waiting and parking. A negative saving means choice B costs more or takes longer. " + timeNote);

  model("hybrid", { current: number("Current office days per week", 5, 7), proposed: number("Proposed office days per week", 2, 7), weeks,
    office: price("Variable office cost per day", 14), home: price("Additional home cost per remote day", 2), minutes: travel,
    fixed: price("Annual fixed cost newly required for remote work", 0) }, v => {
    const avoided = (v.current - v.proposed) * v.weeks;
    return [...pair("Cash saving from changing pattern", avoided * (v.office - v.home) - v.fixed),
      qty("Annual office trips avoided", avoided, "trips"), qty("Travel time saved", avoided * v.minutes / 60, "hours/year")];
  }, "Varies the mix of office and home days, not total paid days. If a pass or parking contract cannot be cancelled, include only the savings you can actually realise.");

  model("travelTime", { trips: frequency, weeks, minutes: travel, timePrice: price("Optional value of an hour of personal time", 12),
    buffer: number("Extra reliability buffer per return journey (minutes)", 12, 1440) }, v => {
    const n = v.trips * v.weeks, time = n * (v.minutes + v.buffer) / 60;
    return [qty("Annual time committed to travel", time, "hours"), qty("Average monthly travel time", time / 12, "hours"),
      qty("Eight-hour days consumed", time / 8, "days"), money("Illustrative value of travel time", time * v.timePrice)];
  }, "Include buffer or transfer time only if it is not in the entered journey duration. " + timeNote);

  const offerFields = {};
  for (const [side, income, h, cost, time] of [["A", 35000, 37.5, 150, 2], ["B", 40000, 40, 250, 4]]) {
    Object.assign(offerFields, {
      [side + "gross"]: number(side + " annual basic salary", income, 2000000),
      [side + "bonus"]: price(side + " taxable annual extras", side === "A" ? 0 : 1500),
      [side + "hours"]: number(side + " actual weekly work hours (include paid breaks only)", h, 168, "any", 0.25),
      [side + "paid"]: number(side + " contracted paid hours per week", 37.5, 168, "any", 0.25),
      [side + "break"]: number(side + " additional unpaid break hours on site per week", 0, 168),
      [side + "leave"]: number(side + " weeks away from work included in salary", 5.6, 51.5),
      [side + "commute"]: number(side + " weekly travel hours in a working week", time, 100),
      [side + "cost"]: price(side + " monthly commute and other work costs", cost),
      [side + "care"]: price(side + " monthly childcare paid", 0),
      [side + "employee"]: number(side + " employee pension (%)", 0, 50),
      [side + "pension"]: share(side + " employer pension (% of base pay)", 4),
      [side + "perks"]: price(side + " annual personal value of noncash benefits", 0)
    });
  }
  model("offers", { ...offerFields, region: payroll.region, method: payroll.method, loan: payroll.loan, pg: payroll.pg }, v => {
    const calc = side => {
      const get = name => v[side + name], gross = get("gross") + get("bonus"), employed = 52 - get("leave");
      const take = pay(gross, v, { employeePensionPercent: get("employee") }).annualTakeHome;
      const cash = take - 12 * (get("cost") + get("care")), committed = (get("hours") + get("break") + get("commute")) * employed;
      return { gross, take, cash, committed, employer: get("gross") * get("pension") / 100,
        perks: get("perks"), paid: get("paid") * employed };
    };
    const a = calc("A"), b = calc("B"), rows = [];
    for (const [name, o] of [["A", a], ["B", b]]) rows.push(money(name + " annual gross (incl. extras)", o.gross),
      money(name + " annual take-home", o.take), money(name + " monthly cash after costs", o.cash / 12),
      money(name + " annual employer pension", o.employer), money(name + " gross plus employer pension and valued benefits", o.gross + o.employer + o.perks),
      qty(name + " paid hours in working weeks", o.paid, "hours/year"), qty(name + " total time committed", o.committed, "hours/year"),
      money(name + " cash per hour committed", divide(o.cash, o.committed)));
    return [...pair("Spendable cash change from A to B", b.cash - a.cash), qty("Personal time gained by choosing B", a.committed - b.committed, "hours/year"),
      ...rows, money("B cash break-even gross", grossNeeded(Math.max(0, a.cash + 12 * (v.Bcost + v.Bcare)), { ...v, pension: v.Bemployee }))];
  }, "Enter unpaid breaks on site separately from actual work hours, which should include paid breaks. Contracted paid hours are reported separately. Employer pension and subjective benefit values are not monthly cash. Break-even gross includes taxable extras; pension and taxable benefit rules may differ by employer.", true);

  model("pensionChange", { salary, before: share("Current employee contribution (%)", 4), after: share("Proposed employee contribution (%)", 7),
    employer: share("Employer contribution (%)", 5), ...payroll, pension: undefined }, v => {
    const a = pay(v.salary, v, { employeePensionPercent: v.before }), b = pay(v.salary, v, { employeePensionPercent: v.after });
    const extra = b.grossEmployeePension - a.grossEmployeePension;
    return [money("Additional annual employee pension credited", extra), ...pair("Take-home change", b.annualTakeHome - a.annualTakeHome),
      money("Employer pension (unchanged)", v.salary * v.employer / 100), money("Proposed employee plus employer per year", b.grossEmployeePension + v.salary * v.employer / 100),
      money("Cost per extra pound credited", extra > 0 ? (a.annualTakeHome - b.annualTakeHome) / extra : null)];
  }, "Defined contribution cash flows only; no investment forecast. Use the whole-pay basis only if that reflects your scheme. The employer amount shown is separate.", true);

  model("match", { pay: price("Pensionable annual pay (not always your salary)", 30000), base: share("Base employer contribution (%)", 3),
    employee: share("Your contribution rate (%)", 5), match: share("Employee contribution eligible for matching (%)", 4),
    ratio: number("Employer match per pound eligible", 1, 10) }, v => {
    const employee = v.pay * v.employee / 100, employerBase = v.pay * v.base / 100;
    const extra = v.pay * Math.min(v.employee, v.match) / 100 * v.ratio;
    return [money("Employer pension including match", employerBase + extra), money("Employer matching only", extra),
      money("Employee plus employer pension", employee + employerBase + extra),
      money("Extra annual match available at cap", v.pay * Math.max(0, v.match - v.employee) / 100 * v.ratio)];
  }, "Enter the scheme's actual pensionable pay, cap and match formula. Defined contribution only; this does not assess workplace pension compliance or value a defined benefit pension.");

  model("reward", { salary, extras: price("Expected taxable annual bonus or allowances", 2500),
    employer: price("Annual employer pension contribution in pounds", 1750),
    perks: price("Annual personal value of other benefits", 400), benefitsTax: price("Extra tax payable on those benefits", 0),
    costs: price("Annual work expenses", 1800), ...payroll }, v => {
    const gross = v.salary + v.extras;
    const spendable = net(gross, v) - v.costs - v.benefitsTax;
    return [money("Estimated gross package including employer pension and valued benefits", gross + v.employer + v.perks),
      ...pair("Spendable cash after entered costs and benefit tax", spendable), money("Employer pension (not spendable)", v.employer),
      money("Personal benefit value after entered tax", v.perks - v.benefitsTax)];
  }, "Bonus assumption is editable. Pension and other benefits are kept separate from spendable money. If any benefit has a tax cost, enter a known amount rather than treating the benefit as tax-free.", true);

  model("rewardChoice", { valueA: price("Option A annual personal value", 750), valueB: price("Option B annual personal value", 950),
    costA: price("Option A annual cash cost including any benefit tax", 180),
    costB: price("Option B annual cash cost including any benefit tax", 275),
    usedA: share("Share of option A value you will actually use (%)", 80),
    usedB: share("Share of option B value you will actually use (%)", 90) }, v => {
    const a = v.valueA * v.usedA / 100 - v.costA, b = v.valueB * v.usedB / 100 - v.costB;
    return [money("Option A annual personal value after cash cost", a), money("Option B annual personal value after cash cost", b),
      ...pair("Personal value difference from A to B", b - a), money("Option B full-use value needed to match A", v.usedB ? Math.max(0, (a + v.costB) * 100 / v.usedB) : null)];
  }, "A preference check, not taxable benefit valuation, cash income or advice. Enter actual prices, user-paid premiums and tax confirmed by your employer. Do not apply this to value defined benefit pension rights.");

  model("bonus", { salary, bonus: price("One-off gross bonus", 4000), raise: price("Permanent annual gross raise", 2600), ...payroll }, v => {
    const base = net(v.salary, v), bonus = net(v.salary + v.bonus, v) - base, raise = net(v.salary + v.raise, v) - base;
    return [money("One-off estimated retained bonus", bonus), ...pair("Estimated recurring raise after deductions", raise),
      qty("Months of raise needed to match the bonus", divide(bonus, raise / 12), "months")];
  }, "Illustrative straight-line comparison holding tax rules and pension treatment constant. Does not promise future pay, include raises compounding or estimate irregular withholding.", true);

  model("time", { hours, weeks, days, daily: number("Unpaid minutes each working day", 25, 1440),
    travel: number("Travel minutes each working day", 0, 1440), annual: price("Annual take-home after expenses", 27000),
    routine: number("Other work-related hours per year", 0, 8760) }, v => {
    const unpaid = v.days * v.weeks * (v.daily + v.travel) / 60 + v.routine, paid = v.hours * v.weeks;
    const total = paid + unpaid;
    return [qty("Annual time committed to employment", total, "hours"), qty("Paid work time", paid, "hours"),
      qty("Additional unpaid time", unpaid, "hours"), money("Take-home per paid hour", divide(v.annual, paid)),
      money("Take-home per hour committed", divide(v.annual, total)), qty("Unpaid share of time", 100 * unpaid / total, "%")];
  }, "Enter take-home after work expenses from a payslip or pay estimator. Exclude overlapping time from the other-hours field; avoid counting unpaid work already in the paid hours figure.");

  model("patterns", { currentHours: number("A paid weekly hours", 37.5, 168), newHours: number("B paid weekly hours", 37.5, 168),
    currentDays: number("A working days per week (average)", 5, 7, "any", 0.01), newDays: number("B working days per week (average)", 4, 7, "any", 0.01),
    weeks, minutes: travel, cost: price("Cost per avoided or additional workday journey", 8) }, v => {
    const change = (v.currentDays - v.newDays) * v.weeks;
    return [qty("A paid hours per working day (average)", v.currentHours / v.currentDays, "hours"),
      qty("B paid hours per working day (average)", v.newHours / v.newDays, "hours"), qty("Paid hours gained as personal time", (v.currentHours - v.newHours) * v.weeks, "hours/year"),
      qty("Workdays avoided", change, "days/year"), qty("Travel time saved", change * v.minutes / 60, "hours/year"),
      ...pair("Travel cash saved", change * v.cost)];
  }, "Average schedule across entered working weeks, not a statutory hours compliance or holiday calculation. For a nine-day fortnight use 4.5 days per week.");

  model("annualised", { busyHours: number("Paid hours per busy week", 42, 168), busyWeeks: number("Busy weeks", 24, 53),
    quietHours: number("Paid hours per quieter week", 31, 168), quietWeeks: number("Quieter weeks", 22, 53),
    salary }, v => {
    const total = v.busyWeeks + v.quietWeeks;
    expect(total > 0 && total <= 53, "Enter between one and 53 scheduled weeks in total.");
    const h = v.busyHours * v.busyWeeks + v.quietHours * v.quietWeeks;
    return [qty("Annual scheduled hours", h, "hours"), qty("Average hours in scheduled weeks", h / total, "hours/week"),
      money("Gross salary per scheduled hour", divide(v.salary, h)), qty("Weeks included", total, "weeks")];
  }, "Use paid hours in the week types, excluding leave if calculating time actually scheduled. An average does not determine legal compliance in any reference period.");

  model("termPay", { salary, fullHours: number("Full-time weekly hours", 37.5, 168, "any", 0.25),
    actualHours: number("Your paid weekly hours", 32.5, 168), paidWeeks: number("Your confirmed paid weeks (incl. paid leave)", 44.6, 53),
    fullWeeks: number("Full-time paid-week divisor", 52, 53, "any", 1), ...payroll }, v => {
    expect(v.paidWeeks <= v.fullWeeks, "Paid weeks cannot exceed the full-time divisor.");
    const gross = v.salary * v.actualHours / v.fullHours * v.paidWeeks / v.fullWeeks;
    return [...pair("Estimated gross pay", gross), ...pair("Estimated take-home", net(gross, v)),
      qty("Full-time equivalent percentage", v.salary ? 100 * gross / v.salary : 100 * v.actualHours / v.fullHours * v.paidWeeks / v.fullWeeks, "%")];
  }, "Only use if the employer confirms this pro-rata formula and paid-week basis. The calculator does not infer holiday entitlement from term dates.", true);

  model("timeChoice", { days: number("Days off or affected days per year", 12, 366),
    hours: number("Hours of personal time per day", 7.5, 24), cash: price("Annual cash you'd give up", 1200),
    value: price("Your value of one hour of this time", 12) }, v => {
    const t = v.days * v.hours;
    return [qty("Personal time", t, "hours/year"), money("Cash foregone per hour", divide(v.cash, t)), money("Cash foregone per day", divide(v.cash, v.days)),
      money("Personal time value less cash foregone", t * v.value - v.cash)];
  }, timeNote);

  model("childcare", { salary, sessions: number("Sessions each paid week", 3, 21), chargedWeeks: number("Weeks charged per year", 47, 53),
    session: price("Actual out-of-pocket cost per session", 58), fixed: price("Other annual childcare charges", 0),
    work: price("Annual travel and other work costs", 1800), ...payroll }, v => {
    const care = v.sessions * v.chargedWeeks * v.session + v.fixed;
    const take = net(v.salary, v);
    return [...pair("Childcare cost", care), ...pair("Employment cash after childcare and work costs", take - care - v.work),
      money("Gross salary to cover entered costs only", grossNeeded(care + v.work, v)),
      qty("Childcare share of estimated take-home", take > 0 ? 100 * care / take : null, "%")];
  }, careNote, true);

  model("family", { salary, proposed: price("Option B gross annual salary", 28500), careA: price("Option A monthly childcare", 1040),
    careB: price("Option B monthly childcare", 670), costsA: price("Option A monthly other work costs", 180),
    costsB: price("Option B monthly other work costs", 115), second: price("Other monthly household net income in A", 0),
    otherOption: select("Other household income in B", "same", [["same", "Same as A"], ["different", "Use the amount below"]]),
    next: price("Other monthly household net income in B, if different", 0),
    hours: number("Extra weekly personal hours in option B", 7.5, 168), weeks, ...payroll }, v => {
    const a = net(v.salary, v) / 12 - v.careA - v.costsA + v.second;
    const b = net(v.proposed, v) / 12 - v.careB - v.costsB + (v.otherOption === "different" ? v.next : v.second);
    const t = v.hours * v.weeks;
    return [money("Monthly household cash A after listed costs", a), money("Monthly household cash B after listed costs", b),
      ...pair("Household cash change from A to B", (b - a) * 12), qty("Personal time gained in option B", t, "hours/year"),
      money("Cash cost per extra hour of personal time", divide((a - b) * 12, t))];
  }, careNote + " For other household income, enter take-home figures only. The second person's tax and benefit rules are not modelled.", true);

  model("returnWork", { salary, remaining: number("Months working in this tax year", 7, 12, 1),
    prior: price("Actual gross taxable pay earlier in this tax year", 7400),
    nonReturn: price("Net monthly income instead of returning (same months)", 550),
    cost: price("Monthly childcare plus work costs on return", 850),
    start: price("One-off return costs", 200), ...payroll }, v => {
    const gross = v.salary * v.remaining / 12;
    const startNet = net(v.prior, v), extra = net(gross + v.prior, v) - startNet;
    const cash = extra - (v.cost + v.nonReturn) * v.remaining - v.start;
    return [money("Gross salary earned in remaining months", gross), money("Estimated incremental take-home from work", extra),
      money("Return-to-work cash change over remaining months", cash),
      money("Average cash change per returning month", divide(cash, v.remaining))];
  }, careNote + " Annualised adjustments cannot replicate pay-period NI, student loans or pension changes on return. Use your actual taxable pay to date and compare the same remaining months.", true);

  function evaluate(key, values = {}) {
    const spec = defs[key];
    if (!Object.hasOwn(defs, key)) throw new RangeError("Unknown calculation.");
    const active = Object.entries(spec.fields).filter(([, field]) => field);
    for (const name of Object.keys(values)) expect(Boolean(spec.fields[name]), "Unknown field: " + name);
    const v = Object.fromEntries(active.map(([name, field]) => {
      const value = values[name] ?? field.value;
      if (field.choices) expect(field.choices.some(([id]) => id === value), "Select a valid " + field.label + ".");
      else expect(Number.isFinite(value) && value >= field.min && value <= field.max &&
        (field.step !== 1 || Number.isInteger(value)), "Check the value for " + field.label + ".");
      return [name, value];
    }));
    const rows = spec.calculate(v);
    for (const [, value] of rows) expect(value === null || Number.isFinite(value), "The result is outside the supported range.");
    return rows;
  }

  return { defs, evaluate, grossNeeded, net, pay, payroll, payNote, holidayNote, careNote, timeNote, number, select, model, salary, weeks, days, hours,
    price, share, money, qty, pair, divide, expect };
});
