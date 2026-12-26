'use client';

import { useEffect } from 'react';
import posthog from 'posthog-js';
import StatePage, { primaryButton } from '@/components/states/StatePage';

// Shown when a page fails to render, e.g. the database doesn't answer.
// The navbar and footer stay, because they come from the layout above this boundary.

export default function ErrorPage({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    // Error boundaries swallow the error, so PostHog's automatic capture never sees it.
    posthog.captureException(error, { digest: error.digest });
  }, [error]);

  return (
    <StatePage
      eyebrow="Something went wrong"
      title="We lost the path for a moment"
      actions={
        <button type="button" onClick={reset} className={primaryButton}>
          Try again
        </button>
      }
    >
      <p>This page didn’t load properly. Trying again usually fixes it.</p>
      {error.digest && <p className="mt-2 text-sm text-ink/60">Error reference: {error.digest}</p>}
    </StatePage>
  );
}
