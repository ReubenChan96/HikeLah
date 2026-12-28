import type { PhotoCredit as Credit } from '@/types/trail';

const MONTH = new Intl.DateTimeFormat('en-SG', { month: 'long', year: 'numeric', timeZone: 'UTC' });

// The credit Creative Commons licences ask for: author, source, licence and
// that we changed it. On a trail photo, the month tells visitors how old the view is.
export default function PhotoCredit({
  credit,
  changes = 'cropped',
  className = 'container mx-auto -mt-4 mb-6 px-4',
}: {
  credit: Omit<Credit, 'taken'> & Partial<Pick<Credit, 'taken'>>;
  changes?: string;
  className?: string;
}) {
  const link = 'underline underline-offset-2 hover:text-brand-dark';
  return (
    <p className={`${className} text-xs text-gray-600`}>
      <a href={credit.sourceUrl} target="_blank" rel="noopener noreferrer" className={link}>
        Photo
      </a>{' '}
      by {credit.author}, {credit.taken && `${MONTH.format(new Date(`${credit.taken}-01T00:00:00Z`))}, `}
      <a href={credit.licenseUrl} target="_blank" rel="noopener noreferrer" className={link}>
        {credit.license}
      </a>
      , {changes}
    </p>
  );
}
