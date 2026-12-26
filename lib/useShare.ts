'use client';

import { useState } from 'react';
import { track } from '@/lib/analytics';

/** Sends a trail: opens the phone's share sheet (WhatsApp, Messages), or copies the link on a computer. Counts trail_shared. */
export function useShare(trail: string) {
  const [copied, setCopied] = useState(false);

  async function share(title: string, url: string) {
    try {
      if (navigator.share) {
        await navigator.share({ title, url });
        track('trail_shared', { trail, how: 'share_sheet' });
        return;
      }
      await navigator.clipboard.writeText(url);
      track('trail_shared', { trail, how: 'copied' });
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      // The person closed the share sheet, or the browser blocked it.
    }
  }

  return { share, copied };
}
