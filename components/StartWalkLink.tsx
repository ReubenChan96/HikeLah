'use client';

import Link from 'next/link';
import type { ReactNode } from 'react';
import { startWalk } from '@/lib/useWalk';

interface Props {
  trail: string;
  trailId: number;
  className?: string;
  children: ReactNode;
}

/** Starts the walk on the Explore map, from anywhere else on the site. */
export default function StartWalkLink({ trail, trailId, className, children }: Props) {
  return (
    <Link href={`/explore?trail=${trailId}`} className={className} onClick={() => startWalk(trail)}>
      {children}
    </Link>
  );
}
