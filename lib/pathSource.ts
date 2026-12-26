import { readFile } from 'node:fs/promises';
import path from 'node:path';
import type { Position } from '@/lib/geo';
import { buildTiles, stitchByType, stitchLines, type PathCollection } from '@/lib/pathNetwork';
import { linesOf, type TrackCollection } from '@/lib/trailTracks';
import { buildGraph, type Graph } from '@/lib/routeGraph';
import { buildRoutes, type RouteCollection } from '@/lib/buildRoutes';
import { mapRoutes } from '@/lib/routes';

// Server only: reads the NParks Tracks file once per build worker. The
// routes that use it are static, so this runs at build time, not per visit.
const SOURCE = path.join(process.cwd(), 'public', 'data', 'merged-NParks-tracks.geojson');
const LOOPS = path.join(process.cwd(), 'public', 'data', 'park-connector-loops.geojson');

let tracks: Promise<TrackCollection> | null = null;
let stitched: Promise<Map<string, Position[][]>> | null = null;
let tiles: Promise<Map<string, PathCollection>> | null = null;
let graph: Promise<Graph> | null = null;
let routes: Promise<RouteCollection> | null = null;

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

export function loadRouteGraph(): Promise<Graph> {
  graph ??= loadTracks().then(collection => buildGraph(collection));
  return graph;
}

export function loadRoutes(): Promise<RouteCollection> {
  routes ??= loadRouteGraph().then(g => buildRoutes(g, mapRoutes()));
  return routes;
}

/** The park connector loops' lines, joined up. */
export async function loadLoops(): Promise<Position[][]> {
  const loops = JSON.parse(await readFile(LOOPS, 'utf8')) as TrackCollection;
  return stitchLines(loops.features.flatMap(f => linesOf(f.geometry)));
}
