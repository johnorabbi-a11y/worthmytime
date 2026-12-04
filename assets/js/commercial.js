(function () {
  "use strict";
  const placement = document.querySelector("[data-work-commercial]");
  if (!placement) return;
  const ad = placement.querySelector("[data-work-ad]");
  let analytics = false;
  window.addEventListener("worthmytime:consent", event => {
    analytics = event.detail?.analytics === true;
    if (!ad) return;
    ad.hidden = event.detail?.marketing !== true;
    if (ad.hidden) ad.replaceChildren();
    else window.dispatchEvent(new CustomEvent("worthmytime:ad-slot", { detail: { slot: ad } }));
  });
  placement.addEventListener("click", event => {
    if (analytics && placement.dataset.engagement === "on" && event.target.closest("[data-commercial-link]")) {
      window.dispatchEvent(new CustomEvent("worthmytime:commercial-engagement", { detail: { type: "sponsored-link" } }));
    }
  });
})();
