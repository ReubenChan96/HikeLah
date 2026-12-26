import { dropRepeats, lineLength, roundPosition, simplifyLine, type Bounds, type Position } from '@/lib/geo';
import { linesOf, type TrackCollection } from '@/lib/trailTracks';
import { displayType } from '@/lib/trailLines';

// Serves the whole NParks Tracks network (every path and park connector) to
// phones in two light forms instead of one 1.5 MB file of 23,000 scraps:
//   - an overview for the island view: joined, simplified, short scraps dropped
//   - detail tiles, about 4 km square, fetched only for what's on screen
// Both are built on the server at build time (app/api/paths/...).

export interface PathCollection {
  type: 'FeatureCollection';
  features: {
    type: 'Feature';
    properties: { type: string };
    geometry: { type: 'MultiLineString'; coordinates: Position[][] };
  }[];
}

const keyOf = ([lng, lat]: Position) => `${lng.toFixed(5)},${lat.toFixed(5)}`;

/**
 * Joins lines that meet end to end into longer lines. The dataset splits
 * paths into many two-point pieces, and each piece costs the map a separate
 * shape to draw.
 */
export function stitchLines(lines: Position[][]): Position[][] {
  const usable = lines.filter(line => line.length >= 2);
  const remaining = new Set(usable.map((_, i) => i));
  const byEnd = new Map<string, number[]>();
  const index = (key: string, i: number) => {
    const list = byEnd.get(key);
    if (list) list.push(i);
    else byEnd.set(key, [i]);
  };
  usable.forEach((line, i) => {
    index(keyOf(line[0]), i);
    index(keyOf(line[line.length - 1]), i);
  });
  const next = (key: string) => (byEnd.get(key) ?? []).find(i => remaining.has(i)) ?? -1;

  const result: Position[][] = [];
  for (const start of usable.keys()) {
    if (!remaining.has(start)) continue;
    remaining.delete(start);
    let chain = [...usable[start]];
    for (let j = next(keyOf(chain[chain.length - 1])); j !== -1; j = next(keyOf(chain[chain.length - 1]))) {
      remaining.delete(j);
      const piece = keyOf(usable[j][0]) === keyOf(chain[chain.length - 1]) ? usable[j] : [...usable[j]].reverse();
      chain.push(...piece.slice(1));
    }
    for (let j = next(keyOf(chain[0])); j !== -1; j = next(keyOf(chain[0]))) {
      remaining.delete(j);
      const piece = keyOf(usable[j][usable[j].length - 1]) === keyOf(chain[0]) ? usable[j] : [...usable[j]].reverse();
      chain = [...piece.slice(0, -1), ...chain];
    }
    result.push(chain);
  }
  return result;
}

/** Every line in the dataset, joined up, grouped by track type (bike-only lines apart). */
export function stitchByType(collection: TrackCollection): Map<string, Position[][]> {
  const grouped = new Map<string, Position[][]>();
  for (const feature of collection.features) {
    const type = displayType(feature.properties);
    const list = grouped.get(type) ?? [];
    list.push(...linesOf(feature.geometry));
    grouped.set(type, list);
  }
  const stitched = new Map<string, Position[][]>();
  for (const [type, lines] of grouped) stitched.set(type, stitchLines(lines));
  return stitched;
}

export interface LevelOptions {
  /** Ramer-Douglas-Peucker tolerance in degrees. */
  tolerance: number;
  decimals: number;
  /** Lines shorter than this (degrees) are dropped. */
  minLength: number;
}

// About 20 m of simplification and no scraps under 30 m: the island view
// keeps its shape at a fraction of the size.
export const OVERVIEW: LevelOptions = { tolerance: 0.0002, decimals: 4, minLength: 0.0003 };
// About 3 m: what you see zoomed into a park.
export const DETAIL: LevelOptions = { tolerance: 0.00003, decimals: 5, minLength: 0 };

function prepare(lines: Position[][], options: LevelOptions): Position[][] {
  return lines
    .filter(line => lineLength(line) >= options.minLength)
    .map(line => dropRepeats(simplifyLine(line, options.tolerance).map(p => roundPosition(p, options.decimals))))
    // A line whose points all rounded to the same spot draws nothing.
    .filter(line => line.length >= 2);
}

function toCollection(byType: Map<string, Position[][]>): PathCollection {
  const features: PathCollection['features'] = [];
  for (const [type, lines] of byType) {
    if (lines.length) {
      features.push({ type: 'Feature', properties: { type }, geometry: { type: 'MultiLineString', coordinates: lines } });
    }
  }
  return { type: 'FeatureCollection', features };
}

export function buildOverview(stitched: Map<string, Position[][]>, options = OVERVIEW): PathCollection {
  const byType = new Map<string, Position[][]>();
  for (const [type, lines] of stitched) byType.set(type, prepare(lines, options));
  return toCollection(byType);
}

// Tiles: a grid of 0.04 degree squares (about 4.4 km) from the south-west
// corner of Singapore. A line belongs to the tile its first point is in, so
// lines can reach a little past their tile; the map loads a margin around
// the screen to cover that.
export const TILE_SIZE = 0.04;
const ORIGIN = { lng: 103.55, lat: 1.15 };

export interface Tile {
  x: number;
  y: number;
}

export function tileId({ x, y }: Tile): string {
  return `${x}_${y}`;
}

export function tileOf([lng, lat]: Position): Tile {
  return { x: Math.floor((lng - ORIGIN.lng) / TILE_SIZE), y: Math.floor((lat - ORIGIN.lat) / TILE_SIZE) };
}

/** Tile ids covering `bounds`, plus one tile of margin on each side. */
export function tilesInBounds(bounds: Bounds, margin = 1): string[] {
  const sw = tileOf([bounds.west, bounds.south]);
  const ne = tileOf([bounds.east, bounds.north]);
  const ids: string[] = [];
  for (let x = sw.x - margin; x <= ne.x + margin; x++) {
    for (let y = sw.y - margin; y <= ne.y + margin; y++) ids.push(tileId({ x, y }));
  }
  return ids;
}

export function buildTiles(stitched: Map<string, Position[][]>, options = DETAIL): Map<string, PathCollection> {
  const perTile = new Map<string, Map<string, Position[][]>>();
  for (const [type, lines] of stitched) {
    for (const line of prepare(lines, options)) {
      const id = tileId(tileOf(line[0]));
      let byType = perTile.get(id);
      if (!byType) perTile.set(id, (byType = new Map()));
      const list = byType.get(type);
      if (list) list.push(line);
      else byType.set(type, [line]);
    }
  }
  const result = new Map<string, PathCollection>();
  for (const [id, byType] of perTile) result.set(id, toCollection(byType));
  return result;
}
