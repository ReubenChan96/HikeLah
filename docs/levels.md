# Trail levels

Every trail is Basic, Intermediate or Advanced. The level answers one question:
who can finish this walk, and how much do they need to prepare?

| Level | Time on foot | Ground | Who it suits |
| --- | --- | --- | --- |
| Basic | Up to about 2 hours, and 6 km at most | Mostly paved, boardwalk or gentle | Most people |
| Intermediate | Up to about 5 hours, or shorter with steep climbs or stairs | Any | Older kids |
| Advanced | More than 5 hours, or 4 hours and up through forest with few ways out | Any | People who have prepared: water, breaks, an early start |

- Use the published walking time if there is one. If not, count 3 km an hour,
  which leaves room for heat, hills and short stops. Never use a cycling time.
- When a trail sits between two levels, pick the harder one.
- 6 km is also the longest walk the home page suggests to families
  (`FAMILY_MAX_KM` in `lib/familyTrails.ts`).

## The level doesn't promise it suits small children

It only measures time and ground, so its line on the trail page says no more
than that. When a trail's own page says a place may not suit some people, add a
`caution` to the trail in `public/data/trail-metadata.json`, in our own words,
with the page and the month we read it. The trail page shows it under the
level, and the home page's family picks leave that trail out.

In December 2026 we read the pages of all 12 Basic trails. Only Coney Island
Park's has such a caution. No caution on a page isn't proof that a trail suits
small children.

## What an Advanced trail shows

A "Come prepared" box (`components/ComePrepared.tsx`): water, an early start,
breaks, ways out, phone, storms, and when to stop. It shows on Advanced trails
and on trails with one Advanced walk. Keep it to advice with a source, and don't
add a figure for litres or rest minutes unless a health authority publishes one.

Sources, read in December 2026: NParks' hiking page (water, storms, opening
hours), the National Youth Council's outdoor heat advisory (11am to 3pm), the
Singapore Red Cross (heat illness signs), the Meteorological Service, quoted in
the news (30 minutes after thunder), and the police (power bank, out by 7pm).

## In the code

The level is stored in the `difficulty` column of the `trails` table and read
only through `levelOf()` in `lib/levels.ts`, which also accepts the names used
before December 2026 (Easy, Moderate, Hard). Old links such as
`/explore?f=difficulty-easy` still work.

Distance and walking time come from the table's `lengthKm` and `estimatedHours`.
Change any of these with a migration (`docs/database.md`), so it's reviewed.
