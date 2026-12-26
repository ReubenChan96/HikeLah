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
  /** 'entrance' when the walk ends at a mapped park entrance on the trail, 'path' when it joins the nearest point of the path. */
  via: 'entrance' | 'path';
}

/** A park entrance this close to the trail's main walk is on it. */
export const ENTRANCE_ON_TRAIL_METRES = 50;
/**
 * Walk to an entrance when it's no more than this much further than the
 * nearest point of the path: a few minutes more to arrive somewhere you can
 * actually get in, with a sign and usually a map board.
 */
export const ENTRANCE_DETOUR_METRES = 300;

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

/** Lines that end this close to another line join up into one walk. */
export const CONNECT_METRES = 15;
/**
 * A part this close to the main walk counts as part of it: NParks' lines
 * often stop a few tens of metres short of each other where the path on
 * the ground carries on, but a piece further off may not lead onto the
 * trail at all (Bukit Timah's Hillview boardwalk is 218 m away).
 */
export const GAP_METRES = 100;
/** A part at least this share of the longest part's length is a main walk of its own (a corridor in two halves). */
export const MAIN_SHARE = 0.25;

/**
 * The trail's lines grouped into the parts that join up, longest first. A
 * line belongs with another when one of its ends comes within
 * CONNECT_METRES of the other line, which catches T-junctions as well as
 * ends that meet.
 */
export function connectedParts(lines: Position[][], connectMetres = CONNECT_METRES): { lines: Position[][]; metres: number }[] {
  const cell = connectMetres / METRES_PER_DEGREE;
  const key = (x: number, y: number) => `${x},${y}`;
  // Every segment, filed under each grid cell its box covers.
  const grid = new Map<string, Array<[number, number]>>();
  lines.forEach((line, li) => {
    for (let i = 1; i < line.length; i++) {
      const [a, b] = [line[i - 1], line[i]];
      const x0 = Math.floor(Math.min(a[0], b[0]) / cell), x1 = Math.floor(Math.max(a[0], b[0]) / cell);
      const y0 = Math.floor(Math.min(a[1], b[1]) / cell), y1 = Math.floor(Math.max(a[1], b[1]) / cell);
      for (let x = x0; x <= x1; x++) for (let y = y0; y <= y1; y++) {
        const k = key(x, y);
        const list = grid.get(k);
        if (list) list.push([li, i]); else grid.set(k, [[li, i]]);
      }
    }
  });
  const parent = lines.map((_, i) => i);
  const find = (i: number): number => (parent[i] === i ? i : (parent[i] = find(parent[i])));
  lines.forEach((line, li) => {
    if (line.length === 0) return;
    for (const end of [line[0], line[line.length - 1]]) {
      const cx = Math.floor(end[0] / cell), cy = Math.floor(end[1] / cell);
      for (let x = cx - 1; x <= cx + 1; x++) for (let y = cy - 1; y <= cy + 1; y++) {
        for (const [other, i] of grid.get(key(x, y)) ?? []) {
          if (find(other) === find(li)) continue;
          const seg = lines[other];
          if (metresBetween(end, closestOnSegment(end, seg[i - 1], seg[i])) <= connectMetres) parent[find(other)] = find(li);
        }
      }
    }
  });
  const parts = new Map<number, { lines: Position[][]; metres: number }>();
  lines.forEach((line, li) => {
    const root = find(li);
    const part = parts.get(root) ?? { lines: [], metres: 0 };
    part.lines.push(line);
    for (let i = 1; i < line.length; i++) part.metres += metresBetween(line[i - 1], line[i]);
    parts.set(root, part);
  });
  return [...parts.values()].sort((a, b) => b.metres - a.metres);
}

/** The shortest straight line between any two vertices of two sets of lines. */
function gapBetween(a: Position[][], b: Position[][]): number {
  let best = Infinity;
  for (const la of a) for (const p of la) for (const lb of b) for (const q of lb) {
    const d = metresBetween(p, q);
    if (d < best) best = d;
  }
  return best;
}

/**
 * The lines of the trail's main walk: the longest joined-up part, any part
 * at least MAIN_SHARE of its length, and any part within GAP_METRES of
 * those (again and again, so a chain of short gaps counts). Leaves out
 * pieces that NParks maps away from the rest, like a short boardwalk at a
 * reserve's edge, so a walk from the MRT never ends somewhere that doesn't
 * lead onto the trail.
 */
export function mainWalk(lines: Position[][]): Position[][] {
  const parts = connectedParts(lines);
  if (parts.length === 0) return [];
  const floor = parts[0].metres * MAIN_SHARE;
  const main = parts.filter(p => p.metres >= floor);
  let rest = parts.filter(p => p.metres < floor);
  for (let grew = true; grew;) {
    grew = false;
    const mainLines = main.flatMap(p => p.lines);
    const near = rest.filter(p => gapBetween(p.lines, mainLines) <= GAP_METRES);
    if (near.length) {
      main.push(...near);
      rest = rest.filter(p => !near.includes(p));
      grew = true;
    }
  }
  return main.flatMap(p => p.lines);
}

/** Minutes to walk a straight-line distance, allowing for streets, rounded up to a whole minute. */
export function walkMinutes(metres: number): number {
  return Math.max(1, Math.ceil((metres * DETOUR) / WALK_METRES_PER_MINUTE));
}

/**
 * The nearest stations to a trail, nearest first, each with its exit closest
 * to the trail and where to get on it: the nearest park entrance on the
 * trail's main walk (see mainWalk) when one is close enough, else the
 * nearest point of the main walk. Stations further than
 * maxMetres are left out, so a trail far from the MRT lists none.
 */
export function mrtAccess(
  exits: MrtExit[],
  trail: { lines: Position[][]; pin: LatLng | null; entrances?: LatLng[] },
  options: MrtOptions = MRT_DEFAULTS,
): MrtAccess[] {
  const lines = mainWalk(trail.lines);
  const entrances = (trail.entrances ?? [])
    .map(en => [en.lng, en.lat] as Position)
    .filter(at => lines.length && (nearestJoin(at, lines, null)?.metres ?? Infinity) <= ENTRANCE_ON_TRAIL_METRES);
  const byStation = new Map<string, MrtAccess>();
  for (const e of exits) {
    const from: Position = [e.lng, e.lat];
    const path = nearestJoin(from, lines, trail.pin);
    if (!path) continue;
    let join = path;
    let via: MrtAccess['via'] = 'path';
    for (const at of entrances) {
      const metres = metresBetween(from, at);
      if (metres <= path.metres + ENTRANCE_DETOUR_METRES && (via === 'path' || metres < join.metres)) {
        join = { at, metres };
        via = 'entrance';
      }
    }
    if (join.metres > options.maxMetres) continue;
    const current = byStation.get(e.station);
    if (current && current.metres <= join.metres) continue;
    byStation.set(e.station, {
      ...e,
      join: { lat: Number(join.at[1].toFixed(5)), lng: Number(join.at[0].toFixed(5)) },
      metres: Math.round(join.metres),
      minutes: walkMinutes(join.metres),
      via,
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
