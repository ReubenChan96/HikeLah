// Compares lib/closures.ts with the pages it came from. Pure and tested; it
// never edits a closure. How the weekly check works: docs/closures.md.
import { createHash } from 'node:crypto';
import { plainText } from '../opendata/transform.mjs';

/** Flag a closure this many days before it ends, so a weekly run sees it twice. */
const ENDING_DAYS = 14;

// NParks gives each Rail Corridor notice a new address, so a new notice only
// shows up on the page that lists them.
const EXTRA_PAGES = [
  { name: 'NParks: Rail Corridor news', url: 'https://railcorridor.nparks.gov.sg/latest-news', trail: 'Rail Corridor' },
];

const MARKER = '<!-- hikelah-closure-check ';

const GROUPS = {
  ended: 'Ended: remove it, or extend the date if the page says so',
  ending: `Ends within ${ENDING_DAYS} days: is it being extended?`,
  changed: 'The page changed since we last checked it',
  everywhere: 'New on every NParks page',
  unread: "Couldn't confirm: open these by hand",
};

export const fingerprint = text => createHash('sha256').update(text).digest('hex').slice(0, 12);

// --- Reading a page -------------------------------------------------------

const SKIP = new Set(['script', 'style', 'noscript', 'template', 'svg']);
const INLINE = new Set(['a', 'abbr', 'b', 'em', 'font', 'i', 'mark', 'small', 'span', 'strong', 'sub', 'sup', 'svg', 'time', 'u', 'wbr']);
const CLOSURE_WORDS = /\b(clos(ed|ing|ures?)|diver(ted|sions?)|inaccessible|cordoned|works|alternative routes?|interim|reopen(s|ed|ing)?|completion)\b/i;
const END_DATE = /\b(from|until|till|to)\b.{0,12}\b(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\.? '?\d{2}/i;

/** Where the tag that opens at `at` ends, ignoring any ">" inside quotes. */
function tagEnd(html, at) {
  let quote = null;
  for (let i = at; i < html.length; i++) {
    const c = html[i];
    if (quote) { if (c === quote) quote = null; }
    else if (c === '"' || c === "'") quote = c;
    else if (c === '>') return i + 1;
  }
  return html.length;
}

/** A page's text, one line per block element. */
function blocks(html) {
  const lower = html.toLowerCase();
  let text = '';
  let i = 0;
  while (i < html.length) {
    const open = html.indexOf('<', i);
    if (open < 0) { text += html.slice(i); break; }
    text += html.slice(i, open);
    if (html.startsWith('<!--', open)) {
      const end = html.indexOf('-->', open + 4);
      i = end < 0 ? html.length : end + 3;
      continue;
    }
    const tag = /^<(\/?)([a-z][a-z0-9-]*)/.exec(lower.slice(open, open + 40));
    i = tagEnd(html, open);
    if (!tag) continue;
    if (!INLINE.has(tag[2])) text += '\n';
    if (!tag[1] && SKIP.has(tag[2]) && html[i - 2] !== '/') {
      const close = lower.indexOf(`</${tag[2]}`, i);
      i = close < 0 ? html.length : close;
    }
  }
  return text.split('\n');
}

/** The lines of a page that talk about a closure, in page order. */
export function noticeLines(html) {
  const lines = blocks(html).map(plainText);
  return [...new Set(lines.filter(l => CLOSURE_WORDS.test(l) || END_DATE.test(l)))];
}

// --- Deciding what needs a person -------------------------------------------

/** Every page to read: each source once, with its trails and its oldest check. */
export function pagesToRead(closures) {
  const pages = new Map();
  for (const c of closures) {
    const page = pages.get(c.source.url) ?? { name: c.source.name, url: c.source.url, trails: [], checkedOn: c.checkedOn };
    page.trails = [...new Set([...page.trails, ...c.trails])];
    if (c.checkedOn < page.checkedOn) page.checkedOn = c.checkedOn;
    pages.set(page.url, page);
  }
  for (const { name, url, trail } of EXTRA_PAGES) {
    const checks = closures.filter(c => c.trails.includes(trail)).map(c => c.checkedOn).sort();
    if (checks.length) pages.set(url, { name, url, trails: [trail], checkedOn: checks[0] });
  }
  return [...pages.values()];
}

const addDays = (day, n) => new Date(Date.parse(`${day}T00:00:00Z`) + n * 86_400_000).toISOString().slice(0, 10);

function dateFlags(closures, today) {
  const flags = [];
  for (const c of closures) {
    if (!c.until || c.until > addDays(today, ENDING_DAYS)) continue;
    const group = c.until < today ? 'ended' : 'ending';
    flags.push({ group, key: `${group}:${c.until}:${fingerprint(c.source.url + c.what)}`, closure: c });
  }
  return flags;
}

/** Lines on most of a site's pages: a banner, not a notice about one park. Null when too few pages were read to tell. */
function bannerLines(pages, readings) {
  const sites = new Map();
  for (const { url } of pages) {
    const r = readings[url];
    if (!r?.lines || r.file) continue;
    const host = new URL(url).hostname;
    sites.set(host, [...(sites.get(host) ?? []), r.lines]);
  }
  const enough = [...sites.values()].filter(read => read.length >= 3);
  if (!enough.length) return null;
  const banners = new Set();
  for (const read of enough) {
    for (const line of new Set(read.flat())) {
      if (read.filter(lines => lines.includes(line)).length > read.length / 2) banners.add(line);
    }
  }
  return [...banners];
}

/**
 * Everything a person should look at today, and the state the next run needs.
 *
 * `readings` maps a page to { lines } or { error }. `state` is what the last
 * run returned, or null. A page is compared with its wording when someone last
 * checked it: a later `checkedOn` accepts the page as it reads now. A page that
 * can't be read is always flagged and keeps its last good reading.
 */
export function checkClosures({ pages, closures, readings, state, today }) {
  const flags = dateFlags(closures, today);
  const next = { pages: {}, banners: state?.banners ?? null, flags: [] };
  let pagesRead = 0;
  let firstReadings = 0;

  const banners = bannerLines(pages, readings);
  const isBanner = new Set(banners);
  const knownBanners = new Set(state?.banners);
  if (banners) {
    const added = banners.filter(l => !knownBanners.has(fingerprint(l)));
    if (state?.banners && added.length) flags.push({ group: 'everywhere', key: `everywhere:${fingerprint(added.join())}`, added });
    // A banner taken off some pages but not all is still the banner we know.
    const seen = new Set(Object.values(readings).flatMap(r => r.lines ?? []).map(fingerprint));
    next.banners = [...new Set([...banners.map(fingerprint), ...[...knownBanners].filter(h => seen.has(h))])];
  }

  for (const page of pages) {
    const reading = readings[page.url] ?? { error: 'not read' };
    const known = state?.pages?.[page.url];
    const lines = (reading.lines ?? []).filter(l => !isBanner.has(l));
    if (!lines.length) {
      const reason = reading.error ?? 'it opened, but shows no closure wording, so the notice may be gone';
      flags.push({ group: 'unread', key: `unread:${page.url}`, page, reason });
      if (known) next.pages[page.url] = known;
      continue;
    }
    pagesRead++;
    if (!known) firstReadings++;
    if (!known || page.checkedOn > known.checkedOn) {
      next.pages[page.url] = { checkedOn: page.checkedOn, lines: lines.map(fingerprint) };
      continue;
    }
    next.pages[page.url] = known;
    const onPage = new Set(reading.lines.map(fingerprint));
    const added = lines.filter(l => !known.lines.includes(fingerprint(l)) && !knownBanners.has(fingerprint(l)));
    const gone = known.lines.filter(h => !onPage.has(h)).length;
    if (added.length || gone) {
      const key = `changed:${page.url}:${fingerprint(lines.join())}`;
      flags.push({ group: 'changed', key, page, added, gone, file: Boolean(reading.file) });
    }
  }

  next.flags = flags.map(f => f.key);
  const seen = new Set(state?.flags ?? []);
  return { today, flags, newFlags: flags.filter(f => !seen.has(f.key)), state: next, pagesRead, pageCount: pages.length, firstReadings };
}

// --- Writing it up ----------------------------------------------------------

const showDay = day =>
  new Date(`${day}T00:00:00Z`).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });

// Page text goes in a code span: GitHub won't turn it into a mention or a link.
const quote = line => `\`${(line.length > 240 ? `${line.slice(0, 239)}…` : line).replaceAll('`', "'")}\``;
const quotes = lines => [
  ...lines.slice(0, 5).map(l => `  - ${quote(l)}`),
  ...(lines.length > 5 ? [`  - and ${lines.length - 5} more`] : []),
];

function flagLines(flag) {
  if (flag.closure) {
    const { trails, what, until, source, checkedOn } = flag.closure;
    const when = `${flag.group === 'ended' ? 'Ended' : 'Ends'} ${showDay(until)}.`;
    return [`- **${trails.join(', ')}:** ${what} ${when} [${source.name}](${source.url}), last checked ${showDay(checkedOn)}.`];
  }
  if (flag.group === 'everywhere') return ['- Reported once, in case it affects our trails:', ...quotes(flag.added)];
  const { name, url, trails, checkedOn } = flag.page;
  const page = `- [${name}](${url}) (${trails.join(', ')}), last checked ${showDay(checkedOn)}`;
  if (flag.group === 'unread') return [`${page}: ${flag.reason}. This run only had its dates to go by.`];
  if (flag.file) return [`${page}: the notice file itself is different.`];
  const gone = flag.gone ? [`  - ${flag.gone} ${flag.gone === 1 ? 'line' : 'lines'} from last time gone or reworded`] : [];
  return [`${page}:`, ...quotes(flag.added), ...gone];
}

function flagSections(flags) {
  return Object.entries(GROUPS).flatMap(([group, title]) => {
    const own = flags.filter(f => f.group === group);
    return own.length ? [`### ${title}`, '', ...own.flatMap(flagLines), ''] : [];
  });
}

/** The issue's text. The last line holds the state for the next run. */
export function renderIssue(result) {
  const { flags, today, pagesRead, pageCount, firstReadings, state } = result;
  const first = firstReadings ? ` First reading of ${firstReadings}: changes show from the next run.` : '';
  return [
    `Hikelah's closure notices against the pages they came from, ${showDay(today)}. Read ${pagesRead} of ${pageCount} pages.${first}`,
    '',
    ...(flags.length ? flagSections(flags) : ['Nothing to do.', '']),
    'Nothing on Hikelah changes until a person edits `lib/closures.ts`. Setting `checkedOn` there clears a changed page. More: `docs/closures.md`.',
    '',
    `${MARKER}${JSON.stringify(state)} -->`,
  ].join('\n');
}

/** The comment that tells people what is new since the last run. */
export const renderNews = newFlags => ['New in this check:', '', ...flagSections(newFlags)].join('\n').trim();

/** The state an earlier run left in the issue, or null when there is none to trust. */
export function readState(body) {
  const at = body?.lastIndexOf(MARKER) ?? -1;
  if (at < 0) return null;
  try {
    return JSON.parse(body.slice(at + MARKER.length, body.indexOf(' -->', at)));
  } catch {
    return null;
  }
}

export const isOurIssue = body => Boolean(body?.includes(MARKER));
