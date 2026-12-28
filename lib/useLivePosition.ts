'use client';

import { useEffect, useState } from 'react';
import { STALE_MS, type Fix } from '@/lib/walk';

/** How often to look at the clock, for "Last seen 2 min ago". */
const TICK_MS = 15 * 1000;

/**
 * Follows the phone while `active`. Browsers only report positions while the
 * page is on screen, so this asks again each time it comes back, and when
 * nothing has arrived for a while (some phones go quiet when you stand still).
 */
export function useLivePosition(active: boolean) {
  const [fix, setFix] = useState<Fix | null>(null);
  const [off, setOff] = useState(false);
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    if (!active) return;
    setOff(!navigator.geolocation);
    setNow(Date.now());
    if (!navigator.geolocation) return;

    let stopped = false;
    let watch: number | null = null;
    // Asking again after a no, or before an answer, would only nag.
    let answer: 'yes' | 'no' | null = null;
    let heard = Date.now();
    const follow = () => {
      if (watch !== null) navigator.geolocation.clearWatch(watch);
      heard = Date.now();
      watch = navigator.geolocation.watchPosition(
        ({ coords }) => {
          heard = Date.now();
          answer = 'yes';
          setOff(false);
          setFix({ lat: coords.latitude, lng: coords.longitude, accuracy: coords.accuracy, at: heard });
          setNow(heard);
        },
        // Anything else is a weak signal: the last position stays, and ages.
        error => {
          if (error.code !== error.PERMISSION_DENIED) return;
          answer = 'no';
          setOff(true);
        },
        { enableHighAccuracy: true, maximumAge: 5000 },
      );
    };
    const onVisible = () => {
      if (document.visibilityState !== 'visible') return;
      setNow(Date.now());
      if (answer === 'yes') follow();
      // They may be back from allowing it in the settings.
      if (answer === 'no') {
        navigator.permissions
          ?.query({ name: 'geolocation' })
          .then(({ state }) => {
            if (!stopped && state === 'granted') follow();
          })
          .catch(() => {});
      }
    };

    follow();
    const timer = setInterval(() => {
      if (document.visibilityState !== 'visible') return;
      setNow(Date.now());
      if (answer === 'yes' && Date.now() - heard > STALE_MS * 0.75) follow();
    }, TICK_MS);
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      stopped = true;
      setFix(null);
      if (watch !== null) navigator.geolocation.clearWatch(watch);
      clearInterval(timer);
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, [active]);

  return { fix, off, now };
}
