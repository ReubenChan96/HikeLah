# What we measure

Hikelah is for families, young parents and anyone curious about Singapore's
trails. The information for one walk is scattered, so we want to know one thing:
does Hikelah help someone choose a walk and set off?

## The outcome metric

**Reuben's metric:** _to write, in one sentence: who does what, how often, by when._

**Proposed, to argue with:** the number of visitors a week who tap for
directions to a trail (`directions_opened`, unique visitors).

- **Why this one:** it's the last step we can see before someone leaves the house.
  Page views only show that people looked.
- **What it misses:** a tap isn't a walk. Regulars who know the way won't tap, and
  someone planning on a laptop may never open the directions there.
- **Read beside it:** the share of visitors who opened a trail and then tapped for
  directions. If the count rises and the share falls, we're getting more visitors
  and helping fewer of them.

Don't set a target yet. The live site's numbers start on 26 December 2026 and are
mostly our own testing. Collect four weeks of real visits first.

The success measure in `docs/product/one-pager.md` counts logged walks, which
Hikelah can't do today. Use this page until it can.

## The events

Each event is here because it answers a question. They're typed in
`lib/analytics.ts`, and PostHog adds the page to each one.

| Event | Carries | Question it answers | What we'd do with the answer |
| --- | --- | --- | --- |
| `trail_opened` | trail | Which trails do people consider? | Improve and add trails like the popular ones |
| `directions_opened` | trail; `to`: start, route or mrt | Which trails do people set off for, and how? | Fix trails that are opened a lot but never lead here |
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
- No names, emails or `posthog.identify()`. There are no accounts to tie visits to.
- Screen recording is off in code, whatever the PostHog project says.
- If any of this changes, change the About page in the same pull request.
