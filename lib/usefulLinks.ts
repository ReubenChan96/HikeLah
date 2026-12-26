import type { TrailMeta } from '@/types/trail';

/**
 * The links on /useful-links, grouped by what a family is trying to do.
 * Every link was opened and checked on 26 Dec 2026; prefer official pages
 * (NParks, the Park Connector Network, NEA) over blogs, because they're kept
 * up to date and don't move as often.
 */

export interface UsefulLink {
  href: string;
  title: string;
  desc: string;
  /** Font Awesome 5 class, e.g. "fas fa-cloud-sun". */
  icon: string;
  /** A short tag that tells people why to tap, e.g. "Check today". */
  tag?: string;
}

export interface LinkGroup {
  id: string;
  title: string;
  blurb: string;
  icon: string;
  /** Tailwind classes for the group's icon tile. */
  accent: string;
  links: UsefulLink[];
}

export const LINK_GROUPS: LinkGroup[] = [
  {
    id: 'before-you-go',
    title: 'Before you go',
    blurb: 'Two minutes on these saves a wet, wasted trip.',
    icon: 'fas fa-clipboard-check',
    accent: 'bg-sun text-brand-deep',
    links: [
      {
        href: 'https://www.nea.gov.sg/weather/overview',
        title: 'NEA weather and 2-hour forecast',
        desc: 'Rain and thundery showers by area for the next two hours. Forest trails are best avoided during and right after a storm.',
        icon: 'fas fa-cloud-sun-rain',
        tag: 'Check today',
      },
      {
        href: 'https://pcn.nparks.gov.sg/notices/',
        title: 'Park connector closures',
        desc: "NParks' list of park connector and Coast-to-Coast stretches that are closed for works right now.",
        icon: 'fas fa-exclamation-triangle',
        tag: 'Check today',
      },
      {
        href: 'https://www.nparks.gov.sg/visit/activities/hiking',
        title: 'NParks hiking tips',
        desc: 'What to wear and bring, how to plan your route, and what to do if the weather turns.',
        icon: 'fas fa-hiking',
      },
    ],
  },
  {
    id: 'find-a-walk',
    title: 'Find your next walk',
    blurb: "When you've done our trails and want more.",
    icon: 'fas fa-compass',
    accent: 'bg-brand-light text-white',
    links: [
      {
        href: 'https://www.nparks.gov.sg/visit/parks/children',
        title: 'Parks that are fun with children',
        desc: "NParks' own picks for young families, with opening hours and the best things to do at each.",
        icon: 'fas fa-child',
        tag: 'For kids',
      },
      {
        href: 'https://www.nparks.gov.sg/visit/parks/family-friends',
        title: 'Parks for a day out together',
        desc: 'Parks and nature reserves for an outing with family or friends, plus featured park connector routes.',
        icon: 'fas fa-users',
      },
      {
        href: 'https://pcn.nparks.gov.sg/',
        title: 'Park Connector Network',
        desc: 'The official guide to the 380 km of paths linking parks across the island, for walking, jogging and cycling.',
        icon: 'fas fa-route',
      },
    ],
  },
  {
    id: 'guided-walks',
    title: 'Join a guided walk',
    blurb: 'Let a guide point out what you would walk straight past.',
    icon: 'fas fa-flag',
    accent: 'bg-[#7B4BB7] text-white',
    links: [
      {
        href: 'https://www.nparks.gov.sg/visit/activities/nature-walks-tours/guided-tours',
        title: 'NParks guided tours',
        desc: 'Nature walks led by NParks guides and volunteers in parks across Singapore. Most are free.',
        icon: 'fas fa-binoculars',
        tag: 'Mostly free',
      },
      {
        href: 'https://www.nparks.gov.sg/visit/events',
        title: 'NParks events calendar',
        desc: 'Upcoming walks, workshops and family activities. Filter by date, age group and park.',
        icon: 'fas fa-calendar-alt',
      },
    ],
  },
  {
    id: 'wildlife',
    title: 'Spot wildlife, safely',
    blurb: 'Monkeys, otters, monitor lizards: here is how to enjoy them and keep everyone safe.',
    icon: 'fas fa-paw',
    accent: 'bg-[#E65100] text-white',
    links: [
      {
        href: 'https://www.nparks.gov.sg/visit/when-visiting-parks/when-encountering-animals',
        title: 'If you meet an animal',
        desc: 'What to do around macaques, wild boars, snakes, otters and more. Worth reading with the kids before you set off.',
        icon: 'fas fa-shield-alt',
        tag: 'Read with kids',
      },
      {
        href: 'https://www.nparks.gov.sg/florafaunaweb',
        title: 'Flora & Fauna Web',
        desc: "NParks' database of the plants and animals found in Singapore. Look up what you spotted.",
        icon: 'fas fa-leaf',
      },
      {
        href: 'https://www.facebook.com/groups/179531089457/',
        title: 'Singapore Animal Sightings',
        desc: 'A Facebook community where people share their wildlife encounters around Singapore.',
        icon: 'fab fa-facebook',
        tag: 'Community',
      },
    ],
  },
  {
    id: 'trail-manners',
    title: 'Be a good trail guest',
    blurb: 'The rules that keep nature reserves wild.',
    icon: 'fas fa-seedling',
    accent: 'bg-brand-dark text-white',
    links: [
      {
        href: 'https://www.nparks.gov.sg/visit/when-visiting-parks/etiquette/nature-parks-reserve-dos-donts',
        title: "Nature reserve dos and don'ts",
        desc: 'Stay on the trail, never feed wildlife, keep the noise down, and when a big group needs a permit.',
        icon: 'fas fa-hand-paper',
      },
    ],
  },
];

/** Who publishes a link, for the small label under each card. */
export interface LinkSource {
  publisher: string;
  official: boolean;
}

const PUBLISHERS: { host: RegExp; publisher: string; official: boolean }[] = [
  { host: /(^|\.)pcn\.nparks\.gov\.sg$/, publisher: 'Park Connector Network', official: true },
  { host: /(^|\.)nparks\.gov\.sg$/, publisher: 'NParks', official: true },
  { host: /(^|\.)nea\.gov\.sg$/, publisher: 'NEA', official: true },
  { host: /(^|\.)sentosa\.com\.sg$/, publisher: 'Sentosa', official: true },
  { host: /(^|\.)facebook\.com$/, publisher: 'Facebook', official: false },
  { host: /(^|\.)timeout\.com$/, publisher: 'Time Out', official: false },
  { host: /(^|\.)thesmartlocal\.com$/, publisher: 'TheSmartLocal', official: false },
];

export function linkSource(href: string): LinkSource {
  let host: string;
  try {
    host = new URL(href).hostname.toLowerCase();
  } catch {
    return { publisher: '', official: false };
  }
  const known = PUBLISHERS.find(p => p.host.test(host));
  if (known) return { publisher: known.publisher, official: known.official };
  return { publisher: host.replace(/^www\./, ''), official: false };
}

export interface TrailGuide {
  trail: string;
  href: string;
  source: LinkSource;
}

/** Each trail's guide from trail-metadata.json, official ones first, then A to Z. */
export function trailGuides(metadata: Record<string, Pick<TrailMeta, 'trailGuideUrl'>>): TrailGuide[] {
  return Object.entries(metadata)
    .filter(([, m]) => Boolean(m.trailGuideUrl?.trim()))
    .map(([trail, m]) => ({ trail, href: m.trailGuideUrl.trim(), source: linkSource(m.trailGuideUrl.trim()) }))
    .sort((a, b) => Number(b.source.official) - Number(a.source.official) || a.trail.localeCompare(b.trail));
}

/** "Official trail guide" or "Trail guide", for the button on a trail page. */
export function guideLabel(href: string): string {
  return linkSource(href).official ? 'Official trail guide' : 'Trail guide';
}
