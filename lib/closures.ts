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
// 'works' means works nearby that may affect the walk; the trail stays open.

export type ClosureKind = 'closed' | 'works';

export interface Closure {
  /** The trail's name exactly as in the trails table. */
  trail: string;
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
    trail: 'Bukit Batok Nature Park Walking Trail',
    kind: 'closed',
    what: 'A hillside trail is closed because the slope could fail.',
    detour: 'Follow the alternative routes marked in yellow on NParks\u2019 map.',
    from: '2023-05-15',
    until: '2027-12-31',
    source: {
      name: 'NParks: Bukit Batok Nature Park trail closure',
      url: 'https://www.nparks.gov.sg/-/media/btnr/bbnp-trail-closure_general.ashx',
    },
    checkedOn: '2026-12-26',
  },
  {
    trail: 'Rail Corridor',
    kind: 'closed',
    what: 'The southern stretch between Jalan Kilang Barat and Blk 138 Jalan Bukit Merah is closed, including its access points.',
    detour: 'Use the alternative routes on NParks\u2019 closure notice.',
    from: '2025-11-07',
    until: '2027-07-31',
    source: { name: 'NParks: Rail Corridor closure notice', url: 'https://railcorridor.nparks.gov.sg/closure-notice' },
    checkedOn: '2026-12-26',
  },
  {
    trail: 'Coast to Coast Trail',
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
    trail: 'Marang Trail and Faber Walk, Mt Faber Park',
    kind: 'closed',
    what: 'Part of the Mount Faber Loop footpath between Henderson Waves and Mount Faber Peak is closed after a slope failure.',
    detour: 'Use the alternative routes shown on NParks\u2019 notice map.',
    from: '2025-01-14',
    until: null,
    source: { name: 'NParks: Mount Faber Park', url: 'https://www.nparks.gov.sg/visit/parks/park-detail/mount-faber-park' },
    checkedOn: '2026-12-26',
  },
  {
    trail: 'Southern Ridges',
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
    trail: 'Southern Ridges',
    kind: 'closed',
    what: 'Part of the Mount Faber Loop footpath between Henderson Waves and Mount Faber Peak is closed after a slope failure.',
    detour: 'Use the alternative routes shown on NParks\u2019 notice map.',
    from: '2025-01-14',
    until: null,
    source: { name: 'NParks: Mount Faber Park', url: 'https://www.nparks.gov.sg/visit/parks/park-detail/mount-faber-park' },
    checkedOn: '2026-12-26',
  },
  {
    trail: 'East Coast Park',
    kind: 'closed',
    what: 'The footpath at Area D is closed for upgrading.',
    from: '2026-12-10',
    until: '2027-02-04',
    source: { name: 'NParks: East Coast Park', url: 'https://www.nparks.gov.sg/visit/parks/park-detail/east-coast-park' },
    checkedOn: '2026-12-26',
  },
  {
    trail: 'East Coast Park',
    kind: 'closed',
    what: 'The beachfront at Area F is closed.',
    from: '2026-11-01',
    until: '2027-03-31',
    untilText: 'March 2027',
    source: { name: 'NParks: East Coast Park', url: 'https://www.nparks.gov.sg/visit/parks/park-detail/east-coast-park' },
    checkedOn: '2026-12-26',
  },
  {
    trail: 'Chestnut Nature Park',
    kind: 'closed',
    what: 'Part of the Blue Quail Trail is closed for slope repair.',
    detour: 'Follow the alternative route on NParks\u2019 notice.',
    from: null,
    until: '2026-12-31',
    untilText: 'the end of 2026',
    source: { name: 'NParks: Chestnut Nature Park', url: 'https://www.nparks.gov.sg/visit/parks/park-detail/chestnut-nature-park' },
    checkedOn: '2026-12-26',
  },
  {
    trail: 'Eastern Corridor',
    kind: 'closed',
    what: 'Two stretches of the Bedok Park Connector are closed: Laguna88 to Upper East Coast Road for MRT works, and a stretch near Bedok Reservoir for a new bridge.',
    detour: 'Use the alternative routes on NParks\u2019 notices.',
    from: null,
    until: '2026-12-31',
    source: { name: 'NParks: park connector notices', url: 'https://pcn.nparks.gov.sg/notices' },
    checkedOn: '2026-12-26',
  },
  {
    trail: 'Kent Ridge Park',
    kind: 'closed',
    what: 'The cross-country trail along the mountain bike trail is closed for maintenance.',
    from: '2027-01-04',
    until: '2027-03-31',
    source: { name: 'NParks: Kent Ridge Park', url: 'https://www.nparks.gov.sg/visit/parks/park-detail/kent-ridge-park/' },
    checkedOn: '2026-12-26',
  },
  {
    trail: 'Bukit Timah Nature Reserve',
    kind: 'works',
    what: 'Demolition works are under way at the summit. Check NParks\u2019 notice for any path changes before you go.',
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
    .filter(c => c.trail === trailName && isCurrent(c, day))
    .sort((a, b) => Number(b.kind === 'closed') - Number(a.kind === 'closed'));
}

/**
 * True when part of the trail is shut: the database marks it closed or gives
 * a reason, or NParks lists a closure today. Works nearby don't count.
 */
export function hasClosure(trail: Pick<Trail, 'name' | 'isActive' | 'closureReason'>, now: Date = new Date(), list = CLOSURES): boolean {
  if (!trail.isActive || trail.closureReason) return true;
  return currentClosures(trail.name, now, list).some(c => c.kind === 'closed');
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
