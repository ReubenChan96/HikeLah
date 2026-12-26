import Image from 'next/image';

// A trail's photo, or a plain leaf tile when we don't have one yet.
export default function TrailPhoto({
  src,
  sizes,
  className = '',
}: {
  src: string | null;
  sizes: string;
  className?: string;
}) {
  return (
    <div className={`relative overflow-hidden bg-brand-pale ${className}`}>
      {src ? (
        <Image src={src} alt="" fill sizes={sizes} className="object-cover" />
      ) : (
        <div className="flex h-full w-full items-center justify-center text-brand-light/70" aria-hidden="true">
          <i className="fas fa-leaf text-2xl" aria-hidden="true" />
        </div>
      )}
    </div>
  );
}
