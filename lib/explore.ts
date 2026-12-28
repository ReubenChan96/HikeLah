import type { Trail, TrailMeta } from '@/types/trail';
import { routeLengthTrusted, trailLengthKm } from '@/lib/trailLength';
import type { LatLng } from '@/lib/geo';
import { closureLevel, currentClosures, type ClosureLevel } from '@/lib/closures';
import { buildCardClasses, buildPills, trailImage } from '@/lib/buildTrailData';
import { formatDuration } from '@/lib/familyTrails';
import { levelOf, type Level } from '@/lib/levels';
import { walksSummary } from '@/lib/walks';
import { haversineKm } from '@/lib/weather';
import { TRAIL_TRACK_PARKS } from '@/lib/trailTracks';
import { trailNavigation, trailPin, type TrailNavigation } from '@/lib/trailNavigation';

export interface TrailClosure {
  what: string;
  detour: string | null;
  /** The publisher's notice; none for a note typed into the database. */
  sourceUrl: string | null;
}

// Everything the explore page (list + map) needs about one trail, built on
// the server so the browser gets a small, ready-to-render list.
export interface ExploreTrail {
  id: number;
  name: string;
  href: string;
  image: string | null;
  /** "Closed", "Section closed", "Recommended by Hikelah", or empty. */
  note: string;
  closed: boolean;
  /** Sections shut today, for the trail panel. */
  closures: TrailClosure[];
  level: Level | null;
  /** "5 walks, Basic to Advanced" on trails with several. */
  walks: string | null;
  distance: string | null;
  /** The published length in km, to check a traced route against. */
  lengthKm: number | null;
  duration: string | null;
  nearestMRT: string | null;
  pills: string[];
  facilities: string[];
  description: string;
  /** Space-separated filter classes, as lib/filters expects. */
  cardClasses: string;
  /** Location from the database, before the map checks it against the lines. */
  storedPoint: LatLng | null;
  hasTracks: boolean;
  navigation: TrailNavigation | null;
}

export function trailFacilities(trail: Trail): string[] {
  return [
    trail.toilets && 'Toilets',
    trail.shelters && 'Shelters',
    trail.wheelchairAccess && 'Wheelchair accessible',
    trail.dogFriendly && 'Dog-friendly',
    trail.floraFaunaSpotting && 'Flora & fauna',
    trail.wildlifeSpotting && 'Wildlife',
  ].filter((f): f is string => Boolean(f));
}

function trailClosures(trail: Trail, now: Date): TrailClosure[] {
  const listed = currentClosures(trail.name, now)
    .filter(c => c.kind === 'closed')
    .map(c => ({ what: c.what, detour: c.detour ?? null, sourceUrl: c.source.url }));
  // As on the trail page: the database's own note shows when nothing else says why.
  if (listed.length > 0 || !trail.closureReason) return listed;
  return [{ what: `${trail.closureReason.trim().replace(/\.$/, '')}.`, detour: null, sourceUrl: null }];
}

const CLOSURE_NOTE: Record<ClosureLevel, string> = { none: '', part: 'Section closed', whole: 'Closed' };

export function buildExploreTrail(trail: Trail, meta: TrailMeta | undefined, now: Date = new Date()): ExploreTrail {
  const storedPoint = trail.lat !== null && trail.lng !== null ? { lat: trail.lat, lng: trail.lng } : null;
  const closure = closureLevel(trail, now);
  const shownKm = trailLengthKm(trail);
  return {
    id: trail.id,
    name: trail.name,
    href: `/trails/${trail.id}`,
    image: trailImage(meta),
    note: CLOSURE_NOTE[closure] || (meta?.headerSubtext?.trim() ?? ''),
    closed: closure === 'whole',
    closures: trailClosures(trail, now),
    level: levelOf(trail.difficulty),
    walks: walksSummary(trail.name),
    distance: shownKm !== null ? `${shownKm} km` : null,
    lengthKm: trail.lengthKm,
    duration: formatDuration(trail.estimatedHours),
    nearestMRT: trail.nearestMRT?.trim() || null,
    pills: buildPills(trail, meta),
    facilities: trailFacilities(trail),
    description: trail.description ?? '',
    cardClasses: buildCardClasses(trail),
    storedPoint,
    hasTracks: Object.hasOwn(TRAIL_TRACK_PARKS, trail.name),
    navigation: trailNavigation(trail.name, trailPin(trail.name, storedPoint)),
  };
}

/** Trails nearest to `from` first; trails with no location go last. */
export function sortByDistance<T extends { id: number }>(
  trails: T[],
  pins: Record<number, LatLng | null>,
  from: LatLng,
): T[] {
  const distance = (t: T) => {
    const pin = pins[t.id];
    return pin ? haversineKm(from.lat, from.lng, pin.lat, pin.lng) : Infinity;
  };
  return [...trails].sort((a, b) => distance(a) - distance(b));
}

/** How many trails "Near me" shows: about what fits on a phone's map and list at once. */
export const NEAREST_COUNT = 5;

/** The few trails nearest to `from`, nearest first. Trails with no location are left out. */
export function nearestTrails<T extends { id: number }>(
  trails: T[],
  pins: Record<number, LatLng | null>,
  from: LatLng,
): T[] {
  return sortByDistance(trails.filter(t => pins[t.id]), pins, from).slice(0, NEAREST_COUNT);
}

/** "800 m" under a kilometre, "2.4 km" up to 10 km, then whole kilometres. */
export function formatDistanceAway(km: number): string {
  if (km < 1) return `${Math.max(100, Math.round((km * 1000) / 100) * 100)} m`;
  if (km < 10) return `${km.toFixed(1)} km`;
  return `${Math.round(km)} km`;
}


/**
 * Which length the trail panel shows. A traced route close to the published
 * length (or with none to check against) shows its own distances, and the
 * panel drops "Full trail" so a family sees one number. A trace that strays
 * or covers only part of the trail keeps the published length, and the walk
 * shows its stops without distances until the trace is fixed.
 */
export function panelLengths(
  trail: Pick<ExploreTrail, 'distance' | 'lengthKm'>,
  route: { km: number } | null,
): { fullTrail: string | null; walkKm: boolean } {
  if (!route) return { fullTrail: trail.distance, walkKm: false };
  const close = routeLengthTrusted(trail.lengthKm, route.km);
  return close ? { fullTrail: null, walkKm: true } : { fullTrail: trail.distance, walkKm: false };
}
