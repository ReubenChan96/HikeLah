import { describe, expect, it } from 'vitest';
import {
  forecastText,
  nearestForecastArea,
  nearestReading,
  parseDayForecast,
  parseStationReadings,
  parseTwoHourForecast,
  periodText,
} from '@/lib/nea';
import { MACRITCHIE, dayBody, stationBody, twoHourBody } from './nea/fixtures';

describe('forecastText', () => {
  it('reads both the string and the {code, text} shapes', () => {
    expect(forecastText('Light Showers')).toBe('Light Showers');
    expect(forecastText({ code: 'LS', text: 'Light Showers' })).toBe('Light Showers');
    expect(forecastText(null)).toBeNull();
    expect(forecastText({ code: 'LS' })).toBeNull();
  });
});

describe('parseStationReadings', () => {
  it('reads stations, the unit and the latest values', () => {
    const r = parseStationReadings(stationBody({ S1: 30.4, S2: 31 }, 'deg C'));
    expect(r?.unit).toBe('deg C');
    expect(r?.stations).toHaveLength(2);
    expect(r?.values).toEqual({ S1: 30.4, S2: 31 });
  });

  it('uses the newest reading set when there are several', () => {
    const body = stationBody({ S1: 1 }, 'mm', '2026-12-26T13:55:00+08:00');
    body.data.readings.push({ timestamp: '2026-12-26T14:00:00+08:00', data: [{ stationId: 'S1', value: 2 }] });
    expect(parseStationReadings(body)?.values.S1).toBe(2);
  });

  it('returns null for an error response or no readings', () => {
    expect(parseStationReadings({ code: 4, errorMsg: 'Too many requests', data: null })).toBeNull();
    expect(parseStationReadings(stationBody({}, 'mm'))).toBeNull();
    expect(parseStationReadings('<html>')).toBeNull();
  });
});

describe('nearestReading', () => {
  const readings = parseStationReadings(stationBody({ S1: 0.2, S2: 5 }, 'mm'));

  it('picks the nearest station with a value', () => {
    const near = nearestReading(MACRITCHIE.lat, MACRITCHIE.lng, readings);
    expect(near?.station).toBe('Upper Thomson Road');
    expect(near?.value).toBe(0.2);
    expect(near?.distanceKm).toBeLessThan(2);
  });

  it('skips stations without a value', () => {
    const onlyFar = parseStationReadings(stationBody({ S2: 5 }, 'mm'));
    expect(nearestReading(MACRITCHIE.lat, MACRITCHIE.lng, onlyFar, 20)?.station).toBe('Pasir Ris Drive 12');
  });

  it('ignores stations too far from the trail', () => {
    const onlyFar = parseStationReadings(stationBody({ S2: 5 }, 'mm'));
    expect(nearestReading(MACRITCHIE.lat, MACRITCHIE.lng, onlyFar)).toBeNull();
  });
});

describe('parseTwoHourForecast', () => {
  it('pairs each area with its forecast and finds the nearest', () => {
    const f = parseTwoHourForecast(twoHourBody({ Bishan: 'Thundery Showers', 'Pasir Ris': 'Cloudy' }));
    expect(f?.validText).toBe('1.30 pm to 3.30 pm');
    expect(nearestForecastArea(MACRITCHIE.lat, MACRITCHIE.lng, f)).toMatchObject({
      name: 'Bishan',
      forecast: 'Thundery Showers',
    });
  });

  it('returns null when nothing usable came back', () => {
    expect(parseTwoHourForecast({ code: 0, data: { items: [] } })).toBeNull();
  });
});

describe('parseDayForecast', () => {
  it('reads periods by region and the general forecast', () => {
    const f = parseDayForecast(
      dayBody([{ start: '2026-12-26T12:00:00+08:00', end: '2026-12-26T18:00:00+08:00', central: 'Thundery Showers' }]),
    );
    expect(f?.general).toEqual({ text: 'Thundery Showers', low: 24, high: 32 });
    expect(f?.periods).toHaveLength(1);
    expect(periodText(f!.periods[0], 'central')).toBe('Thundery Showers');
    expect(periodText(f!.periods[0], 'east')).toBe('Partly Cloudy (Day)');
  });

  it('falls back to central for a region the forecast leaves out', () => {
    expect(periodText({ start: '', end: '', regions: { central: 'Fair' } }, 'north')).toBe('Fair');
  });
});
