import { hasClosure } from '@/lib/closures';
import { levelOf } from '@/lib/levels';
import type { Trail, TrailMeta } from '@/types/trail';
import { trailImage } from '@/lib/buildTrailData';

// What the home page shows parents. Everything here is derived from the
// trails table and trail-metadata.json, so the page never claims more than
// the data says.

export interface FamilyTrail {
  id: number;
  name: string;
  imageUrl: string;
  lengthKm: number | null;
  duration: string | null;
  nearestMRT: string | null;
  toilets: boolean;
  shelters: boolean;
  stepFree: boolean;
}

export interface TrailFacts {
  total: number;
  withToilets: number;
  stepFree: number;
  dogFriendly: number;
  withMRT: number;
  withClosures: number;
}

// Longest walk we would put in front of a family with small children.
export const FAMILY_MAX_KM = 6;

function hasRealImage(meta: TrailMeta | undefined): boolean {
  return trailImage(meta) !== null;
}

// Closures come from the database and from NParks' notices (lib/closures.ts),
// never from the free-text header in trail-metadata.json.
function isClosed(trail: Trail, now: Date): boolean {
  return hasClosure(trail, now);
}

/** Basic, open, short, paved-or-casual trails with toilets and a real photo. */
export function isFamilyFriendly(trail: Trail, meta: TrailMeta | undefined, now: Date = new Date()): boolean {
  return (
    levelOf(trail.difficulty) === 'basic' &&
    trail.casualWalk &&
    trail.toilets &&
    trail.lengthKm !== null &&
    trail.lengthKm <= FAMILY_MAX_KM &&
    !isClosed(trail, now) &&
    hasRealImage(meta)
  );
}

/** "1h 30min", "30min", "2h", "Several days". Null when the trail has no estimate. */
export function formatDuration(hours: number | null): string | null {
  if (hours === null || !Number.isFinite(hours) || hours <= 0) return null;
  // Nobody walks for 24 hours straight: that's a route to do in stages.
  if (hours >= 24) return 'Several days';
  const totalMinutes = Math.round(hours * 60);
  const h = Math.floor(totalMinutes / 60);
  const m = totalMinutes % 60;
  if (h === 0) return `${m}min`;
  if (m === 0) return `${h}h`;
  return `${h}h ${m}min`;
}

/**
 * Picks up to `limit` family-friendly trails. Trails with a shelter come
 * first (shade and somewhere to sit matter with kids), then shorter ones.
 */
export function pickFamilyTrails(
  trails: Trail[],
  metaByName: Record<string, TrailMeta>,
  limit = 3,
): FamilyTrail[] {
  return trails
    .filter(t => isFamilyFriendly(t, metaByName[t.name]))
    .sort((a, b) => Number(b.shelters) - Number(a.shelters) || (a.lengthKm ?? 0) - (b.lengthKm ?? 0))
    .slice(0, limit)
    .map(t => ({
      id: t.id,
      name: t.name,
      imageUrl: metaByName[t.name].imageUrl,
      lengthKm: t.lengthKm,
      duration: formatDuration(t.estimatedHours),
      nearestMRT: t.nearestMRT,
      toilets: t.toilets,
      shelters: t.shelters,
      stepFree: t.wheelchairAccess,
    }));
}

export function countTrailFacts(trails: Trail[], now: Date = new Date()): TrailFacts {
  const count = (fn: (t: Trail) => boolean) => trails.filter(fn).length;
  return {
    total: trails.length,
    withToilets: count(t => t.toilets),
    stepFree: count(t => t.wheelchairAccess),
    dogFriendly: count(t => t.dogFriendly),
    withMRT: count(t => Boolean(t.nearestMRT?.trim())),
    withClosures: count(t => isClosed(t, now)),
  };
}
