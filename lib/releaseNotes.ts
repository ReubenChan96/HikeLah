// What's new on Hikelah, newest first: /whats-new shows all of it, and the
// banner on the home page points to the newest. How to add one, and where the
// pictures come from: docs/release-notes.md.

export interface Snapshot {
  /** File in public/assets/release-notes/. */
  file: string;
  /** The file's own size in pixels. */
  width: number;
  height: number;
  /** What the screen shows, for people who can't see it. */
  alt: string;
  /** Shown under the picture. Always says when the screen looked like this. */
  caption: string;
}

export interface Release {
  /** The day it went live in Singapore, YYYY-MM-DD. */
  date: string;
  /** Shown instead of the day when the changes took longer than a day. */
  when?: string;
  title: string;
  intro: string;
  changes: string[];
  snapshots: Snapshot[];
  /** Puts a banner on the home page for BANNER_DAYS. Leave it out for small changes. */
  banner?: string;
}

export const RELEASES: Release[] = [
  {
    date: '2026-12-27',
    title: 'A new look, and 29 trails',
    intro: "Hikelah has a new home page, a new header and a trail map that's easier to read.",
    changes: [
      'The home page has a new design, with three Basic walks to start from.',
      'Open a trail on the map and one panel gives you the distance, time and level, then what the walk is like.',
      'The trail you pick is a thick green line with yellow stitches, chosen to stand out for people who are colour blind too.',
      'Every trail is now Basic, Intermediate or Advanced. Advanced trails also tell you how to prepare.',
      'Four new trails: Mount Faber to Labrador, Henderson Waves and Telok Blangah Hill, Bukit Timah to Mandai, and Mandai Track 15.',
      'Trail pages show toilets, drinking water and shelters near the path where we have them, and many now say which plants and animals you might spot.',
    ],
    snapshots: [
      {
        file: '2026-12-27-home.webp',
        width: 485,
        height: 424,
        alt: 'Top of the home page, with a leaf green header and the words "Walk more of Singapore." on dark green above a yellow Explore trails button',
        caption: 'Top of the home page, 27 December 2026',
      },
      {
        file: '2026-12-27-map.webp',
        width: 485,
        height: 398,
        alt: 'Southern Ridges on the trail map as a thick dark green line with yellow stitches, on plain ground with Start and Finish tags',
        caption: 'Southern Ridges on the map, 27 December 2026. Map data ©2026 Google',
      },
    ],
    banner: 'Hikelah has a new look',
  },
  {
    date: '2026-12-26',
    title: 'Made for planning a family walk',
    intro: 'The questions parents ask before setting off now have answers in one place.',
    changes: [
      'The map and the trail list became one page that fits a phone, with directions in Google Maps.',
      'Most trails got a line along real paths, so you can see where the walk goes.',
      '"Should you hike today?" checks the weather near each trail.',
      'Trail pages show what is closed, and until when if we know.',
      'Where an MRT station is close, they name the exit and show the walk from there.',
    ],
    snapshots: [
      {
        file: '2026-12-26-home.webp',
        width: 485,
        height: 900,
        alt: 'Home page with the words "Weekend walks the whole family can finish." above a drawn trail that runs from the MRT past a toilet stop and a shady shelter',
        caption: 'Home page, 26 December 2026',
      },
      {
        file: '2026-12-26-map.webp',
        width: 485,
        height: 500,
        alt: 'Southern Ridges on the trail map as an orange line, among orange roads and many place names',
        caption: 'Southern Ridges on the map, 26 December 2026. Map data ©2026 Google',
      },
    ],
  },
  {
    date: '2026-03-28',
    when: 'March and April 2026',
    title: '25 trails, each with its own page',
    intro: 'We rebuilt the whole app and went from 11 trails to 25.',
    changes: [
      'Each trail got its own page, with the distance, time, difficulty, nearest MRT, a map and the weather.',
      'In April, the menu and pages became easier to use with a keyboard or a screen reader.',
    ],
    snapshots: [
      {
        file: '2026-03-home.webp',
        width: 485,
        height: 440,
        alt: 'Top of the home page, with the words "Plan hikes with ease!" and two buttons, Find Your Trail and View Map',
        caption: 'Top of the home page, March to December 2026',
      },
    ],
  },
  {
    date: '2024-05-13',
    when: 'May 2024',
    title: 'The first Hikelah',
    intro: 'Reuben built the first version in May 2024, through a Tech Up programme.',
    changes: [
      '13 May: a page went up that said "Wait Lah! Still Coding!"',
      '15 May: the first trail map.',
      '19 to 22 May: an Explore page that grew to 11 trails, with filters for region, type and terrain.',
      '25 May: release notes in a banner on the home page. That banner is back.',
    ],
    snapshots: [
      {
        file: '2024-05-coming-soon.webp',
        width: 600,
        height: 572,
        alt: 'The first page, with the Hikelah signpost logo, an Alpha label and the words "Wait Lah! Still Coding!"',
        caption: 'Top of the first page, 13 May 2024',
      },
      {
        file: '2024-05-home.webp',
        width: 600,
        height: 743,
        alt: 'Home page with a grey banner that reads "v1.0.9 Release Notes (26 May)" above the words "Plan hikes with ease!"',
        caption: 'Top of the home page, with its banner, 27 May 2024',
      },
      {
        file: '2024-05-explore.webp',
        width: 390,
        height: 288,
        alt: 'A trail card for Bukit Batok Nature Park Walking Trail, with green tags such as West and Family-friendly, the distance, and leaf and bird icons for what you might see',
        caption: 'Part of a trail card on Explore, 27 May 2024',
      },
    ],
  },
];

/** How long a release keeps its banner on the home page. */
export const BANNER_DAYS = 30;

/** The home page banner's words, or null when the newest release has none, isn't out yet or is old news. */
export function homeBanner(now: Date, releases: Release[] = RELEASES): string | null {
  const newest = releases[0];
  if (!newest?.banner) return null;
  const age = now.getTime() - Date.parse(`${newest.date}T00:00:00+08:00`);
  return age >= 0 && age < BANNER_DAYS * 24 * 60 * 60 * 1000 ? newest.banner : null;
}

/** "27 December 2026", or the release's own wording. */
export function releaseDate({ date, when }: Pick<Release, 'date' | 'when'>): string {
  return (
    when ??
    new Date(`${date}T00:00:00Z`).toLocaleDateString('en-SG', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
      timeZone: 'UTC',
    })
  );
}
