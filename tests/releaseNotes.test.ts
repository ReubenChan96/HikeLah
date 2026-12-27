import { readdirSync, readFileSync, statSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { BANNER_DAYS, homeBanner, RELEASES, releaseDate, type Release } from '@/lib/releaseNotes';

const FOLDER = path.resolve(__dirname, '../public/assets/release-notes');
const snapshots = RELEASES.flatMap(release => release.snapshots);

const release = (over: Partial<Release> = {}): Release => ({
  date: '2026-12-27', title: 'A title', intro: 'An intro.', changes: ['A change.'], snapshots: [], banner: 'Something new', ...over,
});

/** A lossy WebP's width and height, from its header. */
function webpSize(file: string): { width: number; height: number } {
  const bytes = readFileSync(file);
  expect(bytes.toString('latin1', 8, 16)).toBe('WEBPVP8 ');
  return { width: bytes.readUInt16LE(26) & 0x3fff, height: bytes.readUInt16LE(28) & 0x3fff };
}

describe('release notes', () => {
  it('lists the newest release first, one per day', () => {
    const dates = RELEASES.map(r => r.date);
    expect(dates).toEqual([...new Set(dates)].sort().reverse());
    for (const date of dates) expect(date).toMatch(/^20\d\d-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/);
  });

  it.each(snapshots)('$file has its real size, says what it shows and when, and is light', ({ file, width, height, alt, caption }) => {
    expect(webpSize(path.join(FOLDER, file))).toEqual({ width, height });
    expect(statSync(path.join(FOLDER, file)).size).toBeLessThan(80 * 1024);
    expect(alt.length).toBeGreaterThan(20);
    expect(caption).toMatch(/20\d\d/);
  });

  it('keeps no picture that nothing shows', () => {
    expect(readdirSync(FOLDER).sort()).toEqual(snapshots.map(s => s.file).sort());
  });

  it('writes dates the way people read them', () => {
    expect(releaseDate({ date: '2026-12-27' })).toBe('27 December 2026');
    expect(releaseDate({ date: '2024-05-13', when: 'May 2024' })).toBe('May 2024');
  });
});

describe('the home page banner', () => {
  const live = Date.parse('2026-12-27T00:00:00+08:00');
  const day = 24 * 60 * 60 * 1000;

  it('shows the newest release until it is old news', () => {
    expect(homeBanner(new Date(live - 1), [release()])).toBeNull();
    expect(homeBanner(new Date(live), [release()])).toBe('Something new');
    expect(homeBanner(new Date(live + BANNER_DAYS * day - 1), [release()])).toBe('Something new');
    expect(homeBanner(new Date(live + BANNER_DAYS * day), [release()])).toBeNull();
  });

  it('stays away when the newest release has no banner, even if an older one does', () => {
    expect(homeBanner(new Date(live), [release({ banner: undefined }), release({ date: '2026-12-01' })])).toBeNull();
    expect(homeBanner(new Date(live), [])).toBeNull();
  });

  it('stays on one line on a phone', () => {
    for (const { banner } of RELEASES) expect(banner?.length ?? 0).toBeLessThanOrEqual(25);
  });
});
