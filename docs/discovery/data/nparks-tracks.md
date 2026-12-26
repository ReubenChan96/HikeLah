# NParks Tracks

- **What and where:** footpaths, cycle tracks, boardwalks, stairs and bridges in NParks parks and park connectors. https://data.gov.sg/datasets/d_306cc1018cb733346681883ee6d73054/view (id `d_306cc1018cb733346681883ee6d73054`).
- **Licence:** Singapore Open Data Licence; credit "Contains information from NParks Tracks accessed on <date> from data.gov.sg".
- **Freshness:** collection says "Updated quarterly"; dataset page showed last updated 30 Oct 2026 (data from Aug 2025) when checked.
- **Shape:** GeoJSON, about 24 MB, WGS84. Fields: OBJECTID, PARK, TYPE, PARK_TYPE, PATH_WIDTH, AMA_CATEGORY, ALLOW_WALKING, ALLOW_CYCLING, ALLOW_WHEELING, ALLOW_PMD, INC_CRC, FMEL_UPD_D, SHAPE.LEN. PCN_LOOP, which the 2024 KML had, is gone.
- **Fit:** the map's track layer. The build keeps ALLOW_WALKING, ALLOW_WHEELING and PATH_WIDTH on each line (docs/opendata.md); the app uses the first to grey out bike-only paths, and the other two could answer "can I bring a stroller?" later.
- **Kept fresh by:** the open data pipeline (docs/opendata.md).
