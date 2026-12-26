import { describe, expect, it } from 'vitest';
import { FEEDING_SOURCE, NATURE_NOTES, natureNote } from '@/lib/natureNotes';
import { TRAIL_STARTS } from '@/lib/trailNavigation';

describe('nature notes', () => {
  const entries = Object.entries(NATURE_NOTES);

  it('belong to trails we know', () => {
    for (const [name] of entries) expect(Object.keys(TRAIL_STARTS), name).toContain(name);
  });

  it('give one to three spots, each a short plain sentence', () => {
    for (const [name, note] of entries) {
      expect(note.spots.length, name).toBeGreaterThan(0);
      expect(note.spots.length, name).toBeLessThanOrEqual(3);
      for (const s of note.spots) {
        expect(s.line, `${name}: ${s.name}`).toMatch(/[.!]$/);
        expect(s.line.length, `${name}: ${s.name}`).toBeLessThanOrEqual(110);
      }
    }
  });

  it('name at least one https source on an official site for every trail', () => {
    for (const [name, note] of entries) {
      expect(note.sources.length, name).toBeGreaterThan(0);
      for (const src of [...note.sources, FEEDING_SOURCE]) {
        expect(new URL(src.url).protocol, name).toBe('https:');
        expect(new URL(src.url).hostname, name).toMatch(/(^|\.)nparks\.gov\.sg$/);
      }
    }
  });

  it('point every line at the page that confirms what it says about looks or habits', () => {
    for (const [name, note] of entries) {
      for (const s of note.spots) {
        const url = new URL(s.checked);
        expect(url.protocol, `${name}: ${s.name}`).toBe('https:');
        expect(url.hostname, `${name}: ${s.name}`).toMatch(/(^|\.)nparks\.gov\.sg$|^singaporebirds\.com$/);
      }
    }
  });

  it('show nothing for a trail with no notes', () => {
    expect(natureNote('Round Island Park Connector')).toBeNull();
  });
});
