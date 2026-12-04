# Search Console monitoring

Use English-language Search Console exports. These scripts run locally; they do not sign in, submit any sitemap, or need an API key. They output JSON suitable for reading or storing. Do not commit real exports or put them in the published directory.

```text
node scripts/analyze-gsc-export.js performance latest-7.zip previous-7.zip 7
node scripts/analyze-gsc-export.js performance latest-28.zip previous-28.zip 28
node scripts/analyze-gsc-export.js indexing coverage.zip
node scripts/analyze-gsc-export.js indexing coverage.zip issue-examples.json
```

Exports may be CSV, ZIP (platform `tar` must read ZIP) or directories of CSVs. The performance windows need matching property, search type and filters. Export two consecutive completed date ranges, not Search Console's comparative-column format. Include `Chart.csv` for date validation and property totals, `Pages.csv`, `Countries.csv`, `Devices.csv` and `Queries.csv` as available. A single export also works for a snapshot.

`WORTHMYTIME_INVENTORY` can point at the inventory next to a staged release. Otherwise the full `docs/publication-inventory.csv` is used. A table entry that cannot be joined to the site's exact canonical URL is unmatched; redirects and parameter URLs are not silently assigned to a cohort. CTR is a ratio; compare position with impressions, query and landing-page context. The report highlights observed growth, visibility losses, newly visible pages, positions 4–20 and rows with at least 100 impressions and below 2% CTR. These cutoffs are triage heuristics, not performance forecasts. Traffic is one input to a commercial review, not permission to activate ads or affiliate offers.

Standard Query and Page exports do not join. To review potential cannibalisation, add a separate `query-page.csv` (Query, Page, Clicks, Impressions, Position) from a correctly filtered dataset to the export directory. The report flags multiple pages for a query only when the supplied paired rows show it. This is an investigation list, not proof of harm. Missing paired data is reported as null.

Indexing charts report the last dated snapshot. The optional JSON maps each issue label to a separate example URL export, for example `{"Crawled – currently not indexed":"crawled-examples.zip"}`. Example counts are samples. Use filter-by-sitemap exports for cohort totals and do not apply sample rates to the entire site. Save weekly and 28-day comparisons before expanding another cohort. Inspect original URLs losing traffic, high-impression commute pages, and exclusion spikes rather than judging the site by average position alone.

See [Google's export limits](https://support.google.com/webmasters/answer/12919797) and [Page indexing definitions](https://support.google.com/webmasters/answer/7440203). A missing row does not establish zero traffic or nonindexing.
