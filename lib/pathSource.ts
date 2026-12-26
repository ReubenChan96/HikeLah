import { readFile } from 'node:fs/promises';
import path from 'node:path';
import type { Position } from '@/lib/geo';
import { buildTiles, stitchByType, type PathCollection } from '@/lib/pathNetwork';
import type { TrackCollection } from '@/lib/trailTracks';

// Server only: reads the NParks Tracks file once per build worker. The
// routes that use it are static, so this runs at build time, not per visit.
const SOURCE = path.join(process.cwd(), 'public', 'data', 'merged-NParks-tracks.geojson');

let tracks: Promise<TrackCollection> | null = null;
let stitched: Promise<Map<string, Position[][]>> | null = null;
let tiles: Promise<Map<string, PathCollection>> | null = null;

export function loadTracks(): Promise<TrackCollection> {
  tracks ??= readFile(SOURCE, 'utf8').then(text => JSON.parse(text) as TrackCollection);
  return tracks;
}

export function loadStitchedPaths(): Promise<Map<string, Position[][]>> {
  stitched ??= loadTracks().then(stitchByType);
  return stitched;
}

export function loadPathTiles(): Promise<Map<string, PathCollection>> {
  tiles ??= loadStitchedPaths().then(paths => buildTiles(paths));
  return tiles;
}
