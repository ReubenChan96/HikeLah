import { describe, expect, it } from 'vitest';
import { checkClosures, noticeLines, pagesToRead, readState, renderIssue } from '../scripts/closures/check.mjs';
import { readPage } from '../scripts/closures/pages.mjs';
import { syncIssue } from '../scripts/closures/issue.mjs';
import type { Closure } from '@/lib/closures';

const PARK = 'https://www.nparks.gov.sg/park-a';
const TODAY = '2027-01-11';

function closure(overrides: Partial<Closure> = {}): Closure {
  return {
    trails: ['Test Trail'],
    kind: 'closed',
    what: 'A path is closed.',
    from: '2027-01-04',
    until: '2027-06-30',
    source: { name: 'NParks: Park A', url: PARK },
    checkedOn: '2026-12-26',
    ...overrides,
  };
}

const NOTICE = 'The boardwalk is closed from 4 Jan to 30 Jun 27.';
type Reading = { lines: string[]; file?: boolean } | { error: string };
type Options = { closures?: Closure[]; readings?: Record<string, Reading>; state?: unknown; today?: string };

const run = ({ closures = [closure()], readings = { [PARK]: { lines: [NOTICE] } }, state = null, today = TODAY }: Options = {}) =>
  checkClosures({ pages: pagesToRead(closures), closures, readings, state, today });
const groups = (result: { flags: { group: string }[] }) => result.flags.map(f => f.group);

describe('noticeLines', () => {
  it('keeps closure wording, one line per block, and drops the rest', () => {
    const html = `<html><head><script>var closed = "is closed";</script><style>.closed{}</style></head><body>
      <p>Coney Island is a rustic park.</p>
      <ol><li>A section of the <b>main track</b> will be closed from 14&nbsp;Dec 26 to 31 Mar 27.</li>
      <li title="a > b">The boardwalk is shut<br>until 28 February 2027</li></ol><!-- closed --></body></html>`;
    expect(noticeLines(html)).toEqual([
      'A section of the main track will be closed from 14 Dec 26 to 31 Mar 27.',
      'until 28 February 2027',
    ]);
  });

  it('ignores page dates and repeats', () => {
    expect(noticeLines('<p>Last updated on 27 January 2026.</p><p>Trail closed</p><div>Trail  closed</div>')).toEqual(['Trail closed']);
  });

  it('keeps an end given as a quarter or year, and leaves out "close to"', () => {
    const html = '<p>Expected to reopen in 4Q26.<svg><path/></svg> See map.</p><p>Get close to the birds.</p><p>Completion: end 2028</p>';
    expect(noticeLines(html)).toEqual(['Expected to reopen in 4Q26. See map.', 'Completion: end 2028']);
  });

  it('survives a page cut off inside a tag or script', () => {
    expect(noticeLines('<p>Trail closed</p><script>closed')).toEqual(['Trail closed']);
    expect(noticeLines('<p>Trail closed</p><a href="x')).toEqual(['Trail closed']);
  });
});

describe('pagesToRead', () => {
  it('reads each source once and goes by its oldest check', () => {
    const pages = pagesToRead([
      closure({ checkedOn: '2027-01-05' }),
      closure({ trails: ['Other Trail'], checkedOn: '2026-12-26' }),
    ]);
    expect(pages).toHaveLength(1);
    expect(pages[0]).toMatchObject({ url: PARK, checkedOn: '2026-12-26', trails: ['Test Trail', 'Other Trail'] });
  });

  it('adds the Rail Corridor news page, because each notice there gets a new address', () => {
    const pages = pagesToRead([closure({ trails: ['Rail Corridor'] })]);
    expect(pages.map((p: { url: string }) => p.url)).toContain('https://railcorridor.nparks.gov.sg/latest-news');
  });
});

describe('checkClosures: dates', () => {
  it('flags an end date 14 days away or less, and one that has passed', () => {
    expect(groups(run({ closures: [closure({ until: '2027-01-26' })] }))).toEqual([]);
    expect(groups(run({ closures: [closure({ until: '2027-01-25' })] }))).toEqual(['ending']);
    expect(groups(run({ closures: [closure({ until: '2027-01-11' })] }))).toEqual(['ending']);
    expect(groups(run({ closures: [closure({ until: '2027-01-10' })] }))).toEqual(['ended']);
  });

  it('leaves a closure with no end date to the page comparison', () => {
    expect(groups(run({ closures: [closure({ until: null })] }))).toEqual([]);
  });
});

describe('checkClosures: pages', () => {
  const first = run();
  const again = (readings: Record<string, Reading>, checkedOn = '2026-12-26') =>
    run({ closures: [closure({ checkedOn })], readings, state: first.state });

  it('starts comparing from the first reading, and says so', () => {
    expect(first.flags).toEqual([]);
    expect(first.firstReadings).toBe(1);
  });

  it('stays quiet while the notice is the same', () => {
    expect(again({ [PARK]: { lines: [NOTICE] } }).flags).toEqual([]);
  });

  it('flags new and missing wording until someone checks the page again', () => {
    const changed = { [PARK]: { lines: ['The boardwalk is closed until 31 Dec 27.'] } };
    const result = again(changed);
    expect(result.flags).toHaveLength(1);
    expect(result.flags[0]).toMatchObject({ group: 'changed', added: ['The boardwalk is closed until 31 Dec 27.'], gone: 1 });

    const nextWeek = run({ readings: changed, state: result.state });
    expect(groups(nextWeek)).toEqual(['changed']);
    expect(nextWeek.newFlags).toEqual([]);

    const checked = run({ closures: [closure({ checkedOn: TODAY })], readings: changed, state: nextWeek.state });
    expect(checked.flags).toEqual([]);
  });

  it('never passes a page it could not read, and keeps the last good reading', () => {
    const refused = again({ [PARK]: { error: 'HTTP 403' } });
    expect(groups(refused)).toEqual(['unread']);
    expect(refused.pagesRead).toBe(0);
    const back = run({ readings: { [PARK]: { lines: ['Now closed for good.'] } }, state: refused.state });
    expect(groups(back)).toEqual(['changed']);
  });

  it('treats a page with no closure wording as not confirmed', () => {
    expect(groups(again({ [PARK]: { lines: [] } }))).toEqual(['unread']);
  });

  it('treats a page nobody fetched as unread', () => {
    expect(groups(run({ readings: {} }))).toEqual(['unread']);
  });

  it('flags a notice file whose contents changed', () => {
    const file = run({ readings: { [PARK]: { file: true, lines: ['aaa'] } } });
    const next = run({ readings: { [PARK]: { file: true, lines: ['bbb'] } }, state: file.state });
    expect(next.flags[0]).toMatchObject({ group: 'changed', file: true });
  });
});

describe('checkClosures: a banner on every NParks page', () => {
  const urls = ['a', 'b', 'c'].map(p => `https://www.nparks.gov.sg/${p}`);
  const closures = urls.map(url => closure({ source: { name: url, url } }));
  const readings = (banner?: string) =>
    Object.fromEntries(urls.map(url => [url, { lines: [`${url} is closed`, ...(banner ? [banner] : [])] }]));

  it('reports a new banner once, not once per page', () => {
    const before = run({ closures, readings: readings() });
    const during = run({ closures, readings: readings('All parks closed for haze.'), state: before.state });
    expect(groups(during)).toEqual(['everywhere']);
    expect(groups(run({ closures, readings: readings('All parks closed for haze.'), state: during.state }))).toEqual([]);
    expect(groups(run({ closures, readings: readings(), state: during.state }))).toEqual([]);
  });

  it('knows the banner while it comes off page by page', () => {
    const during = run({ closures, readings: readings('Toilet closed.') });
    const last = { ...readings(), [urls[0]]: { lines: [`${urls[0]} is closed`, 'Toilet closed.'] } };
    const fading = run({ closures, readings: last, state: during.state });
    expect(fading.flags).toEqual([]);
    expect(run({ closures, readings: last, state: fading.state }).flags).toEqual([]);
  });

  it('does not take a page showing only the banner as read', () => {
    const r = { ...readings('Toilet closed.'), [urls[0]]: { lines: ['Toilet closed.'] } };
    expect(groups(run({ closures, readings: r }))).toEqual(['unread']);
  });
});

describe('renderIssue', () => {
  it('carries its state to the next run', () => {
    const result = run({ closures: [closure({ until: '2027-01-12' })] });
    expect(readState(renderIssue(result))).toEqual(result.state);
    expect(readState('no state here')).toBeNull();
    expect(readState('<!-- hikelah-closure-check {broken -->')).toBeNull();
  });

  it('names the trail, the date and the source', () => {
    const body = renderIssue(run({ closures: [closure({ until: '2027-01-12' })] }));
    expect(body).toContain('**Test Trail:** A path is closed. Ends 12 Jan 2027.');
    expect(body).toContain(`[NParks: Park A](${PARK})`);
    expect(body).toContain('last checked 26 Dec 2026');
  });

  it('says plainly when a page could not be read, and when nothing needs doing', () => {
    const unread = renderIssue(run({ readings: { [PARK]: { error: 'HTTP 403' } } }));
    expect(unread).toContain('Read 0 of 1 pages');
    expect(unread).toContain('HTTP 403');
    expect(renderIssue(run())).toContain('Nothing to do');
  });

  it('quotes page text as code, so it cannot mention people or add links', () => {
    const state = run().state;
    const body = renderIssue(run({ readings: { [PARK]: { lines: ['Closed `@someone` [x](https://example.com)'] } }, state }));
    expect(body).toContain("`Closed '@someone' [x](https://example.com)`");
  });
});

describe('readPage', () => {
  const noWait = async () => {};
  const reply = (body: string, status = 200, type = 'text/html; charset=utf-8') =>
    new Response(body, { status, headers: { 'content-type': type } });

  it('returns notice lines for a page and a fingerprint for a file', async () => {
    expect(await readPage(PARK, { fetch: async () => reply('<p>Trail closed</p>'), wait: noWait })).toEqual({ lines: ['Trail closed'] });
    const file = await readPage(PARK, { fetch: async () => reply('%PDF', 200, 'application/pdf'), wait: noWait });
    expect(file).toMatchObject({ file: true });
  });

  it('takes a refusal as final and does not retry it', async () => {
    let calls = 0;
    const page = await readPage(PARK, { fetch: async () => { calls++; return reply('no', 403); }, wait: noWait });
    expect(page).toEqual({ error: 'HTTP 403' });
    expect(calls).toBe(1);
  });

  it('retries a server or network error, then reports it', async () => {
    let calls = 0;
    const flaky = async () => { calls++; if (calls === 1) throw new Error('reset'); return reply('<p>closed</p>'); };
    expect(await readPage(PARK, { fetch: flaky, wait: noWait })).toEqual({ lines: ['closed'] });
    expect(await readPage(PARK, { fetch: async () => reply('', 503), wait: noWait })).toEqual({ error: 'HTTP 503' });
    expect(await readPage(PARK, { fetch: async () => { throw new Error('reset'); }, wait: noWait })).toEqual({ error: 'reset' });
  });
});

describe('syncIssue', () => {
  type Issue = { number: number; state: string; body: string; user: { login: string }; pull_request?: object };
  const flagged = (state: unknown = null) => run({ closures: [closure({ until: '2027-01-12' })], state });
  const mine = (body: string, state = 'open'): Issue => ({ number: 7, state, body, user: { login: 'github-actions[bot]' } });

  function fakeGitHub(issues: Issue[]) {
    const calls: { method: string; path: string; body?: Record<string, unknown> }[] = [];
    const api = async (method: string, path: string, body?: Record<string, unknown>) => {
      calls.push({ method, path, body });
      if (method === 'GET') return path.endsWith('&page=1') ? issues : [];
      return { number: 7 };
    };
    return { api, calls, writes: () => calls.filter(c => c.method !== 'GET') };
  }
  const sync = (gh: ReturnType<typeof fakeGitHub>, check: (state: unknown) => ReturnType<typeof run>) =>
    syncIssue({ api: gh.api, check });

  it('opens one issue the first time', async () => {
    const gh = fakeGitHub([]);
    await sync(gh, flagged);
    expect(gh.writes().map(c => `${c.method} ${c.path}`)).toEqual(['POST /issues']);
  });

  it('updates the same issue, and comments only about something new', async () => {
    const quiet = fakeGitHub([mine(renderIssue(flagged()))]);
    await sync(quiet, flagged);
    expect(quiet.writes().map(c => `${c.method} ${c.path}`)).toEqual(['PATCH /issues/7']);

    const news = fakeGitHub([mine(renderIssue(run()), 'closed')]);
    await sync(news, flagged);
    expect(news.writes().map(c => `${c.method} ${c.path}`)).toEqual(['POST /issues/7/comments', 'PATCH /issues/7']);
    expect(news.writes()[1].body).toMatchObject({ state: 'open' });
  });

  it('closes the issue when nothing needs doing', async () => {
    const gh = fakeGitHub([mine(renderIssue(flagged()))]);
    await sync(gh, state => run({ state }));
    expect(gh.writes()).toHaveLength(1);
    expect(gh.writes()[0].body).toMatchObject({ state: 'closed' });
  });

  it('ignores pull requests and issues other people wrote', async () => {
    const body = renderIssue(flagged());
    const gh = fakeGitHub([{ ...mine(body), pull_request: {} }, { ...mine(body), user: { login: 'someone' } }]);
    await sync(gh, flagged);
    expect(gh.writes().map(c => c.path)).toEqual(['/issues']);
  });
});
