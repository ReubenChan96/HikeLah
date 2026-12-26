'use client';

import { useState } from 'react';

/** Opens the phone's share sheet (WhatsApp, Messages), or copies the link on a computer. */
export function useShare() {
  const [copied, setCopied] = useState(false);

  async function share(title: string, url: string) {
    try {
      if (navigator.share) {
        await navigator.share({ title, url });
        return;
      }
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      // The person closed the share sheet, or the browser blocked it.
    }
  }

  return { share, copied };
}
