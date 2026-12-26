import Link from 'next/link';

const links = [
  { href: '/explore', label: 'Explore trails' },
  { href: '/useful-links', label: 'Useful links' },
  { href: '/about-me', label: 'About' },
  { href: '/about-me#measuring', label: 'What we measure' },
];

export default function Footer() {
  const year = new Date().getFullYear();

  return (
    <footer className="mt-8 border-t border-brand-dark/10">
      <div className="container mx-auto flex flex-col gap-3 px-4 py-6 text-sm text-ink/70 md:flex-row md:items-center md:justify-between">
        <p>
          <span className="font-semibold text-brand-dark">Hikelah!</span> Easy Singapore trails for families. © {year}
        </p>
        <nav aria-label="Footer">
          <ul className="flex flex-wrap gap-x-5 gap-y-1">
            {links.map(link => (
              <li key={link.href}>
                <Link href={link.href} className="hover:text-brand-dark hover:underline">
                  {link.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      </div>
      <p className="container mx-auto px-4 pb-6 text-xs text-ink/70">
        Hikelah is an independent community project, not a government service. Trail details are a guide, so{' '}
        <Link href="/useful-links#before-you-go" className="underline hover:text-brand-dark">
          check for closures
        </Link>{' '}
        before you go.
      </p>
    </footer>
  );
}
