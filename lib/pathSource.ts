import { readFile } from 'node:fs/promises';
import path from 'node:path';
import type { Position } from '@/lib/geo';
import { buildTiles, stitchByType, stitchLines, type PathCollection } from '@/lib/pathNetwork';
import { linesOf, type TrackCollection } from '@/lib/trailTracks';
import { buildGraph, routeNetwork, type Graph } from '@/lib/routeGraph';
import { buildRoutes, type RouteCollection } from '@/lib/buildRoutes';
import { mapRoutes } from '@/lib/routes';

// Server only: reads the NParks Tracks file (and, for routes, the park
// connector and cycling path files) once per build worker. The
// routes that use it are static, so this runs at build time, not per visit.
const SOURCE = path.join(process.cwd(), 'public', 'data', 'merged-NParks-tracks.geojson');
const LOOPS = path.join(process.cwd(), 'public', 'data', 'park-connector-loops.geojson');
const CYCLING = path.join(process.cwd(), 'public', 'data', 'cycling-paths.geojson');
const OSM = path.join(process.cwd(), 'public', 'data', 'osm-park-paths.geojson');

let tracks: Promise<TrackCollection> | null = null;
let stitched: Promise<Map<string, Position[][]>> | null = null;
let tiles: Promise<Map<string, PathCollection>> | null = null;
let graph: Promise<Graph> | null = null;
let connectorGraph: Promise<Graph> | null = null;
let osmGraph: Promise<Graph> | null = null;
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

const readLines = (file: string) => readFile(file, 'utf8').then(text => JSON.parse(text));

export function loadRouteGraph(): Promise<Graph> {
  graph ??= loadTracks().then(collection => buildGraph(collection));
  return graph;
}

/** The network for routes marked `network: 'connectors'` (lib/routes.ts). */
export function loadConnectorGraph(): Promise<Graph> {
  connectorGraph ??= Promise.all([loadTracks(), readLines(LOOPS), readLines(CYCLING)])
    .then(([tracks, loops, cycling]) => buildGraph(routeNetwork(tracks, loops, cycling)));
  return connectorGraph;
}

/** The network for routes marked `network: 'osm'`: the connector network plus OpenStreetMap's park paths. */
export function loadOsmGraph(): Promise<Graph> {
  osmGraph ??= Promise.all([loadTracks(), readLines(LOOPS), readLines(CYCLING), readLines(OSM)])
    .then(([tracks, loops, cycling, osm]) => buildGraph(routeNetwork(tracks, loops, cycling, osm)));
  return osmGraph;
}

export function loadRoutes(): Promise<RouteCollection> {
  routes ??= Promise.all([loadRouteGraph(), loadConnectorGraph(), loadOsmGraph()])
    .then(([parks, connectors, osm]) => buildRoutes(parks, mapRoutes(), connectors, osm));
  return routes;
}

/** The park connector loops' lines, joined up. */
export async function loadLoops(): Promise<Position[][]> {
  const loops: TrackCollection = await readLines(LOOPS);
  return stitchLines(loops.features.flatMap(f => linesOf(f.geometry)));
}
