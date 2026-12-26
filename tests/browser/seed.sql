-- Sample row for the browser tests (docs/browser-tests.md). Only ever run on a
-- throwaway database. The migrations already add four trails, none of them
-- Basic, so this adds one. Its figures are made up for the tests.
INSERT INTO "trails" (
  "name", "trailType", "description", "lengthKm", "estimatedHours", "difficulty", "terrainType", "nearestMRT",
  "west", "casualWalk", "toilets", "lat", "lng"
) VALUES (
  'Bukit Batok Nature Park Walking Trail', 'Nature Parks', 'Sample description for the browser tests.',
  2, 1, 'Basic', 'Mixed', 'Bukit Gombak MRT', true, true, true, 1.3486, 103.7642
);
