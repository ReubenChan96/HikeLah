# Map colours

The map should read like an old paper trail map, with the trail as the one
strong thing on it. These are the rules. `tests/mapColours.test.ts` enforces
them, so a new colour that breaks one fails CI.

## Rules

1. **One colour, one meaning.** Everything we draw is defined in
   `lib/trailLines.ts`, and the base map in `lib/mapStyle.ts`. No hex codes for
   the map anywhere else.
2. **3:1 or better** for every line and pin against every base map fill (WCAG 2
   non-text contrast), and 4.5:1 for the labels.
3. **Never colour alone.** Two things may share a pattern only if their colours
   stay at least 15 apart (CIEDE2000) with red-blind, green-blind and
   blue-blind vision simulated. Otherwise the pattern or shape differs too.
4. **Roads stay quieter than our faintest line.**
5. **Less until you choose.** With no trail chosen the path network is one faint
   colour. Zoom in for the kinds of path; choose a trail and it gets the
   thick, white-edged line while everything else steps back.

## What means what

| On the map | Look |
| --- | --- |
| Trail | magenta `#A3195B`; the chosen one is thick with a white edge and ringed stops |
| Suggested walk (HikeLah), not a mapped path | dark green dots `#24380A` with white edges |
| MRT exit | dark green pin with an M |
| Walking path | olive line `#5E6B2E` |
| Cycling path, shared with walkers | blue line `#2B6CA3` |
| Steps | olive line with ticks across it |
| Bike only (NParks) | grey dashes `#5F6368` |
| Nearby attraction | white signpost, dark ring and number |
| You | blue dot, white edge |

## Why it changed (December 2026)

Measured on the live map. Contrast against the fill it crosses:

| Line | Land | Park | Expressway |
| --- | --- | --- | --- |
| Chosen trail, before `#D9480F` | 3.2 | 1.8 | 1.7 |
| Chosen trail, now `#A3195B` | 5.8 | 4.0 | 4.4 |

The chosen trail, the suggested walks and Google's expressways were all orange.
With red-green colour blindness the chosen trail also blended into the park
paths beside it (difference 6 to 9; under about 10 is hard to tell apart), and
footpaths looked the same as boardwalks (1.7). Seven kinds of path in seven
colours can't all stay apart, so they became the four a family needs to know.

The numbers come from the same formulas the tests use (`tests/colour.ts`), on
the fills Google actually drew. The simulation is a model of complete colour blindness. It is a good filter,
but not a replacement for asking someone who has it.
