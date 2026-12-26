-- Three trail levels: Basic, Intermediate and Advanced (docs/levels.md).
-- Data only: no columns change. Rows are matched by name and running it twice
-- is harmless. A person applies it to the live database (docs/database.md).

-- 1. New names for the old ones. The app reads both, so order of deploy and
--    migration doesn't matter.
UPDATE "trails" SET "difficulty" = 'Basic' WHERE "difficulty" = 'Easy';
UPDATE "trails" SET "difficulty" = 'Intermediate' WHERE "difficulty" = 'Moderate';
UPDATE "trails" SET "difficulty" = 'Advanced' WHERE "difficulty" = 'Hard';

-- 2. Five trails that change level under the new rules.
UPDATE "trails" SET "difficulty" = 'Advanced'
WHERE "name" IN ('Coast to Coast Trail', 'Rail Corridor', 'Eastern Corridor');
UPDATE "trails" SET "difficulty" = 'Intermediate' WHERE "name" = 'East Coast Park';
UPDATE "trails" SET "difficulty" = 'Basic' WHERE "name" = 'Bukit Gombak Park';

-- 3. Walking times. The old ones for the long routes were cycling times.
--    At 3 km an hour:
UPDATE "trails" SET "estimatedHours" = 50 WHERE "name" = 'Round Island Park Connector'; -- 150 km, was 10.5
UPDATE "trails" SET "estimatedHours" = 12 WHERE "name" = 'Coast to Coast Trail';        -- 36 km, was 10
UPDATE "trails" SET "estimatedHours" = 8 WHERE "name" = 'Rail Corridor';                -- 24 km, was 3.67
UPDATE "trails" SET "estimatedHours" = 7 WHERE "name" = 'Western Adventure Loop';       -- 20 km, was 3.5
UPDATE "trails" SET "estimatedHours" = 6 WHERE "name" = 'Eastern Corridor';             -- 18 km, was 3.17
UPDATE "trails" SET "estimatedHours" = 4.33 WHERE "name" = 'East Coast Park';           -- 13 km, was 3

-- 4. Two MacRitchie walks that were too short in distance as well.
--    Both lengths and the TreeTop Walk's 3 to 4 hours are NParks' (Central
--    Catchment hiking page, checked 27 Dec 2026). MacRitchie's 4.5 hours is our
--    estimate: the same hills, 3 km longer. NParks says the TreeTop Walk isn't
--    suitable for young children, so it's no longer a casual walk.
UPDATE "trails" SET "lengthKm" = 10.3, "estimatedHours" = 4.5
WHERE "name" = 'MacRitchie Reservoir Trail';                                            -- was 7 km, 3 h
UPDATE "trails" SET "lengthKm" = 7, "estimatedHours" = 3.5, "casualWalk" = false
WHERE "name" = 'TreeTop Walk (From Windsor Nature Park)';                               -- was 5 km, 2.17 h
