import type { Trail } from '@/types/trail';

// Singapore regions as stored today: five yes/no columns on the trails table.
// Everything in the app reads regions through this module, so moving the
// database to a single `region` column later only changes this file.
export const REGIONS = ['north', 'south', 'east', 'west', 'central'] as const;

export type Region = (typeof REGIONS)[number];

export type RegionFlags = Pick<Trail, Region>;

export function trailRegions(trail: RegionFlags): Region[] {
  return REGIONS.filter(region => trail[region]);
}

// The region used for things that need exactly one, like the weather forecast.
export function primaryRegion(trail: RegionFlags): Region {
  return trailRegions(trail)[0] ?? 'central';
}

export function regionLabel(region: Region): string {
  return region.charAt(0).toUpperCase() + region.slice(1);
}
