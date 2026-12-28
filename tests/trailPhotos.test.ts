import { describe, expect, it } from 'vitest';
import { HERO_PHOTO } from '@/lib/heroPhoto';
import { trailMetadata } from '@/lib/trailMetadata';

const hosted = [
  ...Object.entries(trailMetadata)
    .filter(([, meta]) => /^https?:/.test(meta.imageUrl))
    .map(([name, meta]) => ({ name, url: meta.imageUrl, credit: meta.imageCredit })),
  { name: 'The home page', url: HERO_PHOTO.src, credit: HERO_PHOTO.credit },
];

describe('photos from other people', () => {
  it('has some to check', () => {
    expect(hosted.length).toBeGreaterThan(0);
  });

  it.each(hosted)('$name names its author, source, licence and month', ({ url, credit }) => {
    // Same host and path as images.remotePatterns in next.config.ts
    expect(url).toMatch(/^https:\/\/thumb\.wikimedia\.org\/wikipedia\/commons\/thumb\/[^?]+$/);
    expect(credit?.author).toBeTruthy();
    expect(credit?.sourceUrl).toMatch(/^https:\/\/commons\.wikimedia\.org\/wiki\/File:/);
    // The credit is for this picture, not an earlier one
    expect(decodeURIComponent(url)).toContain(decodeURIComponent(credit?.sourceUrl.split('File:')[1] ?? 'no source'));
    expect(credit?.license).toMatch(/^CC(0| BY(-SA)? \d\.\d)$/);
    expect(credit?.licenseUrl).toMatch(/^https:\/\/creativecommons\.org\//);
    expect(credit?.taken).toMatch(/^20\d\d-(0[1-9]|1[0-2])$/);
  });
});
