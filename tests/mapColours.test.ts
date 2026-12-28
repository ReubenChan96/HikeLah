import { describe, expect, it } from 'vitest';
import { MAP_BASE, MAP_LABELS, MAP_STYLES, NEARBY_ZOOM, openTrailStyles, TRAIL_BASE } from '@/lib/mapStyle';
import {
  EDGE_COLOUR,
  pathLineOptions,
  MIN_LINE_WEIGHT,
  NEARBY_PATH,
  PLACE_COLOUR,
  SUGGESTED_LINK,
  suggestedLinkStyle,
  TRAIL_LINE,
  TRAIL_LINE_STYLES,
  trailLineOptions,
  YOU,
} from '@/lib/trailLines';
import { contrast, difference, VISION } from './colour';

// The rules in docs/map-colours.md. If one of these fails after a colour
// change, the new colour is hard to see on the map for someone.

const visions = Object.keys(VISION);
const fills = Object.entries(MAP_BASE);
const worst = (a: string, b: string) => Math.min(...visions.map(v => difference(a, b, v)));

describe('colour maths', () => {
  it('matches published reference values', () => {
    expect(contrast('#000000', '#ffffff')).toBeCloseTo(21, 1);
    expect(contrast('#767676', '#ffffff')).toBeCloseTo(4.54, 2);
    expect(difference('#ffffff', '#000000')).toBeCloseTo(100, 0);
    expect(difference('#123456', '#123456')).toBe(0);
  });
});

describe('lines and pins against the base map', () => {
  it.each(fills)('the trail stands out from %s at 3:1 or better', (_, fill) => {
    expect(contrast(TRAIL_LINE.colour, fill)).toBeGreaterThanOrEqual(3);
  });

  it.each(fills)('suggested links stand out from %s at 3:1 or better', (_, fill) => {
    expect(contrast(SUGGESTED_LINK.colour, fill)).toBeGreaterThanOrEqual(3);
  });

  it.each(TRAIL_LINE_STYLES.map(s => [s.label, s.colour] as const))('%s stands out from every fill', (_, colour) => {
    for (const [, fill] of fills) expect(contrast(colour, fill)).toBeGreaterThanOrEqual(3);
  });

  it('keeps roads quieter than the faintest line we draw', () => {
    const faintest = Math.min(...TRAIL_LINE_STYLES.map(s => contrast(s.colour, MAP_BASE.land)));
    for (const road of [MAP_BASE.road, MAP_BASE.expressway]) {
      expect(contrast(road, MAP_BASE.land)).toBeLessThan(faintest / 2);
    }
  });

  it('draws no line thinner than 3 px', () => {
    expect(MIN_LINE_WEIGHT).toBeGreaterThanOrEqual(3);
    for (const { types } of TRAIL_LINE_STYLES) {
      const { strokeOpacity, strokeWeight, icons } = pathLineOptions(types[0]);
      const weight = strokeOpacity === 0 ? icons![0].icon!.strokeWeight : strokeWeight;
      expect(weight).toBeGreaterThanOrEqual(MIN_LINE_WEIGHT);
    }
  });

  it('gives every pin an edge that shows', () => {
    for (const colour of [PLACE_COLOUR, SUGGESTED_LINK.colour]) {
      expect(contrast(colour, EDGE_COLOUR)).toBeGreaterThanOrEqual(4.5);
    }
    expect(contrast(YOU.colour, YOU.ring)).toBeGreaterThanOrEqual(4.5);
  });

  it.each([...fills, ...Object.entries(TRAIL_BASE)])('your dot stands out from %s, water included', (_, fill) => {
    expect(contrast(YOU.colour, fill)).toBeGreaterThanOrEqual(3);
    expect(worst(YOU.colour, fill)).toBeGreaterThanOrEqual(20);
  });
});

describe('the plain map around an open trail', () => {
  const ground = [...Object.entries(TRAIL_BASE), ['band', NEARBY_PATH.band] as const];

  it.each(ground)('the trail is clear of %s, and nearby paths still show', (_, fill) => {
    expect(contrast(TRAIL_LINE.colour, fill)).toBeGreaterThanOrEqual(4.5);
    if (fill !== TRAIL_BASE.road) expect(contrast(NEARBY_PATH.colour, fill)).toBeGreaterThanOrEqual(3);
  });

  it('keeps nearby paths much quieter than the trail', () => {
    const on = (colour: string) => contrast(colour, TRAIL_BASE.land);
    expect(on(NEARBY_PATH.colour)).toBeLessThan(on(TRAIL_LINE.colour) * 0.6);
    expect(NEARBY_PATH.bandWeight).toBeGreaterThanOrEqual(MIN_LINE_WEIGHT * 2);
  });

  it('names only towns far out, nothing at trail size, and streets close in', () => {
    const named = (zoom: number) =>
      openTrailStyles(zoom).filter(s => s.stylers.some(r => 'visibility' in r && r.visibility === 'on')).map(s => s.featureType);
    expect(named(12)).toEqual(['administrative.neighborhood']);
    expect(named(NEARBY_ZOOM)).toEqual([]);
    expect(named(16)).toEqual(['road']);
  });
});

describe("a trail's yellow stitches", () => {
  it('show on the ribbon at 3:1 or better, by lightness alone', () => {
    expect(contrast(TRAIL_LINE.stitch, TRAIL_LINE.colour)).toBeGreaterThanOrEqual(3);
  });

  it.each(visions)('stay clear of the ribbon (%s)', vision => {
    expect(difference(TRAIL_LINE.stitch, TRAIL_LINE.colour, vision)).toBeGreaterThanOrEqual(30);
  });

  it.each([5, 6, 8])('are on every trail we draw, big enough to see (%s px)', weight => {
    const { icons, strokeColor } = trailLineOptions(weight);
    expect(strokeColor).toBe(TRAIL_LINE.colour);
    const stitch = icons![0].icon!;
    expect(stitch.fillColor).toBe(TRAIL_LINE.stitch);
    // Google draws a circle's scale as its radius in pixels.
    expect(stitch.scale! * 2).toBeGreaterThanOrEqual(2);
    expect(stitch.scale! * 2).toBeLessThan(weight / 2);
  });
});

describe('telling things apart without full colour vision', () => {
  it.each(visions)('the trail never blends into a road, a park or water (%s)', vision => {
    for (const [, fill] of fills) expect(difference(TRAIL_LINE.colour, fill, vision)).toBeGreaterThanOrEqual(20);
  });

  it('things drawn with the same pattern differ clearly in colour', () => {
    const lines = [
      { label: TRAIL_LINE.label, colour: TRAIL_LINE.colour, pattern: 'stitches' },
      { label: SUGGESTED_LINK.label, colour: SUGGESTED_LINK.colour, pattern: 'dots' },
      ...TRAIL_LINE_STYLES,
    ];
    for (const [i, a] of lines.entries()) {
      for (const b of lines.slice(i + 1)) {
        if (a.pattern === b.pattern) expect(worst(a.colour, b.colour), `${a.label} / ${b.label}`).toBeGreaterThanOrEqual(15);
      }
    }
  });

  it('your dot never looks like part of the trail, a stop or a nearby path', () => {
    for (const colour of [TRAIL_LINE.colour, TRAIL_LINE.stitch, SUGGESTED_LINK.colour, NEARBY_PATH.colour, EDGE_COLOUR]) {
      expect(worst(YOU.colour, colour)).toBeGreaterThanOrEqual(15);
    }
  });

  it('a trail stop and a numbered signpost differ clearly', () => {
    expect(worst(EDGE_COLOUR, TRAIL_LINE.stitch)).toBeGreaterThanOrEqual(15);
  });

  it('draws each pattern the key promises', () => {
    for (const { types, pattern } of TRAIL_LINE_STYLES) {
      const options = pathLineOptions(types[0]);
      expect(Boolean(options.icons)).toBe(pattern !== 'solid');
      expect(options.strokeOpacity).toBe(pattern === 'dashes' ? 0 : 1);
    }
    expect(suggestedLinkStyle().strokeOpacity).toBe(0);
    expect(suggestedLinkStyle().icons).toHaveLength(1);
  });
});

describe('labels', () => {
  it.each(Object.entries(MAP_LABELS))('%s names are readable at 4.5:1', (_, { colour, on }) => {
    expect(contrast(colour, MAP_BASE[on])).toBeGreaterThanOrEqual(4.5);
  });

  it('names no place but parks, and keeps road number icons off the map', () => {
    const labels = MAP_STYLES.filter(s => s.featureType?.startsWith('poi') && s.elementType?.startsWith('labels'));
    expect(labels[0]).toEqual({ featureType: 'poi', elementType: 'labels', stylers: [{ visibility: 'off' }] });
    expect(labels.slice(1).every(s => s.featureType === 'poi.park' && s.elementType !== 'labels.icon')).toBe(true);
    expect(MAP_STYLES).toContainEqual({ featureType: 'road', elementType: 'labels.icon', stylers: [{ visibility: 'off' }] });
  });
});
