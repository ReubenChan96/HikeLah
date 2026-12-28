import { LEVEL_ORDER, LEVELS, type Level } from '@/lib/levels';
import { ROUTES, type RouteDefinition } from '@/lib/routes';

// Trails with more than one walk worth doing: each walk's own level, distance
// and time, so a family can find the 5 km boardwalk at MacRitchie as easily as
// the all-day one. Trails missing here have the one walk on their page.
//
// `km` and `hours` are for the whole outing from the start, including the way
// back on a loop. tests/walks.test.ts checks each against its traced route.

export interface Walk {
  /** The trail's name in the database. */
  trail: string;
  name: string;
  level: Level;
  km: number;
  hours: number;
  shape: RouteDefinition['shape'];
  /** One or two sentences: what it's like and who it's for. */
  about: string;
  /** What to know before setting off. */
  tips: string[];
  /** Its line in lib/routes.ts, or the landmarks when the paths aren't on our map. */
  way: { route: string } | { via: string[] };
}

const TREETOP_TIPS = [
  'The TreeTop Walk is closed on Mondays (except public holidays), and last entry is 4:45pm.',
  "Skip the bridge if you're pregnant, have a heart condition, are afraid of heights or have young children with you.",
];

export const WALKS: Walk[] = [
  {
    trail: 'MacRitchie Reservoir Trail',
    name: 'Prunus and Petai boardwalks',
    level: 'basic',
    km: 5.3,
    hours: 1.75,
    shape: 'loop',
    about: "Boardwalk at the water's edge, then a forest path back. The gentlest way to see MacRitchie with kids.",
    tips: ['For a shorter walk, turn back when the boardwalk ends.'],
    way: { route: 'macritchie-prunus-petai' },
  },
  {
    trail: 'MacRitchie Reservoir Trail',
    name: 'Chemperai, Jering and Lornie loop',
    level: 'basic',
    km: 5.8,
    hours: 2,
    shape: 'loop',
    about: 'Boardwalks along the southern shore on the way out, and the Lornie Trail back.',
    tips: ["It's the longest Basic walk here, so bring snacks for small legs."],
    way: { route: 'macritchie-chemperai' },
  },
  {
    trail: 'MacRitchie Reservoir Trail',
    name: 'TreeTop Walk loop',
    level: 'intermediate',
    km: 10.3,
    hours: 4.5,
    shape: 'loop',
    about: 'The famous one: through the forest, over the suspension bridge and back around the reservoir. Expect hills and stairs.',
    tips: [...TREETOP_TIPS, 'It can stretch to 12 km, depending on which paths you take back.'],
    way: { route: 'macritchie-treetop' },
  },
  {
    trail: 'MacRitchie Reservoir Trail',
    name: 'Long loop by Jelutong Tower',
    level: 'intermediate',
    km: 11,
    hours: 4,
    shape: 'loop',
    about: 'All the way around the reservoir, passing Jelutong Tower instead of the bridge. A good pick on a Monday.',
    tips: ['Carry water for the whole way round, and start early to beat the midday heat.'],
    way: { route: 'macritchie-jelutong' },
  },
  {
    trail: 'MacRitchie Reservoir Trail',
    name: 'MacRitchie to Rifle Range Road',
    level: 'advanced',
    km: 9.5,
    hours: 4.5,
    shape: 'one-way',
    about: 'Over the TreeTop Walk and out the far side of the forest. Once past the bridge there are few ways out, and you finish far from where you started.',
    tips: [...TREETOP_TIPS, 'The nearest station to the end is King Albert Park MRT, more than 1 km away.'],
    way: { route: 'macritchie-rifle-range' },
  },
  {
    trail: 'Bukit Timah Nature Reserve',
    name: 'Summit loop by the main road',
    level: 'intermediate',
    km: 2.5,
    hours: 1.5,
    shape: 'loop',
    about: "The most direct way up Singapore's highest hill: a steep road, then forest paths down.",
    tips: ['Short, but steep enough to need rests. Leave the stroller at home.'],
    way: { route: 'bukit-timah-summit' },
  },
  {
    trail: 'Bukit Timah Nature Reserve',
    name: 'Up by the Cave Path',
    level: 'intermediate',
    km: 3,
    hours: 1.5,
    shape: 'loop',
    about: 'The harder way up: 1.8 km of stairs and forest path to the summit, then 1.2 km down the main road.',
    tips: ["Its paths aren't on our map yet, so follow the signs for the South View Path, then the Cave Path."],
    way: { via: ['Visitor Centre', 'South View Path', 'Cave Path', 'Summit', 'Main road'] },
  },
  {
    trail: 'Bukit Timah Nature Reserve',
    name: 'Summit and Dairy Farm Loop',
    level: 'intermediate',
    km: 4,
    hours: 2,
    shape: 'loop',
    about: 'Up to the summit, then a quieter loop through the forest on the other side before you head down.',
    tips: ["The loop drops away from the summit, so you'll climb back up to it."],
    way: { route: 'bukit-timah-dairy-farm' },
  },
  {
    trail: 'Coney Island Park',
    name: 'Across the island on the park connector',
    level: 'basic',
    km: 2.8,
    hours: 0.75,
    shape: 'one-way',
    about: 'Flat and wide, along the reservoir side from the west entrance to the east one. The easy way across with a stroller.',
    tips: ['There are no shops on the island, so bring water.', 'The island is open from 7am to 7pm.'],
    way: { route: 'coney-island-connector' },
  },
  {
    trail: 'Coney Island Park',
    name: 'West end and the beach path',
    level: 'basic',
    km: 1.4,
    hours: 0.5,
    shape: 'out-and-back',
    about: 'A short walk in from the west entrance to the path behind the northern beaches, then back the same way.',
    tips: ['The full loop round the island is about 6 km, but part of the main track is closed until 31 March 2027.'],
    way: { route: 'coney-island-beaches' },
  },
  {
    trail: 'Sungei Buloh Wetland Reserve',
    name: 'Coastal Trail',
    level: 'basic',
    km: 1.3,
    hours: 0.5,
    shape: 'one-way',
    about: 'A wheelchair-friendly boardwalk along the coast between the Visitor Centre and the Wetland Centre, with pods to stop and look out to sea.',
    tips: ['The side boardwalk to Eagle Point is closed until 28 February 2027.'],
    way: { route: 'sungei-buloh-coastal' },
  },
  {
    trail: 'Sungei Buloh Wetland Reserve',
    name: 'Migratory Bird Trail',
    level: 'basic',
    km: 1.95,
    hours: 1,
    shape: 'loop',
    about: 'A loop round the Buloh tidal ponds from the Wetland Centre, past bird hides. Best from August to April, when the shorebirds are here.',
    tips: ['Bring binoculars if you have them, and keep your voice low near the hides.'],
    way: { via: ['Wetland Centre', 'Buloh Tidal Ponds', 'Aerie Tower', 'Wetland Centre'] },
  },
];

/** The walks on one trail, gentlest level first, then shortest. Empty when the trail has only one. */
export function walksOf(trail: string): Walk[] {
  return WALKS.filter(w => w.trail === trail).sort(
    (a, b) => LEVEL_ORDER.indexOf(a.level) - LEVEL_ORDER.indexOf(b.level) || a.km - b.km,
  );
}

/** The landmarks along a walk, in order. */
export function walkStops({ way }: Walk): string[] {
  if ('via' in way) return way.via;
  return ROUTES.find(r => r.id === way.route)?.stops.flatMap(stop => stop.name ?? []) ?? [];
}

/** "5 walks, Basic to Advanced", or null when the trail has only one. */
export function walksSummary(trail: string): string | null {
  const walks = walksOf(trail);
  if (walks.length === 0) return null;
  const levels = LEVEL_ORDER.filter(level => walks.some(w => w.level === level)).map(level => LEVELS[level].label);
  const range = levels.length > 1 ? `${levels[0]} to ${levels[levels.length - 1]}` : `all ${levels[0]}`;
  return `${walks.length} walks, ${range}`;
}
