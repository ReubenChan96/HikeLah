import type { Position } from '@/lib/geo';
import { buildOverview, type LevelOptions } from '@/lib/pathNetwork';

// The island drawn in its own paths, for the home page: every mapped path as
// a fine green line, with the park connector loops in yellow on top. Drawn
// from the same open data as the map, so it changes when the data does.

export const PICTURE_WIDTH = 1200;

const PATH_COLOUR = '#A9C47C';
const LOOP_COLOUR = '#F6B93B';

// About 45 m, a pixel of this picture. Shorter scraps wouldn't show.
const DETAIL: LevelOptions = { tolerance: 0.0004, decimals: 4, minLength: 0.0012 };

/** Turns [lng, lat] into picture coordinates, one decimal, north at the top. */
function projector(lines: Position[][]) {
  let west = Infinity;
  let east = -Infinity;
  let south = Infinity;
  let north = -Infinity;
  for (const [lng, lat] of lines.flat()) {
    west = Math.min(west, lng);
    east = Math.max(east, lng);
    south = Math.min(south, lat);
    north = Math.max(north, lat);
  }
  const margin = 10;
  const scale = (PICTURE_WIDTH - margin * 2) / (east - west);
  return {
    height: Math.round((north - south) * scale) + margin * 2,
    at: ([lng, lat]: Position): [number, number] => [
      Math.round(margin + (lng - west) * scale),
      Math.round(margin + (north - lat) * scale),
    ],
  };
}

function pathData(lines: Position[][], at: (p: Position) => [number, number]): string {
  return lines
    .map(line => {
      const points = line.map(at).filter((p, i, all) => i === 0 || p[0] !== all[i - 1][0] || p[1] !== all[i - 1][1]);
      return points.length > 1 ? `M${points.map(p => p.join(' ')).join('L')}` : '';
    })
    .join('');
}

/** Lines grouped by type (lib/pathNetwork.ts) and the loops, as one SVG file. */
export function networkPicture(paths: Map<string, Position[][]>, loops: Position[][]): string {
  const simplify = (lines: Map<string, Position[][]>) =>
    buildOverview(lines, DETAIL).features.flatMap(f => f.geometry.coordinates);
  const green = simplify(paths);
  const yellow = simplify(new Map([['loop', loops]]));
  const { height, at } = projector([...green, ...yellow]);
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${PICTURE_WIDTH} ${height}" width="${PICTURE_WIDTH}" height="${height}" ` +
    'fill="none" stroke-linecap="round" stroke-linejoin="round">' +
    `<path d="${pathData(green, at)}" stroke="${PATH_COLOUR}" stroke-width="1.3"/>` +
    `<path d="${pathData(yellow, at)}" stroke="${LOOP_COLOUR}" stroke-width="1.7"/>` +
    '</svg>'
  );
}
