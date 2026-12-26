import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { loadWalkableTrailLines } from '@/lib/attractionSource';
import {
  facilitiesFrom, placesAlong, treesFrom, type Facility, type HeritageTree, type PlacesAlong, type PointCollection,
} from '@/lib/placesAlong';

// Server only: reads NParks' facilities and heritage trees (built by
// scripts/opendata.mjs) once per server process. next.config.ts ships both
// files with the trail page's function. A missing file means no counts.
const dir = path.join(process.cwd(), 'public', 'data');

const read = <T>(file: string, from: (c: PointCollection | null) => T[]): Promise<T[]> =>
  readFile(path.join(dir, file), 'utf8')
    .then(text => from(JSON.parse(text) as PointCollection))
    .catch(() => []);

let facilities: Promise<Facility[]> | null = null;
let trees: Promise<HeritageTree[]> | null = null;

/** Toilets, water, shelters, playgrounds and heritage trees along one trail's walkable NParks lines. */
export async function placesAlongTrail(trailName: string): Promise<PlacesAlong | null> {
  facilities ??= read('park-facilities.geojson', facilitiesFrom);
  trees ??= read('heritage-trees.geojson', treesFrom);
  const [f, t, byTrail] = await Promise.all([facilities, trees, loadWalkableTrailLines()]);
  if (!f.length && !t.length) return null;
  return placesAlong(f, t, byTrail.get(trailName) ?? []);
}
