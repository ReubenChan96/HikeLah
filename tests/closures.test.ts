import { describe, expect, it } from 'vitest';
import {
  CLOSURES,
  closureEndText,
  closureLevel,
  currentClosures,
  formatClosureDate,
  hasClosure,
  isCurrent,
  singaporeDate,
  type Closure,
} from '@/lib/closures';
import trailMetadata from '@/public/data/trail-metadata.json';

const DAY = /^\d{4}-\d{2}-\d{2}$/;

function closure(overrides: Partial<Closure> = {}): Closure {
  return {
    trails: ['Test Trail'],
    kind: 'closed',
    what: 'A path is closed.',
    from: '2027-01-04',
    until: '2027-03-31',
    source: { name: 'NParks', url: 'https://www.nparks.gov.sg/' },
    checkedOn: '2026-12-26',
    ...overrides,
  };
}

describe('singaporeDate', () => {
  it('uses Singapore time, not UTC', () => {
    expect(singaporeDate(new Date('2026-12-31T15:59:00Z'))).toBe('2026-12-31');
    expect(singaporeDate(new Date('2026-12-31T16:00:00Z'))).toBe('2027-01-01');
  });
});

describe('isCurrent', () => {
  it('includes the first and last days', () => {
    const c = closure();
    expect(isCurrent(c, '2027-01-03')).toBe(false);
    expect(isCurrent(c, '2027-01-04')).toBe(true);
    expect(isCurrent(c, '2027-03-31')).toBe(true);
    expect(isCurrent(c, '2027-04-01')).toBe(false);
  });

  it('treats a missing date as open-ended', () => {
    expect(isCurrent(closure({ from: null }), '2000-01-01')).toBe(true);
    expect(isCurrent(closure({ until: null }), '2099-01-01')).toBe(true);
  });
});

describe('currentClosures', () => {
  const list = [
    closure({ kind: 'works', what: 'Works' }),
    closure({ what: 'Closed path' }),
    closure({ trails: ['Other Trail'] }),
  ];
  const during = new Date('2027-02-01T04:00:00Z');

  it('returns only this trail, shut sections first', () => {
    expect(currentClosures('Test Trail', during, list).map(c => c.what)).toEqual(['Closed path', 'Works']);
  });

  it('drops closures that have ended', () => {
    expect(currentClosures('Test Trail', new Date('2027-04-01T04:00:00Z'), list)).toEqual([]);
  });

  it('applies the real list by date', () => {
    const day = (iso: string) => new Date(`${iso}T04:00:00Z`);
    expect(currentClosures('Kent Ridge Park', day('2026-12-26'))).toHaveLength(0);
    expect(currentClosures('Kent Ridge Park', day('2027-01-04'))).toHaveLength(1);
    expect(currentClosures('Chestnut Nature Park', day('2026-12-31'))).toHaveLength(1);
    expect(currentClosures('Chestnut Nature Park', day('2027-01-01'))).toHaveLength(0);
  });
});

describe('hasClosure', () => {
  const during = new Date('2027-02-01T04:00:00Z');
  const base = { name: 'Test Trail', isActive: true, closureReason: null };

  it('is true for a shut section, but not for works alone', () => {
    expect(hasClosure(base, during, [closure()])).toBe(true);
    expect(hasClosure(base, during, [closure({ kind: 'works' })])).toBe(false);
    expect(hasClosure(base, during, [])).toBe(false);
  });

  it('keeps the database closure fields', () => {
    expect(hasClosure({ ...base, isActive: false }, during, [])).toBe(true);
    expect(hasClosure({ ...base, closureReason: 'Slope failure' }, during, [])).toBe(true);
  });
});

describe('closureLevel', () => {
  const during = new Date('2027-02-01T04:00:00Z');
  const base = { name: 'Test Trail', isActive: true, closureReason: null };

  it('is whole only when the database marks the trail inactive', () => {
    expect(closureLevel({ ...base, isActive: false }, during, [])).toBe('whole');
    expect(closureLevel({ ...base, closureReason: 'Forest Walk section closed' }, during, [])).toBe('part');
    expect(closureLevel(base, during, [closure()])).toBe('part');
    expect(closureLevel(base, during, [closure({ kind: 'works' })])).toBe('none');
    expect(closureLevel(base, during, [])).toBe('none');
  });
});

describe('closureEndText', () => {
  it('prefers NParks wording, then the date, then nothing', () => {
    expect(closureEndText(closure({ untilText: 'the end of 2028' }))).toBe('the end of 2028');
    expect(closureEndText(closure({ until: '2027-07-31' }))).toBe(formatClosureDate('2027-07-31'));
    expect(closureEndText(closure({ until: null }))).toBeNull();
  });

  it('formats dates without shifting the day', () => {
    expect(formatClosureDate('2027-07-31')).toMatch(/31 July 2027/);
  });
});

describe('the closures list', () => {
  const names = new Set(Object.keys(trailMetadata));

  it('is the only place closures are written: trail metadata has none', () => {
    for (const [name, meta] of Object.entries(trailMetadata)) expect(meta.headerSubtext, name).not.toMatch(/clos/i);
  });

  it.each(CLOSURES.map(c => [c.trails[0], c.what, c] as const))('%s: %s is well formed', (_trail, _what, c) => {
    expect(c.trails.length).toBeGreaterThan(0);
    for (const trail of c.trails) expect(names.has(trail), trail).toBe(true);
    expect(c.checkedOn).toMatch(DAY);
    if (c.from) expect(c.from).toMatch(DAY);
    if (c.until) expect(c.until).toMatch(DAY);
    if (c.from && c.until) expect(c.from <= c.until).toBe(true);
    const host = new URL(c.source.url).hostname;
    expect(new URL(c.source.url).protocol).toBe('https:');
    expect(host === 'nparks.gov.sg' || host.endsWith('.nparks.gov.sg')).toBe(true);
  });
});
