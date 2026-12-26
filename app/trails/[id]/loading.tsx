// Shown while a trail page loads its trail, nearby attractions and map data.

export default function TrailLoading() {
  return (
    <div aria-busy="true">
      <p className="sr-only" role="status">Loading trail…</p>
      <div aria-hidden="true">
        <div className="container mx-auto px-4 py-2.5">
          <div className="h-4 w-48 animate-pulse rounded bg-gray-200" />
        </div>
        <div className="relative mb-6 h-[320px] w-full animate-pulse bg-brand-pale md:h-[420px]">
          <div className="absolute bottom-6 left-8 space-y-3">
            <div className="h-8 w-64 rounded bg-white/70" />
            <div className="h-4 w-40 rounded bg-white/60" />
          </div>
        </div>
        <div className="container mx-auto grid grid-cols-2 gap-4 px-4 md:grid-cols-4">
          {[0, 1, 2, 3].map(i => (
            <div key={i} className="h-20 animate-pulse rounded-xl bg-gray-100" />
          ))}
        </div>
      </div>
    </div>
  );
}
