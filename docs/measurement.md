# What we measure

Hikelah is for families, young parents and anyone curious about Singapore's
trails. The information for one walk is scattered, so we want to know one thing:
does Hikelah help someone choose a walk and set off?

## The outcome metric

**People who start a trail in Hikelah each week:** `trail_started`, unique
visitors. Reuben chose it on 27 December 2026.

- **Why this one:** the walk is the part Hikelah can do better than a general
  map. Page views only show that people looked.
- **Every tap counts,** wherever it's made. So a tap from the sofa counts too,
  and the number runs high.
- **Read beside it:** `walk_still_open`, unique visitors. It's the people who
  still have the walk on screen ten minutes later, or come back to it after that.
  If starts rise and this doesn't, people are trying the button and not walking
  with it. It uses the time, never the place.
- **The early sign:** `directions_opened`, unique visitors. Someone is setting off.

Don't set a target yet. The live site's numbers start on 26 December 2026 and are
mostly our own testing. Collect four weeks of real visits first.

Two things must not get worse as starts rise: how many taps it takes to find a
trail, and how much is on the screen.

## The events

Each event is here because it answers a question. They're typed in
`lib/analytics.ts`, and PostHog adds the page to each one.

| Event | Carries | Question it answers | What we'd do with the answer |
| --- | --- | --- | --- |
| `trail_opened` | trail | Which trails do people consider? | Improve and add trails like the popular ones |
| `directions_opened` | trail; `to`: start or other_start | Which trails do people set off for, and how? | Fix trails that are opened a lot but never lead here |
| `trail_started` | trail | How many people take a walk with us, and on which trails? | The outcome metric. Look at trails people get directions to but never start |
| `walk_still_open` | trail | Do they keep it open on the walk? | If few do, work on the walking screen before anything new |
| `trail_shared` | trail; `how` | Do people plan walks with someone else? | Decide whether sharing deserves more work |
| `trails_filtered` | filters that are on; `results` | What do people look for, and when do we have nothing? | Zero results shows which trails to add next |

Someone who opens a trail on Explore and then its own page sends `trail_opened`
twice, so count unique visitors, not events.

PostHog also records page views, taps, page speed and errors by itself. Use those
to explore. Don't build the metric on them, because they change whenever a button
is reworded.

## Whose visits count

- Only the site at `SITE_URL` sends anything. Previews and localhost print the
  named events in the browser console instead. When the site moves to a new
  domain, set `NEXT_PUBLIC_SITE_URL`, or counting stops.
- Anyone can stop being counted under "What Hikelah measures" on the About page.
  Do this on your own phone and laptop, so your testing stays out of the numbers.

## Privacy rules

- Never put a visitor's location, or a distance from it, in an event. Text inside
  a button is recorded when it's tapped, so anything worked out from someone's
  location needs the `ph-no-capture` class.
- A live position stays in the page's memory while a walk is on (`lib/walk.ts`).
  The tab remembers the trail's name and the time it started, so a reload comes
  back to the walk. It never remembers a place.
- Start says the same thing wherever someone is, so a tap can't say where they are.
- No names, emails or `posthog.identify()`. There are no accounts to tie visits to.
- Screen recording is off in code, whatever the PostHog project says.
- If any of this changes, change the About page in the same pull request.
