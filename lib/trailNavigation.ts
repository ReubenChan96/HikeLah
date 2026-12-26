import type { LatLng } from '@/lib/geo';

// Hand-off to Google Maps. These are Maps URLs
// (https://developers.google.com/maps/documentation/urls/get-started):
// plain links with no API key and no cost. On a phone they open the Google
// Maps app if it's installed, otherwise maps.google.com.

export type TravelMode = 'walking' | 'bicycling' | 'transit' | 'driving';

// Google Maps on mobile browsers follows at most 3 waypoints between the
// origin and the destination, so routes never list more than that.
export const MAX_MOBILE_WAYPOINTS = 3;

const DIRECTIONS_BASE = 'https://www.google.com/maps/dir/?api=1';

/** A place Google Maps can find: a searchable name, or exact coordinates. */
export type Place = string | LatLng;

function placeParam(place: Place): string {
  return typeof place === 'string' ? place : `${place.lat},${place.lng}`;
}

/**
 * Directions from wherever the phone is to `destination`. With no travel
 * mode Google offers the modes that suit the trip (MRT, car, walking), which
 * is what a family deciding how to get there wants.
 */
export function directionsUrl(destination: Place, mode?: TravelMode): string {
  const params = new URLSearchParams({ destination: placeParam(destination) });
  if (mode) params.set('travelmode', mode);
  return `${DIRECTIONS_BASE}&${params.toString()}`;
}

/** Walking directions from one place to another, e.g. an MRT exit to where it meets a trail. */
export function walkingUrl(origin: Place, destination: Place): string {
  const params = new URLSearchParams({
    origin: placeParam(origin),
    destination: placeParam(destination),
    travelmode: 'walking',
  });
  return `${DIRECTIONS_BASE}&${params.toString()}`;
}

export interface TrailRoute {
  origin: Place;
  waypoints: Place[];
  destination: Place;
  mode: TravelMode;
  /** Shown on the button, e.g. "Walk the route". */
  label: string;
}

/** The whole trail as a Google Maps route, start to finish. */
export function routeUrl(route: TrailRoute): string {
  if (route.waypoints.length > MAX_MOBILE_WAYPOINTS) {
    throw new Error(`Google Maps on phones takes at most ${MAX_MOBILE_WAYPOINTS} waypoints`);
  }
  const params = new URLSearchParams({
    origin: placeParam(route.origin),
    destination: placeParam(route.destination),
    travelmode: route.mode,
  });
  if (route.waypoints.length) params.set('waypoints', route.waypoints.map(placeParam).join('|'));
  return `${DIRECTIONS_BASE}&${params.toString()}`;
}

// Where to send people for each trail: a place name Google Maps knows at the
// usual start, keyed by the trail's name in the database. Names beat our
// stored coordinates, which for some trails are rough or the island's centre.
export const TRAIL_STARTS: Record<string, string> = {
  'Punggol Promenade Nature Walk': 'Punggol Promenade Nature Walk, Singapore',
  'Round Island Park Connector': 'Lakeside MRT Station, Singapore',
  'Rail Corridor': 'Former Bukit Timah Railway Station, Singapore',
  'Eastern Corridor': 'Tampines MRT Station, Singapore',
  'Bidadari Park Connector': 'Bidadari Park, Singapore',
  'Bukit Batok Nature Park Walking Trail': 'Bukit Batok Nature Park, Singapore',
  'TreeTop Walk (From Windsor Nature Park)': 'Windsor Nature Park, Singapore',
  'Coney Island Park': 'Coney Island Park, Singapore',
  'Marang Trail and Faber Walk, Mt Faber Park': 'Marang Trail, Singapore',
  'Western Adventure Loop': 'Zhenghua Nature Park, Singapore',
  'Southern Ridges': 'Mount Faber Park, Singapore',
  'Bukit Timah Nature Reserve': 'Bukit Timah Nature Reserve Visitor Centre, Singapore',
  'MacRitchie Reservoir Trail': 'MacRitchie Reservoir Park, Singapore',
  'Labrador Nature Park': 'Labrador Nature Reserve, Singapore',
  'Sungei Buloh Wetland Reserve': 'Sungei Buloh Wetland Reserve, Singapore',
  'Chestnut Nature Park': 'Chestnut Nature Park, Singapore',
  'East Coast Park': 'East Coast Park, Singapore',
  'Bedok Reservoir Park': 'Bedok Reservoir Park, Singapore',
  'Kent Ridge Park': 'Kent Ridge Park, Singapore',
  'Coast to Coast Trail': 'Jurong Lake Gardens, Singapore',
  'Sentosa Nature Trails': 'Sentosa Nature Discovery, Singapore',
  'Changi Beach Park': 'Changi Beach Park, Singapore',
  'Bukit Gombak Park': 'Bukit Gombak Park, Singapore',
  'Bishan-Ang Mo Kio Park': 'Bishan-Ang Mo Kio Park, Singapore',
  'Kranji Marshes': 'Kranji Marshes, Singapore',
  'Mount Faber to Labrador': 'HarbourFront MRT Station, Singapore',
  'Henderson Waves and Telok Blangah Hill': 'Faber Peak Singapore',
  'Bukit Timah to Mandai': 'Former Bukit Timah Railway Station, Singapore',
  // No place name at this end of Zhenghua, so the trail's first point.
  'Mandai Track 15': '1.377,103.7767',
};

// Trails with a clear start, a few landmarks and a finish. Google picks the
// paths between the stops, so the route is a guide to follow on the ground,
// not an exact trace of the trail.
export const TRAIL_ROUTES: Record<string, TrailRoute> = {
  'Southern Ridges': {
    origin: 'Mount Faber Park, Singapore',
    waypoints: ['Henderson Waves, Singapore', 'HortPark, Singapore'],
    destination: 'Kent Ridge Park, Singapore',
    mode: 'walking',
    label: 'Walk the route',
  },
  'Marang Trail and Faber Walk, Mt Faber Park': {
    origin: 'HarbourFront MRT Station, Singapore',
    waypoints: ['Marang Trail, Singapore'],
    destination: 'Faber Peak Singapore',
    mode: 'walking',
    label: 'Walk the route',
  },
  'Mount Faber to Labrador': {
    origin: 'HarbourFront MRT Station, Singapore',
    waypoints: ['Faber Peak Singapore', 'Henderson Waves, Singapore', 'Alexandra Arch, Singapore'],
    destination: 'Labrador Nature Reserve, Singapore',
    mode: 'walking',
    label: 'Walk the route',
  },
  'Henderson Waves and Telok Blangah Hill': {
    origin: 'Faber Peak Singapore',
    waypoints: ['Henderson Waves, Singapore', 'Telok Blangah Hill Park, Singapore'],
    destination: 'Alexandra Arch, Singapore',
    mode: 'walking',
    label: 'Walk the route',
  },
  'TreeTop Walk (From Windsor Nature Park)': {
    origin: 'Windsor Nature Park, Singapore',
    waypoints: ['TreeTop Walk, Singapore'],
    destination: 'Windsor Nature Park, Singapore',
    mode: 'walking',
    label: 'Walk there and back',
  },
  'Rail Corridor': {
    origin: 'Former Tanjong Pagar Railway Station, Singapore',
    waypoints: ['Former Bukit Timah Railway Station, Singapore'],
    destination: 'Kranji MRT Station, Singapore',
    mode: 'walking',
    label: 'Walk the whole corridor',
  },
  'Coast to Coast Trail': {
    origin: 'Jurong Lake Gardens, Singapore',
    waypoints: [],
    destination: 'Coney Island Park, Singapore',
    mode: 'walking',
    label: 'Walk coast to coast',
  },
};

export interface TrailNavigation {
  directionsUrl: string;
  /** Where the directions lead, in words. Null when it's a point on the map. */
  startName: string | null;
  /** `fromStart`: the route begins where the directions end, so it's what to open on arrival. */
  route: { label: string; url: string; fromStart: boolean } | null;
}

export function trailNavigation(name: string, fallback: LatLng | null): TrailNavigation | null {
  const start = TRAIL_STARTS[name] ?? fallback;
  if (!start) return null;
  const route = TRAIL_ROUTES[name];
  return {
    directionsUrl: directionsUrl(start),
    startName: typeof start === 'string' ? start.replace(/, Singapore$/, '') : null,
    route: route ? { label: route.label, url: routeUrl(route), fromStart: route.origin === start } : null,
  };
}

// The middle of Singapore, which some rows use when the trail has no single
// location (island-wide routes) or nobody looked one up.
const ISLAND_CENTRE = { lat: 1.352, lng: 103.82 };

export function isIslandCentre(point: LatLng): boolean {
  return Math.abs(point.lat - ISLAND_CENTRE.lat) < 0.0015 && Math.abs(point.lng - ISLAND_CENTRE.lng) < 0.0015;
}

/**
 * Pins for trails whose stored point is the island's centre or more than
 * 500 m from the trail's NParks lines (measured 26 Dec 2026), and Kent
 * Ridge Park, whose stored point sat 476 m from its main paths. Each one is a
 * point on NParks' own lines at the trail's official start or on the trail.
 */
export const TRAIL_PINS: Record<string, LatLng> = {
  // Stored point was near Adam Road, 4.6 km off the corridor. Now the former
  // Bukit Timah Railway Station, the start the directions use.
  'Rail Corridor': { lat: 1.34067, lng: 103.77905 },
  // Stored point was the island's centre. Now Windsor Nature Park.
  'TreeTop Walk (From Windsor Nature Park)': { lat: 1.35981, lng: 103.82385 },
  // Stored point was the island's centre. NParks starts it at Jurong Lake Gardens.
  'Coast to Coast Trail': { lat: 1.33685, lng: 103.72632 },
  // Stored point was Bukit Gombak MRT station, 940 m from the park.
  'Bukit Gombak Park': { lat: 1.36749, lng: 103.75208 },
  // Stored points about 550 to 580 m off; moved to the nearest NParks line.
  'Punggol Promenade Nature Walk': { lat: 1.41379, lng: 103.91448 },
  'Southern Ridges': { lat: 1.27294, lng: 103.8024 },
  // Stored point was 476 m west of the park's paths, near the hospital.
  // Moved to the nearest point of its main paths (26 Dec 2026).
  'Kent Ridge Park': { lat: 1.28858, lng: 103.78688 },
};

/**
 * Where to put a trail's pin: a fixed pin when the stored point is known to
 * be wrong, otherwise the stored point. No pin for the island-centre
 * placeholder, which marks trails with no single start, like the Round
 * Island Route.
 */
export function trailPin(name: string, stored: LatLng | null): LatLng | null {
  const fixed = TRAIL_PINS[name];
  if (fixed) return fixed;
  if (!stored || isIslandCentre(stored)) return null;
  return stored;
}
