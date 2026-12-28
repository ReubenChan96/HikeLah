'use client';

import { useCallback, useEffect, useState } from 'react';
import { track } from '@/lib/analytics';
import { parseWalk, STILL_OPEN_MS, stillOpenDue, type Walk } from '@/lib/walk';

// Kept for this tab only, so a phone that reloads the page after a while in a
// pocket comes back to the walk. It holds the trail's name and the time, never a place.
const KEY = 'hikelah:walk';

function read(): Walk | null {
  try {
    return parseWalk(window.sessionStorage.getItem(KEY), Date.now());
  } catch {
    return null; // the browser blocks storage
  }
}

function write(walk: Walk | null) {
  try {
    if (walk) window.sessionStorage.setItem(KEY, JSON.stringify(walk));
    else window.sessionStorage.removeItem(KEY);
  } catch {
    // The walk still works, but won't survive a reload.
  }
}

/** Starts a walk and counts trail_started. Every Start button goes through here. */
export function startWalk(trail: string): Walk {
  const walk = { trail, startedAt: Date.now(), counted: false };
  write(walk);
  track('trail_started', { trail });
  return walk;
}

/**
 * The walk under way on `trail`, if there is one. It picks a stored walk up
 * only when the page opens on that trail (`openedOn`): after a reload, or from
 * a Start button. Browsing to the trail later doesn't drop people into it.
 */
export function useWalk(trail: string | null, openedOn: string | null) {
  const [walk, setWalk] = useState<Walk | null>(null);
  // After mounting, because the server can't know about it.
  useEffect(() => {
    const stored = read();
    if (stored && stored.trail === openedOn) setWalk(stored);
  }, [openedOn]);

  const current = walk !== null && walk.trail === trail ? walk : null;

  const start = useCallback(() => {
    if (trail) setWalk(startWalk(trail));
  }, [trail]);

  const end = useCallback(() => {
    write(null);
    setWalk(null);
  }, []);

  // Counts walk_still_open once, while someone is looking at the walk.
  useEffect(() => {
    if (!current || current.counted) return;
    let counted = false;
    const check = () => {
      if (counted || document.visibilityState !== 'visible' || !stillOpenDue(current, Date.now())) return;
      counted = true; // the timer and the screen coming back can arrive together
      const next = { ...current, counted };
      write(next);
      setWalk(next);
      track('walk_still_open', { trail: current.trail });
    };
    const timer = setTimeout(check, Math.max(0, current.startedAt + STILL_OPEN_MS - Date.now()));
    document.addEventListener('visibilitychange', check);
    return () => {
      clearTimeout(timer);
      document.removeEventListener('visibilitychange', check);
    };
  }, [current]);

  return { walking: current !== null, start, end };
}
