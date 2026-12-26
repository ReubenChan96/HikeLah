# Trail closures

Hikelah shows two kinds of closure on a trail page:

1. **The database's own** (`isActive`, `closureReason`, `closureUntil` on the
   `trails` table). Use these when a whole trail is shut.
2. **NParks' notices** in `lib/closures.ts`: sections closed for slope
   repairs, MRT works, upgrading and so on, typed in from NParks' pages with a
   link to each notice.

Each entry in `lib/closures.ts` has a first and last day (Singapore time). The
trail page re-renders hourly, so an entry appears and drops off on its dates
without a redeploy. An entry with no end date stays until someone removes it.

A trail with a current `closed` entry shows a "Section closed" badge and a
closure box with the detour and NParks' link, isn't featured as a family
trail on the home page, and counts in the home page's closure total. A
`works` entry shows the box but doesn't count as closed.

The "Partially Closed" text in `trail-metadata.json` is ignored for this: it
had no source and could disagree with NParks.

## Checking for changes (about monthly)

Open each source in `lib/closures.ts`, plus these pages, and compare:

- NParks park connector notices: https://pcn.nparks.gov.sg/notices
- Rail Corridor closure notice: https://railcorridor.nparks.gov.sg/closure-notice
- Each trail's NParks park page (linked from the trail's guide link)

Then add, change or remove entries, set `checkedOn` to the day you checked,
and run `npm run check`. Entries without an end date (`until: null`) are the
ones most likely to be stale, so check them first.
