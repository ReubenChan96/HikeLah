import { readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { networkPicture } from '@/lib/networkPicture';
import { stitchByType, stitchLines } from '@/lib/pathNetwork';
import type { Position } from '@/lib/geo';
import { linesOf, type TrackCollection } from '@/lib/trailTracks';

const read = (file: string) =>
  JSON.parse(readFileSync(path.join(process.cwd(), 'public', 'data', file), 'utf8')) as TrackCollection;

describe('networkPicture', () => {
  it('draws paths in green and loops in yellow, north at the top', () => {
    const line: Position[] = [[103.8, 1.3], [103.9, 1.35]];
    const loop: Position[] = [[103.8, 1.35], [103.9, 1.3]];
    const svg = networkPicture(new Map([['Footpath', [line]]]), [loop]);
    const [green, yellow] = [...svg.matchAll(/<path d="([^"]*)" stroke="([^"]*)"/g)];
    expect(green[1]).toBe('M10 600L1190 10');
    expect(green[2]).toBe('#A9C47C');
    expect(yellow[1]).toBe('M10 10L1190 600');
    expect(yellow[2]).toBe('#F6B93B');
  });

  it('stays light enough for the home page', () => {
    const svg = networkPicture(
      stitchByType(read('merged-NParks-tracks.geojson')),
      stitchLines(read('park-connector-loops.geojson').features.flatMap(f => linesOf(f.geometry))),
    );
    expect(svg.length).toBeLessThan(120_000);
    expect(svg).not.toContain('NaN');
  });
});
