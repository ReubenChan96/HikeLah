# Release notes

`/whats-new` tells visitors what has changed since the first version in May 2024.
The footer links to it on every page, and the banner on the home page points to
the newest release. Everything on both comes from `RELEASES` in `lib/releaseNotes.ts`.

## Adding a release

1. Add an entry at the top of `RELEASES`, dated the day it goes live in Singapore.
   One entry a day: add to it if there's more.
2. Write for a family, not for developers: what can they do now that they couldn't
   before? Leave out fixes nobody would notice. `docs/voice.md` applies.
3. Check every line against the code and the merged pull requests.
4. For a change people will notice straight away, add a `banner` of about 25
   characters, so it stays on one line on a phone. It comes down by itself after
   30 days (`BANNER_DAYS`).

## Snapshots

- Real screens only, never a mock-up. The caption says when it looked like that.
- WebP in `public/assets/release-notes/`, about 500 pixels wide and under 80 KB.
  Put the file's own width and height in the entry; a test checks both.
- No keys, email addresses or anyone's personal details in the picture.
- Only photos the site may show (`docs/photos.md`).
- A Google map needs "Map data ©YEAR Google" in the caption if the picture cuts
  Google's own credit off.

## Where the old ones came from

| Snapshot | Source |
| --- | --- |
| May 2024 | Commits `6127cc12` and `cbb90fc6`, opened in Chromium at 390 pixels wide in December 2026 |
| March 2026 | The live site on 25 December 2026, unchanged since 5 April |
| 26 and 27 December 2026 | The live site on 27 December, and the map on 26 December |

They're cropped so that none shows a photo or drawing whose source we haven't
recorded. The drawn trail on the 26 December home page is Hikelah's own.

The May 2024 map isn't there: it needs a Google Maps key we no longer use, and
we haven't found a picture of it.
