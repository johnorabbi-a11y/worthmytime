# WorthMyTime Cohort 2 Controlled Expansion

## Summary

- URL count before: 60
- URL count after: 115
- Net new canonical URLs: 55
- New calculator/tool URLs: 8
- New guide/decision URLs: 47
- Existing evidence-led pages improved: 15
- Sitemap URLs: 115
- Canonical HTML files: 115
- Cohort status: Safe to deploy with similarity warning noted

## Existing Pages Improved

- /buying-annual-leave-calculator/
- /tools/total-compensation/
- /employer-pension-contribution-value/
- /tools/shift-allowance/
- /tools/commute-cost/
- /compare-two-job-offers/
- /night-shift-premium-worth-it/
- /dropping-one-day-a-week/
- /weekend-shift-premium/
- /job-closer-to-home-vs-higher-paying-job/
- /tools/four-day-week/
- /tools/overtime-worth/
- /better-pension-vs-higher-salary/
- /annual-commute-cost/
- /going-from-five-days-to-four/

## New URLs by Cluster

- Annual leave / time off: 7 net new URLs
- Shift work: 9 net new URLs
- Pensions / total reward: 6 net new URLs
- Commuting: 7 net new URLs
- WFH / hybrid: 5 net new URLs
- Reduced hours / four-day week: 5 net new URLs
- Job comparison: 6 net new URLs
- Pay rise / overtime / extra work: 10 net new URLs

## Pruned or Rejected

Eight pages were pruned after the first build because they were weaker than the cohort standard or too close to an existing route:

- /annual-leave-purchase-salary-impact/
- /shift-premium-percentage/
- /pension-match-value/
- /benefits-package-value/
- /hybrid-commute-savings/
- /commute-break-even-calculator/
- /five-days-vs-four-days/
- /total-compensation-comparison/

Eight additional opportunities were rejected before publication because they were quantity-only variants, outside the WorthMyTime employment-value boundary, or better handled by calculators.

## Internal Linking

Added compact contextual routing from:

- Homepage into representative Cohort 2 routes
- Annual leave hub
- Shift work hub
- Commuting hub
- Remote/hybrid hub
- Reduced-hours hub
- Job-change hub
- Total compensation hub
- Existing GSC-tested pages into closely related new routes

No footer link blocks or sitewide promotional routes were added.

## Technical QA

- Issues: 0
- Reachable URLs: 115/115
- Unreachable URLs: 0
- Orphans: 0
- Weak inbound URLs <=2 links: 31
- Average depth: 1.77
- Median depth: 2
- P95 depth: 2
- Max depth: 3
- Duplicate titles/metas/H1s: none reported as hard issues
- JSON-LD: valid
- JS syntax: passed
- Encoding/currency artefacts: none found
- Broken internal links/assets: none found

## Similarity Review

The audit reported 1272 high-similarity pairs. This is a warning, not a hard technical failure. The cause is the deliberately consistent WorthMyTime page frame and shared decision methodology across compact educational pages.

Risk classification: moderate. The cohort is still controlled and intent-led, but Cohort 3 should avoid adding more pages with the same frame until GSC shows which clusters deserve deeper, more bespoke pages.

## Portfolio Boundary Decisions

- Salary/take-home calculations link out contextually to AfterTaxTool where useful.
- Programmatic salary-by-amount content was rejected as a SalaryDecoded/AfterTaxTool responsibility.
- Credit, lending and car-finance content was rejected as CreditRoadmap territory.
- Pension-growth and investment-style content was rejected because WorthMyTime should stay focused on employment value.

## Deployment Recommendation

The cohort is safe to deploy if the similarity warning is accepted as a known editorial risk. The next observation window should focus on whether Google continues to send impressions to deep pages rather than the homepage.

Suggested commit message:

`WorthMyTime Cohort 2 controlled expansion`
