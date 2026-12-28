'use client';

import { useEffect, useState } from 'react';

/**
 * A switch that stops the screen from sleeping. Off to begin with, because a
 * lit screen drains the battery. `canKeep` is false where the browser can't
 * do it (iPhones before iOS 18.4).
 */
export function useKeepScreenOn(active: boolean) {
  const [canKeep, setCanKeep] = useState(false);
  const [on, setOn] = useState(false);
  useEffect(() => setCanKeep('wakeLock' in navigator), []);
  useEffect(() => {
    if (!active) setOn(false);
  }, [active]);

  useEffect(() => {
    if (!on) return;
    let cancelled = false;
    let lock: WakeLockSentinel | null = null;
    // The browser lets go whenever the page is hidden, so ask again on the way back.
    const keep = async () => {
      if (document.visibilityState !== 'visible') return;
      try {
        const next = await navigator.wakeLock.request('screen');
        if (cancelled) await next.release();
        else {
          lock = next;
          // Let go while still on screen: the phone is saving its battery.
          next.addEventListener('release', () => {
            if (!cancelled && document.visibilityState === 'visible') setOn(false);
          });
        }
      } catch {
        // Low battery or a power saving mode: show the switch as off, because it is.
        if (!cancelled && document.visibilityState === 'visible') setOn(false);
      }
    };
    void keep();
    document.addEventListener('visibilitychange', keep);
    return () => {
      cancelled = true;
      document.removeEventListener('visibilitychange', keep);
      void lock?.release();
    };
  }, [on]);

  return { canKeep, on, toggle: () => setOn(v => !v) };
}
