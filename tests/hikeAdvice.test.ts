import { describe, expect, it } from 'vitest';
import { hikeAdvice, singaporeHour, withClosure, type HikeConditions } from '@/lib/hikeAdvice';

// 10am in Singapore
const MORNING = new Date('2026-12-26T02:00:00Z');

const fine = (over: Partial<HikeConditions> = {}): HikeConditions => ({
  now: MORNING,
  nowcast: 'Partly Cloudy (Day)',
  rainMm: 0,
  tempC: 29,
  humidityPct: 75,
  windKnots: 6,
  periods: [],
  ...over,
});

describe('singaporeHour', () => {
  it('is UTC plus eight', () => {
    expect(singaporeHour(MORNING)).toBe(10);
    expect(singaporeHour(new Date('2026-12-26T20:00:00Z'))).toBe(4);
  });
});

describe('hikeAdvice', () => {
  it('says go on a fair morning and gives the forecast as the reason', () => {
    const a = hikeAdvice(fine());
    expect(a.verdict).toBe('go');
    expect(a.reasons).toEqual(['Partly Cloudy (Day) forecast for the next 2 hours.']);
  });

  it('says wait when thundery showers are forecast in the next 2 hours', () => {
    expect(hikeAdvice(fine({ nowcast: 'Heavy Thundery Showers' })).verdict).toBe('wait');
  });

  it('says wait for heavy rain at the nearest gauge, caution for light rain', () => {
    expect(hikeAdvice(fine({ rainMm: 1.2 })).verdict).toBe('wait');
    expect(hikeAdvice(fine({ rainMm: 0.2 })).verdict).toBe('caution');
  });

  it('says caution when showers are forecast but not thunder', () => {
    const a = hikeAdvice(fine({ nowcast: 'Light Showers' }));
    expect(a.verdict).toBe('caution');
    expect(a.reasons[0]).toMatch(/poncho/);
  });

  it('flags heat and strong wind as caution', () => {
    expect(hikeAdvice(fine({ tempC: 33.4 })).reasons[0]).toMatch(/33°C/);
    expect(hikeAdvice(fine({ tempC: 33.4 })).verdict).toBe('caution');
    expect(hikeAdvice(fine({ windKnots: 25 })).verdict).toBe('caution');
  });

  it('keeps the worst verdict and every reason', () => {
    const a = hikeAdvice(fine({ nowcast: 'Thundery Showers', tempC: 34 }));
    expect(a.verdict).toBe('wait');
    expect(a.reasons).toHaveLength(2);
  });

  it('warns about storms later today while there is still daylight', () => {
    const a = hikeAdvice(
      fine({
        periods: [
          { start: '2026-12-26T12:00:00+08:00', end: '2026-12-26T18:00:00+08:00', text: 'Thundery Showers' },
        ],
      }),
    );
    expect(a.verdict).toBe('caution');
    expect(a.reasons[0]).toMatch(/later today, from about 12pm/);
  });

  it('ignores storms that are forecast for after dark', () => {
    const a = hikeAdvice(
      fine({
        periods: [{ start: '2026-12-26T19:00:00+08:00', end: '2026-12-27T06:00:00+08:00', text: 'Thundery Showers' }],
      }),
    );
    expect(a.verdict).toBe('go');
  });

  it('says wait when it is dark, in the evening and before dawn', () => {
    const evening = hikeAdvice(fine({ now: new Date('2026-12-26T12:30:00Z') }));
    expect(evening.verdict).toBe('wait');
    expect(evening.reasons[0]).toMatch(/dark now/);
    expect(hikeAdvice(fine({ now: new Date('2026-12-26T20:00:00Z') })).reasons[0]).toMatch(/still dark/);
  });

  it("adds the next morning's forecast at night", () => {
    const periods = [
      { start: '2026-12-26T18:00:00+08:00', end: '2026-12-27T06:00:00+08:00', text: 'Partly Cloudy (Night)' },
      { start: '2026-12-27T06:00:00+08:00', end: '2026-12-27T12:00:00+08:00', text: 'Thundery Showers' },
    ];
    // 8.30pm and 4am: both look at the 6am-12pm period of Dec 27.
    expect(hikeAdvice(fine({ now: new Date('2026-12-26T12:30:00Z'), periods })).reasons[1]).toMatch(/morning too/);
    expect(hikeAdvice(fine({ now: new Date('2026-12-26T20:00:00Z'), periods })).reasons[1]).toMatch(/morning too/);
    const calm = periods.map(p => ({ ...p, text: 'Fair (Day)' }));
    expect(hikeAdvice(fine({ now: new Date('2026-12-26T12:30:00Z'), periods: calm })).reasons[1]).toBe('Morning forecast: Fair (Day).');
  });

  it('says unknown when no data came back', () => {
    const a = hikeAdvice({ now: MORNING, nowcast: null, rainMm: null, tempC: null, humidityPct: null, windKnots: null, periods: [] });
    expect(a.verdict).toBe('unknown');
  });
});

describe('withClosure', () => {
  it('overrides the weather when the trail is closed', () => {
    const a = withClosure(hikeAdvice(fine()), 'whole', 'Closed for repairs until March');
    expect(a).toEqual({ verdict: 'wait', headline: 'This trail is closed', reasons: ['Closed for repairs until March'] });
  });

  it('says so even when a closed trail has no reason', () => {
    expect(withClosure(hikeAdvice(fine()), 'whole', null)).toEqual({ verdict: 'wait', headline: 'This trail is closed', reasons: [] });
  });

  it('keeps the weather advice and adds a reminder when only part is closed', () => {
    const a = hikeAdvice(fine());
    const b = withClosure(a, 'part', 'Forest Walk section closed');
    expect(b.verdict).toBe(a.verdict);
    expect(b.headline).toBe(a.headline);
    expect(b.reasons).toEqual([...a.reasons, 'Part of this trail is closed. Check the closure notice on this page first.']);
  });

  it('leaves the advice alone when the trail is open', () => {
    const a = hikeAdvice(fine());
    expect(withClosure(a, 'none')).toBe(a);
  });
});
