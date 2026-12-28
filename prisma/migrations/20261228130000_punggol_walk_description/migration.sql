-- Punggol Promenade: the walk starts by the Coney Island bridge now, because
-- Punggol Point Park is closed until 31 Dec 2027 (lib/trailStarts.ts). The text
-- still said Punggol Point. Works with the code already live.
-- To undo: run the Punggol line of 20261227000000_community_trail_descriptions again.
UPDATE "trails"
SET "description" = 'A waterside walk along Singapore''s northeastern coast, from the bridge to Coney Island down to the Riverside Walk. Rest at the shelters along the way, or stop at the fishing platforms to watch the water.'
WHERE "name" = 'Punggol Promenade Nature Walk';
