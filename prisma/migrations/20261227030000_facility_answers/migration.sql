-- Facilities can say yes, no, or "nobody has checked" (null). Until now a no
-- could mean either, because the columns defaulted to false.
-- A person applies this to the live database (docs/database.md), and only AFTER
-- the code that comes with it is live: older code can't read a null here.
-- Every source is in docs/facilities.md.

-- AlterTable
ALTER TABLE "trails" ALTER COLUMN "dogFriendly" DROP NOT NULL,
ALTER COLUMN "dogFriendly" DROP DEFAULT,
ALTER COLUMN "wheelchairAccess" DROP NOT NULL,
ALTER COLUMN "wheelchairAccess" DROP DEFAULT,
ALTER COLUMN "toilets" DROP NOT NULL,
ALTER COLUMN "toilets" DROP DEFAULT,
ALTER COLUMN "shelters" DROP NOT NULL,
ALTER COLUMN "shelters" DROP DEFAULT;

-- 1. No old "no" has a recorded source, so none of them counts as checked.
UPDATE "trails" SET "dogFriendly" = NULL WHERE "dogFriendly" = false;
UPDATE "trails" SET "wheelchairAccess" = NULL WHERE "wheelchairAccess" = false;
UPDATE "trails" SET "toilets" = NULL WHERE "toilets" = false;
UPDATE "trails" SET "shelters" = NULL WHERE "shelters" = false;

-- 2. Answers NParks gives in a sentence, checked 27 Dec 2026.
UPDATE "trails" SET "dogFriendly" = false
WHERE "name" IN (
  'MacRitchie Reservoir Trail',
  'TreeTop Walk (From Windsor Nature Park)',
  'Bukit Timah Nature Reserve',
  'Sungei Buloh Wetland Reserve',
  'Kranji Marshes',
  'Chestnut Nature Park',
  'Bukit Timah to Mandai'
);
UPDATE "trails" SET "dogFriendly" = true WHERE "name" = 'Bukit Batok Nature Park Walking Trail';

UPDATE "trails" SET "wheelchairAccess" = false
WHERE "name" IN (
  'MacRitchie Reservoir Trail',
  'Bukit Timah Nature Reserve',
  'Marang Trail and Faber Walk, Mt Faber Park',
  'Southern Ridges',
  'Kent Ridge Park',
  'Mount Faber to Labrador',
  'Henderson Waves and Telok Blangah Hill',
  'Bukit Timah to Mandai',
  'Bukit Gombak Park' -- was yes, but the walk is a loop with 108 steps
);
UPDATE "trails" SET "wheelchairAccess" = true WHERE "name" = 'Kranji Marshes';
