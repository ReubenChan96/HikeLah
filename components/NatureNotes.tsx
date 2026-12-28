import Image from 'next/image';
import PhotoCredit from '@/components/PhotoCredit';
import { FEEDING_SOURCE, FEEDING_TIP, type NatureNote, type Spot } from '@/lib/natureNotes';
import { SPOT_PHOTOS } from '@/lib/spotPhotos';

interface Props {
  note: NatureNote | null;
}

/**
 * "What you might spot" on a trail page: a few animals and plants to look
 * out for, each with a photo to recognise it by, written for children and
 * grandparents, with the guide pages the lines come from. Nothing shows for a
 * trail with no notes.
 */
export default function NatureNotes({ note }: Props) {
  if (!note || note.spots.length === 0) return null;
  const sources = [...note.sources, FEEDING_SOURCE];
  return (
    <section className="bg-white border border-gray-200 rounded-xl p-6" aria-labelledby="what-to-spot">
      <h2 id="what-to-spot" className="text-xl font-bold text-brand-dark border-b-2 border-brand-pale pb-2 mb-1">
        <i className="fas fa-binoculars mr-2" aria-hidden="true" />What you might spot
      </h2>
      <p className="text-sm text-gray-500 mb-4">Wild animals come and go, so it&apos;s a treat, not a promise.</p>
      {/* On a phone the cards sit in one row to swipe, so the photos don't push the
          map and weather a whole screen down. Each card has links, so Tab moves along the row. */}
      <ul className="-mx-6 flex snap-x snap-proximity scroll-px-6 gap-3 overflow-x-auto px-6 pb-2 sm:mx-0 sm:grid sm:grid-cols-2 sm:overflow-visible sm:p-0">
        {note.spots.map(s => (
          // The next card peeks in, to show there's more. A card on its own fills the row.
          <SpotCard key={s.name} spot={s} className={note.spots.length > 1 ? 'w-[85%] sm:w-auto' : 'w-full sm:w-auto'} />
        ))}
      </ul>
      <ul className="mt-4 space-y-1 text-sm text-[#2D3748]">
        {note.tip && (
          <li><i className="fas fa-lightbulb mr-2 text-brand-mid" aria-hidden="true" />{note.tip}</li>
        )}
        <li><i className="fas fa-hand-paper mr-2 text-brand-mid" aria-hidden="true" />{FEEDING_TIP}</li>
      </ul>
      <p className="mt-3 text-xs text-gray-500">
        In our own words, from{' '}
        {sources.map((src, i) => (
          <span key={src.url}>
            {i > 0 && (i === sources.length - 1 ? ' and ' : ', ')}
            <a href={src.url} target="_blank" rel="noopener noreferrer" className="underline">
              {src.label}<span className="sr-only"> (opens in a new tab)</span>
            </a>
          </span>
        ))}
        .
      </p>
    </section>
  );
}

function SpotCard({ spot, className }: { spot: Spot; className: string }) {
  const photo = SPOT_PHOTOS[spot.name];
  return (
    <li className={`flex-none snap-start overflow-hidden rounded-xl bg-gray-50 ${className}`}>
      {photo && (
        // next/image waits to load each photo until it's near the screen.
        <div className="relative aspect-[3/2] bg-brand-pale">
          <Image
            src={photo.src}
            alt={photo.alt}
            fill
            sizes="(min-width: 1024px) 25vw, (min-width: 640px) 45vw, 80vw"
            className={photo.whole ? 'object-contain' : 'object-cover'}
            style={{ objectPosition: photo.position }}
          />
        </div>
      )}
      <div className="p-4">
        <span className="font-semibold text-[#2D3748]">{spot.name}</span>
        <p className="text-sm text-gray-600">{spot.line}</p>
        {photo?.shows && <p className="mt-2 text-xs text-gray-600">In the photo: {photo.shows}</p>}
        {photo && (
          <PhotoCredit credit={photo.credit} changes={photo.whole ? 'resized' : 'cropped'} className="mt-2" />
        )}
      </div>
    </li>
  );
}
