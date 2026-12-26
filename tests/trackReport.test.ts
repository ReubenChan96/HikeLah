import { describe, expect, it } from 'vitest';
import { lineMetres, trackReport, trackReportMarkdown, yesNo } from '../scripts/opendata/trackReport.mjs';
import { buildTracks } from '../scripts/opendata/transform.mjs';
import { BIKE_ONLY, displayType, trailLineColour, TRAIL_LINE_STYLES } from '@/lib/trailLines';
import { stitchByType } from '@/lib/pathNetwork';
import { buildGraph, shortestPath, snap } from '@/lib/routeGraph';

type Props = Record<string, string | undefined>;
const M = 1 / 111_320; // one metre in degrees
const BASE: [number, number] = [103.8, 1.3];

/** A straight east-west line `metres` long, starting `east` metres east and `north` metres north of BASE. */
const straight = (metres: number, east = 0, north = 0) => [
  [BASE[0] + east * M, BASE[1] + north * M],
  [BASE[0] + (east + metres) * M, BASE[1] + north * M],
];

const feature = (properties: Props, ...lines: number[][][]) => ({
  type: 'Feature',
  properties,
  geometry: { type: 'MultiLineString', coordinates: lines },
});
const collection = (features: unknown[]) => ({ type: 'FeatureCollection' as const, features });

const walkable = { PARK: 'BISHAN PK', TYPE: 'Footpath', ALLOW_WALKING: 'Y', ALLOW_WHEELING: 'Y', PATH_WIDTH: '<2.5' };
const bikeTrail = { PARK: 'CHESTNUT', TYPE: 'Boardwalk/Trail', ALLOW_WALKING: 'N', ALLOW_WHEELING: 'N', PATH_WIDTH: '<2.5' };

describe('yesNo', () => {
  it('reads NParks Y/N flags and leaves anything else unknown', () => {
    expect(yesNo('Y')).toBe(true);
    expect(yesNo(' n ')).toBe(false);
    expect(yesNo('Yes')).toBe(true);
    expect(yesNo('')).toBeNull();
    expect(yesNo(undefined)).toBeNull();
    expect(yesNo('Maybe')).toBeNull();
  });
});

describe('lineMetres', () => {
  it('measures a line in metres', () => {
    expect(lineMetres(straight(120))).toBeCloseTo(120, 5);
  });
});

describe('trackReport', () => {
  const report = trackReport([
    feature(walkable, straight(200), straight(0.5, 200)),
    feature(bikeTrail, straight(300, 0, 500)),
    feature({ PARK: 'OLD DOWNLOAD', TYPE: 'Footpath' }, straight(100, 0, 3000)), // no flags
    { type: 'Feature', properties: { PARK: 'NO GEOMETRY' }, geometry: null },
  ]);

  it('counts every line, dropping nothing', () => {
    expect(report).toMatchObject({ lines: 4, km: 0.6, wheelchairFriendlyKm: 0.2 });
    expect(report.byType).toEqual({ 'Boardwalk/Trail': 0.3, Footpath: 0.3 });
  });

  it('lists what NParks closes to walkers, park by park', () => {
    expect(report.closedToWalkers).toEqual({ lines: 1, km: 0.3, byPark: { CHESTNUT: 300 } });
    const md = trackReportMarkdown(report);
    expect(md).toContain('| CHESTNUT | 300 |');
    expect(md).toContain('Bike only (NParks)');
  });
});

describe('buildTracks', () => {
  it('keeps every line, with NParks walking, wheelchair and width flags', () => {
    const built = buildTracks(collection([feature(walkable, straight(100)), feature(bikeTrail, straight(100, 0, 50))]), null);
    expect(built.features.map(f => [f.properties.type, f.properties.walk, f.properties.wheel, f.properties.width])).toEqual([
      ['Footpath', true, true, '<2.5'],
      ['Boardwalk/Trail', false, false, '<2.5'],
    ]);
  });
});

describe('bike-only lines in the app', () => {
  it('are drawn and named apart from walkable paths of the same type', () => {
    expect(displayType({ type: 'Boardwalk/Trail', walk: false })).toBe(BIKE_ONLY);
    expect(displayType({ type: 'Boardwalk/Trail', walk: true })).toBe('Boardwalk/Trail');
    expect(displayType({ type: 'Footpath', walk: null })).toBe('Footpath');
    expect(TRAIL_LINE_STYLES.find(s => s.types.includes(BIKE_ONLY))?.label).toBe('Bike only (NParks)');
    expect(trailLineColour(BIKE_ONLY)).not.toBe(trailLineColour('Boardwalk/Trail'));
    const stitched = stitchByType({
      type: 'FeatureCollection',
      features: [
        { type: 'Feature', properties: { type: 'Footpath', walk: false }, geometry: { type: 'LineString', coordinates: straight(50) } },
      ],
    });
    expect([...stitched.keys()]).toEqual([BIKE_ONLY]);
  });

  it('are avoided by routes when a walkable path gets through', () => {
    // A 100 m bike trail straight across, or a 150 m footpath detour: the route takes the footpath.
    const a = [BASE[0], BASE[1]];
    const b = [BASE[0] + 100 * M, BASE[1]];
    const up = [BASE[0] + 50 * M, BASE[1] + 55 * M];
    const graph = buildGraph({
      type: 'FeatureCollection',
      features: [
        { type: 'Feature', properties: { type: 'Footpath', walk: false }, geometry: { type: 'LineString', coordinates: [a, b] } },
        { type: 'Feature', properties: { type: 'Footpath', walk: true }, geometry: { type: 'LineString', coordinates: [a, up, b] } },
      ],
    });
    const path = shortestPath(graph, snap(graph, a as [number, number], 0).node, snap(graph, b as [number, number], 0).node);
    expect(path).not.toBeNull();
    const metres = path!.edges.reduce((sum, e) => sum + graph.edges[e].length, 0);
    expect(metres).toBeGreaterThan(140);
  });
});
