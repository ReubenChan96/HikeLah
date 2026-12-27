# Photos

Each trail has at most one photo: `imageUrl` in `public/data/trail-metadata.json`.
A trail without one shows a leaf tile (`components/explore/TrailPhoto.tsx`).

The home page photo and its credit are in `lib/heroPhoto.ts`. The dotted trail is
traced over that one photo and hidden where trees cover the path, so a new photo
needs new shapes in `components/home/HeroPhoto.tsx`. It also needs new `--x` and
`--y` in `app/home.css`, for the spot where the first visit's opening closes.

## Adding or changing a photo

1. Prefer a photo of the path itself, so a family can judge it for a pram or a grandparent.
2. Use your own photo, or one from Wikimedia Commons under CC0, CC BY or CC BY-SA.
   NParks' photos need its written consent, so don't use them.
3. Open the photo's file page and check the author, the licence and the place.
4. Your own photo goes in `public/assets/img/`. For a Commons photo, set `imageUrl`
   to its 1280px thumbnail address, with nothing after `.jpg`.
5. Fill in `imageCredit` (`author`, `license`, `licenseUrl`, `sourceUrl`, `taken` as
   `YYYY-MM`). The trail page shows it under the photo, and `tests/trailPhotos.test.ts`
   fails if a Commons photo has none.

Optimised copies are cached for 31 days, so give a replacement a new file name.

## Known gaps

- Bukit Gombak Park has no photo. Commons only has the old Bukit Gombak Trail
  near Little Guilin, about 1 km away (checked December 2026).
- Mount Faber to Labrador, Bukit Timah to Mandai and Mandai Track 15 have none yet.
- The 9 photos in `public/assets/img/` from before December 2026 have no recorded
  source. Confirm where each came from, or replace it.
- Commons photos load from Wikimedia's servers through our image optimiser. If a
  file is removed there, that trail loses its photo when the cached copy expires.
