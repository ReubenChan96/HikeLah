import { readFile } from 'node:fs/promises';
import path from 'node:path';
import type { LatLng } from '@/lib/geo';
import { loadWalkableTrailLines } from '@/lib/attractionSource';
import { exitsFrom, mrtAccess, type ExitCollection, type MrtAccess, type MrtExit } from '@/lib/mrtAccess';

// Server only: reads LTA's MRT exits (built by scripts/opendata.mjs) once per
// server process. next.config.ts ships the file with the trail page's
// function. A missing file means no "From the MRT" list.
const SOURCE = path.join(process.cwd(), 'public', 'data', 'mrt-exits.geojson');

let exits: Promise<MrtExit[]> | null = null;

export function loadExits(): Promise<MrtExit[]> {
  exits ??= readFile(SOURCE, 'utf8')
    .then(text => exitsFrom(JSON.parse(text) as ExitCollection))
    .catch(() => []);
  return exits;
}

/**
 * The nearest MRT stations to one trail, measured from its walkable NParks
 * lines (not bike-only ones) or, without them, its pin.
 */
export async function mrtNearTrail(trailName: string, pin: LatLng | null): Promise<MrtAccess[]> {
  const [all, byTrail] = await Promise.all([loadExits(), loadWalkableTrailLines()]);
  return mrtAccess(all, { lines: byTrail.get(trailName) ?? [], pin });
}
