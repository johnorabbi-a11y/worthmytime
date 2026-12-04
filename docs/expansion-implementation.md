# WorthMyTime expansion implementation

**4 December 2026. Prepared locally; not committed, pushed, or deployed.**

## Baseline and priorities

The existing checkout is `johnorabbi-a11y/worthmytime`, branch `main`, baseline commit `4ffdb0405d21f0493d040538f293c41b838d8981`. It was clean at the start. The site is plain HTML, CSS and JavaScript with GitHub Pages branch publishing, the apex CNAME, `.nojekyll`, an annualised UK 2026/27 tax module and an older one-off cohort generator. There was no dependency install or app server. The starting flat sitemap listed **115** canonical routes. A baseline crawl found no missing links, canonicals or orphan pages; max depth was three. The legacy comparison audit reported 1,272 high-similarity pairs. Most shared components are harmless, but many generic introductions and worked paragraphs did not address their individual decision.

The brief reported 91 organic clicks from 6,337 impressions in December's 28-day period, versus 47 from 4,125 in the prior November report. Those are supplied historical figures, not a fresh Search Console pull. The only raw export available locally was older indexing coverage. Its latest populated chart row, 21 August 2026, reported 12 indexed and 2 not indexed; it reported two discovered/not indexed. No December query, landing page, device or geography export was available to verify the reported 36 seven-day clicks, UK share or CTR changes. Commute cost's supplied 3 clicks from 732 impressions is a prioritisation signal; without query data it does not establish the cause. The implementation fixed the calculator's input/result alignment and preserved its URL and metadata.

The material baseline issue was functionality. Buying Annual Leave was an informational page despite the calculator title; unpaid leave, commute cost, offer comparison and other tools reused a generic two-salary difference. Four otherwise distinct original forms had default values that failed HTML step validation. The solution was to replace the unfit forms in place, fix the four defaults and retain the surrounding brand and established routes.

## Publication inventory

| Cluster | Added calculators | Added worked decisions | Added hubs |
| --- | ---: | ---: | ---: |
| Annual leave | 5 | 18 | 0 |
| Reducing hours | 1 | 15 | 0 |
| Commuting and remote work | 4 | 14 | 0 |
| Job offers | 0 | 14 | 0 |
| Overtime and shifts | 1 | 17 | 0 |
| Benefits and pensions | 2 | 13 | 0 |
| Working patterns and time | 4 | 11 | 1 |
| Childcare and employment | 3 | 11 | 1 |
| **Added** | **20** | **113** | **2** |

**Full: 250 canonicals, including all 115 originals.** First stage: **154** canonicals (115 originals plus 39 annual leave and reduced-hours pages). The original canonical set exactly matched the baseline Git sitemap. No redirects, removals, rename, new domain or change to deployment configuration. CNAME and `.nojekyll` are preserved; the build also copies supported root verification files if present.

The authoritative [publication inventory](publication-inventory.csv) enumerates every approved URL; [the catalogue](../scripts/catalogue.js) holds the decisions, actual source/assumption keys and alternative cases. [Candidate decisions](expansion-decisions.md) records the boundaries and deferred or rejected families. Worked examples aren't clones of a live form; each has a computed result without JavaScript and links to an editable calculator or the appropriate decision hub. Examples to inspect:

- `/four-on-six-off-annual-rota/`: precise leap-year shift, weekend and time counts from a real rota phase.
- `/holiday-purchase-net-pay-deduction/`: separates a gross reduction from a cash quote deducted after tax.
- `/thirty-hour-offer-with-protected-pay/`: contrasts pro rata with a protected-pay offer, taking costs and time into account.
- `/ev-commuting-cost-calculator/`: separates charging tariffs, losses, mileage costs and parking.
- `/full-time-or-part-time-after-childcare/`: compares household cash at two childcare bills, optionally including a different confirmed other net income.
- `/unpaid-lunch-true-hourly-cost/`: compares pay per paid hour with pay per hour of time committed.

Twenty-two existing pages gained specific working forms, including holiday purchase, unpaid leave, purchase vs unpaid leave, commute cost and time, remote/office, working-from-home savings, shift allowances and matching, compare jobs, break-even, bonus vs salary and total compensation. The original reduced-hours, overtime, pay-rise and true-hourly calculators retain their features and now accept their example inputs. The reduced-hours tool also links to the childcare, commuting, pension and leave decisions.

## Accuracy, assumptions and review

The scripts render and recalculate from 34 shared decision models. Independent fixtures cover UK taxable bands and allowance taper, NI threshold, Scotland, net-pay and salary-sacrifice pension, limiting relief-at-source treatment to the modelled relief, undergraduate and postgraduate loans, gross-to-net inversion, partial/zero income, holiday deduction and entitlement, pay-period holiday rounding, calendar anchor/leap year and night counts, expense and fuel conversions, commuting choices, job and household comparisons, and malformed or out-of-range values. Every approved scenario and alternative is run through the same validation used by the browser, and an alternative must change a result.

Sources checked for this release:

- [HMRC employer thresholds for 6 April 2026 to 5 April 2027](https://www.gov.uk/guidance/rates-and-thresholds-for-employers-2026-to-2027), including Scottish bands and Class 1 NI, and [SLC repayment guidance](https://www.gov.uk/repaying-your-student-loan/what-you-pay). Net-pay and salary-sacrifice treatment are separate; see [HMRC salary sacrifice](https://www.gov.uk/guidance/salary-sacrifice-and-the-effects-on-paye).
- [GOV.UK holiday entitlement](https://www.gov.uk/holiday-entitlement-rights), [Acas entitlement guidance](https://www.acas.org.uk/checking-holiday-entitlement), [leaving employment](https://www.gov.uk/holiday-entitlement-rights/taking-holiday-before-leaving-a-job) and [irregular-hours/part-year guidance](https://www.gov.uk/government/publications/simplifying-holiday-entitlement-and-holiday-pay-calculations/holiday-pay-and-entitlement-reforms-from-1-january-2024). Examples distinguish Great Britain statutory entitlement from contractual leave and quoted employer prices. Eligible accrual uses the 12.07% pay-period rule and per-period rounding, not a single rounded annual number.
- [Acas flexible working](https://www.acas.org.uk/flexible-working), [GOV.UK overtime rights](https://www.gov.uk/overtime-your-rights), [working hours](https://www.gov.uk/maximum-weekly-working-hours) and [The Pensions Regulator on contribution bases](https://www.thepensionsregulator.gov.uk/en/employers/new-employers/im-an-employer-who-has-to-provide-a-pension/choose-a-pension-scheme/understanding-your-costs/making-contributions-to-your-pension-scheme). Premiums, matching, eligibility and scheme costs are not presumed. The tax calculator is not payroll withholding or an estimate of a defined benefit pension.
- [GOV.UK childcare support](https://www.gov.uk/childcare-calculator), [maternity leave and pay](https://www.gov.uk/maternity-pay-leave) and [company benefits](https://www.gov.uk/tax-company-benefits) provide references rather than inferred eligibility. Use actual paid costs and income; policy amounts, benefit taper and benefits-in-kind tax calculations are out of scope.

New payroll-capable forms show the 2026/27 scope and support Scottish Income Tax. Older bespoke tools remain England, Wales and Northern Ireland as disclosed. Calculations are annualised estimates: multiple jobs, irregular deductions, individual codes, salary sacrifice eligibility, extra pension tax relief, contractual pensionability and childcare support can change real payslips. No calculator estimates future tax-year rules or claims to be human reviewed by a qualified adviser. The privacy, corrections, contact, terms and commercial disclosure sections were added to existing trust routes.

## SEO, linking and technical QA

Review used [Google Search Essentials](https://developers.google.com/search/docs/essentials), [spam policies](https://developers.google.com/search/docs/essentials/spam-policies), [helpful content](https://developers.google.com/search/docs/fundamentals/creating-helpful-content), [generative AI guidance](https://developers.google.com/search/docs/fundamentals/using-gen-ai-content), the [SEO Starter Guide](https://developers.google.com/search/docs/fundamentals/seo-starter-guide) and [canonical guidance](https://developers.google.com/search/docs/crawling-indexing/consolidate-duplicate-urls). Search demand is not assumed from template similarity or numeric differences. Common quantities go into editable fields; as an example, there is no page for every possible number of commuting miles. All new scenarios passed exact intent/input fingerprint checks. Their assumptions and editorial consequences are distinct, but that is not evidence of Google indexing or ranking. Original near-overlap between pay/commute and reduced-hours pages remains a Search Console review task; preserve the originals until query-to-page evidence justifies a change.

The full and staged crawls found zero broken internal links, no orphans, unique required metadata, aligned canonicals, valid JSON-LD, no unexpected noindex, and max depth three. The sitemap index has nine children in full and three in the tested stage. No false blanket lastmod: only the revised trust pages and upgraded calculators carry a recorded date. Main results are static in the initial HTML, and edited values do not create public URLs. New pages have accurate WebPage/BreadcrumbList labels and WebApplication only for functional forms. Organization/WebSite identify the brand; presentation of calculation results is not a professional endorsement. There are no new cross-domain footer promotions.

Chrome checked **21 representative routes at 375, 768 and 1280 px** including every major cluster and original tools. There was no page overflow or console error. Checked labels, invalid inputs, reset, disabled no-JavaScript controls with static results, result recalculation, query clean canonicals, trailing-slash redirect and a custom 404 via a local server. Original browser inputs were tested with their actual defaults. These were browser samples and automated checks, not manual audits of every page or WCAG conformance certification.

## Performance and hosting

The full static build took **0.57 seconds** in the measured run and was **2,627,115 raw bytes**, **929,155 bytes ZIP**. The staged build took **0.49 seconds** and was **1,851,672 raw bytes**, **628,518 bytes ZIP**. Both archives were checked for the expected HTML inventory and for CNAME and `.nojekyll`; Git metadata, source reports and scripts used only for generation are not packaged. Browser JavaScript is local and only interactive pages load the new model and controller. No external font downloads, frameworks, runtime dependencies or commercial network calls.

Unthrottled local Chromium's maximum observed LCP was **120 ms** (60 measurements) and observed CLS was **0**. INP, live cache headers, real mobile network and field metrics were not measured. These lab figures are not a real-user performance claim.

GitHub confirmed Pages and Issues are enabled and its existing `main` Pages builds had completed. No repository workflow or hosting configuration was changed. Both archives are comfortably below the [current Pages limits](https://docs.github.com/en/pages/getting-started-with-github-pages/github-pages-limits); confirmed remote repository size as reported by the GitHub API was 297 KB before this change. Public homepage content was visible using the web fetcher. The managed workstation could not validate the live custom-domain HTTPS chain, so apex/www redirects, live caching and post-deployment status remain unverified. Do not infer that this workstation result proves an origin certificate fault. Verify from a trusted client before deployment or indexing submission.

## Monitoring, monetisation and rollout

The [Search Console guide](search-console-monitoring.md) documents CSV/ZIP input and 7-/28-day comparisons, geography and device, optional paired query analysis and indexing exclusions per cohort. The [commercial opportunity map](monetisation-readiness.md) explains what to consider and what to hold. No ads, affiliate offers, pixels, consent-dependent tracking, provider application, signup or submission is part of this release.

1. Verify live domain/TLS and publishing source. Export current Search Console pages, queries, country/device and index coverage. Retain the previous successful artifact and a Git reference to the known-good revision.
2. Recommended initial release: the **154-page leave-and-hours build**, if those expansion pages are not already published. Releases from a broader active inventory must not withdraw URLs merely to stage. The highest reported demand is in leave and reduced hours, and the fixed original commute and comparison tools are also in this stage.
3. Publish only the selected static directory after explicit approval using the existing hosting configuration. Check homepage, established high-traffic routes, added pages, real HTTP 404, redirects, sitemap index and each child sitemap over trusted HTTPS. Submit the sitemap index after live checks. Add cohorts based on financial QA, existing-page retention and indexing observations, not an arbitrary number of impressions.
4. For rollback, redeploy the prior complete artifact and its matching sitemap. If publishing from a Git branch, revert the release commit and push a normal revert, not a reset of shared history. Keep the existing CNAME and verification files. Reverify a sampled set of public URLs and the sitemap.

**Remaining limitations:** current GSC performance is user-reported, no query-page data was supplied, the managed workstation's live TLS check is unresolved, complex statutory/benefit cases stay out of scope, and there was no full screen-reader or field Core Web Vitals audit. A report of a material accuracy issue should hold the affected cohort pending source verification and a regression test.
