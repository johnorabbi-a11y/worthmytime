const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');

const maxBuffer = 16 * 1024 * 1024;
function parseCsv(text) {
  const records = [];
  let row = [], field = '', quoted = false;
  function nextRow() {
    row.push(field);
    if (row.some(Boolean)) records.push(row);
    row = []; field = '';
  }
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (quoted && ch === '"' && text[i + 1] === '"') { field += '"'; i++; }
    else if (ch === '"') quoted = !quoted;
    else if (!quoted && ch === ',') { row.push(field); field = ''; }
    else if (!quoted && /[\r\n]/.test(ch)) {
      if (ch === '\r' && text[i + 1] === '\n') i++;
      nextRow();
    } else field += ch;
  }
  if (quoted) throw new Error('Unclosed CSV quote');
  nextRow();
  const headers = (records.shift() || []).map((name, index) => (index ? name : name.replace(/^\ufeff/, '')).trim());
  return records.map(values => Object.fromEntries(headers.map((name, index) => [name, values[index]?.trim() ?? ''])));
}

function readExports(input) {
  const full = path.resolve(input);
  const result = new Map();
  const add = (file, raw) => {
    const name = path.basename(file).toLowerCase();
    if (result.has(name)) throw new Error('Duplicate CSV name: ' + name);
    result.set(name, parseCsv(raw));
  };
  if (fs.statSync(full).isDirectory()) {
    for (const file of fs.readdirSync(full, { withFileTypes: true })) {
      if (file.isFile() && /\.csv$/i.test(file.name)) add(file.name, fs.readFileSync(path.join(full, file.name), 'utf8'));
    }
  } else if (/\.zip$/i.test(full)) {
    // Stream selected files; never extract paths or write archive contents to disk.
    const tar = args => execFileSync('tar', args, { encoding: 'utf8', maxBuffer });
    for (const file of tar(['-tf', full]).split(/\r?\n/).filter(name => /\.csv$/i.test(name))) {
      if (!/^(?:\.\/)?[\w .\-()/]+$/.test(file) || file.split('/').includes('..')) throw new Error('Unexpected ZIP entry: ' + file);
      add(file, tar(['-xOf', full, '--', file]));
    }
  } else if (/\.csv$/i.test(full)) add(full, fs.readFileSync(full, 'utf8'));
  else throw new Error('Expected CSV, ZIP or a directory of CSV files');
  if (!result.size) throw new Error('No CSV exports found in ' + input);
  return result;
}

function value(row, ...keys) {
  const match = Object.keys(row).find(name => keys.some(key => name.toLowerCase() === key.toLowerCase()));
  return match ? row[match] : undefined;
}
function number(input) {
  if (input === undefined || !String(input).trim()) return null;
  const parsed = Number(String(input).replaceAll(',', ''));
  return Number.isFinite(parsed) ? parsed : null;
}
const initial = () => ({ impressions: 0, clicks: 0, weighted: 0, weighedImpressions: 0, pagesWithImpressions: 0, pagesWithClicks: 0 });
function metrics(row) {
  const impressions = number(value(row, 'Impressions')), clicks = number(value(row, 'Clicks'));
  return { impressions, clicks, ctr: impressions && clicks !== null ? clicks / impressions : null,
    averagePosition: number(value(row, 'Position', 'Average position')) };
}
function total(rows, pages = false) {
  const s = initial();
  for (const row of rows) {
    s.impressions += row.impressions ?? 0;
    s.clicks += row.clicks ?? 0;
    if (row.averagePosition > 0 && row.impressions > 0) {
      s.weighted += row.averagePosition * row.impressions;
      s.weighedImpressions += row.impressions;
    }
    if (pages && row.impressions > 0) s.pagesWithImpressions++;
    if (pages && row.clicks > 0) s.pagesWithClicks++;
  }
  const { clicks, impressions, pagesWithImpressions, pagesWithClicks } = s;
  return { clicks, impressions, ctr: impressions ? clicks / impressions : null,
    averagePosition: s.weighedImpressions ? s.weighted / s.weighedImpressions : null,
    ...(pages ? { pagesWithImpressions, pagesWithClicks } : {}) };
}
function group(rows, key) {
  const grouped = new Map();
  for (const row of rows) {
    if (!grouped.has(row[key])) grouped.set(row[key], []);
    grouped.get(row[key]).push(row);
  }
  return Object.fromEntries([...grouped].map(([name, list]) => [name, total(list, true)]));
}

function canonical(input) {
  try {
    const url = new URL(input);
    if (url.origin !== 'https://worthmytime.co.uk' || url.search || url.hash || !url.pathname.endsWith('/')) return null;
    return url.href;
  } catch { return null; }
}

function performance(files, catalogue) {
  const csv = [...files.values()];
  const pagesRaw = files.get('pages.csv') || csv.find(rows => rows[0] && value(rows[0], 'Top pages', 'Page') !== undefined && value(rows[0], 'Impressions') !== undefined);
  const dates = files.get('chart.csv')?.filter(row => value(row, 'Date') && value(row, 'Impressions') !== undefined);
  const countries = files.get('countries.csv');
  const devices = files.get('devices.csv');
  const queries = files.get('queries.csv');
  const queryPages = files.get('query-page.csv');
  if (!pagesRaw && !dates && !countries && !queries && !devices) throw new Error('No recognized English Search Console performance tables');
  const pageRows = pagesRaw?.map(row => {
    const page = value(row, 'Top pages', 'Page', 'URL');
    const info = catalogue.get(canonical(page));
    return { page, cohort: info?.cohort || 'unmatched', category: info?.category || 'unmatched', ...metrics(row) };
  });
  const dateStops = [...new Set((dates || []).map(row => value(row, 'Date')))].sort();
  const queryGroups = new Map();
  for (const row of queryPages || []) {
    const query = value(row, 'Query', 'Top queries')?.toLowerCase();
    const page = canonical(value(row, 'Page', 'URL', 'Top pages'));
    const m = metrics(row);
    if (!query || !page || m.impressions < 10) continue;
    if (!queryGroups.has(query)) queryGroups.set(query, new Map());
    queryGroups.get(query).set(page, { page, ...m });
  }
  return {
    dates: dateStops.length ? { start: dateStops[0], end: dateStops.at(-1), rows: dateStops.length } : null,
    propertyChart: dates?.length ? total(dates.map(metrics)) : null,
    pageTable: pageRows ? {
      visibleRows: pageRows.length, ...total(pageRows, true), cohorts: group(pageRows, 'cohort'),
      categories: group(pageRows, 'category'),
      highImpressionsLowCtr: pageRows.filter(row => row.impressions >= 100 && row.clicks / row.impressions < 0.02)
        .sort((a, b) => b.impressions - a.impressions).slice(0, 30),
      positions4To20: pageRows.filter(row => row.averagePosition >= 4 && row.averagePosition <= 20)
        .sort((a, b) => b.impressions - a.impressions).slice(0, 30),
      audienceTriageForCommercialReview: pageRows.filter(row => ['offers', 'travel', 'benefits'].includes(row.category) && row.impressions >= 100)
        .sort((a, b) => b.impressions - a.impressions).slice(0, 20)
    } : null,
    countries: countries?.map(row => ({ country: value(row, 'Country'), ...metrics(row) })) ?? null,
    devices: devices?.map(row => ({ device: value(row, 'Device'), ...metrics(row) })) ?? null,
    topQueries: queries?.slice(0, 25) ?? null,
    potentialQueryOverlap: queryPages ? [...queryGroups].filter(([, matches]) => matches.size > 1)
      .map(([query, matches]) => ({ query, pages: [...matches.values()] })).slice(0, 30) : null,
    pageRows: pageRows ?? null
  };
}

function compare(current, prior, days) {
  if (![7, 28].includes(days)) throw new Error('Compare 7 or 28 complete days.');
  const day = 86400000;
  const start = range => Date.parse(range?.start);
  const end = range => Date.parse(range?.end);
  if (![current.dates, prior.dates].every(range => end(range) - start(range) === (days - 1) * day && range.rows === days) ||
      start(current.dates) - end(prior.dates) !== day) throw new Error('Chart exports must have consecutive complete ' + days + '-day windows.');
  const earlier = new Map(prior.pageRows?.map(row => [row.page, row]));
  const changes = (current.pageRows || []).flatMap(row => earlier.has(row.page) ?
    [{ ...row, clickChange: row.clicks - earlier.get(row.page).clicks, impressionChange: row.impressions - earlier.get(row.page).impressions }] : []);
  const categories = current.pageTable?.categories || {};
  const earlierCategories = prior.pageTable?.categories || {};
  return {
    days, fastestGrowingObservedCategories: Object.entries(categories).filter(([name]) => earlierCategories[name]).map(([name, row]) => ({
      name, clickChange: row.clicks - earlierCategories[name].clicks, impressionChange: row.impressions - earlierCategories[name].impressions
    })).sort((a, b) => b.impressionChange - a.impressionChange),
    establishedPagesLosingClicks: changes.filter(row => row.cohort === 'established' && row.clickChange < 0)
      .sort((a, b) => a.clickChange - b.clickChange).slice(0, 30),
    fastestGrowingObservedPages: changes.filter(row => row.clickChange > 0).sort((a, b) => b.clickChange - a.clickChange).slice(0, 30),
    pagesLosingVisibility: changes.filter(row => row.impressionChange < 0).sort((a, b) => a.impressionChange - b.impressionChange).slice(0, 30),
    newlyVisibleInExport: current.pageRows && prior.pageRows ? current.pageRows.filter(row => row.impressions > 0 &&
      !(earlier.get(row.page)?.impressions > 0)).sort((a, b) => b.impressions - a.impressions).slice(0, 30) : null
  };
}

function indexing(files, catalogue, samples) {
  const all = [...files.values()].flat();
  const chart = all.filter(row => value(row, 'Date') && value(row, 'Indexed') !== undefined).sort(
    (a, b) => value(b, 'Date').localeCompare(value(a, 'Date')))[0];
  const issueRows = all.filter(row => value(row, 'Reason', 'Issue', 'Why pages aren\'t indexed') && value(row, 'Pages') !== undefined);
  const reasons = issueRows.map(row => ({ reason: value(row, 'Reason', 'Issue', 'Why pages aren\'t indexed'),
    pages: number(value(row, 'Pages')) }));
  const patterns = { discovered: /discovered.*not indexed/i, crawled: /crawled.*not indexed/i,
    duplicateCanonical: /duplicate|alternate page.*canonical/i, soft404: /soft 404/i, serverError: /server error|\b5xx\b/i };
  const exclusions = Object.fromEntries(Object.entries(patterns).map(([key, pattern]) => {
    const matches = reasons.filter(issue => pattern.test(issue.reason) && issue.pages !== null);
    return [key, matches.length ? matches.reduce((sum, issue) => sum + issue.pages, 0) : null];
  }));
  const exampleGroups = Object.entries(samples || {}).map(([reason, filename]) => {
    const urls = new Set([...readExports(filename).values()].flat().map(row => value(row, 'URL', 'Page')).filter(Boolean));
    const buckets = {};
    for (const url of urls) {
      const info = catalogue.get(canonical(url));
      const label = info ? `${info.cohort} / ${info.category}` : 'unmatched';
      buckets[label] = (buckets[label] || 0) + 1;
    }
    return { reason, sampledUrls: urls.size, buckets };
  });
  if (!chart && !reasons.length && !exampleGroups.length) throw new Error('No recognized English page indexing tables');
  return { snapshot: chart ? { date: value(chart, 'Date'), indexed: number(value(chart, 'Indexed')),
    notIndexed: number(value(chart, 'Not indexed', 'Non-indexed')) } : null, reasons, exclusions, exampleGroups };
}

function main(args) {
  const [mode, input, third, fourth] = args;
  if (!input || !['performance', 'indexing'].includes(mode)) {
    throw new Error('Usage: node scripts/analyze-gsc-export.js performance EXPORT [PRIOR_EXPORT 7|28] | indexing EXPORT [EXAMPLE_EXPORTS.json]');
  }
  const manifest = process.env.WORTHMYTIME_INVENTORY || path.join(__dirname, '..', 'docs', 'publication-inventory.csv');
  const catalogue = new Map(parseCsv(fs.readFileSync(manifest, 'utf8')).map(row => [row.canonical, row]));
  const files = readExports(input);
  const caveats = ['Visible URL, country and query tables can be truncated; absence is not zero traffic or proof of nonindexing.',
    'Indexing reason samples are not complete cohort counts. Run a separately filtered sitemap export for cohort totals.',
    'Average position is impression-weighted within the supplied table. Do not compare unrelated exports or use position in isolation.'];
  if (mode === 'indexing') {
    const config = third ? JSON.parse(fs.readFileSync(third, 'utf8')) : undefined;
    console.log(JSON.stringify({ caveats, ...indexing(files, catalogue, config) }, null, 2));
  } else {
    const current = performance(files, catalogue);
    const previous = third ? performance(readExports(third), catalogue) : null;
    const comparison = previous ? compare(current, previous, Number(fourth)) : null;
    if (comparison) {
      const { GSC_INDEXED_NOW, GSC_INDEXED_PRIOR } = process.env;
      if (Boolean(GSC_INDEXED_NOW) !== Boolean(GSC_INDEXED_PRIOR)) throw new Error('Supply both indexed URL samples, or neither.');
      const sampledUrls = input => new Set([...readExports(input).values()].flat()
        .map(row => canonical(value(row, 'URL', 'Page', 'Top pages'))).filter(Boolean));
      const now = GSC_INDEXED_NOW ? sampledUrls(GSC_INDEXED_NOW) : null;
      const prior = GSC_INDEXED_PRIOR ? sampledUrls(GSC_INDEXED_PRIOR) : null;
      const old = new Map(previous.pageRows?.map(row => [row.page, row.impressions]));
      comparison.newInIndexedSampleAndGainingVisibility = now && prior && current.pageRows && previous.pageRows ?
        current.pageRows.filter(row => now.has(row.page) && !prior.has(row.page) &&
          old.has(row.page) && row.impressions > old.get(row.page)).slice(0, 30) : null;
    }
    delete current.pageRows;
    if (previous) delete previous.pageRows;
    console.log(JSON.stringify({ caveats, current, previous, comparison }, null, 2));
  }
}

if (require.main === module) {
  try { main(process.argv.slice(2)); } catch (error) { console.error(error.message); process.exitCode = 1; }
}
module.exports = { parseCsv, readExports, performance, compare, indexing };
