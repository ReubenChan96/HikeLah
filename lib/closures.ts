import type { Trail } from '@/types/trail';

// Closures and diversions NParks publishes for our trails, typed in by hand
// from NParks' own pages. Each entry names its source and the day someone
// last checked it, so the next check is a comparison, not a hunt.
//
// An entry shows from `from` until the end of `until` (Singapore dates), so
// a closure drops off the site by itself when NParks says it ends. Leave a
// date null when NParks gives none, and recheck those entries first.
//
// `kind`: 'closed' means part of the route is shut and you'll need a detour.
// 'works' means works nearby, or a shut playground or toilet, that may affect
// the visit; the trail stays open.

export type ClosureKind = 'closed' | 'works';

export interface Closure {
  /** Every trail that uses the closed path, named exactly as in the trails table. */
  trails: string[];
  kind: ClosureKind;
  /** What is shut, in plain words. */
  what: string;
  /** How to get round it, when NParks says. */
  detour?: string;
  /** First day (YYYY-MM-DD, Singapore time), or null if NParks gives none. */
  from: string | null;
  /** Last day (YYYY-MM-DD), or null if NParks gives no end date. */
  until: string | null;
  /** NParks' own wording for an end date it only gives roughly. */
  untilText?: string;
  source: { name: string; url: string };
  /** When this entry was last checked against the source (YYYY-MM-DD). */
  checkedOn: string;
}

export const CLOSURES: Closure[] = [
  {
    trails: ['Bukit Batok Nature Park Walking Trail'],
    kind: 'closed',
    what: 'Some trails are closed for maintenance works. They\u2019re marked in red on the notice\u2019s map.',
    detour: 'Follow the routes marked in yellow on the same map.',
    from: null,
    until: null,
    source: { name: 'NParks: Bukit Batok Nature Park', url: 'https://www.nparks.gov.sg/visit/parks/park-detail/bukit-batok-nature-park' },
    checkedOn: '2026-12-27',
  },
  {
    trails: ['Rail Corridor'],
    kind: 'closed',
    what: 'The southern stretch between the Henderson Road and Spooner Road access points is closed for trail improvement works.',
    from: '2026-03-02',
    until: '2027-07-31',
    source: { name: 'NParks: Rail Corridor closure notice', url: 'https://railcorridor.nparks.gov.sg/latest-news/closure-notice--feb-2026-/' },
    checkedOn: '2026-12-27',
  },
  {
    trails: ['Coast to Coast Trail'],
    kind: 'closed',
    what: 'The Ang Mo Kio Park Connector along Ang Mo Kio Ave 6 is closed for North-South Corridor and MRT works, and part of Ang Mo Kio Town Garden West (checkpoint 5) is on an interim path.',
    detour: 'Use the surrounding park connectors and the interim path.',
    from: '2024-06-09',
    until: '2028-12-31',
    untilText: 'the end of 2028',
    source: { name: 'NParks: park connector notices', url: 'https://pcn.nparks.gov.sg/notices' },
    checkedOn: '2026-12-26',
  },
  {
    trails: ['Marang Trail and Faber Walk, Mt Faber Park', 'Southern Ridges', 'Mount Faber to Labrador', 'Henderson Waves and Telok Blangah Hill'],
    kind: 'closed',
    what: 'Part of the Mount Faber Loop footpath between Henderson Waves and Mount Faber Peak is closed after a slope failure.',
    detour: 'Use the alternative routes shown on the notice\u2019s map.',
    from: '2025-01-14',
    until: null,
    source: { name: 'NParks: Mount Faber Park', url: 'https://www.nparks.gov.sg/visit/parks/park-detail/mount-faber-park' },
    checkedOn: '2026-12-26',
  },
  {
    trails: ['Southern Ridges', 'Mount Faber to Labrador', 'Henderson Waves and Telok Blangah Hill'],
    kind: 'closed',
    what: 'The Forest Walk at Telok Blangah Hill Park is closed after a slope failure.',
    detour: 'Take the route along Depot Road, or enter opposite Blk 88A Telok Blangah Heights for the Earth Trail.',
    from: '2025-01-17',
    until: null,
    source: {
      name: 'NParks: Telok Blangah Hill Park walks',
      url: 'https://www.nparks.gov.sg/visit/parks/telok-blangah-hill-park/activities/nature-walks-tours',
    },
    checkedOn: '2026-12-26',
  },
  {
    trails: ['Southern Ridges', 'Mount Faber to Labrador', 'Henderson Waves and Telok Blangah Hill'],
    kind: 'closed',
    what: 'A section of footpath below the Therapeutic Garden at Telok Blangah Hill Park is closed for slope works.',
    detour: 'Use the alternative route on the notice.',
    from: '2025-06-13',
    until: '2028-03-31',
    source: { name: 'NParks: Telok Blangah Hill Park', url: 'https://www.nparks.gov.sg/visit/parks/park-detail/telok-blangah-hill-park' },
    checkedOn: '2026-12-26',
  },
  {
    trails: ['East Coast Park'],
    kind: 'closed',
    what: 'The footpath at Area D is closed for upgrading.',
    from: '2026-12-10',
    until: '2027-02-04',
    source: { name: 'NParks: East Coast Park', url: 'https://www.nparks.gov.sg/visit/parks/park-detail/east-coast-park' },
    checkedOn: '2026-12-27',
  },
  {
    trails: ['East Coast Park'],
    kind: 'closed',
    what: 'Part of the beachfront at Area C is closed.',
    from: '2026-11-01',
    until: '2027-10-31',
    untilText: 'October 2027',
    source: { name: 'NParks: East Coast Park', url: 'https://www.nparks.gov.sg/visit/parks/park-detail/east-coast-park' },
    checkedOn: '2026-12-27',
  },
  {
    trails: ['East Coast Park'],
    kind: 'closed',
    what: 'Part of the beachfront at Area F is closed.',
    from: '2026-11-01',
    until: '2027-03-31',
    untilText: 'March 2027',
    source: { name: 'NParks: East Coast Park', url: 'https://www.nparks.gov.sg/visit/parks/park-detail/east-coast-park' },
    checkedOn: '2026-12-27',
  },
  {
    trails: ['Chestnut Nature Park'],
    kind: 'closed',
    what: 'Part of the Blue Quail Trail is closed for slope repair.',
    detour: 'Follow the alternative route on the notice.',
    from: null,
    until: '2026-12-31',
    untilText: 'the end of 2026',
    source: { name: 'NParks: Chestnut Nature Park', url: 'https://www.nparks.gov.sg/visit/parks/park-detail/chestnut-nature-park' },
    checkedOn: '2026-12-26',
  },
  {
    trails: ['Eastern Corridor'],
    kind: 'closed',
    what: 'Two stretches of the Bedok Park Connector are closed: Laguna88 to Upper East Coast Road for MRT works, and a stretch near Bedok Reservoir for a new bridge.',
    detour: 'Use the alternative routes on the notices.',
    from: null,
    until: '2026-12-31',
    source: { name: 'NParks: park connector notices', url: 'https://pcn.nparks.gov.sg/notices' },
    checkedOn: '2026-12-26',
  },
  {
    trails: ['Kent Ridge Park'],
    kind: 'closed',
    what: 'The cross-country trail along the mountain bike trail is closed for maintenance.',
    from: '2027-01-04',
    until: '2027-03-31',
    source: { name: 'NParks: Kent Ridge Park', url: 'https://www.nparks.gov.sg/visit/parks/park-detail/kent-ridge-park/' },
    checkedOn: '2026-12-26',
  },
  {
    trails: ['Coney Island Park'],
    kind: 'closed',
    what: 'A section of the main track is closed.',
    detour: 'Use the alternative route on the notice.',
    from: '2026-12-14',
    until: '2027-03-31',
    source: { name: 'NParks: Coney Island Park', url: 'https://www.nparks.gov.sg/visit/parks/park-detail/coney-island-park' },
    checkedOn: '2026-12-26',
  },
  {
    trails: ['Coney Island Park'],
    kind: 'closed',
    what: 'The mangrove boardwalk is closed for upgrading.',
    detour: 'Use the alternative route on the notice.',
    from: '2026-11-10',
    until: '2027-02-28',
    source: { name: 'NParks: Coney Island Park', url: 'https://www.nparks.gov.sg/visit/parks/park-detail/coney-island-park' },
    checkedOn: '2026-12-26',
  },
  {
    trails: ['Punggol Promenade Nature Walk'],
    kind: 'closed',
    what: 'Punggol Point Park, at the Punggol Point end of this walk, is closed for upgrading, and so is its car park. The toilets there stay open.',
    detour: 'Follow the temporary footpath marked on the closure map.',
    from: '2026-08-11',
    until: '2027-12-31',
    source: { name: 'NParks: Punggol Point Park', url: 'https://www.nparks.gov.sg/visit/parks/park-detail/punggol-point-park/' },
    checkedOn: '2026-12-26',
  },
  {
    trails: ['Labrador Nature Park', 'Mount Faber to Labrador'],
    kind: 'closed',
    what: 'The Berlayar Creek boardwalk is closed for improvement works.',
    from: '2026-06-03',
    until: '2027-03-31',
    source: { name: 'NParks: Labrador Nature Park', url: 'https://www.nparks.gov.sg/visit/parks/park-detail/labrador-nature-reserve/' },
    checkedOn: '2026-12-26',
  },
  {
    trails: ['Labrador Nature Park', 'Mount Faber to Labrador'],
    kind: 'closed',
    what: 'Some parts of the nature reserve are closed for slope works.',
    from: '2023-03-01',
    until: null,
    source: { name: 'NParks: Labrador Nature Park', url: 'https://www.nparks.gov.sg/visit/parks/park-detail/labrador-nature-reserve/' },
    checkedOn: '2026-12-26',
  },
  {
    trails: ['Labrador Nature Park'],
    kind: 'closed',
    what: 'The Casemate and the Rocky Shore are closed for safety.',
    from: null,
    until: null,
    source: { name: 'NParks: Labrador Nature Park', url: 'https://www.nparks.gov.sg/visit/parks/park-detail/labrador-nature-reserve/' },
    checkedOn: '2026-12-26',
  },
  {
    trails: ['Labrador Nature Park'],
    kind: 'works',
    what: 'The playground near the Keppel Coastal Trail is closed.',
    detour: 'Use the playground near the Red Beacon instead.',
    from: '2026-12-14',
    until: '2027-03-14',
    source: { name: 'NParks: Labrador Nature Park', url: 'https://www.nparks.gov.sg/visit/parks/park-detail/labrador-nature-reserve/' },
    checkedOn: '2026-12-26',
  },
  {
    trails: ['Sungei Buloh Wetland Reserve'],
    kind: 'closed',
    what: 'A section of the boardwalk to Eagle Point is closed for maintenance.',
    detour: 'Use the alternative route on the notice.',
    from: '2026-12-08',
    until: '2027-02-28',
    source: { name: 'NParks: Sungei Buloh Wetland Reserve', url: 'https://www.nparks.gov.sg/visit/parks/park-detail/sungei-buloh-wetland-reserve' },
    checkedOn: '2026-12-26',
  },
  {
    trails: ['Bishan-Ang Mo Kio Park'],
    kind: 'closed',
    what: 'The bridge nearest Bishan Park Condominium is closed for improvement works.',
    from: '2026-09-16',
    until: '2026-12-31',
    source: { name: 'NParks: Bishan-Ang Mo Kio Park', url: 'https://www.nparks.gov.sg/visit/parks/park-detail/bishan-ang-mo-kio-park' },
    checkedOn: '2026-12-26',
  },
  {
    trails: ['Bishan-Ang Mo Kio Park'],
    kind: 'closed',
    what: 'The bridge near the foot reflexology path is closed.',
    from: '2026-12-14',
    until: '2027-02-13',
    source: { name: 'NParks: Bishan-Ang Mo Kio Park', url: 'https://www.nparks.gov.sg/visit/parks/park-detail/bishan-ang-mo-kio-park' },
    checkedOn: '2026-12-26',
  },
  {
    trails: ['Bishan-Ang Mo Kio Park'],
    kind: 'closed',
    what: 'The bridge near the Butterfly Habitat is closed for improvement works.',
    from: '2027-01-04',
    until: '2027-03-03',
    source: { name: 'NParks: Bishan-Ang Mo Kio Park', url: 'https://www.nparks.gov.sg/visit/parks/park-detail/bishan-ang-mo-kio-park' },
    checkedOn: '2026-12-26',
  },
  {
    trails: ['Bukit Timah Nature Reserve'],
    kind: 'works',
    what: 'Demolition works are under way at the summit. Check the notice for any path changes before you go.',
    from: '2026-07-01',
    until: '2028-03-31',
    untilText: 'March 2028',
    source: {
      name: 'NParks: Bukit Timah Nature Reserve',
      url: 'https://www.nparks.gov.sg/visit/parks/park-detail/bukit-timah-nature-reserve',
    },
    checkedOn: '2026-12-26',
  },
];

/** Today's date in Singapore as YYYY-MM-DD. */
export function singaporeDate(now: Date = new Date()): string {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Singapore',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(now);
}

/** True when the closure applies on `day` (YYYY-MM-DD). */
export function isCurrent(closure: Closure, day: string): boolean {
  if (closure.from && day < closure.from) return false;
  if (closure.until && day > closure.until) return false;
  return true;
}

/** The closures that apply to a trail today, shut sections first. */
export function currentClosures(trailName: string, now: Date = new Date(), list = CLOSURES): Closure[] {
  const day = singaporeDate(now);
  return list
    .filter(c => c.trails.includes(trailName) && isCurrent(c, day))
    .sort((a, b) => Number(b.kind === 'closed') - Number(a.kind === 'closed'));
}

/** How much of a trail is shut. Every closure badge, label and weather card goes by this. */
export type ClosureLevel = 'none' | 'part' | 'whole';

/**
 * 'whole' only when the database marks the trail inactive. A database reason
 * on an active trail, or a closure NParks lists today, shuts 'part' of it.
 * Works nearby don't count.
 */
export function closureLevel(trail: Pick<Trail, 'name' | 'isActive' | 'closureReason'>, now: Date = new Date(), list = CLOSURES): ClosureLevel {
  if (!trail.isActive) return 'whole';
  if (trail.closureReason) return 'part';
  return currentClosures(trail.name, now, list).some(c => c.kind === 'closed') ? 'part' : 'none';
}

/** True when any of the trail is shut. */
export function hasClosure(trail: Pick<Trail, 'name' | 'isActive' | 'closureReason'>, now: Date = new Date(), list = CLOSURES): boolean {
  return closureLevel(trail, now, list) !== 'none';
}

/** "31 July 2027", for an end date shown to people. */
export function formatClosureDate(day: string): string {
  const [y, m, d] = day.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d)).toLocaleDateString('en-SG', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  });
}

/** When the closure ends, in words, or null when NParks gives no date. */
export function closureEndText(closure: Closure): string | null {
  if (closure.untilText) return closure.untilText;
  return closure.until ? formatClosureDate(closure.until) : null;
}
