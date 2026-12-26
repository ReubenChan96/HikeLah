// Server-side fetching of NEA weather from data.gov.sg, set up the way the
// data.gov.sg developer guide describes:
// - API key optional, sent as the x-api-key header (env DATA_GOV_SG_API_KEY).
//   Never sent from the browser: the guide says keys stay out of client code.
// - Rate limit for v2 real-time APIs per 10 seconds: 6 without a key, 12 with a
//   developer key, 30 with a production key. Each API is cached for 5 minutes
//   here, so the site makes at most 6 calls per 5 minutes however many people
//   look at trail pages.
// - One API failing (or a 429) leaves the others standing; the page shows what it has.

import type { Region } from '@/lib/regions';
import { hikeAdvice, type HikeAdvice } from '@/lib/hikeAdvice';
import {
  FORECAST_APIS,
  NEA_BASE,
  isStale,
  STATION_APIS,
  nearestForecastArea,
  nearestReading,
  parseDayForecast,
  parseStationReadings,
  parseTwoHourForecast,
  periodText,
  type NearestReading,
  type StationKind,
} from '@/lib/nea';

export const NEA_REVALIDATE_SECONDS = 300;
const TIMEOUT_MS = 6000;

export interface WeatherReport {
  advice: HikeAdvice;
  nowcast: { area: string; text: string; validText: string | null } | null;
  readings: Partial<Record<StationKind, NearestReading>>;
  today: { start: string; end: string; text: string }[];
  general: { text: string | null; low: number | null; high: number | null } | null;
  updatedAt: string | null;
  /** APIs that failed this time, for the page to say what is missing. */
  missing: string[];
}

export async function fetchNea(api: string): Promise<unknown> {
  const key = process.env.DATA_GOV_SG_API_KEY;
  const res = await fetch(`${NEA_BASE}/${api}`, {
    headers: key ? { 'x-api-key': key } : undefined,
    next: { revalidate: NEA_REVALIDATE_SECONDS },
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });
  if (!res.ok) throw new Error(`data.gov.sg ${api}: HTTP ${res.status}`);
  return res.json();
}

/** NEA reports wind in knots; convert in case the unit ever changes. */
export function toKnots(r: { value: number; unit: string }): number {
  if (/km/i.test(r.unit)) return r.value / 1.852;
  if (/m\/s/i.test(r.unit)) return r.value * 1.944;
  return r.value;
}

type Fetcher = (api: string) => Promise<unknown>;

export async function getWeatherReport(
  where: { lat: number | null; lng: number | null; region: Region },
  now: Date = new Date(),
  fetcher: Fetcher = fetchNea,
): Promise<WeatherReport> {
  const apis: string[] = [
    FORECAST_APIS.twoHour,
    FORECAST_APIS.day,
    ...Object.values(STATION_APIS),
  ];
  const results = await Promise.allSettled(apis.map(api => fetcher(api)));
  const body = (api: string) => {
    const r = results[apis.indexOf(api)];
    return r.status === 'fulfilled' ? r.value : null;
  };

  const missing: string[] = [];
  const parsed = <T>(api: string, parse: (b: unknown) => T | null): T | null => {
    const value = parse(body(api));
    if (value === null) missing.push(api);
    return value;
  };

  const twoHour = parsed(FORECAST_APIS.twoHour, parseTwoHourForecast);
  const day = parsed(FORECAST_APIS.day, parseDayForecast);

  const { region } = where;
  const point = where.lat !== null && where.lng !== null ? { lat: where.lat, lng: where.lng } : null;

  const readings: WeatherReport['readings'] = {};
  for (const [kind, api] of Object.entries(STATION_APIS) as [StationKind, string][]) {
    const set = parsed(api, parseStationReadings);
    if (set && isStale(set.timestamp, now)) {
      missing.push(`${api} (out of date)`);
      continue;
    }
    const near = point ? nearestReading(point.lat, point.lng, set) : null;
    if (near) readings[kind] = near;
  }

  // NEA's 2-hour forecast sometimes stops updating; one whose window has
  // passed says nothing about the next two hours, so leave it out.
  const nowcastOk = twoHour !== null && !isStale(twoHour.validEnd, now, 0);
  if (twoHour && !nowcastOk) missing.push(`${FORECAST_APIS.twoHour} (out of date)`);
  const area = point && nowcastOk ? nearestForecastArea(point.lat, point.lng, twoHour) : null;
  const today = (day?.periods ?? [])
    .map(p => ({ start: p.start, end: p.end, text: periodText(p, region) ?? '' }))
    .filter(p => p.text && new Date(p.end).getTime() > now.getTime());

  const advice = hikeAdvice({
    now,
    nowcast: area?.forecast ?? null,
    rainMm: readings.rainfall?.value ?? null,
    tempC: readings.temperature?.value ?? null,
    humidityPct: readings.humidity?.value ?? null,
    windKnots: readings.windSpeed ? toKnots(readings.windSpeed) : null,
    periods: today,
  });

  return {
    advice,
    nowcast: area ? { area: area.name, text: area.forecast, validText: twoHour?.validText ?? null } : null,
    readings,
    today,
    general: day?.general ?? null,
    // The newest thing on the card: usually the station readings, minutes old.
    updatedAt:
      Object.values(readings)
        .map(r => r.timestamp)
        .filter((t): t is string => t !== null)
        .sort()
        .at(-1) ??
      (nowcastOk ? twoHour?.updatedAt : null) ??
      day?.updatedAt ??
      null,
    missing,
  };
}
