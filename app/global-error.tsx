'use client';

import { useEffect } from 'react';
import posthog from 'posthog-js';

// Last resort: the root layout itself failed, so there are no fonts, Tailwind
// classes or navbar here. Plain inline styles keep it readable on its own.

export default function GlobalError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    posthog.captureException(error, { digest: error.digest, boundary: 'global' });
  }, [error]);

  return (
    <html lang="en">
      <body style={{ margin: 0, fontFamily: 'system-ui, sans-serif', background: '#FFF9EC', color: '#1F2A14' }}>
        <main style={{ maxWidth: 480, margin: '0 auto', padding: '96px 24px', textAlign: 'center' }}>
          <h1 style={{ fontSize: 32, color: '#3D550C' }}>Hikelah! is having trouble</h1>
          <p style={{ fontSize: 18, lineHeight: 1.5 }}>Something went wrong on our side. Please try again in a moment.</p>
          <button
            type="button"
            onClick={reset}
            style={{ marginTop: 24, padding: '12px 28px', fontSize: 18, borderRadius: 999, border: 0, background: '#3D550C', color: '#fff', cursor: 'pointer' }}
          >
            Try again
          </button>
        </main>
      </body>
    </html>
  );
}
