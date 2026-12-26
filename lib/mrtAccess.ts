import type { LatLng, Position } from '@/lib/geo';

// "From the MRT" on a trail page: for the stations nearest a trail, the exit
// closest to the trail and the point of the trail it's closest to (where to
// join it). Built from LTA's MRT Station Exit dataset on data.gov.sg
// (public/data/mrt-exits.geojson, built by scripts/opendata.mjs). Pure, so the
// rules are tested in tests/mrtAccess.test.ts; lib/mrtSource.ts reads the file.
//
// Distances are straight lines, because HikeLah has no street network yet
// (that's the joined-up walking routes work). The walk itself is handed to
// Google Maps, and the map draws the link as a dotted Hikelah line so it
// doesn't read as a mapped path.

export interface MrtExit {
  station: string;
  /** "Exit A", or '' when LTA gives no code. */
  exit: string;
  lat: number;
  lng: number;
}

export interface MrtAccess extends MrtExit {
  /** The nearest point of the trail to this exit: where to join it. */
  join: LatLng;
  /** Straight-line metres from the exit to `join`. */
  metres: number;
  /** A walking estimate in minutes (see walkMinutes). */
  minutes: number;
}

export interface MrtOptions {
  /** Stations further than this (straight line) aren't worth suggesting. */
  maxMetres: number;
  /** How many stations to list. */
  stations: number;
}

export const MRT_DEFAULTS: MrtOptions = { maxMetres: 1500, stations: 2 };

/** Streets wind, so a walk is about this much longer than the straight line. */
export const DETOUR = 1.3;
/** Metres a minute at a family's pace, about 4.5 km/h. */
export const WALK_METRES_PER_MINUTE = 75;

const METRES_PER_DEGREE = 111_320;

interface ExitFeature {
  type: 'Feature';
  properties: { station?: unknown; exit?: unknown } | null;
  geometry: { type: string; coordinates: unknown } | null;
}

export interface ExitCollection {
  type: 'FeatureCollection';
  features: ExitFeature[];
}

/** The built GeoJSON as plain objects. Skips anything without a station and a point. */
export function exitsFrom(collection: ExitCollection | null): MrtExit[] {
  const out: MrtExit[] = [];
  for (const f of collection?.features ?? []) {
    const station = typeof f.properties?.station === 'string' ? f.properties.station : '';
    const exit = typeof f.properties?.exit === 'string' ? f.properties.exit : '';
    const c = f.geometry?.type === 'Point' ? f.geometry.coordinates : null;
    if (!station || !Array.isArray(c) || typeof c[0] !== 'number' || typeof c[1] !== 'number') continue;
    out.push({ station, exit, lng: c[0], lat: c[1] });
  }
  return out;
}

/** The closest point to `p` on segment a-b, all [lng, lat]. Flat-earth, fine at Singapore's size. */
function closestOnSegment(p: Position, a: Position, b: Position): Position {
  const dx = b[0] - a[0];
  const dy = b[1] - a[1];
  const len2 = dx * dx + dy * dy;
  const t = len2 ? Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / len2)) : 0;
  return [a[0] + t * dx, a[1] + t * dy];
}

const metresBetween = (a: Position, b: Position) => Math.hypot(a[0] - b[0], a[1] - b[1]) * METRES_PER_DEGREE;

/** The point of the trail nearest `p`, and how far it is. Uses the pin when there are no lines. */
export function nearestJoin(p: Position, lines: Position[][], pin: LatLng | null): { at: Position; metres: number } | null {
  let best: { at: Position; metres: number } | null = null;
  for (const line of lines) {
    for (let i = 0; i < line.length; i++) {
      const at = i === 0 ? line[0] : closestOnSegment(p, line[i - 1], line[i]);
      const metres = metresBetween(p, at);
      if (!best || metres < best.metres) best = { at, metres };
    }
  }
  if (!best && pin) {
    const at: Position = [pin.lng, pin.lat];
    best = { at, metres: metresBetween(p, at) };
  }
  return best;
}

/** Minutes to walk a straight-line distance, allowing for streets, rounded up to a whole minute. */
export function walkMinutes(metres: number): number {
  return Math.max(1, Math.ceil((metres * DETOUR) / WALK_METRES_PER_MINUTE));
}

/**
 * The nearest stations to a trail, nearest first, each with its exit closest
 * to the trail and where that exit meets the trail. Stations further than
 * maxMetres are left out, so a trail far from the MRT lists none.
 */
export function mrtAccess(
  exits: MrtExit[],
  trail: { lines: Position[][]; pin: LatLng | null },
  options: MrtOptions = MRT_DEFAULTS,
): MrtAccess[] {
  const byStation = new Map<string, MrtAccess>();
  for (const e of exits) {
    const join = nearestJoin([e.lng, e.lat], trail.lines, trail.pin);
    if (!join || join.metres > options.maxMetres) continue;
    const current = byStation.get(e.station);
    if (current && current.metres <= join.metres) continue;
    byStation.set(e.station, {
      ...e,
      join: { lat: Number(join.at[1].toFixed(5)), lng: Number(join.at[0].toFixed(5)) },
      metres: Math.round(join.metres),
      minutes: walkMinutes(join.metres),
    });
  }
  return [...byStation.values()]
    .sort((a, b) => a.metres - b.metres || a.station.localeCompare(b.station))
    .slice(0, options.stations);
}

/** "350 m" or "1.2 km", for a straight-line distance. */
export function formatMetres(metres: number): string {
  return metres < 1000 ? `${Math.round(metres / 10) * 10} m` : `${(metres / 1000).toFixed(1)} km`;
}
