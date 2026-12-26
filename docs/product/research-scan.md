# HikeLah research scan: charting walks in Singapore

Dec 25, 2026 · @Reuben Chan

> Kept as written on that day. The live map now uses the August 2025 tracks; the loop dataset is built but not drawn yet (`docs/opendata.md`).

Singapore’s routes have grown from one park connector in 1995 to about 390 km, but we found no tool that records which of them you have walked. These findings come from search-result summaries; the source pages could not be opened, so verify figures before quoting them.

## How the space evolved

The arc runs from building links, to naming island-wide routes, to digital engagement on foot.

| When | What happened | Source |
| --- | --- | --- |
| By 2035 (planned) | 150 km Round Island Route completed in stages; a 75 km eastern first phase is open | [NParks](https://www.nparks.gov.sg/news/news-detail/nparks-completes-phase-one-of-the-round-island-route-with-75km-of-recreational-connection-stretching-across-eastern-half-of-singapore) |
| By 2030 (planned) | 500 km of park connectors | [MND](https://www.mnd.gov.sg/newsroom/press-releases/view/completion-of-more-parks-and-park-connectors-from-2025-to-2030) |
| Apr 2026 | NParks retired the NEAR app, which had supported the Coast-to-Coast Trail | [NParks](https://near.nparks.gov.sg/) |
| Mar 2026 | CDCs and NHB launched heritage walking trails with digital checkpoints and vouchers; 20 planned over two years | [CDC](https://www.cdc.gov.sg/walking-trails-cdc/) |
| End 2024 | Park connectors at 391 km | [MND](https://www.mnd.gov.sg/newsroom/press-releases/view/completion-of-more-parks-and-park-connectors-from-2025-to-2030) |
| Feb 2023 | Rail Corridor (North) opened | [NParks](https://nparks.gov.sg/news/2023/2/rail-corridor-north-opens-to-public) |
| 2019 | 36 km Coast-to-Coast Trail launched | [NParks](https://nparks.gov.sg/news/2019/3/nparks-launches-coast-to-coast-trail-and--rower%E2%80%99s-bay-along-the-round-island-route) |
| 2015 | Park connectors passed 300 km | [Wikipedia](https://en.wikipedia.org/wiki/Park_Connector_Network) |
| 1995 | First park connector, at Kallang | [Wikipedia](https://en.wikipedia.org/wiki/Park_Connector_Network) |
| 1991 | Network of greenways approved | [Wikipedia](https://en.wikipedia.org/wiki/Park_Connector_Network) |

## Tools for plotting and discovering walks

Existing tools either guide you along a route or score where you have been; we found none that does both around Singapore’s named routes.

| Tool | What it does | What HikeLah can borrow or avoid |
| --- | --- | --- |
| [NParks PCN site](https://pcn.nparks.gov.sg/explore-park-connectors/) | Official route and loop information | Use as the reference; it is not a personal record |
| [CityStrides](https://appsforstrava.com/blog/strava-exploration-apps) | Counts streets completed, fed by Strava or Garmin | A clear percentage-complete goal |
| [Wandrer](https://appsforstrava.com/app/wandrer) | Scores new road distance from Strava | Reward new ground, not repeats |
| [Fog of World](https://takeallroads.com/blog/strava-alternatives-for-walking) | Records in the background and clears a fogged map | A satisfying reveal; needs a native app |
| [komoot](https://shutt.run/blog/best-strava-apps-for-runners) | Route planning and navigation | Exchange routes as GPX files |
| [Strava](https://takeallroads.com/blog/strava-alternatives-for-walking) | Activity tracking; personal heatmap is subscriber-only | A free personal coverage map |
| [Walking Trails @ CDC](https://www.cdc.gov.sg/walking-trails-cdc/) | Checkpoints and stories on set heritage walks | Discovery pins with a story |

Depending on Strava is a risk: [its 2024 API changes](https://community.citystrides.com/t/strava-functional-changes/29504/1) affected these add-on services.

## Data to build on

Official geodata is enough to start plotting coverage.

- [NParks Tracks\_New](https://data.gov.sg/datasets/d_306cc1018cb733346681883ee6d73054/view): 15,425 track segments, about 910 km by our measurement, updated August 2025.
- [Park Connector Loop](https://data.gov.sg/datasets/d_a69ef89737379f231d2ae93fd1c5707f/view): 878 loop segments, about 336 km, updated July 2026.
- HikeLah: the development branch now uses the August 2025 tracks. The live site still has a May 2024 file (766 km of all tracks).

**To verify next**

- [ ] Open the cited pages and confirm dates and figures.
- [ ] Add the loop dataset to HikeLah’s map.
- [ ] Find data for off-network hikes such as MacRitchie and Bukit Timah.
- [ ] Ask five regular walkers how they keep track of where they have been.
