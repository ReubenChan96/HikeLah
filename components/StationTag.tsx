import { lineOf, STATION_CODES, type StationName } from '@/lib/stations';

/** A station the way its signs show it: each code on its line's colour, then the name. */
export default function StationTag({ station, className = '' }: { station: StationName; className?: string }) {
  return (
    <span className={`inline-flex items-center gap-1.5 whitespace-nowrap font-semibold ${className}`}>
      <span className="inline-flex overflow-hidden rounded-md">
        {STATION_CODES[station].map(code => {
          const { name, colour, text } = lineOf(code);
          return (
            <span key={code} title={name} className="px-1.5 text-[0.8em] leading-[1.6]" style={{ background: colour, color: text }}>
              {code}{' '}
            </span>
          );
        })}
      </span>
      {station}{' '}
    </span>
  );
}
