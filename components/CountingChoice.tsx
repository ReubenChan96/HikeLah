'use client';

import { useEffect, useState } from 'react';
import { countingState, setCounting, type Counting } from '@/lib/analytics';

const button =
  'inline-flex min-h-11 items-center justify-center rounded-full border-2 border-brand-dark px-5 font-semibold text-brand-dark hover:bg-brand-pale focus-visible:outline focus-visible:outline-4 focus-visible:outline-offset-2 focus-visible:outline-sun';

/** Lets a visitor stop being counted on this browser, and change their mind. */
export default function CountingChoice() {
  // Unknown until the browser runs this: the server can't see the visitor's choice.
  const [counting, setState] = useState<Counting | null>(null);
  useEffect(() => setState(countingState()), []);

  if (counting === null) return null;
  if (counting === 'unavailable') return <p className="text-ink/70">This copy of the site doesn&apos;t count visits.</p>;

  return (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-3">
      <button type="button" className={button} onClick={() => setState(setCounting(counting === 'off'))}>
        {counting === 'on' ? "Don't count my visits" : 'Count my visits again'}
      </button>
      <p role="status" className="text-ink/70">
        {counting === 'off' && "Done. Your visits aren't counted on this browser."}
      </p>
    </div>
  );
}
