import { OSM_CREDIT } from '@/lib/openDataSources';

/** OpenStreetMap's licence asks for this wherever a line drawn from its data shows. */
export default function OsmCredit({ className }: { className?: string }) {
  return (
    <p className={className}>
      Paths{' '}
      <a href={OSM_CREDIT.url} target="_blank" rel="noopener noreferrer" className="underline underline-offset-2">
        {OSM_CREDIT.text}
      </a>
    </p>
  );
}
