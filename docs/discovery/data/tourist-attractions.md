# Tourist Attractions (STB)

- **What and where:** Singapore Tourism Board's list of attractions, one point each. https://data.gov.sg/datasets/d_0f2f47515425404e6c9d2a040dd87354/view (id `d_0f2f47515425404e6c9d2a040dd87354`).
- **Licence:** Singapore Open Data Licence (personal and commercial use). Credit line on each trail page: "Contains information from Tourist Attractions by the Singapore Tourism Board, last updated June 2018, from data.gov.sg under the terms of the Singapore Open Data Licence."
- **Freshness:** last updated 19 Jun 2018 (data.gov.sg `lastUpdatedAt`, checked 26 Dec 2026). It hasn't changed in eight years, so expect closed and renamed places.
- **Shape:** GeoJSON points, 109 features, about 140 KB. Fields: OBJECTID_1, URL_PATH, IMAGE_PATH, IMAGE_ALT_TEXT, PHOTOCREDITS, PAGETITLE, LASTMODIFIED, LATITUDE, LONGTITUDE (sic), ADDRESS, POSTALCODE, OVERVIEW, EXTERNAL_LINK, META_DESCRIPTION, OPENING_HOURS, INC_CRC, FMEL_UPD_D. Many points are only to 3 decimal places (about 100 m).
- **Quality:**
  - PAGETITLE is a web page title, not a name ("Singapore Zoo: Attractions & Things to Do"); `cleanName()` in `scripts/opendata/attractionFixes.mjs` fixes the pattern.
  - Text is double-encoded ("Singaporeâ€™s"); `fixMojibake()` repairs it.
  - Duplicates: Marina Bay Sands (3 rows), Esplanade (2), Singapore Art Museum (2).
  - Closed or moved since 2018 and dropped: Jurong Bird Park, NTU CCA (Gillman Barracks), The Substation, both Singapore Art Museum buildings, Red Dot Design Museum (Maxwell Road), Chinatown Heritage Centre (suspended). Also dropped: Shophouses (not a place), PARKROYAL on Pickering (hotel), The Interlace (private housing).
  - Renamed: River Safari to River Wonders, Singapore Philatelic Museum to Children's Museum Singapore, Changi Museum to Changi Chapel and Museum, Old Ford Factory to Former Ford Factory.
  - Opening hours and links are from 2018 and 14 links point at the retired yoursingapore.com, so the page doesn't show them; it links to a Google Maps search for today's hours instead.
  - Not checked: whether every other place is still open. Left in with a "check before you go" note.
- **Coverage of our trails (26 Dec 2026):** strong on the Southern Ridges, Mount Faber, Kent Ridge, Labrador, Rail Corridor and East Coast Park; nothing within 3 km of Punggol, Bedok Reservoir or Changi Beach. It's a city-centre tourist list: no nature sights, hawker centres or playgrounds.
- **Fit:** answers "what else can we do nearby?" for a family outing. Mapped onto `public/data/attractions.geojson`, not the database. Trail pages show the nearest few (`lib/nearbyAttractions.ts`).
- **Kept fresh by:** the open data pipeline (docs/opendata.md). If STB publishes a new version, the weekly check opens a pull request with places added, removed and changed; review `attractionFixes.mjs` then.
- **Better sources to look at next:** NParks Parks and Nature Reserves, Hawker Centres (NEA), Playgrounds, and NHB Historic Sites, for the family questions this list doesn't answer.
