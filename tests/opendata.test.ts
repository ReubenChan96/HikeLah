import { describe, expect, it } from 'vitest';
import {
  buildAttractions, buildCycling, buildLoops, buildTracks, descriptionFields, diffCollections, diffPoints, fixMojibake,
  httpsUrl, parkName, plainText, pointOf, roundPoint, shorten, simplifyLine, summaryMarkdown, unknownTypes,
  validateCollection,
} from '../scripts/opendata/transform.mjs';
import { cleanName, DROP, RENAME } from '../scripts/opendata/attractionFixes.mjs';
import { datasetUpdatedMonth, openDataCredit } from '@/lib/openDataSources';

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

describe('buildCycling', () => {
  it('keeps the lines, grouped by town and the agency that looks after them', () => {
    const built = buildCycling(collection([
      feature({ CYL_PATH: 'Bukit Merah', AGENCY_MAINT: 'Land Transport Authority' }),
      feature({ CYL_PATH: 'Bukit Merah', AGENCY_MAINT: 'Land Transport Authority' }, line(0.01)),
    ]));
    expect(built.features).toHaveLength(1);
    expect(built.features[0].properties).toEqual({ town: 'Bukit Merah', agency: 'Land Transport Authority' });
    expect(built.features[0].geometry.coordinates).toHaveLength(2);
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

  it('leaves out datasets that are not map lines', () => {
    expect(openDataCredit({
      accessedOn: '2027-03-01',
      datasets: {
        tracks: { name: 'NParks Tracks', lastUpdatedAt: null },
        attractions: { name: 'Tourist Attractions', lastUpdatedAt: null },
      },
    })).toBe('NParks Tracks accessed on 1 March 2027');
  });
});

describe('datasetUpdatedMonth', () => {
  it('gives the month in Singapore time, or null', () => {
    const data = {
      accessedOn: '2026-12-26',
      datasets: {
        attractions: { name: 'Tourist Attractions', lastUpdatedAt: '2018-06-19T17:53:06+08:00' },
        loops: { name: 'Park Connector Loop', lastUpdatedAt: null },
      },
    };
    expect(datasetUpdatedMonth('attractions', data)).toBe('June 2018');
    expect(datasetUpdatedMonth('loops', data)).toBeNull();
    expect(datasetUpdatedMonth('missing', data)).toBeNull();
  });
});

// STB's Tourist Attractions: points with web-page fields.
const attraction = (properties: Props, coordinates: unknown = [103.8, 1.28]) =>
  feature(properties, coordinates, 'Point');

describe('validateCollection for points', () => {
  const opts = { name: 'Attractions', minFeatures: 2, required: ['PAGETITLE'], points: true };

  it('accepts points in Singapore', () => {
    const fc = collection([attraction({ PAGETITLE: 'A' }), attraction({ PAGETITLE: 'B' })]);
    expect(() => validateCollection(fc, opts)).not.toThrow();
  });

  it('accepts LATITUDE and LONGTITUDE fields when the geometry is missing', () => {
    const fc = collection([
      attraction({ PAGETITLE: 'A' }),
      { type: 'Feature', properties: { PAGETITLE: 'B', LATITUDE: '1.28', LONGTITUDE: '103.8' }, geometry: null },
    ]);
    expect(() => validateCollection(fc, opts)).not.toThrow();
  });

  it('rejects points in another coordinate system', () => {
    const fc = collection([attraction({ PAGETITLE: 'A' }, [28000, 30000]), attraction({ PAGETITLE: 'B' }, [28100, 30100])]);
    expect(() => validateCollection(fc, opts)).toThrow(/outside Singapore/);
  });

  it('rejects lines where points are expected', () => {
    const fc = collection([feature({ PAGETITLE: 'A' }), feature({ PAGETITLE: 'B' })]);
    expect(() => validateCollection(fc, opts)).toThrow(/not points/);
  });

  it('finds a field inside a KML Description table', () => {
    const fc = collection([
      attraction({ Description: '<table><tr><th>PAGETITLE</th><td>A</td></tr></table>' }),
      attraction({ PAGETITLE: 'B' }),
    ]);
    expect(() => validateCollection(fc, opts)).not.toThrow();
  });
});

describe('attraction text helpers', () => {
  it('repairs UTF-8 that was read as Windows-1252, and leaves good text alone', () => {
    expect(fixMojibake('Singaporeâ€™s Waterparkâ„¢, 10am â€“ 6pm, SandsÂ®')).toBe('Singapore’s Waterpark™, 10am – 6pm, Sands®');
    expect(fixMojibake('Café – open')).toBe('Café – open');
  });

  it('turns HTML into plain text', () => {
    expect(plainText('<p>Daily,&nbsp;9am &amp; <b>late</b></p><p>Closed Mon</p>')).toBe('Daily, 9am & late Closed Mon');
    expect(plainText(null)).toBe('');
  });

  it('shortens at a word boundary', () => {
    expect(shorten('alpha beta gamma delta epsilon', 20)).toBe('alpha beta gamma…');
    expect(shorten('short', 12)).toBe('short');
  });

  it('keeps only https links, adding the scheme STB left off', () => {
    expect(httpsUrl('www.nparks.gov.sg/gardens')).toBe('https://www.nparks.gov.sg/gardens');
    expect(httpsUrl('http://acm.org.sg/')).toBe('https://acm.org.sg/');
    expect(httpsUrl('/see-do/attractions')).toBeNull();
    expect(httpsUrl('')).toBeNull();
  });

  it('reads a point from geometry or from STB fields', () => {
    expect(pointOf(attraction({}, [103.8, 1.28, 0]))).toEqual([103.8, 1.28]);
    expect(pointOf({ properties: { LATITUDE: '1.3', LONGTITUDE: '103.9' }, geometry: null })).toEqual([103.9, 1.3]);
    expect(pointOf({ properties: {}, geometry: null })).toBeNull();
  });

  it('reads a KML Description table', () => {
    expect(descriptionFields({ Description: '<th>NAME</th> <td>Chek Jawa</td>' })).toEqual({ NAME: 'Chek Jawa' });
    expect(descriptionFields({})).toEqual({});
  });
});

describe('cleanName', () => {
  it('turns STB page titles into place names', () => {
    expect(cleanName('Singapore Zoo: Attractions & Things to Do')).toBe('Singapore Zoo');
    expect(cleanName('Gillman Barracks – YourSingapore')).toBe('Gillman Barracks');
    expect(cleanName('The Cenotaph - a Singapore War Memorial Landmark')).toBe('The Cenotaph');
    expect(cleanName('Orchard Road, Singapore: Asia’s Most Famous Shopping Street')).toBe('Orchard Road');
    expect(cleanName('Armenian Church in Singapore')).toBe('Armenian Church');
    expect(cleanName('Adventure Cove Waterpark™ Singapore')).toBe('Adventure Cove Waterpark');
  });

  it('keeps official names that include Singapore', () => {
    expect(cleanName('National Gallery Singapore')).toBe('National Gallery Singapore');
    expect(cleanName('National Museum of Singapore')).toBe('National Museum of Singapore');
    expect(cleanName('Singapore Flyer')).toBe('Singapore Flyer');
  });

  it('has fixes written as cleaned names, so each one can match', () => {
    for (const name of [...Object.keys(DROP), ...Object.keys(RENAME)]) expect(cleanName(name)).toBe(name);
  });
});

describe('buildAttractions', () => {
  const raw = collection([
    attraction({
      PAGETITLE: 'HortPark', META_DESCRIPTION: 'Gardens near the Southern Ridges.', ADDRESS: '33 Hyderabad Road',
      POSTALCODE: '119578', OPENING_HOURS: 'Daily, 6am â€“ 10pm', URL_PATH: 'www.nparks.gov.sg/hortpark',
    }, [103.79972, 1.279, 0]),
    attraction({ PAGETITLE: 'Jurong Bird Park, Singapore: Attractions & Things to Do' }, [103.706, 1.318]),
    attraction({ PAGETITLE: 'River Safari Singapore', OVERVIEW: '<p>Rivers of the world.</p>' }, [103.788, 1.403]),
    attraction({ PAGETITLE: 'Marina Bay Sands, Singapore' }, [103.85899, 1.284]),
    attraction({ PAGETITLE: 'Marina Bay SandsÂ®' }, [103.86081, 1.283]),
    attraction({ PAGETITLE: 'Nowhere' }, [28000, 30000]),
    attraction({ PAGETITLE: '' }),
  ]);
  const built = buildAttractions(raw);
  const names = built.features.map(f => f.properties.name);

  it('keeps open places with clean names, sorted', () => {
    expect(names).toEqual(['HortPark', 'Marina Bay Sands', 'River Wonders']);
  });

  it('keeps the fields the trail page needs', () => {
    expect(built.features[0]).toEqual({
      type: 'Feature',
      properties: {
        name: 'HortPark',
        summary: 'Gardens near the Southern Ridges.',
        address: '33 Hyderabad Road, Singapore 119578',
        hours: 'Daily, 6am – 10pm',
        url: 'https://www.nparks.gov.sg/hortpark',
      },
      geometry: { type: 'Point', coordinates: [103.79972, 1.279] },
    });
    expect(built.features[2].properties.summary).toBe('Rivers of the world.');
  });

  it('lists places added, removed and changed for the pull request', () => {
    const before = buildAttractions(collection([attraction({ PAGETITLE: 'HortPark' }), attraction({ PAGETITLE: 'Chek Jawa' })]));
    const d = diffPoints(before, built);
    expect(d).toMatchObject({ linesBefore: 2, linesAfter: 3, added: ['Marina Bay Sands', 'River Wonders'], removed: ['Chek Jawa'], changed: ['HortPark'] });
    expect(summaryMarkdown({ sources: [], diffs: { Attractions: d }, warnings: [] })).toContain('Places: 2 before, 3 after.');
  });
});
