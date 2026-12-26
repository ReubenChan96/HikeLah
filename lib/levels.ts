// The three trail levels (docs/levels.md). Everything that shows, filters or
// checks how hard a trail is goes through levelOf(), never the raw column.

export type Level = 'basic' | 'intermediate' | 'advanced';

/** Easiest first. */
export const LEVEL_ORDER: Level[] = ['basic', 'intermediate', 'advanced'];

export const LEVELS: Record<Level, { label: string; means: string }> = {
  basic: {
    label: 'Basic',
    means: 'Up to about 2 hours on mostly gentle ground. A good first walk with kids.',
  },
  intermediate: {
    label: 'Intermediate',
    means: 'Up to about 5 hours, or shorter with steep parts. Better with older kids.',
  },
  advanced: {
    label: 'Advanced',
    means: 'Most of a day on your feet. Bring plenty of water, plan your breaks and start early.',
  },
};

// Easy, Moderate and Hard are the names the trails table used until Dec 2026.
const STORED: Record<string, Level> = {
  basic: 'basic',
  easy: 'basic',
  intermediate: 'intermediate',
  moderate: 'intermediate',
  advanced: 'advanced',
  hard: 'advanced',
};

/** A trail's level from the table's `difficulty` column, or null when it has none. */
export function levelOf(difficulty: string | null): Level | null {
  return STORED[difficulty?.trim().toLowerCase() ?? ''] ?? null;
}
