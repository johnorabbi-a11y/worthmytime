(function () {
  "use strict";
  const work = window.WorthMyTimeWork;
  if (!work) return;
  const pounds = new Intl.NumberFormat("en-GB", { style: "currency", currency: "GBP" });
  const number = new Intl.NumberFormat("en-GB", { maximumFractionDigits: 2 });
  function fieldText(value, unit) {
    if (value === null) return "Not applicable or outside range";
    if (unit === "money") return pounds.format(value === 0 ? 0 : value);
    return number.format(value) + (unit === "%" ? "%" : unit ? " " + unit : "");
  }
  document.querySelectorAll("[data-work-model]").forEach(form => {
    const spec = work.defs[form.dataset.workModel];
    const panel = document.getElementById(form.getAttribute("aria-controls"));
    if (!spec || !panel) return;
    const validation = form.querySelector("[data-work-error]");
    const rows = panel.querySelector("[data-work-rows]");
    const submit = form.querySelector("[type=submit]");
    function render() {
      const v = Object.fromEntries(Object.entries(spec.fields).filter(([, field]) => field).map(([key, field]) => [
        key, field.choices ? form.elements[key].value : form.elements[key].valueAsNumber
      ]));
      try {
        const results = work.evaluate(form.dataset.workModel, v);
        const fragment = document.createDocumentFragment();
        for (const [label, value, unit] of results) {
          const row = document.createElement("div");
          const term = document.createElement("dt");
          const detail = document.createElement("dd");
          term.textContent = label;
          detail.textContent = fieldText(value, unit);
          row.append(term, detail);
          fragment.append(row);
        }
        rows.replaceChildren(fragment);
        validation.hidden = true;
        validation.textContent = "";
        rows.hidden = false;
      } catch (error) {
        validation.textContent = error instanceof RangeError ? error.message : "The estimate could not be calculated.";
        validation.hidden = false;
        rows.hidden = true;
      }
    }
    form.addEventListener("submit", event => { event.preventDefault(); render(); });
    form.addEventListener("reset", () => requestAnimationFrame(render));
    submit.disabled = false;
    const copy = panel.querySelector("[data-work-copy]");
    if (copy && navigator.clipboard && window.isSecureContext) {
      copy.hidden = false;
      const status = panel.querySelector("[data-work-copy-status]");
      copy.addEventListener("click", async () => {
        if (rows.hidden) return;
        try {
          const report = [...rows.children].map(row => row.firstElementChild.textContent + ": " + row.lastElementChild.textContent);
          await navigator.clipboard.writeText(["WorthMyTime estimate", ...report, "Illustration only. Not personalised advice."].join("\n"));
          status.textContent = "Copied";
        } catch {
          status.textContent = "Copy unavailable";
        }
      });
    }
  });
})();
