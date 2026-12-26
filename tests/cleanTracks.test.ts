import { describe, expect, it } from 'vitest';
import {
  cleanTracks, cleanupMarkdown, lineMetres, pieces, RULES, STRAY_PIECE_METRES, TOUCH_METRES, yesNo,
} from '../scripts/opendata/cleanTracks.mjs';
import { buildTracks } from '../scripts/opendata/transform.mjs';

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

const walkable = { PARK: 'BISHAN PK', TYPE: 'Footpath', ALLOW_WALKING: 'Y', ALLOW_WHEELING: 'Y' };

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

describe('pieces', () => {
  it('puts lines that touch, or nearly touch, in one piece', () => {
    const ids = pieces([
      straight(100),
      straight(100, 100 + TOUCH_METRES - 2), // a small gap at the end
      straight(40, 50, TOUCH_METRES - 2), // runs alongside the middle of the first line
      straight(100, 0, 200), // far away
    ]);
    expect(ids[0]).toBe(ids[1]);
    expect(ids[0]).toBe(ids[2]);
    expect(ids[3]).not.toBe(ids[0]);
  });

  it('finds a line ending in the middle of a long, straight segment', () => {
    // The long line has no vertex near the short one: only sampling along it finds the touch.
    const ids = pieces([straight(1000), straight(30, 500, 4)]);
    expect(ids[0]).toBe(ids[1]);
  });
});

describe('cleanTracks', () => {
  const tracks = [
    feature(walkable, straight(200), straight(3, 200)), // a 200 m path and a 3 m stub on its end
    feature({ ...walkable, ALLOW_WALKING: 'N', PARK: 'SERVICE YARD' }, straight(300, 0, 500)),
    feature({ ...walkable, PARK: 'SLIP' }, straight(0.3, 0, 1000)),
    feature({ ...walkable, PARK: 'SCRAP' }, straight(STRAY_PIECE_METRES - 10, 0, 2000)),
    feature({ PARK: 'OLD DOWNLOAD', TYPE: 'Footpath' }, straight(80, 0, 3000)), // no ALLOW_ fields: kept
    { type: 'Feature', properties: { PARK: 'NO GEOMETRY' }, geometry: null },
  ];
  const { features, report } = cleanTracks(tracks);
  const parks = features.map(f => f.properties.PARK);

  it('drops paths NParks closes to walkers', () => {
    expect(parks).not.toContain('SERVICE YARD');
    expect(report.dropped['not-walkable']).toEqual({ lines: 1, km: 0.3, byPark: { 'SERVICE YARD': 300 } });
  });

  it('drops slips shorter than a metre', () => {
    expect(parks).not.toContain('SLIP');
    expect(report.dropped['too-short'].lines).toBe(1);
  });

  it('drops stray scraps that touch nothing, but keeps a short stub on a real path', () => {
    expect(parks).not.toContain('SCRAP');
    expect(Object.keys(report.dropped['stray-piece'].byPark)).toEqual(['SCRAP']);
    expect(features.find(f => f.properties.PARK === 'BISHAN PK')?.geometry.coordinates).toHaveLength(2);
  });

  it('keeps paths with no walking flag, so an older download still builds', () => {
    expect(parks).toContain('OLD DOWNLOAD');
  });

  it('reports what it kept, by type, and how much suits wheelchairs and prams', () => {
    expect(report.kept).toEqual({
      lines: 3, km: 0.3, wheelchairFriendlyKm: 0.2, byType: { Footpath: 0.3 },
    });
  });

  it('has a reason in words for every rule it reports', () => {
    expect(Object.keys(report.dropped)).toEqual(Object.keys(RULES));
    const md = cleanupMarkdown(report);
    for (const reason of Object.values(RULES)) expect(md).toContain(reason);
    expect(md).toContain('SERVICE YARD');
    expect(md).toContain('SERVICE YARD 300 m');
  });
});

describe('buildTracks after cleanTracks', () => {
  it('keeps NParks wheelchair and width flags on each line group', () => {
    const { features } = cleanTracks([
      feature({ ...walkable, PATH_WIDTH: '<2.5' }, straight(100)),
      feature({ ...walkable, ALLOW_WHEELING: 'N', TYPE: 'Staircase', PATH_WIDTH: '<2.5' }, straight(20, 100)),
    ]);
    const built = buildTracks({ type: 'FeatureCollection', features }, null);
    expect(built.features.map(f => [f.properties.type, f.properties.wheel, f.properties.width])).toEqual([
      ['Footpath', true, '<2.5'],
      ['Staircase', false, '<2.5'],
    ]);
  });
});
