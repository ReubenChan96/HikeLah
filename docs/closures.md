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

## The weekly check

Every Monday at 9:30am Singapore time, `.github/workflows/closure-check.yml` runs
`npm run closures:check` and keeps one GitHub issue, "Closure notices to check".
The issue is open while something needs a person and closed when nothing does. It
lists closures that:

- **ended**, so the entry can go, unless the page now gives a later date
- **end within 14 days**, in case NParks extends them
- have a **changed page**: closure wording is new, gone or reworded since we last
  checked. A PDF or image notice counts as changed when the file is different.
- **couldn't be confirmed**: the page refused, failed, or showed no closure
  wording. The check doesn't try to get round a refusal, so open these by hand.

A closure banner that appears on every NParks page is reported once.

The check never edits a notice. To clear the list, open each page, then change,
remove or keep the entries in `lib/closures.ts`, set `checkedOn` to the day you
looked (on every entry that uses that page), run `npm run check` and merge.
Merging runs the check again. Closing the issue by hand clears nothing: it
reopens on the next run.

The first run, and any page added later, only has dates to go by: a page is
compared from its second reading on. The last reading lives in a hidden line in
the issue, as fingerprints, so don't edit the issue's text.

## What the check can't see

- **A trail with no entry yet.** It only reads pages already in `lib/closures.ts`,
  plus the Rail Corridor news page. Every month or so, look at the park page of
  each other trail (linked from the trail's guide link).
- **A map or PDF behind a link**, when the page's own words stay the same.
- GitHub pauses scheduled jobs in a public repo after 60 days with no activity,
  and emails first.
