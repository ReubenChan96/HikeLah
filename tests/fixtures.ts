import type { Trail } from '@/types/trail';

export function makeTrail(overrides: Partial<Trail> = {}): Trail {
  return {
    id: 1,
    name: 'Test Trail',
    trailType: 'Nature Parks',
    description: null,
    lengthKm: null,
    casualWalk: false,
    forestedTrail: false,
    floraFaunaSpotting: false,
    wildlifeSpotting: false,
    north: false,
    south: false,
    east: false,
    west: false,
    central: false,
    difficulty: null,
    estimatedHours: null,
    elevationGainM: null,
    terrainType: null,
    nearestMRT: null,
    parkingAvail: null,
    dogFriendly: false,
    wheelchairAccess: false,
    toilets: false,
    shelters: false,
    isActive: true,
    closureReason: null,
    closureUntil: null,
    lat: null,
    lng: null,
    ...overrides,
  };
}

/** The smallest thing lib/filters can filter. */
export function makeCard(trailId: number, cardClasses: string): { trailId: number; cardClasses: string } {
  return { trailId, cardClasses };
}
