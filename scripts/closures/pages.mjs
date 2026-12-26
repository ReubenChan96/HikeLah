// Reads one notice page. It says who it is, and takes a refusal as an answer:
// no retry, no browser disguise, no copy of the page from somewhere else.
import { fingerprint, noticeLines } from './check.mjs';

const HEADERS = { 'user-agent': 'HikelahClosureCheck/1.0 (+https://github.com/ReubenChan96/HikeLah)' };
const TRIES = 2;

const pause = ms => new Promise(r => setTimeout(r, ms));

/** { lines } for a page, { file, lines } for a PDF or image, { error } when it can't be read. */
export async function readPage(url, { fetch = globalThis.fetch, wait = pause } = {}) {
  for (let i = 1; ; i++) {
    let error;
    try {
      const res = await fetch(url, { headers: HEADERS, signal: AbortSignal.timeout(20_000) });
      if (res.ok) {
        if (/html/i.test(res.headers.get('content-type') ?? '')) return { lines: noticeLines(await res.text()) };
        return { file: true, lines: [fingerprint(Buffer.from(await res.arrayBuffer()))] };
      }
      error = `HTTP ${res.status}`;
      if (res.status < 500) return { error };
    } catch (e) {
      error = e.cause?.code ?? e.message;
    }
    if (i === TRIES) return { error };
    await wait(5_000);
  }
}
