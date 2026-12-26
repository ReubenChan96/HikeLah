import { readFile } from 'node:fs/promises';
import path from 'node:path';
import type { LatLng, Position } from '@/lib/geo';
import { loadTracks } from '@/lib/pathSource';
import { linkTrailTracks } from '@/lib/trailTracks';
import { BIKE_ONLY } from '@/lib/trailLines';
import {
  attractionsFrom, nearbyAttractions, type Attraction, type AttractionCollection, type NearbyAttraction,
} from '@/lib/nearbyAttractions';

// Server only: reads STB's attractions (built by scripts/opendata.mjs) and our
// trails' NParks lines once per server process. The trail page re-renders
// hourly, so next.config.ts lists both files under outputFileTracingIncludes
// to ship them with the page's function. A missing file means no section.
const SOURCE = path.join(process.cwd(), 'public', 'data', 'attractions.geojson');

let attractions: Promise<Attraction[]> | null = null;
let trailLines: Promise<Map<string, Position[][]>> | null = null;

export function loadAttractions(): Promise<Attraction[]> {
  attractions ??= readFile(SOURCE, 'utf8')
    .then(text => attractionsFrom(JSON.parse(text) as AttractionCollection))
    .catch(() => []);
  return attractions;
}

let walkableLines: Promise<Map<string, Position[][]>> | null = null;

function linesByTrail(keep: (type: string) => boolean): Promise<Map<string, Position[][]>> {
  return loadTracks()
    .then(tracks => {
      const byTrail = new Map<string, Position[][]>();
      for (const f of linkTrailTracks(tracks).features) {
        if (!keep(f.properties.type)) continue;
        for (const trail of f.properties.trails) {
          byTrail.set(trail, [...(byTrail.get(trail) ?? []), ...f.geometry.coordinates]);
        }
      }
      return byTrail;
    })
    .catch(() => new Map());
}

/** Each of our trails' NParks lines, by trail name. */
function loadTrailLines(): Promise<Map<string, Position[][]>> {
  trailLines ??= linesByTrail(() => true);
  return trailLines;
}

/** The same, without paths NParks closes to walkers: where a walker can join a trail (lib/mrtSource.ts). */
export function loadWalkableTrailLines(): Promise<Map<string, Position[][]>> {
  walkableLines ??= linesByTrail(type => type !== BIKE_ONLY);
  return walkableLines;
}

/**
 * Attractions near one trail, measured from its NParks lines or, without
 * them, its pin. `fromLines` says which, for the page's wording.
 */
export async function attractionsNearTrail(
  trailName: string,
  pin: LatLng | null,
): Promise<{ attractions: NearbyAttraction[]; fromLines: boolean }> {
  const [all, byTrail] = await Promise.all([loadAttractions(), loadTrailLines()]);
  const lines = byTrail.get(trailName) ?? [];
  return { attractions: nearbyAttractions(all, { lines, pin, name: trailName }), fromLines: lines.length > 0 };
}
