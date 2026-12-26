import { boundsOf, dropRepeats, roundPosition, simplifyLine, type Bounds, type Position } from '@/lib/geo';
import { displayType } from '@/lib/trailLines';

// Links our trails to lines in the NParks Tracks dataset
// (public/data/merged-NParks-tracks.geojson). The dataset names each line by
// park, not by trail, so this table lists, for each trail name in the
// database, the dataset's `park` values that make up that trail.
// Trails missing here (island-wide routes, or parks the dataset doesn't
// cover) still show on the map as a pin.
export const TRAIL_TRACK_PARKS: Record<string, string[]> = {
  'Punggol Promenade Nature Walk': ['Punggol Promenade Nature Walk'],
  'Rail Corridor': [
    'Rail Corridor',
    'Rail Corridor (Alexandra To Spooner)',
    'Rail Corridor (Hillview Rd To Cck Rd)',
    "Sla - Rail Corridor (C'Wealth Dr To Alexandra Rd)",
  ],
  'Bukit Batok Nature Park Walking Trail': ['Bukit Batok Nature Park'],
  'TreeTop Walk (From Windsor Nature Park)': ['Windsor Nature Park'],
  'Marang Trail and Faber Walk, Mt Faber Park': ['Mount Faber Park'],
  'Southern Ridges': ['Mount Faber Park', 'Telok Blangah Hill Park', 'Hortpark', 'Kent Ridge Park', 'Alexandra Garden Trail'],
  'Mount Faber to Labrador': ['Mount Faber Park', 'Telok Blangah Hill Park', 'Alexandra Garden Trail', 'Labrador'],
  'Henderson Waves and Telok Blangah Hill': ['Mount Faber Park', 'Telok Blangah Hill Park'],
  'Bukit Timah Nature Reserve': ['Bukit Timah', 'Hindhede'],
  'MacRitchie Reservoir Trail': ['Macritchie', 'Macritchie Reservoir Park'],
  'Labrador Nature Park': ['Labrador'],
  'Chestnut Nature Park': ['Chestnut'],
  'East Coast Park': [
    'East Coast Park (Tanjong Rhu To Area C)',
    ...['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H'].map(area => `East Coast Park Area ${area}`),
  ],
  'Bedok Reservoir Park': ['Bedok Reservoir Park'],
  'Kent Ridge Park': ['Kent Ridge Park'],
  'Changi Beach Park': ['Changi Beach Park'],
  'Bukit Gombak Park': ['Bukit Gombak Park'],
  'Bishan-Ang Mo Kio Park': ['Bishan-Ang Mo Kio Park (Pond Gardens)', 'Bishan-Ang Mo Kio Park (River Plains)'],
};

// About 3 metres. Cuts the linked lines to a fraction of their size with no
// visible change at park zoom levels.
export const SIMPLIFY_TOLERANCE = 0.00003;

interface TrackGeometry {
  type: string;
  coordinates: unknown;
}

export interface TrackFeature {
  type: 'Feature';
  properties: Record<string, unknown> | null;
  geometry: TrackGeometry | null;
}

export interface TrackCollection {
  type: 'FeatureCollection';
  features: TrackFeature[];
}

export interface TrailTrackFeature {
  type: 'Feature';
  properties: { trails: string[]; type: string };
  geometry: { type: 'MultiLineString'; coordinates: Position[][] };
}

export interface TrailTrackCollection {
  type: 'FeatureCollection';
  features: TrailTrackFeature[];
}

// Line strings of a LineString or MultiLineString; other geometry is skipped.
export function linesOf(geometry: TrackGeometry | null): Position[][] {
  if (!geometry) return [];
  if (geometry.type === 'LineString') return [geometry.coordinates as Position[]];
  if (geometry.type === 'MultiLineString') return geometry.coordinates as Position[][];
  return [];
}

/** Which of our trails a dataset line belongs to, by its `park` name. */
export function trailsForPark(park: string, table = TRAIL_TRACK_PARKS): string[] {
  return Object.entries(table)
    .filter(([, parks]) => parks.includes(park))
    .map(([trail]) => trail);
}

/**
 * Keeps only the dataset lines that belong to one of our trails, tags each
 * with the trail names, and simplifies and rounds the coordinates.
 */
export function linkTrailTracks(
  collection: TrackCollection,
  table = TRAIL_TRACK_PARKS,
  tolerance = SIMPLIFY_TOLERANCE,
): TrailTrackCollection {
  const features: TrailTrackFeature[] = [];
  for (const feature of collection.features) {
    const park = feature.properties?.park;
    if (typeof park !== 'string') continue;
    const trails = trailsForPark(park, table);
    if (trails.length === 0) continue;
    const lines = linesOf(feature.geometry)
      .map(line => dropRepeats(simplifyLine(line, tolerance).map(p => roundPosition(p))))
      .filter(line => line.length >= 2);
    if (lines.length === 0) continue;
    features.push({
      type: 'Feature',
      properties: { trails, type: displayType(feature.properties) },
      geometry: { type: 'MultiLineString', coordinates: lines },
    });
  }
  return { type: 'FeatureCollection', features };
}

/** Bounding box of each trail's lines, keyed by trail name. */
export function trailBounds(collection: TrailTrackCollection): Record<string, Bounds> {
  const pointsByTrail = new Map<string, Position[]>();
  for (const feature of collection.features) {
    const points = feature.geometry.coordinates.flat();
    for (const trail of feature.properties.trails) {
      const list = pointsByTrail.get(trail) ?? [];
      list.push(...points);
      pointsByTrail.set(trail, list);
    }
  }
  const result: Record<string, Bounds> = {};
  for (const [trail, points] of pointsByTrail) {
    const bounds = boundsOf(points);
    if (bounds) result[trail] = bounds;
  }
  return result;
}
