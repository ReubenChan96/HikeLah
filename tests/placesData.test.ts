import { describe, expect, it } from 'vitest';
import {
  buildFacilities, buildTrees, diffFacilities, facilityClassesMarkdown, facilityKind, treeDescription,
} from '../scripts/opendata/transform.mjs';

const point = (lng: number, lat: number) => ({ type: 'Point', coordinates: [lng, lat] });

describe('buildFacilities (NParks Park Facilities)', () => {
  const raw = {
    type: 'FeatureCollection',
    features: [
      { type: 'Feature', properties: { CLASS: 'TOILET', NAME: null }, geometry: point(103.8001234, 1.3501234) },
      { type: 'Feature', properties: { CLASS: 'PLAYGROUND', NAME: 'Swing' }, geometry: point(103.81, 1.35) },
      { type: 'Feature', properties: { CLASS: 'CARPARK', NAME: null }, geometry: point(103.82, 1.35) },
      { type: 'Feature', properties: { CLASS: 'SHELTER', NAME: null }, geometry: point(0, 0) }, // outside Singapore
      { type: 'Feature', properties: { CLASS: 'DRINKING FOUNTAIN' }, geometry: point(103.83, 1.35) },
    ],
  };
  const { collection, classes } = buildFacilities(raw);

  it('keeps toilets, water, shelters and playgrounds, rounded and sorted by kind', () => {
    expect(collection.features.map(f => f.properties)).toEqual([
      { kind: 'playground' },
      { kind: 'toilet' },
      { kind: 'water' },
    ]);
    expect(collection.features[1].geometry.coordinates).toEqual([103.80012, 1.35012]);
  });

  it('counts every class for the pull request, kept or not', () => {
    expect(classes).toEqual({ TOILET: 1, PLAYGROUND: 1, CARPARK: 1, SHELTER: 1, 'DRINKING FOUNTAIN': 1 });
    expect(facilityClassesMarkdown(classes)).toContain('| CARPARK | 1 | - |');
  });

  it('matches classes on words, not decorative fountains', () => {
    expect(facilityKind('Toilet (accessible)')).toBe('toilet');
    expect(facilityKind('WATER POINT')).toBe('water');
    expect(facilityKind('FOUNTAIN')).toBeNull();
    expect(facilityKind(null)).toBeNull();
  });

  it('reports changed counts by kind', () => {
    expect(diffFacilities(null, collection).changed).toEqual(['playground: 0 -> 1', 'toilet: 0 -> 1', 'water: 0 -> 1']);
  });
});

describe('buildTrees (NParks Heritage Trees)', () => {
  const raw = {
    type: 'FeatureCollection',
    features: [
      {
        type: 'Feature',
        properties: {
          NAME: 'Sonneratia alba J. Smith',
          DESCRIPTION: 'Common name: Mangrove Apple; found in Pulau Ubin, near Chek Jawa',
          HT: 'HT 2007-163',
          HYPERLINK: 'https://heritagetrees.nparks.gov.sg/ht-2007-163/',
        },
        geometry: point(103.99, 1.41),
      },
      {
        type: 'Feature',
        properties: { NAME: 'Ficus kerkhovenii', DESCRIPTION: '', HT: 'HT 2001-001', HYPERLINK: 'https://example.com/tree' },
        geometry: point(103.8, 1.31),
      },
    ],
  };

  it('names each tree by its common name, keeps only NParks links, sorted by HT number', () => {
    expect(buildTrees(raw).features.map(f => f.properties)).toEqual([
      { name: 'Ficus kerkhovenii', species: 'Ficus kerkhovenii', where: '', ht: 'HT 2001-001', url: null },
      {
        name: 'Mangrove Apple', species: 'Sonneratia alba J. Smith', where: 'Pulau Ubin, near Chek Jawa',
        ht: 'HT 2007-163', url: 'https://heritagetrees.nparks.gov.sg/ht-2007-163/',
      },
    ]);
  });

  it('reads the common name and place from the description', () => {
    expect(treeDescription('Common name: Tembusu; located at Singapore Botanic Gardens')).toEqual({
      common: 'Tembusu', where: 'Singapore Botanic Gardens',
    });
    expect(treeDescription('Common name: Kapok Tree. Found in Braddell Road, at Toa Payoh North Flyover Traffic Island')).toEqual({
      common: 'Kapok Tree', where: 'Braddell Road, at Toa Payoh North Flyover Traffic Island',
    });
    expect(treeDescription('Common name: Common Pulai. Found in')).toEqual({ common: 'Common Pulai', where: '' });
    expect(treeDescription(null)).toEqual({ common: '', where: '' });
  });
});

describe('the dataset list', () => {
  it('has one entry per output file, each with a unique id, and none missing its point flag', async () => {
    const { DATASETS, OUTPUTS } = await import('../scripts/opendata/datasets.mjs');
    const keys = DATASETS.map((d: { key: string }) => d.key);
    expect(keys).toEqual(Object.keys(OUTPUTS).filter(k => k !== 'sources'));
    expect(new Set(DATASETS.map((d: { id: string }) => d.id)).size).toBe(DATASETS.length);
    const points = DATASETS.filter((d: { points?: boolean }) => d.points).map((d: { key: string }) => d.key);
    expect(points).toEqual(['attractions', 'exits', 'facilities', 'trees']);
  });
});
