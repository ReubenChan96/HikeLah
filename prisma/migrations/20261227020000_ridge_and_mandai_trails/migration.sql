-- Four new trails: two on the southern ridges, two towards Mandai.
-- Data only: no columns change. Each row is added only if no trail has that
-- name yet, so running it twice is harmless.
-- A person applies it to the live database (docs/database.md).
--
-- Distances: Mount Faber to Labrador is the published 8.2 km (our map traces
-- 6.6 km of it). The others are traced on NParks' path data (August 2025).
-- Times count about 3 km an hour. Toilets come from NParks' facilities data,
-- which has none near Track 15 and no shelters near any of the four.

INSERT INTO "trails" (
  "name", "trailType", "description", "lengthKm", "estimatedHours", "difficulty", "terrainType", "nearestMRT",
  "north", "south", "central", "forestedTrail", "floraFaunaSpotting", "wildlifeSpotting", "toilets", "lat", "lng"
)
SELECT 'Mount Faber to Labrador', 'Nature Parks',
  'From HarbourFront MRT, climb the Marang Trail to Mount Faber, cross Henderson Waves and come down to the sea at Labrador. The hills come first and the rest is flat, and you can stop at Labrador Park MRT if legs give out. Check the closures on this page before you set off.',
  8.2, 3, 'Intermediate', 'Mixed', 'HarbourFront MRT',
  false, true, false, true, true, true, true, 1.266, 103.8213
WHERE NOT EXISTS (SELECT 1 FROM "trails" WHERE "name" = 'Mount Faber to Labrador');

INSERT INTO "trails" (
  "name", "trailType", "description", "lengthKm", "estimatedHours", "difficulty", "terrainType", "nearestMRT",
  "north", "south", "central", "forestedTrail", "floraFaunaSpotting", "wildlifeSpotting", "toilets", "lat", "lng"
)
SELECT 'Henderson Waves and Telok Blangah Hill', 'Nature Parks',
  'The best of the southern ridges in about an hour. Start at Faber Peak, cross the wavy timber bridge high above Henderson Road, then go over Telok Blangah Hill to Alexandra Arch. There are stairs, so bring a carrier, not a stroller. Don''t start the Earth Trail after 7pm.',
  2.5, 1, 'Intermediate', 'Mixed', 'HarbourFront MRT',
  false, true, false, true, true, true, true, 1.2719, 103.8193
WHERE NOT EXISTS (SELECT 1 FROM "trails" WHERE "name" = 'Henderson Waves and Telok Blangah Hill');

INSERT INTO "trails" (
  "name", "trailType", "description", "lengthKm", "estimatedHours", "difficulty", "terrainType", "nearestMRT",
  "north", "south", "central", "forestedTrail", "floraFaunaSpotting", "wildlifeSpotting", "toilets", "lat", "lng"
)
SELECT 'Bukit Timah to Mandai', 'Challenge Trails',
  'Walk from the old Bukit Timah Railway Station to Mandai Road, through Dairy Farm and Zhenghua and out along Track 15. This one is for prepared walkers. Bring all the water you need, plan your breaks and start early enough to finish well before 7pm. Our map shows no way out for the last 4.6 km, and the end is more than 2 km from an MRT station, so plan your ride home.',
  12, 5, 'Advanced', 'Mixed', 'Beauty World MRT',
  true, false, true, true, true, true, true, 1.34067, 103.77905
WHERE NOT EXISTS (SELECT 1 FROM "trails" WHERE "name" = 'Bukit Timah to Mandai');

INSERT INTO "trails" (
  "name", "trailType", "description", "lengthKm", "estimatedHours", "difficulty", "terrainType", "nearestMRT",
  "north", "south", "central", "forestedTrail", "floraFaunaSpotting", "wildlifeSpotting", "toilets", "lat", "lng"
)
SELECT 'Mandai Track 15', 'Nature Parks',
  'A mostly flat forest track from Zhenghua to Mandai Road, also called the Gangsa Track. You share it with mountain bikers, so keep left, listen out and keep kids close. Stay on the track, because the land beside it is used for military training. It ends more than 2 km from an MRT station, so plan your ride home or walk back the way you came.',
  4.6, 2, 'Intermediate', 'Forested', 'Bangkit LRT',
  true, false, true, true, true, true, false, 1.377, 103.7767
WHERE NOT EXISTS (SELECT 1 FROM "trails" WHERE "name" = 'Mandai Track 15');
