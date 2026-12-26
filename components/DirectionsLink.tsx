'use client';

import type { ReactNode } from 'react';
import { track, type AnalyticsEvents } from '@/lib/analytics';

interface Props {
  trail: string;
  to: AnalyticsEvents['directions_opened']['to'];
  href: string;
  className?: string;
  children: ReactNode;
}

/** A link into Google Maps that counts directions_opened. Use it for every link that takes someone to a trail. */
export default function DirectionsLink({ trail, to, href, className, children }: Props) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className={className}
      onClick={() => track('directions_opened', { trail, to })}
    >
      {children}
    </a>
  );
}
