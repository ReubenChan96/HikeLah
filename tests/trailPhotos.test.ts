import { describe, expect, it } from 'vitest';
import { trailMetadata } from '@/lib/trailMetadata';

const hosted = Object.entries(trailMetadata).filter(([, meta]) => /^https?:/.test(meta.imageUrl));

describe('trail photos from other people', () => {
  it('has some to check', () => {
    expect(hosted.length).toBeGreaterThan(0);
  });

  it.each(hosted)('%s names its author, source, licence and month', (_name, meta) => {
    // Same host and path as images.remotePatterns in next.config.ts
    expect(meta.imageUrl).toMatch(/^https:\/\/thumb\.wikimedia\.org\/wikipedia\/commons\/thumb\/[^?]+$/);
    expect(meta.imageCredit?.author).toBeTruthy();
    expect(meta.imageCredit?.sourceUrl).toMatch(/^https:\/\/commons\.wikimedia\.org\/wiki\/File:/);
    expect(meta.imageCredit?.license).toMatch(/^CC(0| BY(-SA)? \d\.\d)$/);
    expect(meta.imageCredit?.licenseUrl).toMatch(/^https:\/\/creativecommons\.org\//);
    expect(meta.imageCredit?.taken).toMatch(/^20\d\d-(0[1-9]|1[0-2])$/);
  });
});
