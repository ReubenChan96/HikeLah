# Trail closures

Hikelah shows two kinds of closure on a trail page:

1. **The database's own** (`isActive`, `closureReason`, `closureUntil` on the
   `trails` table). Set `isActive` to false when a whole trail is shut. A
   `closureReason` on an active trail counts as part of it being shut.
2. **NParks' notices** in `lib/closures.ts`: sections closed for slope
   repairs, MRT works, upgrading and so on, typed in from NParks' pages with a
   link to each notice.

One entry can list several trails, when they share the closed path. Each entry
has a first and last day (Singapore time). The
trail page re-renders hourly, so an entry appears and drops off on its dates
without a redeploy. An entry with no end date stays until someone removes it.

A trail with a current `closed` entry shows a "Section closed" badge and a
closure box with the detour and NParks' link, isn't featured as a family
trail on the home page, and counts in the home page's closure total. A
`works` entry shows the box but doesn't count as closed.

`closureLevel()` in `lib/closures.ts` turns all of this into one answer: none,
part or whole. The trail page badge, the label on Explore, the home page and the
weather card all use it. Only a whole closure replaces the weather advice; a part
closure adds a line to it. Never write a closure into `trail-metadata.json`
(`tests/closures.test.ts` fails if someone does): it has no source or end date.

## Checking for changes (about monthly)

Open each source in `lib/closures.ts`, plus these pages, and compare:

- NParks park connector notices: https://pcn.nparks.gov.sg/notices
- Rail Corridor notices: https://railcorridor.nparks.gov.sg/latest-news (each phase
  gets a new page, so the link in `lib/closures.ts` goes stale)
- Each trail's NParks park page (linked from the trail's guide link)

Then add, change or remove entries, set `checkedOn` to the day you checked,
and run `npm run check`. Entries without an end date (`until: null`) are the
ones most likely to be stale, so check them first.
