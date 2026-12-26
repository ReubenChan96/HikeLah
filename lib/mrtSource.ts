import { readFile } from 'node:fs/promises';
import path from 'node:path';
import type { LatLng } from '@/lib/geo';
import { loadWalkableTrailLines } from '@/lib/attractionSource';
import { exitsFrom, mrtAccess, type ExitCollection, type MrtAccess, type MrtExit } from '@/lib/mrtAccess';
import { entrancesFrom, type PointCollection } from '@/lib/placesAlong';

// Server only: reads LTA's MRT exits (built by scripts/opendata.mjs) once per
// server process. next.config.ts ships the file with the trail page's
// function. A missing file means no "From the MRT" list.
const SOURCE = path.join(process.cwd(), 'public', 'data', 'mrt-exits.geojson');
// Park entrances (access points in Park Facilities), where walks lead when one is close.
const ENTRANCES = path.join(process.cwd(), 'public', 'data', 'park-facilities.geojson');

let exits: Promise<MrtExit[]> | null = null;
let entrances: Promise<LatLng[]> | null = null;

function loadEntrances(): Promise<LatLng[]> {
  entrances ??= readFile(ENTRANCES, 'utf8')
    .then(text => entrancesFrom(JSON.parse(text) as PointCollection))
    .catch(() => []);
  return entrances;
}

export function loadExits(): Promise<MrtExit[]> {
  exits ??= readFile(SOURCE, 'utf8')
    .then(text => exitsFrom(JSON.parse(text) as ExitCollection))
    .catch(() => []);
  return exits;
}

/**
 * The nearest MRT stations to one trail, measured from its walkable lines
 * (not bike-only ones) or, without them, its pin, leading to a park
 * entrance where one is close.
 */
export async function mrtNearTrail(trailName: string, pin: LatLng | null): Promise<MrtAccess[]> {
  const [all, byTrail, gates] = await Promise.all([loadExits(), loadWalkableTrailLines(), loadEntrances()]);
  return mrtAccess(all, { lines: byTrail.get(trailName) ?? [], pin, entrances: gates });
}
