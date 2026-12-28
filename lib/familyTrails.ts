import { hasClosure } from '@/lib/closures';
import { levelOf } from '@/lib/levels';
import type { Trail, TrailMeta } from '@/types/trail';
import { trailImage } from '@/lib/buildTrailData';
import { trailLengthKm } from '@/lib/trailLength';
import type { StationName } from '@/lib/stations';
import { trailStart } from '@/lib/trailStarts';

// What the home page shows parents. Everything here is derived from the
// trails table and trail-metadata.json, so the page never claims more than
// the data says.

export interface FamilyTrail {
  id: number;
  name: string;
  imageUrl: string;
  lengthKm: number | null;
  duration: string | null;
  station: StationName | null;
  toilets: boolean;
  shelters: boolean;
  stepFree: boolean;
}

export interface TrailFacts {
  total: number;
  withToilets: number;
  stepFree: number;
  dogFriendly: number;
  withStation: number;
  withClosures: number;
}

// Longest walk we would put in front of a family with small children.
export const FAMILY_MAX_KM = 6;

function hasRealImage(meta: TrailMeta | undefined): boolean {
  return trailImage(meta) !== null;
}

/** Basic, open, short, paved-or-casual trails with toilets, a real photo and no caution on who they suit. */
export function isFamilyFriendly(trail: Trail, meta: TrailMeta | undefined, now: Date = new Date()): boolean {
  return (
    levelOf(trail.difficulty) === 'basic' &&
    trail.casualWalk &&
    trail.toilets === true &&
    trail.lengthKm !== null &&
    trail.lengthKm <= FAMILY_MAX_KM &&
    !hasClosure(trail, now) &&
    !meta?.caution &&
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
 * Picks up to `limit` family-friendly trails, easiest day out first: ones a
 * stroller can manage, then ones with a shelter for shade and rest, then
 * shorter ones. A trail with any section closed today is never picked.
 */
export function pickFamilyTrails(
  trails: Trail[],
  metaByName: Record<string, TrailMeta>,
  limit = 3,
  now: Date = new Date(),
): FamilyTrail[] {
  return trails
    .filter(t => isFamilyFriendly(t, metaByName[t.name], now))
    .sort(
      (a, b) =>
        Number(b.wheelchairAccess) - Number(a.wheelchairAccess) ||
        Number(b.shelters) - Number(a.shelters) ||
        (a.lengthKm ?? 0) - (b.lengthKm ?? 0),
    )
    .slice(0, limit)
    .map(t => ({
      id: t.id,
      name: t.name,
      imageUrl: metaByName[t.name].imageUrl,
      lengthKm: trailLengthKm(t),
      duration: formatDuration(t.estimatedHours),
      station: trailStart(t.name)?.station ?? null,
      toilets: t.toilets === true,
      shelters: t.shelters === true,
      stepFree: t.wheelchairAccess === true,
    }));
}

export function countTrailFacts(trails: Trail[], now: Date = new Date()): TrailFacts {
  const count = (fn: (t: Trail) => boolean) => trails.filter(fn).length;
  return {
    total: trails.length,
    withToilets: count(t => t.toilets === true),
    stepFree: count(t => t.wheelchairAccess === true),
    dogFriendly: count(t => t.dogFriendly === true),
    withStation: count(t => trailStart(t.name) !== null),
    withClosures: count(t => hasClosure(t, now)),
  };
}
