-- Baseline: the trails table as it exists in the live Supabase database
-- (created by Supabase migrations create_trails_table and
-- add_trail_detail_fields, March 2026). Do not run this against the live
-- database. Mark it as already applied instead:
--   npx prisma migrate resolve --applied 0_init
-- See docs/database.md.

-- CreateTable
CREATE TABLE "trails" (
    "id" SERIAL NOT NULL,
    "name" TEXT NOT NULL,
    "trailType" TEXT NOT NULL,
    "description" TEXT,
    "lengthKm" DOUBLE PRECISION,
    "casualWalk" BOOLEAN NOT NULL DEFAULT false,
    "forestedTrail" BOOLEAN NOT NULL DEFAULT false,
    "floraFaunaSpotting" BOOLEAN NOT NULL DEFAULT false,
    "wildlifeSpotting" BOOLEAN NOT NULL DEFAULT false,
    "north" BOOLEAN NOT NULL DEFAULT false,
    "south" BOOLEAN NOT NULL DEFAULT false,
    "east" BOOLEAN NOT NULL DEFAULT false,
    "west" BOOLEAN NOT NULL DEFAULT false,
    "central" BOOLEAN NOT NULL DEFAULT false,
    "difficulty" TEXT,
    "estimatedHours" DOUBLE PRECISION,
    "elevationGainM" INTEGER,
    "terrainType" TEXT,
    "nearestMRT" TEXT,
    "parkingAvail" TEXT,
    "dogFriendly" BOOLEAN NOT NULL DEFAULT false,
    "wheelchairAccess" BOOLEAN NOT NULL DEFAULT false,
    "toilets" BOOLEAN NOT NULL DEFAULT false,
    "shelters" BOOLEAN NOT NULL DEFAULT false,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "closureReason" TEXT,
    "closureUntil" TIMESTAMPTZ(6),
    "lat" DOUBLE PRECISION,
    "lng" DOUBLE PRECISION,

    CONSTRAINT "trails_pkey" PRIMARY KEY ("id")
);
