# Browser tests

`npm test` checks the logic in `lib/`. These tests check what a person sees: they
open the built site in a real browser at phone size (390 px wide) and go through
eight journeys. They live in `tests/browser/` and run on every pull request.

| Journey | It fails when |
| --- | --- |
| Start on the home page | a section is wider than the phone, or its links don't lead to the trails |
| Follow the home page banner | the release notes don't open, or a snapshot pushes the page wider than the phone |
| Find an easy walk in Explore | the list won't open, a filter lets the wrong trails through, or a trail won't open |
| Tap Near me | the closest trail isn't first, or a second tap doesn't bring every trail back |
| Read a trail page | distance, level, the start and its station, or the weather card is missing, or something is wider than the phone |
| See what to spot | a card has no photo or credit, the cards don't sit in a row to swipe, or the page is wider than the phone. It doesn't wait for Wikimedia, so look at the photos in the three pictures |
| Get to the map or directions | the trail doesn't open on Explore, or Directions sends people to the wrong start |
| Walk a trail on our map | Start doesn't open the walk, the bar doesn't say how sure the position is, a reload loses the walk, End doesn't end it, the trails nearby don't open from far away, or a place gets into a counted event |

## What they can't see

**The Google map.** It needs a key, and a key never goes in a public workflow.
So these tests say nothing about lines, pins, colours or whether a route is
drawn. Look at those by eye on a Vercel preview. Without a key:

- Explore shows "The map needs a Google Maps key" where the map would be, and
  the route's stops never load, because the map is what fetches them.
- A trail page leaves out its "Trail Location" box completely.

Pictures of those screens have `NO-GOOGLE-MAP` in their name, and one test
checks that the message is there, so a pass can't be read as "the map works".

They also use Chrome's engine only, so a Safari-only problem can slip through.

## Pictures

Each run keeps them for 14 days: open the pull request's **Checks** tab, choose
**CI**, then **phone-screenshots** under Artifacts. When a test fails, the same
download holds a trace of every step. Anyone signed in to GitHub can download
them, so nothing private may appear on these screens.

## Where the data comes from

The job starts an empty Postgres, runs the migrations in `prisma/migrations/`
(which add four trails) and then `tests/browser/seed.sql` (which adds one Basic
trail with made-up figures). Weather is a fixed sample. `playwright.config.ts`
sets the database address itself, so a `.env` file can't point the tests at the
live database.

## Adding a test

Test what a person sees or does: find things by the words on a button or the
heading, never by a CSS class. Keep to journeys that would hurt if they broke;
logic belongs in a unit test, which is quicker. Break the page on purpose once,
to see the test fail, before you trust it.
