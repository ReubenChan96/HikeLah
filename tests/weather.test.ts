import { describe, expect, it } from 'vitest';
import { DEFAULT_WEATHER_ICON, formatPeriod, haversineKm, weatherIcon } from '@/lib/weather';

describe('weatherIcon', () => {
  it('matches the longest phrase first', () => {
    expect(weatherIcon('Heavy Thundery Showers')).toBe('fas fa-bolt');
    expect(weatherIcon('Thundery Showers')).toBe('fas fa-bolt');
    expect(weatherIcon('Partly Cloudy (Day)')).toBe('fas fa-cloud-sun');
    expect(weatherIcon('Light Showers')).toBe('fas fa-cloud-rain');
  });

  it('falls back to a default icon', () => {
    expect(weatherIcon('')).toBe(DEFAULT_WEATHER_ICON);
    expect(weatherIcon('Snow')).toBe(DEFAULT_WEATHER_ICON);
  });
});

describe('haversineKm', () => {
  it('is zero for the same point', () => {
    expect(haversineKm(1.35, 103.8, 1.35, 103.8)).toBe(0);
  });

  it('measures Changi to Jurong East at roughly 30 km', () => {
    const d = haversineKm(1.3644, 103.9915, 1.3331, 103.7423);
    expect(d).toBeGreaterThan(26);
    expect(d).toBeLessThan(30);
  });
});

describe('formatPeriod', () => {
  it('shows Singapore times whatever the machine time zone', () => {
    const text = formatPeriod('2026-12-25T06:00:00+08:00', '2026-12-25T12:00:00+08:00');
    expect(text).toMatch(/^6\s?am – 12\s?pm$/i);
  });
});
