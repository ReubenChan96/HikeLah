import type { LatLng, Position } from '@/lib/geo';

// "Along the way" on a trail page: NParks' toilets, drinking water, shelters
// and playgrounds near the trail's paths, and its heritage trees. Built from
// NParks Park Facilities and Heritage Trees on data.gov.sg into
// public/data/park-facilities.geojson and heritage-trees.geojson by
// scripts/opendata.mjs. Pure, so the rules are tested in
// tests/placesAlong.test.ts; lib/placesSource.ts reads the files.

export const FACILITY_KINDS = ['toilet', 'water', 'shelter', 'playground'] as const;
export type FacilityKind = (typeof FACILITY_KINDS)[number];

export interface Facility extends LatLng {
  kind: FacilityKind;
}

export interface HeritageTree extends LatLng {
  /** Common name, or the species when NParks gives none. */
  name: string;
  species: string;
  /** Where NParks says the tree is, or ''. */
  where: string;
  ht: string;
  /** The tree's page on heritagetrees.nparks.gov.sg, or null. */
  url: string | null;
}

/** A facility this close to a trail's path counts as on the trail. */
export const FACILITY_METRES = 50;
/** A heritage tree this close is worth a look from the trail. */
export const TREE_METRES = 100;
/** Heritage trees to list, nearest first. */
export const TREE_LIMIT = 5;

const METRES_PER_DEGREE = 111_320;

interface PointFeature {
  properties: Record<string, unknown> | null;
  geometry: { type: string; coordinates: unknown } | null;
}

export interface PointCollection {
  type: 'FeatureCollection';
  features: PointFeature[];
}

function pointOf(f: PointFeature): LatLng | null {
  const c = f.geometry?.type === 'Point' ? f.geometry.coordinates : null;
  if (!Array.isArray(c) || typeof c[0] !== 'number' || typeof c[1] !== 'number') return null;
  return { lng: c[0], lat: c[1] };
}

const text = (v: unknown) => (typeof v === 'string' ? v : '');

/** The built facilities file as plain objects. Skips unknown kinds and rows without a point. */
export function facilitiesFrom(collection: PointCollection | null): Facility[] {
  const out: Facility[] = [];
  for (const f of collection?.features ?? []) {
    const kind = text(f.properties?.kind) as FacilityKind;
    const at = pointOf(f);
    if (!FACILITY_KINDS.includes(kind) || !at) continue;
    out.push({ kind, ...at });
  }
  return out;
}

/** Park entrances from the built facilities file (kind 'entrance'), for lib/mrtAccess.ts. */
export function entrancesFrom(collection: PointCollection | null): LatLng[] {
  const out: LatLng[] = [];
  for (const f of collection?.features ?? []) {
    const at = f.properties?.kind === 'entrance' ? pointOf(f) : null;
    if (at) out.push(at);
  }
  return out;
}

/** The built heritage trees file as plain objects. Skips rows without a name and a point. */
export function treesFrom(collection: PointCollection | null): HeritageTree[] {
  const out: HeritageTree[] = [];
  for (const f of collection?.features ?? []) {
    const p = f.properties ?? {};
    const at = pointOf(f);
    const name = text(p.name);
    if (!name || !at) continue;
    const url = text(p.url);
    out.push({
      name, species: text(p.species), where: text(p.where), ht: text(p.ht),
      url: url.startsWith('https://heritagetrees.nparks.gov.sg/') ? url : null,
      ...at,
    });
  }
  return out;
}

/** Metres from a point to a line, on a flat plane around the point (fine across Singapore). */
function metresToLine(p: LatLng, line: Position[]): number {
  const kx = METRES_PER_DEGREE * Math.cos((p.lat * Math.PI) / 180);
  const xy = ([lng, lat]: Position): [number, number] => [(lng - p.lng) * kx, (lat - p.lat) * METRES_PER_DEGREE];
  if (line.length === 1) return Math.hypot(...xy(line[0]));
  let best = Infinity;
  for (let i = 1; i < line.length; i++) {
    const [x1, y1] = xy(line[i - 1]);
    const [x2, y2] = xy(line[i]);
    const dx = x2 - x1;
    const dy = y2 - y1;
    const len2 = dx * dx + dy * dy;
    const t = len2 ? Math.max(0, Math.min(1, -(x1 * dx + y1 * dy) / len2)) : 0;
    best = Math.min(best, Math.hypot(x1 + t * dx, y1 + t * dy));
  }
  return best;
}

/**
 * The points within `metres` of any of the lines, each with its distance,
 * nearest first. Checks a box around each line first, so a long trail and
 * an island's worth of points stay quick.
 */
export function nearLines<T extends LatLng>(points: T[], lines: Position[][], metres: number): (T & { metres: number })[] {
  const pad = metres / METRES_PER_DEGREE / 0.99; // a little extra for longitude at 1.3 degrees north
  const boxes = lines.filter(l => l.length).map(line => {
    let [x0, y0, x1, y1] = [Infinity, Infinity, -Infinity, -Infinity];
    for (const [x, y] of line) {
      x0 = Math.min(x0, x); x1 = Math.max(x1, x);
      y0 = Math.min(y0, y); y1 = Math.max(y1, y);
    }
    return { line, x0: x0 - pad, x1: x1 + pad, y0: y0 - pad, y1: y1 + pad };
  });
  const out: (T & { metres: number })[] = [];
  for (const p of points) {
    let best = Infinity;
    for (const b of boxes) {
      if (p.lng < b.x0 || p.lng > b.x1 || p.lat < b.y0 || p.lat > b.y1) continue;
      best = Math.min(best, metresToLine(p, b.line));
    }
    if (best <= metres) out.push({ ...p, metres: Math.round(best) });
  }
  return out.sort((a, b) => a.metres - b.metres);
}

export interface PlacesAlong {
  /** How many of each kind NParks maps within FACILITY_METRES of the trail. */
  counts: Record<FacilityKind, number>;
  /** Heritage trees within TREE_METRES, nearest first, at most TREE_LIMIT. */
  trees: (HeritageTree & { metres: number })[];
}

/** What's along one trail, or null when HikeLah has no NParks lines for it to measure from. */
export function placesAlong(facilities: Facility[], trees: HeritageTree[], lines: Position[][]): PlacesAlong | null {
  if (!lines.length) return null;
  const counts = Object.fromEntries(FACILITY_KINDS.map(k => [k, 0])) as Record<FacilityKind, number>;
  for (const f of nearLines(facilities, lines, FACILITY_METRES)) counts[f.kind]++;
  return { counts, trees: nearLines(trees, lines, TREE_METRES).slice(0, TREE_LIMIT) };
}
