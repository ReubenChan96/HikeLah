import { formatDistanceAway } from '@/lib/explore';
import type { LatLng } from '@/lib/geo';

// Walking a trail inside Hikelah: which trail is under way, and what to say
// about the phone's position. Positions stay in the page's memory. Nothing here
// stores one or sends one (docs/measurement.md).

export interface Walk {
  trail: string;
  /** Milliseconds since 1970, like Date.now(). */
  startedAt: number;
  /** walk_still_open has been counted for this walk. */
  counted: boolean;
}

/** A tab opened again the next day shouldn't go back to yesterday's walk. */
const WALK_EXPIRES_MS = 18 * 60 * 60 * 1000;

/** Reads a stored walk back. Null when there isn't one, it's too old or it isn't ours. */
export function parseWalk(raw: string | null, now: number): Walk | null {
  if (!raw) return null;
  try {
    const { trail, startedAt, counted } = JSON.parse(raw) as Partial<Walk>;
    if (typeof trail !== 'string' || typeof startedAt !== 'number') return null;
    if (startedAt > now || now - startedAt > WALK_EXPIRES_MS) return null;
    return { trail, startedAt, counted: counted === true };
  } catch {
    return null;
  }
}

/** Long enough that a tap from the sofa has usually been closed again. */
export const STILL_OPEN_MS = 10 * 60 * 1000;

export function stillOpenDue(walk: Walk, now: number): boolean {
  return !walk.counted && now - walk.startedAt >= STILL_OPEN_MS;
}

/** Where the phone says it is. */
export interface Fix extends LatLng {
  /** Radius in metres that the phone is 95% sure of. */
  accuracy: number;
  /** When it arrived, in milliseconds since 1970. */
  at: number;
}

/**
 * Further from the trail than this and you're still on your way to it. Our
 * lines miss a few stretches people walk, so it's generous. A trail with no
 * line only has its pin, so it gets more room.
 */
export const FAR_KM = { line: 2, pin: 3 };

/** Past this the pin could be on the next path over, so it fades. */
const SURE_WITHIN_M = 30;
/** A phone out of a pocket still shows its old position for a moment. */
export const STALE_MS = 60 * 1000;

export type PositionState =
  /** Location is turned off for this site, or the browser has none. */
  | { kind: 'off' }
  | { kind: 'finding' }
  /** Nothing new for a while. */
  | { kind: 'stale'; minutes: number }
  /** Not on this trail yet. */
  | { kind: 'far'; km: number }
  | { kind: 'rough'; metres: number }
  | { kind: 'sure'; metres: number };

/**
 * What we know about where someone is. `awayKm` is how far the position is
 * from the trail, or null while the trail's line is still loading.
 */
export function positionState(fix: Fix | null, off: boolean, awayKm: number | null, farKm: number, now: number): PositionState {
  if (off) return { kind: 'off' };
  if (!fix) return { kind: 'finding' };
  const age = now - fix.at;
  if (age > STALE_MS) return { kind: 'stale', minutes: Math.floor(age / 60000) };
  if (awayKm !== null && awayKm - fix.accuracy / 1000 > farKm) return { kind: 'far', km: awayKm };
  return { kind: fix.accuracy > SURE_WITHIN_M ? 'rough' : 'sure', metres: fix.accuracy };
}

/** The pin fades when it may be in the wrong place. */
export function pinFades(state: PositionState): boolean {
  return state.kind === 'off' || state.kind === 'stale' || state.kind === 'rough';
}

/** For screen readers: said when the kind changes, not each time the metres do. */
export const POSITION_NEWS: Record<PositionState['kind'], string> = {
  off: "Location is off for this site. Allow it in your browser's settings.",
  finding: 'Finding you.',
  stale: 'Your position is out of date.',
  far: "You're not at the trail yet. Directions are below.",
  rough: 'Your position is a rough guess.',
  sure: 'The map shows where you are.',
};

/** "10 m", "250 m", "1.4 km": rounded up, so it never claims more than the phone does. */
function radius(metres: number): string {
  if (metres >= 1000) return `${Number((Math.ceil(metres / 100) / 10).toFixed(1))} km`;
  const step = metres > 100 ? 50 : 5;
  return `${Math.max(5, Math.ceil(metres / step) * step)} m`;
}

export function positionWords(state: PositionState): string {
  switch (state.kind) {
    case 'off':
      return "Location is off for this site. Allow it in your browser's settings";
    case 'finding':
      return 'Finding you';
    case 'stale':
      return `Last seen ${state.minutes} min ago`;
    case 'far':
      return `You're ${formatDistanceAway(state.km)} from the trail on our map`;
    case 'rough':
      return `Rough guess, within about ${radius(state.metres)}`;
    case 'sure':
      return `Within about ${radius(state.metres)}`;
  }
}
