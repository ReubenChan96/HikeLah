import type { LatLng, Position } from '@/lib/geo';

// Nearby attractions on a trail page, from STB's Tourist Attractions dataset
// on data.gov.sg (built into public/data/attractions.geojson by
// scripts/opendata.mjs). Pure functions, so the picking rules are tested in
// tests/nearbyAttractions.test.ts; lib/attractionSource.ts reads the file.

export interface Attraction {
  name: string;
  /** One or two sentences from STB, already shortened. */
  summary: string;
  address: string;
  hours: string;
  /** STB's or the venue's page, https only, or null. */
  url: string | null;
  lat: number;
  lng: number;
}

export interface NearbyAttraction extends Attraction {
  /** Straight-line distance to the nearest point of the trail, in km. */
  km: number;
}

/** What we measure from: the trail's NParks lines, or only its pin. */
export interface TrailShape {
  lines: Position[][];
  pin: LatLng | null;
  /** The trail's name, so the trail itself isn't listed as an attraction. */
  name?: string;
}

export interface NearbyOptions {
  /** Everything this close is shown (up to `limit`): an easy walk off the trail. */
  walkKm: number;
  /** When fewer than `minShown` are within `walkKm`, look this far. */
  maxKm: number;
  minShown: number;
  limit: number;
}

export const NEARBY_DEFAULTS: NearbyOptions = { walkKm: 1, maxKm: 3, minShown: 3, limit: 6 };

const KM_PER_DEGREE = 111.32;

interface AttractionFeature {
  type: 'Feature';
  properties: Omit<Attraction, 'lat' | 'lng'> | null;
  geometry: { type: string; coordinates: unknown } | null;
}

export interface AttractionCollection {
  type: 'FeatureCollection';
  features: AttractionFeature[];
}

/** The built GeoJSON as plain objects. Skips anything without a name and a point. */
export function attractionsFrom(collection: AttractionCollection | null): Attraction[] {
  const out: Attraction[] = [];
  for (const f of collection?.features ?? []) {
    const p = f.properties;
    const c = f.geometry?.type === 'Point' ? (f.geometry.coordinates as number[]) : null;
    if (!p?.name || !c || !Number.isFinite(c[0]) || !Number.isFinite(c[1])) continue;
    out.push({
      name: p.name,
      summary: p.summary ?? '',
      address: p.address ?? '',
      hours: p.hours ?? '',
      url: p.url ?? null,
      lng: c[0],
      lat: c[1],
    });
  }
  return out;
}

/**
 * Kilometres from `point` to the nearest point on `line`. Projects onto a flat
 * plane around `point`, which is accurate to a few metres across Singapore.
 */
export function distanceToLineKm(point: LatLng, line: Position[]): number {
  const kx = KM_PER_DEGREE * Math.cos((point.lat * Math.PI) / 180);
  const ky = KM_PER_DEGREE;
  const xy = ([lng, lat]: Position): [number, number] => [(lng - point.lng) * kx, (lat - point.lat) * ky];
  if (line.length === 0) return Infinity;
  if (line.length === 1) return Math.hypot(...xy(line[0]));
  let best = Infinity;
  for (let i = 1; i < line.length; i++) {
    const [x1, y1] = xy(line[i - 1]);
    const [x2, y2] = xy(line[i]);
    const dx = x2 - x1;
    const dy = y2 - y1;
    const len2 = dx * dx + dy * dy;
    // The point is at the origin, so this is the projection of (0,0) onto the segment.
    const t = len2 ? Math.max(0, Math.min(1, -(x1 * dx + y1 * dy) / len2)) : 0;
    best = Math.min(best, Math.hypot(x1 + t * dx, y1 + t * dy));
  }
  return best;
}

/** Kilometres from `point` to the trail: its lines if it has any, else its pin. */
export function distanceToTrailKm(point: LatLng, trail: TrailShape): number {
  if (trail.lines.length) return Math.min(...trail.lines.map(line => distanceToLineKm(point, line)));
  if (trail.pin) return distanceToLineKm(point, [[trail.pin.lng, trail.pin.lat]]);
  return Infinity;
}

const nameKey = (name: string) =>
  name.toLowerCase().replace(/[^a-z0-9 ]/g, ' ').split(/\s+/).filter(w => w && w !== 'the').slice(0, 2).join(' ');

/**
 * True when an attraction is the trail's own park: STB lists "East Coast
 * Park" and "Labrador Nature Reserve", which on those trails' pages would just
 * be the trail again. Compares the first two words, ignoring "the".
 */
export function isSamePlace(trailName: string, attractionName: string): boolean {
  const a = nameKey(trailName);
  return a.includes(' ') && a === nameKey(attractionName);
}

/**
 * The attractions worth showing for one trail, nearest first: everything
 * within an easy walk, topped up from a little further when that's fewer than
 * `minShown`, never more than `limit`.
 */
export function nearbyAttractions(
  attractions: Attraction[],
  trail: TrailShape,
  options: Partial<NearbyOptions> = {},
): NearbyAttraction[] {
  const { walkKm, maxKm, minShown, limit } = { ...NEARBY_DEFAULTS, ...options };
  if (!trail.lines.length && !trail.pin) return [];
  const ranked = attractions
    .filter(a => !trail.name || !isSamePlace(trail.name, a.name))
    .map(a => ({ ...a, km: distanceToTrailKm(a, trail) }))
    .filter(a => a.km <= maxKm)
    .sort((a, b) => a.km - b.km || a.name.localeCompare(b.name));
  const walkable = ranked.filter(a => a.km <= walkKm);
  const shown = walkable.length >= minShown ? walkable : ranked.slice(0, minShown);
  return shown.slice(0, limit);
}

/** "On the trail", "350 m away", "1.2 km away". Rounded so it doesn't promise precision. */
export function formatAttractionDistance(km: number): string {
  if (km < 0.1) return 'On the trail';
  if (km < 1) return `${Math.round(km * 20) * 50} m away`;
  return `${km.toFixed(1)} km away`;
}

/**
 * A Google Maps search for the place, which shows today's opening hours and
 * whether it's still open. STB's own links and hours date from 2018, so the
 * page sends people here instead (a Maps URL: no key, no cost).
 */
export function placeSearchUrl(name: string): string {
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${name}, Singapore`)}`;
}
