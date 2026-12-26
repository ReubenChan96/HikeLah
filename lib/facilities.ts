import type { Trail } from '@prisma/client';
import type { FacilityKind } from '@/lib/placesAlong';

type Column = 'toilets' | 'shelters' | 'dogFriendly' | 'wheelchairAccess';

interface Facility {
  column: Column;
  label: string;
  /** What the page says when we know the answer is no. */
  no: string;
  icon: string;
  /** The kind on NParks' facilities map that also shows it's there. */
  mapped?: FacilityKind;
}

export const FACILITIES: Facility[] = [
  { column: 'toilets', label: 'Toilets', no: 'No toilets', icon: 'fas fa-restroom', mapped: 'toilet' },
  { column: 'shelters', label: 'Shelters', no: 'No shelters', icon: 'fas fa-umbrella', mapped: 'shelter' },
  { column: 'dogFriendly', label: 'Dogs allowed', no: 'No dogs', icon: 'fas fa-dog' },
  { column: 'wheelchairAccess', label: 'Wheelchair access', no: 'Not wheelchair accessible all the way', icon: 'fas fa-wheelchair' },
];

/**
 * Splits a trail's facilities by what we know: there, not there, or nobody has
 * checked (null). A no has an official source in docs/facilities.md.
 */
export function trailAmenities(
  trail: Pick<Trail, Column>,
  counts: Record<FacilityKind, number> | null,
): { available: Facility[]; missing: Facility[]; unrecorded: Facility[] } {
  const answer = (f: Facility) => (f.mapped && (counts?.[f.mapped] ?? 0) > 0) || trail[f.column];
  return {
    available: FACILITIES.filter(f => answer(f) === true),
    missing: FACILITIES.filter(f => answer(f) === false),
    unrecorded: FACILITIES.filter(f => answer(f) === null),
  };
}
