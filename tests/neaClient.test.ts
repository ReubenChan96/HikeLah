import { describe, expect, it } from 'vitest';
import { getWeatherReport, toKnots } from '@/lib/neaClient';
import { parseWeatherQuery } from '@/lib/weatherQuery';
import { MACRITCHIE, dayBody, stationBody, twoHourBody } from './nea/fixtures';

const NOW = new Date('2026-12-26T06:00:00Z'); // 2pm in Singapore

const responses: Record<string, unknown> = {
  'two-hr-forecast': twoHourBody({ Bishan: 'Partly Cloudy (Day)', 'Pasir Ris': 'Showers' }),
  'twenty-four-hr-forecast': dayBody([
    { start: '2026-12-26T06:00:00+08:00', end: '2026-12-26T12:00:00+08:00', central: 'Fair (Day)' },
    { start: '2026-12-26T12:00:00+08:00', end: '2026-12-26T18:00:00+08:00', central: 'Partly Cloudy (Day)' },
  ]),
  'air-temperature': stationBody({ S1: 30.6, S2: 31 }, 'deg C'),
  'relative-humidity': stationBody({ S1: 72 }, 'percentage'),
  rainfall: stationBody({ S1: 0, S2: 0.4 }, 'mm'),
  'wind-speed': stationBody({ S1: 5.2 }, 'knots'),
};

const fakeFetch = (overrides: Record<string, unknown | Error> = {}) => async (api: string) => {
  const value = api in overrides ? overrides[api] : responses[api];
  if (value instanceof Error) throw value;
  return value;
};

describe('getWeatherReport', () => {
  it('builds the report for a trail from all six APIs', async () => {
    const r = await getWeatherReport({ ...MACRITCHIE, region: 'central' }, NOW, fakeFetch());
    expect(r.missing).toEqual([]);
    expect(r.nowcast).toEqual({ area: 'Bishan', text: 'Partly Cloudy (Day)', validText: '1.30 pm to 3.30 pm' });
    expect(r.readings.temperature).toMatchObject({ value: 30.6, station: 'Upper Thomson Road' });
    expect(r.readings.windSpeed?.unit).toBe('knots');
    // The morning period has ended; only the afternoon is left.
    expect(r.today.map(p => p.text)).toEqual(['Partly Cloudy (Day)']);
    expect(r.advice.verdict).toBe('go');
  });

  it('still answers when some APIs fail or rate-limit', async () => {
    const r = await getWeatherReport(
      { ...MACRITCHIE, region: 'central' },
      NOW,
      fakeFetch({ rainfall: new Error('HTTP 429'), 'two-hr-forecast': { code: 4, errorMsg: 'Too many requests' } }),
    );
    expect(r.missing).toEqual(['two-hr-forecast', 'rainfall']);
    expect(r.nowcast).toBeNull();
    expect(r.readings.rainfall).toBeUndefined();
    expect(r.readings.temperature).toBeDefined();
    expect(r.advice.verdict).toBe('go');
  });

  it('says unknown when every API fails', async () => {
    const down = Object.fromEntries(Object.keys(responses).map(k => [k, new Error('down')]));
    const r = await getWeatherReport({ ...MACRITCHIE, region: 'central' }, NOW, fakeFetch(down));
    expect(r.advice.verdict).toBe('unknown');
    expect(r.missing).toHaveLength(6);
  });

  it('uses only the region forecast when the trail has no point', async () => {
    const r = await getWeatherReport({ lat: null, lng: null, region: 'central' }, NOW, fakeFetch());
    expect(r.nowcast).toBeNull();
    expect(r.readings).toEqual({});
    expect(r.today).toHaveLength(1);
  });
});

describe('toKnots', () => {
  it('converts other wind units to knots', () => {
    expect(toKnots({ value: 10, unit: 'knots' })).toBe(10);
    expect(toKnots({ value: 18.52, unit: 'km/h' })).toBeCloseTo(10);
  });
});

describe('parseWeatherQuery', () => {
  const q = (s: string) => parseWeatherQuery(new URLSearchParams(s));

  it('accepts a point in Singapore and a region', () => {
    expect(q('lat=1.344&lng=103.830&region=central')).toEqual({ lat: 1.344, lng: 103.83, region: 'central' });
    expect(q('region=east')).toEqual({ lat: null, lng: null, region: 'east' });
    expect(q('')).toEqual({ lat: null, lng: null, region: 'central' });
  });

  it('rejects points outside Singapore and unknown regions', () => {
    expect(q('lat=40.7&lng=-74&region=central')).toHaveProperty('error');
    expect(q('lat=1.3&region=central')).toHaveProperty('error');
    expect(q('region=mars')).toHaveProperty('error');
  });
});
