// Parsers for NEA's real-time weather APIs on data.gov.sg (v2).
// https://data.gov.sg/collections/1459 (station readings) plus the 2-hour and
// 24-hour forecasts. Pure functions only: lib/neaClient.ts does the fetching.
//
// data.gov.sg has changed these shapes before (v1 -> v2, strings -> {code, text}),
// so every parser accepts both and returns null rather than throwing.

import type { Region } from '@/lib/regions';
import { REGIONS } from '@/lib/regions';
import { haversineKm } from '@/lib/weather';

export const NEA_BASE = 'https://api-open.data.gov.sg/v2/real-time/api';

/** The station datasets in collection 1459 that the trail page uses. */
export const STATION_APIS = {
  temperature: 'air-temperature',
  humidity: 'relative-humidity',
  rainfall: 'rainfall',
  windSpeed: 'wind-speed',
} as const;

export type StationKind = keyof typeof STATION_APIS;

export const FORECAST_APIS = {
  twoHour: 'two-hr-forecast',
  day: 'twenty-four-hr-forecast',
} as const;

/** A station further than this from the trail says little about the trail. */
export const MAX_STATION_KM = 10;

// ---------------------------------------------------------------------------
// Small readers for untyped JSON

type Json = Record<string, unknown>;

const isObj = (v: unknown): v is Json => typeof v === 'object' && v !== null && !Array.isArray(v);
const arr = (v: unknown): unknown[] => (Array.isArray(v) ? v : []);
const num = (v: unknown): number | null => {
  const n = typeof v === 'string' && v.trim() !== '' ? Number(v) : v;
  return typeof n === 'number' && Number.isFinite(n) ? n : null;
};
const str = (v: unknown): string | null => (typeof v === 'string' && v.trim() !== '' ? v.trim() : null);

/** A forecast value is "Showers" in some versions and {code, text} in others. */
export function forecastText(v: unknown): string | null {
  if (typeof v === 'string') return str(v);
  if (isObj(v)) return str(v.text) ?? str(v.forecast);
  return null;
}

/** The `data` object of a data.gov.sg response, or null if it reports an error. */
function dataOf(body: unknown): Json | null {
  if (!isObj(body)) return null;
  if (body.code !== undefined && body.code !== 0) return null;
  return isObj(body.data) ? body.data : null;
}

function latLng(v: unknown): { lat: number; lng: number } | null {
  if (!isObj(v)) return null;
  const lat = num(v.latitude);
  const lng = num(v.longitude);
  return lat !== null && lng !== null ? { lat, lng } : null;
}

// ---------------------------------------------------------------------------
// Station readings (air temperature, humidity, rainfall, wind speed)

export interface Station {
  id: string;
  name: string;
  lat: number;
  lng: number;
}

export interface StationReadings {
  timestamp: string | null;
  unit: string;
  stations: Station[];
  values: Record<string, number>;
}

export function parseStationReadings(body: unknown): StationReadings | null {
  const data = dataOf(body);
  if (!data) return null;

  const stations: Station[] = [];
  for (const s of arr(data.stations)) {
    if (!isObj(s)) continue;
    const id = str(s.id) ?? str(s.deviceId);
    const point = latLng(s.location) ?? latLng(s.labelLocation);
    if (id && point) stations.push({ id, name: str(s.name) ?? id, ...point });
  }

  // The newest reading set (the API returns the latest one first, but don't rely on it).
  const sets = arr(data.readings).filter(isObj);
  sets.sort((a, b) => String(b.timestamp ?? '').localeCompare(String(a.timestamp ?? '')));
  const latest = sets[0];

  const values: Record<string, number> = {};
  for (const r of arr(latest?.data)) {
    if (!isObj(r)) continue;
    const id = str(r.stationId);
    const value = num(r.value);
    if (id && value !== null) values[id] = value;
  }

  if (stations.length === 0 || Object.keys(values).length === 0) return null;
  return {
    timestamp: str(latest?.timestamp),
    unit: str(data.readingUnit) ?? '',
    stations,
    values,
  };
}

export interface NearestReading {
  value: number;
  unit: string;
  station: string;
  distanceKm: number;
  timestamp: string | null;
}

/** The reading from the nearest station that reported one, if it is close enough. */
export function nearestReading(
  lat: number,
  lng: number,
  readings: StationReadings | null,
  maxKm = MAX_STATION_KM,
): NearestReading | null {
  if (!readings) return null;
  let best: NearestReading | null = null;
  for (const s of readings.stations) {
    const value = readings.values[s.id];
    if (value === undefined) continue;
    const d = haversineKm(lat, lng, s.lat, s.lng);
    if (d <= maxKm && (!best || d < best.distanceKm)) {
      best = { value, unit: readings.unit, station: s.name, distanceKm: d, timestamp: readings.timestamp };
    }
  }
  return best;
}

/** NEA data older than this is not "now" any more. */
export const STALE_MINUTES = 60;

/** True when a timestamp is missing or more than maxMinutes before now. */
export function isStale(iso: string | null, now: Date, maxMinutes = STALE_MINUTES): boolean {
  if (!iso) return false; // no timestamp to judge by; keep the value
  const t = new Date(iso).getTime();
  return Number.isFinite(t) && now.getTime() - t > maxMinutes * 60_000;
}

// ---------------------------------------------------------------------------
// 2-hour forecast (by town)

export interface TwoHourForecast {
  areas: { name: string; lat: number; lng: number; forecast: string }[];
  validText: string | null;
  validEnd: string | null;
  updatedAt: string | null;
}

export function parseTwoHourForecast(body: unknown): TwoHourForecast | null {
  const data = dataOf(body);
  if (!data) return null;

  const meta = new Map<string, { lat: number; lng: number }>();
  for (const a of arr(data.area_metadata ?? data.areaMetadata)) {
    if (!isObj(a)) continue;
    const name = str(a.name);
    const point = latLng(a.label_location ?? a.labelLocation);
    if (name && point) meta.set(name, point);
  }

  // Take the newest item rather than trusting the order.
  const items = arr(data.items).filter(isObj);
  const stamp = (i: Json) => String(i.update_timestamp ?? i.updateTimestamp ?? i.timestamp ?? '');
  items.sort((a, b) => stamp(b).localeCompare(stamp(a)));
  const item = items[0];
  if (!item) return null;

  const areas: TwoHourForecast['areas'] = [];
  for (const f of arr(item.forecasts)) {
    if (!isObj(f)) continue;
    const name = str(f.area);
    const forecast = forecastText(f.forecast);
    const point = name ? meta.get(name) : undefined;
    if (name && forecast && point) areas.push({ name, forecast, ...point });
  }
  if (areas.length === 0) return null;

  const valid = isObj(item.valid_period) ? item.valid_period : isObj(item.validPeriod) ? item.validPeriod : null;
  return {
    areas,
    validText: str(valid?.text),
    validEnd: str(valid?.end),
    updatedAt: str(item.update_timestamp) ?? str(item.updateTimestamp) ?? str(item.timestamp),
  };
}

export function nearestForecastArea(lat: number, lng: number, forecast: TwoHourForecast | null) {
  if (!forecast) return null;
  let best: { name: string; forecast: string; distanceKm: number } | null = null;
  for (const a of forecast.areas) {
    const d = haversineKm(lat, lng, a.lat, a.lng);
    if (!best || d < best.distanceKm) best = { name: a.name, forecast: a.forecast, distanceKm: d };
  }
  return best;
}

// ---------------------------------------------------------------------------
// 24-hour forecast (by region, in periods)

export interface DayPeriod {
  start: string;
  end: string;
  regions: Partial<Record<Region, string>>;
}

export interface DayForecast {
  general: { text: string | null; low: number | null; high: number | null };
  periods: DayPeriod[];
  updatedAt: string | null;
}

export function parseDayForecast(body: unknown): DayForecast | null {
  const data = dataOf(body);
  if (!data) return null;
  const record = arr(data.records).filter(isObj)[0] ?? arr(data.items).filter(isObj)[0];
  if (!record) return null;

  const periods: DayPeriod[] = [];
  for (const p of arr(record.periods)) {
    if (!isObj(p)) continue;
    const time = isObj(p.timePeriod) ? p.timePeriod : isObj(p.time) ? p.time : null;
    const start = str(time?.start);
    const end = str(time?.end);
    if (!start || !end || !isObj(p.regions)) continue;
    const regions: DayPeriod['regions'] = {};
    for (const r of REGIONS) {
      const text = forecastText(p.regions[r]);
      if (text) regions[r] = text;
    }
    periods.push({ start, end, regions });
  }

  const general: Json = isObj(record.general) ? record.general : {};
  const temperature: Json = isObj(general.temperature) ? general.temperature : {};
  return {
    general: {
      text: forecastText(general.forecast),
      low: num(temperature.low),
      high: num(temperature.high),
    },
    periods,
    updatedAt: str(record.updatedTimestamp) ?? str(record.update_timestamp) ?? str(record.timestamp),
  };
}

/** A region's text for a period, falling back to the central region. */
export function periodText(period: DayPeriod, region: Region): string | null {
  return period.regions[region] ?? period.regions.central ?? null;
}
