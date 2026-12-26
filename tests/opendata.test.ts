import { describe, expect, it } from 'vitest';
import {
  buildLoops, buildTracks, diffCollections, parkName, roundPoint, simplifyLine,
  summaryMarkdown, unknownTypes, validateCollection,
} from '../scripts/opendata/transform.mjs';
import { openDataCredit } from '@/lib/openDataSources';

type Props = Record<string, string | undefined>;

// A short line in Singapore, near the Southern Ridges.
const line = (dx = 0): number[][] => [[103.8 + dx, 1.28], [103.801 + dx, 1.28], [103.802 + dx, 1.281]];

const feature = (properties: Props, coordinates: unknown = line(), type = 'LineString') => ({
  type: 'Feature',
  properties,
  geometry: { type, coordinates },
});

const collection = (features: unknown[]) => ({ type: 'FeatureCollection', features });

describe('simplifyLine', () => {
  it('drops points that sit on the line between their neighbours', () => {
    const straight = [[103.8, 1.3], [103.8005, 1.3], [103.801, 1.3]];
    expect(simplifyLine(straight)).toEqual([[103.8, 1.3], [103.801, 1.3]]);
  });

  it('keeps a real corner', () => {
    const corner = [[103.8, 1.3], [103.801, 1.3], [103.801, 1.301]];
    expect(simplifyLine(corner)).toEqual(corner);
  });
});

describe('roundPoint', () => {
  it('drops the height and rounds to five places', () => {
    expect(roundPoint([103.812555287221997, 1.27861239569728, 0])).toEqual([103.81256, 1.27861]);
  });
});

describe('parkName', () => {
  it('title-cases NParks names and spells out abbreviations', () => {
    expect(parkName('ALEXANDRA  PC')).toBe('Alexandra Park Connector');
    expect(parkName('AIDA PK')).toBe('Aida Park');
    expect(parkName(undefined)).toBe('');
  });
});

describe('validateCollection', () => {
  const opts = { name: 'Test', minFeatures: 2, required: ['PARK'] };

  it('accepts a good download', () => {
    const fc = collection([feature({ PARK: 'A' }), feature({ PARK: 'B' })]);
    expect(() => validateCollection(fc, opts)).not.toThrow();
  });

  it('rejects something that is not GeoJSON', () => {
    expect(() => validateCollection({ data: [] }, opts)).toThrow(/not a GeoJSON/);
  });

  it('rejects a truncated download', () => {
    expect(() => validateCollection(collection([feature({ PARK: 'A' })]), opts)).toThrow(/only 1 features/);
  });

  it('rejects coordinates in another system, such as SVY21 metres', () => {
    const svy21 = [[28000, 30000], [28100, 30100]];
    const fc = collection([feature({ PARK: 'A' }, svy21), feature({ PARK: 'B' }, svy21)]);
    expect(() => validateCollection(fc, opts)).toThrow(/outside Singapore/);
  });

  it('accepts empty park names, which NParks uses for paths outside a park', () => {
    const fc = collection([feature({ PARK: 'A' }), feature({ PARK: null as unknown as string })]);
    expect(() => validateCollection(fc, opts)).not.toThrow();
  });

  it('rejects a download that lost a field', () => {
    const fc = collection([feature({ NAME: 'A' }), feature({ NAME: 'B' })]);
    expect(() => validateCollection(fc, opts)).toThrow(/field PARK is missing/);
  });
});

describe('buildTracks', () => {
  const tracks = collection([
    feature({ PARK: 'ALEXANDRA PC', TYPE: 'Cycle Track', PARK_TYPE: 'Park Connector' }, line()),
    feature({ PARK: 'ALEXANDRA PC', TYPE: 'Cycle Track', PARK_TYPE: 'Park Connector' }, [line(0.01)], 'MultiLineString'),
    feature({ PARK: 'ALEXANDRA PC', TYPE: 'Footpath', PARK_TYPE: 'Park Connector' }, line(0.02)),
    // Older downloads used lower-case field names.
    feature({ park: 'AIDA PK', type: 'Footpath', park_type: 'Park' }, line(0.03)),
    { type: 'Feature', properties: { PARK: 'NO GEOMETRY' }, geometry: null },
  ]);
  const loops = collection([feature({ PARK: 'Alexandra  PC', PCN_LOOP: 'SOUTHERN RIDGES LOOP' })]);

  const built = buildTracks(tracks, loops);

  it('groups segments by park and track type, keeping each type', () => {
    expect(built.features.map(f => [f.properties.park, f.properties.type])).toEqual([
      ['Aida Park', 'Footpath'],
      ['Alexandra Park Connector', 'Cycle Track'],
      ['Alexandra Park Connector', 'Footpath'],
    ]);
    expect(built.features[1].geometry.coordinates).toHaveLength(2);
  });

  it('adds the park connector loop each park belongs to', () => {
    expect(built.features[1].properties.pcn_loop).toBe('Southern Ridges Loop');
    expect(built.features[0].properties.pcn_loop).toBe('');
  });

  it('flags track types the map legend has no colour for', () => {
    const odd = buildTracks(collection([feature({ PARK: 'X', TYPE: 'Zipline' })]), null);
    expect(unknownTypes(odd)).toEqual(['Zipline']);
    expect(unknownTypes(built)).toEqual([]);
  });
});

describe('buildLoops', () => {
  it('names each loop and connector', () => {
    const built = buildLoops(collection([feature({ PARK: 'ADAM PC', PCN_LOOP: 'CENTRAL URBAN LOOP' })]));
    expect(built.features[0].properties).toEqual({ loop: 'Central Urban Loop', park: 'Adam Park Connector' });
  });
});

describe('diffCollections and summaryMarkdown', () => {
  const label = (p: Props) => p.park ?? '';
  const before = buildLoops(collection([
    feature({ PARK: 'A', PCN_LOOP: 'L' }), feature({ PARK: 'B', PCN_LOOP: 'L' }),
  ]));
  const after = buildLoops(collection([
    feature({ PARK: 'B', PCN_LOOP: 'L' }), feature({ PARK: 'B', PCN_LOOP: 'L' }, line(0.01)),
    feature({ PARK: 'C', PCN_LOOP: 'L' }),
  ]));

  it('lists parks added, removed and changed', () => {
    expect(diffCollections(before, after, label)).toEqual({
      linesBefore: 2, linesAfter: 3, added: ['C'], removed: ['A'], changed: ['B'],
    });
  });

  it('writes a pull request description', () => {
    const md = summaryMarkdown({
      sources: [{ name: 'Park Connector Loop', page: 'https://data.gov.sg/x', lastUpdatedAt: '2026-07-13', features: 3 }],
      diffs: { Loops: diffCollections(before, after, label), Same: diffCollections(after, after, label) },
      warnings: ['New track type "Zipline"'],
    });
    expect(md).toContain('| [Park Connector Loop](https://data.gov.sg/x) | 2026-07-13 | 3 |');
    expect(md).toContain('**Added (1):** C');
    expect(md).toContain('- No change.');
    expect(md).toContain('New track type "Zipline"');
  });
});

describe('openDataCredit', () => {
  it('names every dataset and the date it was read', () => {
    expect(openDataCredit({
      accessedOn: '2027-03-01',
      datasets: {
        tracks: { name: 'NParks Tracks', lastUpdatedAt: null },
        loops: { name: 'Park Connector Loop', lastUpdatedAt: null },
      },
    })).toBe('NParks Tracks and Park Connector Loop accessed on 1 March 2027');
  });
});
