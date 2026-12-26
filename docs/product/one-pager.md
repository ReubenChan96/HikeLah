# HikeLah one-pager

Dec 25, 2026 · @Reuben Chan

> Kept as written on that day. The direction since is a simpler, Singapore-only trail guide for families (`docs/discovery/README.md`), and the placeholder AI recommender is gone.

## Problem

People exploring Singapore on foot struggle to find accurate, current trail information, and to see where they have already been. The first half comes from HikeLah’s own problem statement. The second is a proposed addition for 2.0.

**Who it is for (proposed):** residents who walk the park connectors and known hikes on weekends and want to cover more of the island over time.

## Today and 2.0

**Today:** a web app with 25 curated trails, filters, a map of NParks tracks and live weather. The AI recommender is a placeholder that returns made-up reasons.

**2.0 (proposed): your map of Singapore on foot.**

1. **Plan:** pick a known hike or park connector route, with trustworthy status and facilities.
2. **Plot:** draw your own walk on the map, or import a GPX file from a watch or phone.
3. **Collect:** covered stretches light up, with progress by loop and region.
4. **Discover:** pin what you saw, and get nudged toward stretches you haven’t walked.

A new visual design comes with it. Live GPS recording is left out at first, because a web page generally stops tracking when the phone screen is off.

## Why HikeLah

The opening is a Singapore-specific record of walks, built on official route data. NParks [retired its NEAR app](https://near.nparks.gov.sg/) in April 2026. Global apps such as [CityStrides and Wandrer](https://appsforstrava.com/blog/strava-exploration-apps) count streets or road distance, not Singapore’s named loops and trails. This gap is inferred from desk research and needs testing with walkers.

## Success, risks and questions

**Success (proposed, first 3 months after launch):** 30 people log a walk, and 10 of them log a second one within 30 days.

**Risks**

- Stale map data: the live site’s file dates from May 2024. A refresh is ready on the development branch.
- Location privacy: walk histories can reveal where someone lives.
- Upkeep: the database was paused and recent deploys failed without being noticed.

**Open questions**

- [ ] Is this for your own walking first, or for the public?
- [ ] Do walkers need accounts, or can progress stay on their device?
- [ ] Does the AI recommender stay in 2.0?
