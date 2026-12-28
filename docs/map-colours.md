# Map colours

The map should read like an old paper trail map, with the trail as the one
strong thing on it. These are the rules. `tests/mapColours.test.ts` enforces
them, so a new colour that breaks one fails CI.

## Rules

1. **One colour, one meaning.** Everything we draw is defined in
   `lib/trailLines.ts`, and the base map in `lib/mapStyle.ts`. No hex codes for
   the map anywhere else, apart from the name tags' boxes (`.map-tag` in
   `app/globals.css`), which use the same dark green, cream and white.
2. **3:1 or better** for every line and pin against every base map fill (WCAG 2
   non-text contrast), and 4.5:1 for the labels.
3. **Never colour alone.** Two things may share a pattern only if their colours
   stay at least 15 apart (CIEDE2000) with red-blind, green-blind and
   blue-blind vision simulated. Otherwise the pattern or shape differs too.
   The trail and the walking paths are both green, so a trail is never drawn
   without its yellow stitches.
4. **Roads stay quieter than our faintest line.**
5. **Less until you choose, and least once you have.** With no trail chosen the
   map shows trails and their pins. Park, street, area and MRT names are the only
   labels Google adds, and the path network stays off until someone taps "Park paths".
   Open a trail and the ground goes plain (`clearGround`): water, the paths nearby
   and the station for its start. Streets come back at zoom 16. Below zoom 14 the
   nearby paths would be a web over the trail, so only town names show.
   On a phone the MRT tags wait until the panel is down, and Start and Finish
   tags sit on the side facing away from the trail.
   A trail we have no line for keeps the full map, or its pin would float.
6. **No hairlines.** No line is thinner than 3 px at any zoom (`MIN_LINE_WEIGHT`),
   except the 2 px line inside a nearby path's 10 px band.
7. **Train line colours stay off the map.** Red, green, blue and brown already mean
   something here, so the map shows a station's code. The colours are on the page and
   in the panel (`components/StationTag.tsx`), always with the code and name.
8. **A pin says what it is.** A trail's pin is a teardrop with a hiker in it. A
   plain dot is only ever a stop on the chosen trail, an MRT exit or you, and
   yours is the only blue one.

## What means what

| On the map | Look |
| --- | --- |
| Trail | dark green ribbon `#3D550C` with yellow stitches `#F6B93B`; the chosen one is wider, with a white edge |
| Trail pin, tap to open it | dark green teardrop with a yellow hiker and a white edge |
| Start, Finish, Turn back | name tags, dark for the start and cream for the end; the stop itself is yellow at the start and white at the end |
| Suggested walk by Hikelah, not a mapped path | dark green dots `#24380A` with white edges |
| MRT exit | dark green dot with a white tag: a train, the station's code and its name |
| Nearby path, around an open trail | green line `#64823A` in a soft band `#CFE0AE` |
| Walking path | olive line `#5E6B2E` |
| Cycling path, shared with walkers | blue line `#2B6CA3` |
| Steps | olive line with ticks across it |
| Bikes only | grey dashes `#5F6368` |
| Nearby attraction | white signpost, dark ring and number |
| You | plain blue dot `#1746C8` in a cream ring `#FFF9EC`, with no icon or words. On a walk, a pale blue circle shows how sure the phone is, and the dot fades when it may be wrong. The cycling line is blue too, but it's a line, and the ring keeps the two apart |

## Why it changed (December 2026)

Measured on the live map. Contrast against the fill it crosses:

| Line | Land | Park | Expressway |
| --- | --- | --- | --- |
| Chosen trail, before `#D9480F` | 3.2 | 1.8 | 1.7 |
| Chosen trail, now `#3D550C` | 6.6 | 4.5 | 5.0 |

The chosen trail, the suggested walks and Google's expressways were all orange.
With red-green colour blindness the chosen trail also blended into the park
paths beside it (difference 6 to 9; under about 10 is hard to tell apart), and
footpaths looked the same as boardwalks (1.7). Seven kinds of path in seven
colours can't all stay apart, so they became the four a family needs to know.

The ribbon, the stitches and the name tags come from the Claude Design canvas
for the trail panel. A first version used a magenta line (`#A3195B`: 5.8, 4.0,
4.4), because a plain green line sits too close to the walking paths (8.5, and
a shared pattern needs 15). The stitches solve that without a new colour: yellow
on this green is 4.8:1, a difference in lightness that every kind of colour
vision keeps. The design's own path green (`#8DAF5C`, 2.0 on land and 1.4 on
parks) was too faint for thin lines, so the paths keep the colours above.

The numbers come from the same formulas the tests use (`tests/colour.ts`), on
the fills Google actually drew. The simulation is a model of complete colour blindness. It is a good filter,
but not a replacement for asking someone who has it.
