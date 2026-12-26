---
name: Hikelah UX decisions
description: Who Hikelah is for, the navigation and Explore decisions already made, and the UX questions still open
type: project
---

Checked against the code on 27 Dec 2026. Live at https://hikelah.vercel.app.

**Why:** the March 2026 audit that used to be here listed issues fixed since (skip link, menu labels and Escape key, reduced motion, result count announcements, hover-only icons) and screens that no longer exist (filter panel, trail cards, the AI search, the separate map page).

**How to apply:** treat the decisions as settled unless the owner reopens them. Check the open questions against the code before raising them.

## Decisions

- **Who it's for:** families, young parents and people curious about Singapore's trails. Simpler than AllTrails, not a copy of it.
- **Voice:** an independent community app, not a government site. `docs/voice.md` is the rule.
- **Built by one person:** prefer small, low-risk changes over rewrites.
- **Navigation:** four items, Home, Explore, Useful Links, About.
- **Explore is one page:** list and map together, with a bottom sheet on phones and a side panel on desktop. `/map` redirects there. The list doubles as the text alternative to the map.
- **Filters:** always-visible chips for difficulty, region, type and terrain. Choices in one group widen the results; different groups narrow them. The address keeps the filters and the chosen trail, so Back returns to the same view.
- **Getting there:** directions hand off to Google Maps. Links Hikelah suggests are dotted, so nobody takes one for a mapped path.
- **Gaps in the data:** list what we find and never say "none", because the facilities data misses some places.

## Open questions

- Trail pages show the MRT twice: "Get there" at the top, and an older "Getting There" box with nearest MRT and carpark further down.
- "Get there" and "Getting There" are nearly the same heading.
- Facilities a trail lacks are shown struck through in light grey, which is hard to read outdoors.
