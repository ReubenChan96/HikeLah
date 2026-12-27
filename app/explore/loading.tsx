// Shown while /explore waits for the trail list from the database.
// Same frame as ExploreView (list on the left on desktop, map behind on phones),
// so the page doesn't jump when the real view arrives.

export default function ExploreLoading() {
  return (
    <>
      <div
        className="relative h-[calc(100dvh_-_var(--header-h))] overflow-hidden lg:grid lg:grid-cols-[420px_minmax(0,1fr)]"
        aria-busy="true"
      >
        <p className="sr-only" role="status">Loading trails…</p>
        <div className="absolute inset-0 animate-pulse bg-brand-pale lg:static lg:order-2" aria-hidden="true" />
        <div
          className="absolute inset-x-0 bottom-0 rounded-t-3xl bg-white p-4 shadow-lg lg:static lg:order-1 lg:rounded-none lg:shadow-none"
          aria-hidden="true"
        >
          <div className="mx-auto mb-4 h-1.5 w-12 rounded-full bg-gray-200 lg:hidden" />
          <ul className="space-y-3">
            {[0, 1, 2].map(i => (
              <li key={i} className="flex animate-pulse gap-3">
                <div className="h-16 w-16 shrink-0 rounded-xl bg-gray-200" />
                <div className="flex-1 space-y-2 py-1">
                  <div className="h-4 w-3/4 rounded bg-gray-200" />
                  <div className="h-3 w-1/2 rounded bg-gray-100" />
                </div>
              </li>
            ))}
          </ul>
        </div>
      </div>
      {/* As on the page: keeps the site footer out from under a phone browser's floating buttons. */}
      <div className="h-24 lg:hidden" aria-hidden="true" />
    </>
  );
}
