# Hikelah's voice

Hikelah is an independent community app for people in Singapore. Paths, park
connectors, MRT stations and planning sit with different agencies (NParks, LTA,
URA and others). Hikelah joins up what a family needs for one walk, so it talks
about the walk, not about who runs what.

It isn't a government service. The [Singapore Open Data Licence](https://data.gov.sg/open-data-licence)
also says we must not use the data in a way that suggests official status or an
agency's endorsement.

## How we sound

- A friend who has done the walk with kids: plain, warm and specific.
- Say what helps someone decide: how far, how steep, toilets, shade, how to get there.
- Say "you" and "we". Short sentences. No "recreational destination", "ecological
  connectivity" or "vantage views".
- Write it yourself. Never paste text from an agency's site: it reads like a
  press release, and NParks' terms don't allow copying without its consent.

## When to name an agency

Name it when the name does a job:

| Where | Why | Example |
| --- | --- | --- |
| Data credit | The licence requires a clear credit with a link to it | "Contains information from LTA MRT Station Exit… from data.gov.sg under the terms of the Singapore Open Data Licence" |
| Closure or safety notice | People need to know whose notice to trust | "See the NParks notice" |
| Publisher of an outside link | So people know where a tap takes them | "Guide by NParks" |
| About page | Where the information comes from | "Weather: … come from NEA" |

Leave it out everywhere else: headings, buttons, feature descriptions, map
labels, page titles, search descriptions, the footer and trail descriptions.

- Not "See the whole NParks network", but "See park paths from across the island".
- Not "NParks expects this until March", but "Expected to last until March".
- Don't call things "official". The publisher's name says it better.
- Don't say Hikelah uses an agency's data unless it does. It has no URA data today.

## The check

`tests/voice.test.ts` reads the text in `app/`, `components/` and `lib/`, plus
trail metadata and migrations, and fails when it finds an agency name or
"official" that isn't on its list. If the name does one of the jobs above, add
the line to `ALLOWED` with the reason. If not, reword it.

Trail descriptions live in the database. Change them with a migration (see
`docs/database.md`), so the wording is reviewed and checked too.
