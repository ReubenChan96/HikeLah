import { describe, expect, it } from 'vitest';
import { LINK_GROUPS, guideLabel, linkSource, trailGuides } from '@/lib/usefulLinks';
import { trailMetadata } from '@/lib/trailMetadata';

const allLinks = LINK_GROUPS.flatMap(g => g.links);

describe('LINK_GROUPS', () => {
  it('has links in every group, with unique section ids', () => {
    for (const g of LINK_GROUPS) expect(g.links.length).toBeGreaterThan(0);
    const ids = LINK_GROUPS.map(g => g.id);
    expect(new Set(ids).size).toBe(ids.length);
    expect(ids).not.toContain('trail-guides'); // the page uses that id for its own section
  });

  it('only links to https pages, each once', () => {
    for (const l of allLinks) expect(new URL(l.href).protocol).toBe('https:');
    const hrefs = allLinks.map(l => l.href);
    expect(new Set(hrefs).size).toBe(hrefs.length);
  });

  it('keeps tags short enough for a phone', () => {
    for (const l of allLinks) if (l.tag) expect(l.tag.length).toBeLessThanOrEqual(16);
  });

  it('prefers official sources: at most one link per group is not official', () => {
    for (const g of LINK_GROUPS) {
      expect(g.links.filter(l => !linkSource(l.href).official).length).toBeLessThanOrEqual(1);
    }
  });
});

describe('linkSource', () => {
  it('names official publishers, PCN before NParks', () => {
    expect(linkSource('https://pcn.nparks.gov.sg/notices/')).toEqual({ publisher: 'Park Connector Network', official: true });
    expect(linkSource('https://www.nparks.gov.sg/florafaunaweb')).toEqual({ publisher: 'NParks', official: true });
    expect(linkSource('https://www.nea.gov.sg/weather/overview')).toEqual({ publisher: 'NEA', official: true });
  });

  it('labels blogs and unknown sites by name, not as official', () => {
    expect(linkSource('https://www.timeout.com/singapore/x')).toEqual({ publisher: 'Time Out', official: false });
    expect(linkSource('https://eunicetan.co/marang-trail-singapore/')).toEqual({ publisher: 'eunicetan.co', official: false });
  });

  it('does not trust look-alike hosts', () => {
    expect(linkSource('https://nparks.gov.sg.example.com/').official).toBe(false);
    expect(linkSource('https://fakenparks.gov.sg/').official).toBe(false);
  });

  it('copes with a bad URL', () => {
    expect(linkSource('not a url')).toEqual({ publisher: '', official: false });
  });
});

describe('trailGuides', () => {
  it('puts official guides first, then A to Z, and skips empty ones', () => {
    const guides = trailGuides({
      Zebra: { trailGuideUrl: 'https://www.nparks.gov.sg/z' },
      Apple: { trailGuideUrl: 'https://blog.example.com/a' },
      Mango: { trailGuideUrl: 'https://pcn.nparks.gov.sg/m' },
      Empty: { trailGuideUrl: '  ' },
    });
    expect(guides.map(g => g.trail)).toEqual(['Mango', 'Zebra', 'Apple']);
  });

  it('labels the trail page button by source', () => {
    expect(guideLabel('https://www.nparks.gov.sg/visit/parks/park-detail/kranji-marshes')).toBe('Official trail guide');
    expect(guideLabel('https://thesmartlocal.com/read/eastern-corridor-cycling-guide/')).toBe('Trail guide');
  });
});

describe('trail-metadata.json guide links', () => {
  const urls = Object.values(trailMetadata).map(m => m.trailGuideUrl).filter(Boolean);

  it('are all https', () => {
    for (const u of urls) expect(new URL(u).protocol).toBe('https:');
  });

  it("don't use old NParks addresses that no longer load", () => {
    for (const u of urls) {
      expect(u).not.toMatch(/beta\.nparks\.gov\.sg/);
      expect(u).not.toMatch(/nparks\.gov\.sg\/[~-]\/media\//);
    }
  });
});
