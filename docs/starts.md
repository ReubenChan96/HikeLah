# Where each trail starts

Someone new to an area needs one answer: which station, which exit, where to
stand. A tester going from Boon Lay to Punggol got three stations and a closed
park instead (28 Dec 2026). So every trail has one main start in
`lib/trailStarts.ts`, and every screen reads it.

## How to choose one

1. Clear of every closure in `lib/closures.ts`.
2. Where the publisher's own page starts the trail, or says to enter the park.
3. If that's a long way from a station, the next good place along the trail.
4. Beside a mapped path, so the map's line begins there.

Then pick the station and exit that serve that point. It may not be the nearest
station to the trail. Long trails can list up to three other starts, behind
"Start somewhere else".

## How sure we are

Exits are LTA's (`public/data/mrt-exits.geojson`), and a test fails if one
moves. Walking times are estimates: the straight line, times 1.3, at 4.5 km/h.
Nobody has walked them yet.

NParks' pages back the start or the station for most trails (read 28 Dec 2026).
These are our own picks, so check them on the ground first:

| Trail | What to check |
| --- | --- |
| Punggol Promenade | The walk from Exit 2 to the promenade by the bridge |
| East Coast Park | The way from Tanjong Rhu to Area A |
| Kent Ridge Park | The climb up Pepys Road |
| Bukit Batok Nature Park | 22 minutes on foot: is there a better bus? |
| Chestnut Nature Park | The entrance from Zhenghua, near the expressway |
| Eastern Corridor | Whether Pasir Ris Town Park is a better start |
| Western Adventure Loop | Whether the publisher's map marks a start |
| Round Island | Pasir Ris Park stands in for Rower's Bay, 3 km from a station |
| Labrador Nature Park | Labrador Villa Road on foot, and which reserve paths the slope works close |
| Coast to Coast | The way from Lakeside Exit C round to the gardens |
| East Coast Park, Bedok Jetty and Area G | The way from Bayshore Exit 1 and Bedok South Exit 2 |
| Kranji Marshes | No bus found. The point is the one on NParks' page |
| Sentosa | Imbiah Station's point is from a travel site, and sits by OpenStreetMap's Imbiah paths |

Bus 29 to Changi Village and bus 925 to Sungei Buloh are on NParks' pages, and the
Sentosa Express from VivoCity Level 3 is on Sentosa's.
