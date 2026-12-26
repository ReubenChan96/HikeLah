import Image from 'next/image';
import Link from 'next/link';
import { CONTACT_EMAIL } from '@/lib/site';

const columns = [
  {
    title: 'Explore',
    links: [
      { href: '/explore', label: 'All trails' },
      { href: '/explore?f=difficulty-easy', label: 'Easy trails' },
      { href: '/explore?f=type-connector', label: 'Park connectors' },
      { href: '/explore?f=type-park', label: 'Nature parks' },
    ],
  },
  {
    title: 'By region',
    links: [
      { href: '/explore?f=region-north', label: 'North' },
      { href: '/explore?f=region-south', label: 'South' },
      { href: '/explore?f=region-east', label: 'East' },
      { href: '/explore?f=region-west', label: 'West' },
      { href: '/explore?f=region-central', label: 'Central' },
    ],
  },
  {
    title: 'Plan your walk',
    links: [
      { href: '/useful-links#before-you-go', label: 'Weather and closures' },
      { href: '/useful-links#guided-walks', label: 'Guided walks' },
      { href: '/useful-links#wildlife', label: 'Spot wildlife, safely' },
      { href: '/useful-links#trail-manners', label: 'Be a good trail guest' },
    ],
  },
  {
    title: 'Hikelah',
    links: [
      { href: '/about-me', label: 'About' },
      { href: '/useful-links', label: 'Useful links' },
      { href: '/about-me#measuring', label: 'What we measure' },
      { href: `mailto:${CONTACT_EMAIL}`, label: 'Email us' },
    ],
  },
];

export default function Footer() {
  const year = new Date().getFullYear();

  return (
    <footer className="mt-24 bg-leaf-mist text-base leading-[26px] text-ink">
      <div className="mx-auto flex max-w-[1240px] flex-wrap gap-x-[72px] gap-y-12 px-5 pt-[72px]">
        <div className="max-w-xs flex-[1_1_260px]">
          <Link href="/" className="inline-block">
            <Image
              src="/assets/img/hikelah-logo-tagline.webp"
              alt="Hikelah, your local trail companion"
              width={662}
              height={219}
              unoptimized
              className="h-[76px] w-auto"
            />
          </Link>
          <p className="mt-[22px]">
            Trails across Singapore, with the toilets, shelters and nearest MRT marked before you set off.
          </p>
        </div>
        <div className="grid min-w-0 flex-[3_1_560px] grid-cols-[repeat(auto-fit,minmax(145px,1fr))] gap-x-7 gap-y-9">
          {columns.map(column => (
            <nav key={column.title} aria-label={column.title}>
              <h2 className="mb-2 font-display text-xl font-semibold text-brand-deep">{column.title}</h2>
              <ul>
                {column.links.map(link => (
                  <li key={link.href}>
                    <Link
                      href={link.href}
                      className="inline-flex min-h-10 items-center text-brand-dark underline-offset-[5px] hover:text-brand-deep hover:underline"
                    >
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
          ))}
        </div>
      </div>
      <div className="mx-auto max-w-[1240px] px-5 pb-8 pt-14">
        <div className="flex flex-wrap justify-between gap-x-8 gap-y-1.5 border-t border-[#C5D1A6] pt-[22px] text-sm leading-[22px]">
          <span>© {year} Hikelah</span>
          <span>
            An independent community project, not a government service. Trail details are a guide, so{' '}
            <Link href="/useful-links#before-you-go" className="text-brand-dark underline underline-offset-2">
              check for closures
            </Link>{' '}
            before you go.
          </span>
        </div>
      </div>
    </footer>
  );
}
