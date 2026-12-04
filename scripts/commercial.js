"use strict";

// Activating placements requires an approved provider, privacy review and consent integration.
const config = { ads: false, affiliates: false, engagement: false, adRoutes: [], offers: [] };

function placements(route, escape, settings = config) {
  const offers = settings.affiliates ? settings.offers.filter(offer => offer.route === route) : [];
  const ad = settings.ads && settings.adRoutes?.includes(route);
  if (!offers.length && !ad) return "";
  const links = offers.map(({ href, label }) => {
    if (new URL(href).protocol !== "https:") throw new Error("Sponsored links must use HTTPS");
    return `<li><a href="${escape(href)}" rel="sponsored noopener" data-commercial-link>${escape(label)}</a></li>`;
  }).join("");
  return `<aside class="container content work-commercial" data-work-commercial data-engagement="${settings.engagement ? "on" : "off"}" aria-label="Commercial resources">
    ${ad ? '<div class="work-ad"><div hidden data-work-ad aria-label="Advertisement"></div></div>' : ""}
  ${links ? '<h2>Sponsored resources</h2><p>WorthMyTime may receive a commission. This does not affect the results above.</p><ul>' + links + '</ul>' : ""}
  </aside><script src="/assets/js/commercial.js" defer></script>`;
}

module.exports = { placements };
