import { cache } from 'react';
import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import Link from 'next/link';
import Image from 'next/image';
import { prisma } from '@/lib/prisma';
import { trailMetadata } from '@/lib/trailMetadata';
import { closureLevel, currentClosures } from '@/lib/closures';
import TrailClosures from '@/components/TrailClosures';
import PhotoCredit from '@/components/PhotoCredit';

import { trailAmenities } from '@/lib/facilities';
import { primaryRegion } from '@/lib/regions';
import TrailMap from '@/components/TrailMap';
import NavigateButtons from '@/components/NavigateButtons';
import { trailImage } from '@/lib/buildTrailData';
import { formatDuration } from '@/lib/familyTrails';
import { trailLengthKm } from '@/lib/trailLength';
import { LEVELS, levelOf } from '@/lib/levels';
import { LEVEL_STYLES } from '@/components/levelStyles';
import { walksOf } from '@/lib/walks';
import { mapRoutes } from '@/lib/routes';
import TrailCaution from '@/components/TrailCaution';
import TrailWalks from '@/components/TrailWalks';
import RouteCrossings from '@/components/RouteCrossings';
import ComePrepared from '@/components/ComePrepared';
import { trailNavigation, trailPin } from '@/lib/trailNavigation';
import WeatherWidget from '@/components/WeatherWidget';
import NearbyAttractions from '@/components/NearbyAttractions';
import { attractionsNearTrail } from '@/lib/attractionSource';
import { placesAlongTrail } from '@/lib/placesSource';
import NParksFacilities from '@/components/NParksFacilities';
import HeritageTrees from '@/components/HeritageTrees';
import NatureNotes from '@/components/NatureNotes';
import { natureNote } from '@/lib/natureNotes';
import { mrtNearTrail } from '@/lib/mrtSource';
import FromTheMrt from '@/components/FromTheMrt';
import TrackTrailOpened from '@/components/TrackTrailOpened';
import { datasetUpdatedMonth } from '@/lib/openDataSources';
import { linkSource } from '@/lib/usefulLinks';
import { SITE_NAME, summarise } from '@/lib/site';
import { trailJsonLd } from '@/lib/structuredData';
import JsonLd from '@/components/JsonLd';

const getTrail = cache((id: number) =>
  prisma.trail.findUnique({ where: { id } })
);

type Props = { params: Promise<{ id: string }> };

// Re-render at least hourly, so NParks closures appear and drop off on the
// dates in lib/closures.ts without a redeploy.
export const revalidate = 3600;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  const trail = await getTrail(parseInt(id));
  if (!trail) return { title: 'Trail not found', robots: { index: false } };
  const description = summarise(trail.description);
  // Link previews (WhatsApp, Telegram, social) show the trail's own photo;
  // trails without one fall back to the site-wide image in app/opengraph-image.tsx.
  const photo = trailImage(trailMetadata[trail.name]);
  const images = photo ? [{ url: photo, alt: trail.name }] : undefined;
  return {
    title: trail.name,
    description,
    alternates: { canonical: `/trails/${trail.id}` },
    // openGraph replaces the layout's whole openGraph object, so repeat the site fields
    openGraph: { siteName: SITE_NAME, locale: 'en_SG', type: 'website', title: trail.name, description, url: `/trails/${trail.id}`, images },
    twitter: { card: 'summary_large_image', title: trail.name, description, images },
  };
}

export default async function TrailPage({ params }: Props) {
  const { id } = await params;
  const numId = parseInt(id);
  if (isNaN(numId)) notFound();

  const trail = await getTrail(numId);
  if (!trail) notFound();
  const shownKm = trailLengthKm(trail);

  const meta = trailMetadata[trail.name] ?? {};
  const heroImage = trailImage(meta);
  const storedPoint = trail.lat !== null && trail.lng !== null ? { lat: trail.lat, lng: trail.lng } : null;
  // Some rows hold the island's centre or a point off the trail; trailPin fixes those.
  const mapPoint = trailPin(trail.name, storedPoint);
  const navigation = trailNavigation(trail.name, mapPoint);
  const [nearby, mrt, along] = await Promise.all([
    attractionsNearTrail(trail.name, mapPoint), mrtNearTrail(trail.name, mapPoint), placesAlongTrail(trail.name),
  ]);
  const amenities = trailAmenities(trail, along?.counts ?? null);
  const regionKey = primaryRegion(trail);

  const apiKey = process.env.GOOGLE_MAPS_API_KEY ?? '';

  const level = levelOf(trail.difficulty);
  const walks = walksOf(trail.name);
  const crossings = mapRoutes().find(r => r.trail === trail.name)?.crossings ?? [];
  const advancedWalk = walks.find(walk => walk.level === 'advanced')?.name ?? null;

  const closures = currentClosures(trail.name);
  const closure = closureLevel(trail);

  return (
    <div>
      <JsonLd data={trailJsonLd(trail, mapPoint, heroImage)} />
      <TrackTrailOpened trail={trail.name} />
      {/* Breadcrumb */}
      <div className="container mx-auto px-4 py-2.5">
        <nav aria-label="breadcrumb">
          <ol className="flex items-center gap-2 text-sm text-gray-500">
            <li><Link href="/" className="text-brand-dark hover:underline">Home</Link></li>
            <li className="text-gray-400" aria-hidden="true">/</li>
            <li><Link href={`/explore?trail=${trail.id}`} className="text-brand-dark hover:underline">Explore</Link></li>
            <li className="text-gray-400" aria-hidden="true">/</li>
            <li className="text-gray-600 truncate max-w-[200px]">{trail.name}</li>
          </ol>
        </nav>
      </div>

      {/* Hero */}
      <div className="relative w-full h-[320px] md:h-[420px] overflow-hidden mb-6">
        {heroImage ? (
          // next/image serves a resized WebP/AVIF for the screen, and priority
          // starts the download early because this is the largest thing on the page.
          <Image src={heroImage} alt="" fill priority sizes="100vw" className="object-cover brightness-[0.65]" />
        ) : (
          <div aria-hidden="true" className="h-full w-full bg-gradient-to-br from-brand-deep to-brand-mid" />
        )}
        <div className="absolute bottom-0 left-0 right-0 px-8 pb-6 flex flex-col gap-2">
          {closure === 'whole' ? (
            <span className="inline-block self-start px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wide bg-red-600 bg-opacity-90 text-white">
              Trail Closed
            </span>
          ) : closure === 'part' ? (
            <span className="inline-block self-start px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wide bg-amber-600 bg-opacity-90 text-white">
              Section closed
            </span>
          ) : meta.headerSubtext ? (
            <span className="inline-block self-start px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wide bg-brand-light bg-opacity-90 text-white">
              {meta.headerSubtext}
            </span>
          ) : null}
          <h1 className="text-white text-3xl md:text-5xl font-extrabold drop-shadow-lg">{trail.name}</h1>
          {level && (
            <span className={`inline-block self-start px-3 py-1 rounded-full text-xs font-bold text-white ${LEVEL_STYLES[level].solid}`}>
              <i className={`fas ${LEVEL_STYLES[level].icon} mr-1`} aria-hidden="true" />
              {LEVELS[level].label}
            </span>
          )}
        </div>
      </div>

      {heroImage && meta.imageCredit && <PhotoCredit credit={meta.imageCredit} />}

      {/* Closures: the database's own, then NParks' notices (lib/closures.ts) */}
      <TrailClosures
        isActive={trail.isActive}
        closureReason={trail.closureReason}
        closureUntil={trail.closureUntil}
        closures={closures}
      />

      {/* Stat cards */}
      <div className="container mx-auto px-4 mb-6">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          {[
            { icon: 'fas fa-route',       label: 'Distance',     value: shownKm ? `${shownKm} km` : '—' },
            { icon: 'fas fa-clock',       label: 'Est. Duration', value: formatDuration(trail.estimatedHours) ?? '—' },
            { icon: 'fas fa-mountain',    label: 'Level',         value: level ? LEVELS[level].label : '—', extraClass: level ? LEVEL_STYLES[level].text : '' },
            { icon: 'fas fa-shoe-prints', label: 'Terrain',       value: trail.terrainType ?? '—' },
          ].map(s => (
            <div key={s.label} className="bg-white border border-gray-200 rounded-xl p-4 text-center">
              <i className={`${s.icon} text-brand-light text-2xl block mb-2`} aria-hidden="true" />
              <div className="text-xs uppercase tracking-wider text-gray-500 mb-1">{s.label}</div>
              <div className={`font-bold text-[#2D3748] ${s.extraClass ?? ''}`}>{s.value}</div>
            </div>
          ))}
        </div>
        {level && (
          <p className="mt-3 text-sm text-gray-600">
            <strong className={LEVEL_STYLES[level].text}>{LEVELS[level].label}:</strong> {LEVELS[level].means}
          </p>
        )}
        {meta.caution && <TrailCaution caution={meta.caution} />}
      </div>

      {(level === 'advanced' || advancedWalk) && <ComePrepared walk={advancedWalk} />}

      {/* Getting there: hands off to Google Maps on the phone */}
      <div className="container mx-auto px-4 mb-6">
        <section className="bg-white border border-gray-200 rounded-xl p-4 sm:p-6" aria-labelledby="get-there">
          <div className="flex flex-wrap items-baseline justify-between gap-2 mb-3">
            <h2 id="get-there" className="text-xl font-bold text-brand-dark">Get there</h2>
            <Link href={`/explore?trail=${trail.id}`} className="text-sm font-semibold text-brand-dark underline underline-offset-4">
              See it on the trail map
            </Link>
          </div>
          {navigation ? (
            <NavigateButtons name={trail.name} navigation={navigation} startId={closure === 'whole' ? undefined : trail.id} />
          ) : (
            <p className="text-sm text-gray-600">We don&apos;t have a start point for this trail yet.</p>
          )}
          <FromTheMrt trail={trail.name} stations={mrt} updated={datasetUpdatedMonth('exits')} />
        </section>
      </div>

      {/* Main layout */}
      <div className="container mx-auto px-4">
        <div className="flex flex-col lg:flex-row gap-6">

          {/* Left column */}
          <div className="lg:w-7/12 space-y-5">

            {/* About */}
            {trail.description && (
              <section className="bg-white border border-gray-200 rounded-xl p-6">
                <h2 className="text-xl font-bold text-brand-dark border-b-2 border-brand-pale pb-2 mb-4">About this trail</h2>
                <p className="text-[#2D3748]">{trail.description}</p>
              </section>
            )}

            <TrailWalks walks={walks} />

            <RouteCrossings crossings={crossings} />

            {/* What to expect */}
            <section className="bg-white border border-gray-200 rounded-xl p-6">
              <h2 className="text-xl font-bold text-brand-dark border-b-2 border-brand-pale pb-2 mb-4">What you&apos;ll see</h2>
              <div className="flex flex-wrap gap-2 mb-3">
                {trail.forestedTrail && (
                  <span className="px-3 py-1.5 rounded-full text-sm bg-brand-pale text-brand-dark border border-[#c3e08c]">
                    <i className="fas fa-tree mr-1" aria-hidden="true" />Forested Trail
                  </span>
                )}
                {trail.casualWalk && (
                  <span className="px-3 py-1.5 rounded-full text-sm bg-brand-pale text-brand-dark border border-[#c3e08c]">
                    <i className="fas fa-walking mr-1" aria-hidden="true" />Casual Walk
                  </span>
                )}
                {trail.floraFaunaSpotting && (
                  <span className="px-3 py-1.5 rounded-full text-sm bg-brand-pale text-brand-dark border border-[#c3e08c]">
                    <i className="fas fa-leaf mr-1" aria-hidden="true" />Flora &amp; Fauna
                  </span>
                )}
                {trail.wildlifeSpotting && (
                  <span className="px-3 py-1.5 rounded-full text-sm bg-brand-pale text-brand-dark border border-[#c3e08c]">
                    <i className="fas fa-paw mr-1" aria-hidden="true" />Wildlife
                  </span>
                )}
                {!trail.forestedTrail && !trail.casualWalk && !trail.floraFaunaSpotting && !trail.wildlifeSpotting && (
                  <span className="text-gray-600 text-sm">No sightings data yet.</span>
                )}
              </div>
              {trail.elevationGainM && (
                <p className="text-gray-500 text-sm">
                  <i className="fas fa-level-up-alt mr-1" aria-hidden="true" />Elevation gain: <strong>{trail.elevationGainM}m</strong>
                </p>
              )}
            </section>

            {/* Getting there */}
            <section className="bg-white border border-gray-200 rounded-xl p-6">
              <h2 className="text-xl font-bold text-brand-dark border-b-2 border-brand-pale pb-2 mb-4">Getting There</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="flex items-center gap-3 bg-gray-50 rounded-xl p-4">
                  <i className="fas fa-train text-2xl text-brand-light flex-shrink-0" aria-hidden="true" />
                  <div>
                    <div className="text-xs uppercase tracking-wider text-gray-500">Nearest MRT</div>
                    <div className="font-semibold text-[#2D3748]">{trail.nearestMRT ?? 'Not recorded yet'}</div>
                  </div>
                </div>
                <div className="flex items-center gap-3 bg-gray-50 rounded-xl p-4">
                  <i className="fas fa-parking text-2xl text-brand-light flex-shrink-0" aria-hidden="true" />
                  <div>
                    <div className="text-xs uppercase tracking-wider text-gray-500">Carpark</div>
                    <div className="font-semibold text-[#2D3748]">{trail.parkingAvail ?? 'Not recorded yet'}</div>
                  </div>
                </div>
              </div>
            </section>

            {/* Facilities */}
            <section className="bg-white border border-gray-200 rounded-xl p-6">
              <h2 className="text-xl font-bold text-brand-dark border-b-2 border-brand-pale pb-2 mb-4">Facilities &amp; Accessibility</h2>
              {amenities.available.length + amenities.missing.length > 0 && (
                <ul className="flex flex-wrap gap-2">
                  {amenities.available.map(f => (
                    <li key={f.column} className="px-3 py-1.5 rounded-full text-sm border bg-brand-pale text-[#2E7D32] border-[#c3e08c]">
                      <i className={`${f.icon} mr-1`} aria-hidden="true" />
                      {f.label} <span aria-hidden="true">✓</span>
                    </li>
                  ))}
                  {amenities.missing.map(f => (
                    <li key={f.column} className="px-3 py-1.5 rounded-full text-sm border bg-gray-50 text-gray-700 border-gray-300">
                      <i className={`${f.icon} mr-1`} aria-hidden="true" />
                      {f.no}
                    </li>
                  ))}
                </ul>
              )}
              {amenities.unrecorded.length > 0 && (
                <p className="mt-3 text-sm text-gray-600">
                  Not recorded yet: {amenities.unrecorded.map(f => f.label.toLowerCase()).join(', ')}. Check before you go.
                </p>
              )}
              <NParksFacilities counts={along?.counts ?? null} updated={datasetUpdatedMonth('facilities')} />
            </section>

            <NatureNotes note={natureNote(trail.name)} />

            <HeritageTrees trees={along?.trees ?? []} updated={datasetUpdatedMonth('trees')} />

            {/* Nearby attractions: STB's Tourist Attractions, numbered like the map pins */}
            <NearbyAttractions
              attractions={nearby.attractions}
              fromLines={nearby.fromLines}
              updated={datasetUpdatedMonth('attractions')}
            />

            {/* Guide link, with who publishes it */}
            <section className="bg-white border border-gray-200 rounded-xl p-6" aria-labelledby="plan-more">
              <h2 id="plan-more" className="text-xl font-bold text-brand-dark border-b-2 border-brand-pale pb-2 mb-4">
                <i className="fas fa-book-open mr-2" aria-hidden="true" />Plan your visit
              </h2>
              <div className="flex flex-wrap items-center gap-3">
                {meta.trailGuideUrl && (
                  <a
                    href={meta.trailGuideUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex min-h-11 items-center gap-2 px-5 py-2 rounded-[15px] bg-brand-dark text-white font-medium hover:bg-brand-mid transition-colors"
                  >
                    <i className="fas fa-external-link-alt" aria-hidden="true" />
                    Trail guide
                    <span className="text-white/70 text-sm">· {linkSource(meta.trailGuideUrl).publisher}</span>
                    <span className="sr-only">(opens in a new tab)</span>
                  </a>
                )}
                <Link
                  href="/useful-links"
                  className="inline-flex min-h-11 items-center gap-2 px-5 py-2 rounded-[15px] border-2 border-brand-dark text-brand-dark font-medium hover:bg-brand-pale transition-colors"
                >
                  <i className="fas fa-link" aria-hidden="true" />Weather, closures and more
                </Link>
              </div>
            </section>
          </div>

          {/* Right column */}
          <div className="lg:w-5/12 space-y-5">
            {/* Map */}
            {mapPoint && apiKey && (
              <section className="bg-white border border-gray-200 rounded-xl p-6">
                <h2 className="text-xl font-bold text-brand-dark border-b-2 border-brand-pale pb-2 mb-4">Trail Location</h2>
                <TrailMap
                  lat={mapPoint.lat}
                  lng={mapPoint.lng}
                  trailName={trail.name}
                  apiKey={apiKey}
                  places={nearby.attractions.map(a => ({ name: a.name, lat: a.lat, lng: a.lng }))}
                  mrt={mrt.map(m => ({
                    label: `${m.station}${m.exit ? `, ${m.exit}` : ''}`,
                    exit: { lat: m.lat, lng: m.lng },
                    join: m.join,
                  }))}
                />
                <p className="text-gray-600 text-xs mt-2">
                  <i className="fas fa-map-marker-alt mr-1" aria-hidden="true" />
                  {mapPoint.lat.toFixed(5)}, {mapPoint.lng.toFixed(5)}
                </p>
              </section>
            )}

            {/* Weather */}
            <section className="bg-white border border-gray-200 rounded-xl p-6">
              <h2 className="text-xl font-bold text-brand-dark border-b-2 border-brand-pale pb-2 mb-4">
                <i className="fas fa-cloud-sun mr-2" aria-hidden="true" />Should you hike today?
              </h2>
              <WeatherWidget
                lat={mapPoint?.lat ?? null}
                lng={mapPoint?.lng ?? null}
                regionKey={regionKey}
                closure={closure}
                closureReason={trail.closureReason}
              />
            </section>
          </div>

        </div>
      </div>
    </div>
  );
}
