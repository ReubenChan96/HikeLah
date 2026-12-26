'use client';

import { useEffect } from 'react';
import { track } from '@/lib/analytics';

/** Counts one trail_opened each time a trail's details come on screen. Shows nothing. */
export default function TrackTrailOpened({ trail }: { trail: string }) {
  useEffect(() => track('trail_opened', { trail }), [trail]);
  return null;
}
