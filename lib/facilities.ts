import type { Trail } from '@prisma/client';
import type { FacilityKind } from '@/lib/placesAlong';

type Column = 'toilets' | 'shelters' | 'dogFriendly' | 'wheelchairAccess';

interface Facility {
  column: Column;
  label: string;
  icon: string;
  /** The kind on NParks' facilities map that also shows it's there. */
  mapped?: FacilityKind;
}

export const FACILITIES: Facility[] = [
  { column: 'toilets', label: 'Toilets', icon: 'fas fa-restroom', mapped: 'toilet' },
  { column: 'shelters', label: 'Shelters', icon: 'fas fa-umbrella', mapped: 'shelter' },
  { column: 'dogFriendly', label: 'Dogs allowed', icon: 'fas fa-dog' },
  { column: 'wheelchairAccess', label: 'Wheelchair access', icon: 'fas fa-wheelchair' },
];

/**
 * Splits a trail's facilities into the ones we know are there and the rest.
 * The columns are yes/no and default to no, so a "no" can also mean nobody has
 * checked. Never show one as "not available".
 */
export function trailAmenities(
  trail: Pick<Trail, Column>,
  counts: Record<FacilityKind, number> | null,
): { available: Facility[]; unrecorded: Facility[] } {
  const isThere = (f: Facility) => trail[f.column] || (f.mapped !== undefined && (counts?.[f.mapped] ?? 0) > 0);
  return { available: FACILITIES.filter(isThere), unrecorded: FACILITIES.filter(f => !isThere(f)) };
}
