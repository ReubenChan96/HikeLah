import type { LatLng } from '@/lib/geo';
import { directionsUrl } from '@/lib/directions';
import type { StationName } from '@/lib/stations';

// Where each trail starts, and the station that serves it. One answer per
// trail, used by the trail page, Explore, the home page and both maps, so
// they can't disagree. docs/starts.md says how each was chosen.
//
// Adding or changing one:
//   1. `at` is where to stand: on the path, by an entrance, clear of closures
//      (lib/closures.ts). The trail's route (lib/routes.ts) should begin there.
//   2. `station` is the one to use for that point, not the nearest to the
//      trail. `exit` is copied from LTA's file (public/data/mrt-exits.geojson).
//   3. Leave `exit` out when the station needs a bus or train after it, and
//      say which in `then`.
// tests/trailStarts.test.ts checks all of it against the map data.

export interface StationExit extends LatLng {
  /** As on the signs: "Exit A". */
  label: string;
}

interface Place {
  /** In plain words, to follow "Start at". */
  name: string;
  at: LatLng;
  station: StationName;
  /** The exit to walk from. */
  exit?: StationExit;
}

export interface TrailStart extends Place {
  /** The next leg, when the station isn't within a walk: "bus 29 to Changi Village". */
  then?: string;
  /** What the walk is like, when it isn't a flat stroll. */
  note?: string;
  /** Minutes on foot from the exit, when we know better than walkMinutes(). */
  minutes?: number;
  /** What Google calls the place, only where our point isn't exact. */
  search?: string;
  /** Other good places to start a long trail, at most three. */
  others?: Place[];
}

const exit = (label: string, lng: number, lat: number): StationExit => ({ label, lat, lng });
const at = (lng: number, lat: number): LatLng => ({ lat, lng });

const HARBOURFRONT = { station: 'HarbourFront', exit: exit('Exit D', 103.8214, 1.26598) } as const;
const PUNGGOL_COAST = { station: 'Punggol Coast', exit: exit('Exit 2', 103.91068, 1.41509) } as const;
const LABRADOR_PARK = { station: 'Labrador Park', exit: exit('Exit A', 103.80236, 1.27211) } as const;
const BANGKIT = { station: 'Bangkit LRT', exit: exit('Exit A', 103.77259, 1.37985) } as const;
const KENT_RIDGE = { station: 'Kent Ridge', exit: exit('Exit B', 103.78481, 1.29243) } as const;
const HILLVIEW = { station: 'Hillview', exit: exit('Exit A', 103.76769, 1.36247) } as const;
const PASIR_RIS = { station: 'Pasir Ris', exit: exit('Exit A', 103.94933, 1.37284) } as const;

const OLD_BUKIT_TIMAH_STATION = {
  name: 'the old Bukit Timah Railway Station',
  at: at(103.78104, 1.33403),
  station: 'King Albert Park',
  exit: exit('Exit A', 103.78303, 1.33554),
} as const;

const MARANG_TRAIL = { name: 'the foot of the Marang Trail', at: at(103.8213, 1.266), ...HARBOURFRONT } as const;

// The Marang Trail is about 700 m of path and stairs, 15 minutes up.
const FABER_PEAK = {
  name: 'Faber Peak',
  at: at(103.8193, 1.2719),
  ...HARBOURFRONT,
  minutes: 15,
  note: 'Up the Marang Trail, with stairs.',
} as const;

export const TRAIL_STARTS: Record<string, TrailStart> = {
  'Punggol Promenade Nature Walk': {
    // Not Punggol Point, where the park is closed until 31 Dec 2027.
    name: 'the promenade by Coney Island bridge',
    at: at(103.91415, 1.41611),
    ...PUNGGOL_COAST,
    others: [
      { name: 'the Riverside Walk end', at: at(103.92565, 1.40052), station: 'Kadaloor LRT', exit: exit('Exit B', 103.91652, 1.39941) },
    ],
  },
  'Coney Island Park': { name: "Coney Island's west entrance", at: at(103.9152, 1.4163), ...PUNGGOL_COAST },
  'Round Island Park Connector': {
    // Rower's Bay, the northern end, is over 3 km from any station.
    name: 'Pasir Ris Park',
    at: at(103.95229, 1.37705),
    ...PASIR_RIS,
    others: [
      { name: 'the Singapore River', at: at(103.84401, 1.29007), station: 'Fort Canning', exit: exit('Exit A', 103.84417, 1.29241) },
      { name: 'the Labrador end', at: at(103.80163, 1.26666), ...LABRADOR_PARK },
    ],
  },
  'Rail Corridor': {
    ...OLD_BUKIT_TIMAH_STATION,
    others: [
      { name: 'Hillview', at: at(103.7665, 1.3654), ...HILLVIEW },
      { name: 'the Kranji end', at: at(103.76162, 1.42597), station: 'Kranji', exit: exit('Exit C', 103.76175, 1.42513) },
    ],
  },
  'Bukit Timah to Mandai': {
    ...OLD_BUKIT_TIMAH_STATION,
    others: [
      { name: 'Dairy Farm Nature Park', at: at(103.7705, 1.3635), ...HILLVIEW },
      { name: 'Zhenghua Nature Park', at: at(103.7765, 1.3755), ...BANGKIT },
    ],
  },
  'Mandai Track 15': { name: 'Zhenghua Nature Park', at: at(103.7767, 1.377), ...BANGKIT },
  'Chestnut Nature Park': { name: 'the entrance from Zhenghua Nature Park', at: at(103.77685, 1.37716), ...BANGKIT },
  'Eastern Corridor': {
    name: 'Pasir Ris Park, Kingfisher Bridge',
    at: at(103.9535, 1.3805),
    ...PASIR_RIS,
    others: [
      { name: 'Pasir Ris Town Park', at: at(103.952, 1.3735), ...PASIR_RIS },
      {
        name: 'Bedok Reservoir Park',
        at: at(103.9356, 1.3392),
        station: 'Bedok Reservoir',
        exit: exit('Exit B', 103.93349, 1.33655),
      },
      {
        name: 'East Coast Park, Area G',
        at: at(103.95214, 1.31198),
        station: 'Bedok South',
        exit: exit('Exit 2', 103.95007, 1.31539),
      },
    ],
  },
  'Western Adventure Loop': {
    name: 'Zhenghua Park',
    at: at(103.77578, 1.37883),
    ...BANGKIT,
    others: [
      {
        name: 'Hillview Park Connector',
        at: at(103.76486, 1.36215),
        station: 'Hillview',
        exit: exit('Exit B', 103.76711, 1.36208),
      },
      {
        name: 'Bukit Batok West Park Connector',
        at: at(103.75042, 1.35679),
        station: 'Bukit Gombak',
        exit: exit('Exit B', 103.75209, 1.3587),
      },
    ],
  },
  'Coast to Coast Trail': {
    name: 'Jurong Lake Gardens',
    at: at(103.72632, 1.33685),
    station: 'Chinese Garden',
    exit: exit('Exit A', 103.73222, 1.34244),
    others: [
      { name: 'Adam Road', at: at(103.8139, 1.3247), station: 'Botanic Gardens', exit: exit('Exit A', 103.81498, 1.32253) },
      {
        name: 'Bishan-Ang Mo Kio Park',
        at: at(103.83188, 1.36736),
        station: 'Bright Hill',
        exit: exit('Exit 1', 103.83364, 1.36404),
      },
      { name: "Coney Island's west entrance", at: at(103.9152, 1.4163), ...PUNGGOL_COAST },
    ],
  },
  'Bidadari Park Connector': {
    name: 'the Upper Serangoon Road side',
    at: at(103.8728, 1.33953),
    station: 'Woodleigh',
    exit: exit('Exit C', 103.87105, 1.33987),
  },
  'Bukit Batok Nature Park Walking Trail': {
    name: 'the Bukit Batok East Ave 2 entrance',
    at: at(103.76103, 1.34683),
    station: 'Bukit Batok',
    exit: exit('Exit B', 103.74994, 1.34939),
  },
  'Bukit Gombak Park': {
    name: 'the Bukit Batok West Ave 5 entrance',
    at: at(103.75109, 1.36686),
    station: 'Bukit Gombak',
    exit: exit('Exit D', 103.75195, 1.3593),
  },
  'TreeTop Walk (From Windsor Nature Park)': {
    name: 'Windsor Nature Park, Venus Drive',
    at: at(103.8253, 1.3592),
    station: 'Bright Hill',
    exit: exit('Exit 3', 103.83238, 1.36218),
  },
  'MacRitchie Reservoir Trail': {
    name: 'MacRitchie Reservoir Park',
    at: at(103.8331, 1.3425),
    station: 'Caldecott',
    exit: exit('Exit 1', 103.83941, 1.33711),
  },
  'Bukit Timah Nature Reserve': {
    name: 'the Visitor Centre, Hindhede Drive',
    at: at(103.77668, 1.34839),
    station: 'Beauty World',
    exit: exit('Exit A', 103.77598, 1.3417),
  },
  'Marang Trail and Faber Walk, Mt Faber Park': MARANG_TRAIL,
  'Mount Faber to Labrador': {
    ...MARANG_TRAIL,
    others: [{ name: 'Labrador Park MRT', at: at(103.8022, 1.273), ...LABRADOR_PARK }],
  },
  'Henderson Waves and Telok Blangah Hill': FABER_PEAK,
  'Southern Ridges': {
    ...FABER_PEAK,
    others: [
      { name: 'Alexandra Arch', at: at(103.8028, 1.28), ...LABRADOR_PARK },
      { name: 'Kent Ridge Park', at: at(103.7895, 1.287), ...KENT_RIDGE },
    ],
  },
  'Kent Ridge Park': {
    name: 'Reflections at Bukit Chandu',
    at: at(103.7925, 1.2805),
    station: 'Pasir Panjang',
    exit: exit('Exit A', 103.79203, 1.276),
    note: 'Uphill on Pepys Road.',
    others: [{ name: 'the Vigilante Drive car park', at: at(103.7895, 1.287), ...KENT_RIDGE }],
  },
  'Labrador Nature Park': { name: 'Labrador Park MRT', at: at(103.80283, 1.27216), ...LABRADOR_PARK },
  'East Coast Park': {
    name: 'Area A, near Rhu Cross',
    at: at(103.8768, 1.2946),
    station: 'Tanjong Rhu',
    exit: exit('Exit 1', 103.87348, 1.29646),
    others: [{ name: 'Bedok Jetty', at: at(103.944, 1.3088), station: 'Bayshore', exit: exit('Exit 1', 103.94126, 1.3119) }],
  },
  'Bedok Reservoir Park': {
    name: 'the Bedok Reservoir Road side',
    at: at(103.93205, 1.33796),
    station: 'Bedok Reservoir',
    exit: exit('Exit A', 103.93289, 1.33635),
  },
  'Bishan-Ang Mo Kio Park': {
    name: 'Pond Gardens',
    at: at(103.83, 1.365),
    station: 'Bright Hill',
    exit: exit('Exit 4', 103.83195, 1.36316),
    others: [{ name: 'River Plains', at: at(103.851, 1.36), station: 'Bishan', exit: exit('Exit D', 103.8502, 1.35105) }],
  },
  'Changi Beach Park': {
    name: 'Changi Point',
    at: at(103.98678, 1.39301),
    station: 'Tampines',
    then: 'bus 29 to Changi Village',
  },
  'Sungei Buloh Wetland Reserve': {
    name: 'the Visitor Centre, Kranji Way',
    at: at(103.7357, 1.4398),
    station: 'Kranji',
    then: 'bus 925, or 925M on Sundays and public holidays',
  },
  'Sentosa Nature Trails': {
    name: 'Imbiah Station on Sentosa',
    at: at(103.8286, 1.2481),
    station: 'HarbourFront',
    then: 'the Sentosa Express from VivoCity Level 3',
    search: 'Imbiah Station, Sentosa, Singapore',
  },
  'Kranji Marshes': {
    name: 'Kranji Gate, Neo Tiew Lane 2',
    at: at(103.7368, 1.4339),
    station: 'Kranji',
    then: 'a taxi, because we don\u2019t know of a bus that stops close by',
    search: 'Kranji Marshes, Singapore',
  },
};

/** Null for a trail nobody has picked a start for. */
export function trailStart(trail: string): TrailStart | null {
  return Object.hasOwn(TRAIL_STARTS, trail) ? TRAIL_STARTS[trail] : null;
}

/** Google Maps, from wherever the phone is to the start. It works out the trains. */
export function startUrl(start: Pick<TrailStart, 'at' | 'search'>): string {
  return directionsUrl(start.search ?? start.at);
}

/** Streets wind, so a walk is about this much longer than the straight line. */
const DETOUR = 1.3;
/** Metres a minute at a family's pace, about 4.5 km/h. */
const METRES_PER_MINUTE = 75;
const METRES_PER_DEGREE = 111_320;

/** Straight-line metres between two points. Flat-earth, fine at Singapore's size. */
export function metresApart(a: LatLng, b: LatLng): number {
  return Math.hypot(a.lat - b.lat, a.lng - b.lng) * METRES_PER_DEGREE;
}

/** About how many minutes from the station's exit to the start. Null when there's a bus or train in between. */
export function walkMinutes(place: Pick<TrailStart, 'at' | 'exit' | 'minutes'>): number | null {
  if (place.minutes) return place.minutes;
  if (!place.exit) return null;
  return Math.max(1, Math.ceil((metresApart(place.exit, place.at) * DETOUR) / METRES_PER_MINUTE));
}

/** "Exit 2, about 7 min walk", or "then bus 29 to Changi Village": what to do once you're at the station. */
export function fromStation(place: Pick<TrailStart, 'at' | 'exit' | 'minutes' | 'then'>): string {
  if (place.then) return `then ${place.then}`;
  const minutes = walkMinutes(place);
  return [place.exit?.label, minutes && `about ${minutes} min walk`].filter(Boolean).join(', ');
}
