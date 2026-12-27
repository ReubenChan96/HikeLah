export interface Trail {
  id: number;
  name: string;
  trailType: string;
  description: string | null;
  lengthKm: number | null;
  casualWalk: boolean;
  forestedTrail: boolean;
  floraFaunaSpotting: boolean;
  wildlifeSpotting: boolean;
  north: boolean;
  south: boolean;
  east: boolean;
  west: boolean;
  central: boolean;
  difficulty: string | null;
  estimatedHours: number | null;
  elevationGainM: number | null;
  terrainType: string | null;
  nearestMRT: string | null;
  parkingAvail: string | null;
  dogFriendly: boolean | null;
  wheelchairAccess: boolean | null;
  toilets: boolean | null;
  shelters: boolean | null;
  isActive: boolean;
  closureReason: string | null;
  closureUntil: Date | null;
  lat: number | null;
  lng: number | null;
}

// Who took a photo and under which licence. Required for any photo we didn't take.
export interface PhotoCredit {
  author: string;
  license: string;
  licenseUrl: string;
  sourceUrl: string;
  taken: string; // "YYYY-MM"
}

// Who a trail may not suit, in our words, from the page that says so (docs/levels.md).
export interface TrailCaution {
  text: string;
  sourceUrl: string;
  checked: string; // "YYYY-MM"
}

export interface TrailMeta {
  imageUrl: string;
  imageCredit?: PhotoCredit;
  trailGuideUrl: string;
  headerSubtext: string;
  extraPills: string[];
  caution?: TrailCaution;
}
