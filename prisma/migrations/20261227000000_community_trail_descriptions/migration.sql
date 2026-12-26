-- Trail descriptions in Hikelah's own words (docs/voice.md).
-- Text only: no columns change. Each row is matched by name, so running it
-- twice is harmless. A person applies it to the live database (docs/database.md).

UPDATE "trails" SET "description" = 'A 2.4 km waterside walk along Singapore''s northeastern coast, between Punggol Point and the Riverside Walk. Rest at the shelters along the way, or stop at the fishing platforms to watch the water.'
WHERE "name" = 'Punggol Promenade Nature Walk';

UPDATE "trails" SET "description" = 'A route planned to circle the whole island, 150 km on foot or by bike. The eastern half, 75 km from Rower''s Bay to Berlayer Creek, is open, with more to come. Nobody does it in one go with kids, so pick a short stretch and come back for the next one.'
WHERE "name" = 'Round Island Park Connector';

UPDATE "trails" SET "description" = 'Trains once ran here, carrying people and goods between Singapore and the rest of the Malay Peninsula. The railway land was returned in 2011, and now it''s a long green path through the heart of the island. Join it partway and walk as far as little legs allow.'
WHERE "name" = 'Rail Corridor';

UPDATE "trails" SET "description" = 'An 18 km route of linked park connectors between Pasir Ris Park and East Coast Park. About half of it runs beside water, and it passes Tampines Eco Green and Bedok Reservoir Park on the way. It suits a family bike ride, or pick one stretch to walk.'
WHERE "name" = 'Eastern Corridor';

UPDATE "trails" SET "description" = 'A short, wide path from Upper Serangoon Road into Bidadari Park, which opened in 2024. Follow it to Alkaff Lake, the lawns and the Adventure Playwoods playground.'
WHERE "name" = 'Bidadari Park Connector';

UPDATE "trails" SET "description" = 'A hill walk through forest that has grown back around an old granite quarry, now filled with water. Stop at the lookouts for views over the quarry pool. At the top, a plaque marks where a wartime memorial once stood. Parts are steep with stairs, so leave the stroller at home.'
WHERE "name" = 'Bukit Batok Nature Park Walking Trail';

UPDATE "trails" SET "description" = 'Walk from Windsor Nature Park through the forest to the TreeTop Walk, a 250 m suspension bridge high in the canopy at MacRitchie, with views to Upper Peirce Reservoir. It''s a long, hilly walk that isn''t recommended for young children. The bridge is closed on Mondays (except public holidays) and last entry is 4:45pm.'
WHERE "name" = 'TreeTop Walk (From Windsor Nature Park)';

UPDATE "trails" SET "description" = 'A wild little island off Punggol, with boardwalks, cycling paths, beaches and mangroves. It''s open from 7am to 7pm, and there''s no car park on the island: the nearest is at Punggol Settlement.'
WHERE "name" = 'Coney Island Park';

UPDATE "trails" SET "description" = 'Step out of HarbourFront MRT and almost straight into the forest. The Marang Trail climbs to Mount Faber, where the mostly sheltered Faber Walk loops around the peak, with views over the south of Singapore and the Southern Islands. Listen for cicadas on the way up, and look out for drongos and orioles.'
WHERE "name" = 'Marang Trail and Faber Walk, Mt Faber Park';

UPDATE "trails" SET "description" = 'A 20 km loop through eight parks in the west, including Zhenghua Park, Dairy Farm Nature Park and Bukit Batok Nature Park. It''s a long day out for older kids and confident cyclists. With little ones, pick one park and save the rest.'
WHERE "name" = 'Western Adventure Loop';

UPDATE "trails" SET "description" = 'A 62-hectare park stretching 3 km through central Singapore, where a concrete canal was turned back into a winding river. Look out for more than 90 kinds of birds and 30 kinds of butterflies. Dogs are welcome, and there are dog runs.'
WHERE "name" = 'Bishan-Ang Mo Kio Park';
