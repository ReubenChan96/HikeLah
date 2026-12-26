-- Coney Island Park: there's no car park on the island, and Punggol Coast MRT is
-- the nearest station. We had "Available" and Punggol MRT.
-- Source: docs/facilities.md, "Getting there". Works with the code already live.
-- To undo: "nearestMRT" = 'Punggol MRT', "parkingAvail" = 'Available'.
UPDATE "trails"
SET "nearestMRT" = 'Punggol Coast MRT',
    "parkingAvail" = 'None on the island. Nearest: Punggol Settlement'
WHERE "name" = 'Coney Island Park';
