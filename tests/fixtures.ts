import type { Trail, TrailCardData } from '@/types/trail';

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

export function makeCard(trailId: number, cardClasses: string): TrailCardData {
  return {
    trailId,
    cardClasses,
    cardLink: `/trails/${trailId}`,
    cardImage: '',
    cardAltText: '',
    cardHeaderSubtext: '',
    cardTitle: `Trail ${trailId}`,
    cardPills: [],
    cardDistance: '',
    cardSightings: [],
    cardDescription: '',
    difficulty: null,
    nearestMRT: null,
  };
}
