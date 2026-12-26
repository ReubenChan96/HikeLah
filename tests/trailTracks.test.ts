import { describe, expect, it } from 'vitest';
import { linesOf, linkTrailTracks, trailBounds, trailsForPark, type TrackCollection } from '@/lib/trailTracks';

const table = {
  'Southern Ridges': ['Mount Faber Park', 'Kent Ridge Park'],
  'Kent Ridge Park': ['Kent Ridge Park'],
};

const collection: TrackCollection = {
  type: 'FeatureCollection',
  features: [
    {
      type: 'Feature',
      properties: { park: 'Kent Ridge Park', type: 'Footpath' },
      geometry: {
        type: 'MultiLineString',
        coordinates: [
          [
            [103.79, 1.28],
            [103.791, 1.281],
            [103.792, 1.28],
          ],
        ],
      },
    },
    {
      type: 'Feature',
      properties: { park: 'Mount Faber Park', type: 'Staircase' },
      geometry: {
        type: 'LineString',
        coordinates: [
          [103.82, 1.27],
          [103.821, 1.271],
        ],
      },
    },
    {
      type: 'Feature',
      properties: { park: 'Somewhere Else', type: 'Footpath' },
      geometry: { type: 'LineString', coordinates: [[103.9, 1.3], [103.91, 1.31]] },
    },
    { type: 'Feature', properties: { park: 'Kent Ridge Park' }, geometry: { type: 'Point', coordinates: [103.79, 1.28] } },
  ],
};

describe('trailsForPark', () => {
  it('finds every trail a park belongs to', () => {
    expect(trailsForPark('Kent Ridge Park', table)).toEqual(['Southern Ridges', 'Kent Ridge Park']);
    expect(trailsForPark('Nowhere', table)).toEqual([]);
  });
});

describe('linesOf', () => {
  it('reads line strings and skips other geometry', () => {
    expect(linesOf({ type: 'LineString', coordinates: [[1, 2], [3, 4]] })).toHaveLength(1);
    expect(linesOf({ type: 'Point', coordinates: [1, 2] })).toEqual([]);
    expect(linesOf(null)).toEqual([]);
  });
});

describe('linkTrailTracks', () => {
  const linked = linkTrailTracks(collection, table);

  it('keeps only lines that belong to a trail, tagged with the trails', () => {
    expect(linked.features).toHaveLength(2);
    expect(linked.features[0].properties).toEqual({ trails: ['Southern Ridges', 'Kent Ridge Park'], type: 'Footpath' });
    expect(linked.features[1].properties.trails).toEqual(['Southern Ridges']);
  });

  it('turns every line into a MultiLineString', () => {
    expect(linked.features.every(f => f.geometry.type === 'MultiLineString')).toBe(true);
  });

  it('works out each trail’s bounds', () => {
    const bounds = trailBounds(linked);
    expect(bounds['Kent Ridge Park']).toEqual({ south: 1.28, west: 103.79, north: 1.281, east: 103.792 });
    expect(bounds['Southern Ridges']).toEqual({ south: 1.27, west: 103.79, north: 1.281, east: 103.821 });
  });
});
