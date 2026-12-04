# WorthMyTime

Static UK employment decision calculators and worked comparisons. No runtime dependencies, backend or API keys.

## Build and check

```text
node scripts/test-calculations.js
node scripts/build.js --write
node scripts/audit.js
node scripts/build.js --output release-full
node scripts/audit.js release-full
node scripts/build.js --output release-leave-hours --cohorts leave,hours
node scripts/audit.js release-leave-hours
node scripts/test-browser.js release-full
```

Output paths must not already exist. The browser check needs Playwright and Chrome; set `PLAYWRIGHT_MODULE` and `CHROMIUM_PATH` for an existing installation. It runs a loopback server and stops it when done. The site needs only a static HTTP host, not Node in production. Use the contents of the selected build as the site root; root-relative navigation is not intended for `file://` previews. Build commands never push or deploy.

The 115 established URLs are always published. Choose any comma-separated combination of `leave,hours,travel,offers,shifts,benefits,time,care` for staged output; `established` builds only the established pages with the calculator fixes. The deployment directory never includes the adjacent inventory CSV or the source repository. Do not run the archived Cohort 2 generation scripts on the new sitemap index.

## Add or revise a decision

1. Search the established sitemap and [publication inventory](docs/publication-inventory.csv) for an owner. Reuse it rather than publishing synonyms or simple salary/quantity variants.
2. Add a distinct model to [work-value.js](assets/js/work-value.js) only if existing fields and results do not answer it. Share payroll with the versioned UK module. Define units, bounds, missing and zero cases. Cross-check high-stakes assumptions against current official guidance.
3. Add the page in [catalogue.js](scripts/catalogue.js). Give it a specific decision, relevant source and practical caveat. For a worked comparison, pick an alternative that changes a meaningful assumption, not just the name of the decision. Use an existing editable model for arbitrary values.
4. Add an independently calculated regression case. Rebuild full and staged, validate the sitemap and links, and test at mobile and desktop widths before proposing deployment. Update publication dates only after a meaningful revision.

[Implementation report](docs/expansion-implementation.md) · [Candidate decisions](docs/expansion-decisions.md) · [Search Console reporting](docs/search-console-monitoring.md) · [Monetisation readiness](docs/monetisation-readiness.md)

