'use client';

import { useState, useRef, useEffect } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { usePathname } from 'next/navigation';
import LineIcon, { type IconName } from './LineIcon';

const navLinks: { href: string; label: string; icon: IconName }[] = [
  { href: '/explore', label: 'Explore', icon: 'compass' },
  { href: '/useful-links', label: 'Useful links', icon: 'bookmark' },
  { href: '/about-me', label: 'About', icon: 'info' },
];

const focusRing =
  'focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-[3px] focus-visible:outline-brand-dark';

/** The header on every page. Its height is --header-h in app/globals.css: change both together. */
export default function Navbar() {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();
  const buttonRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLUListElement>(null);

  const current = (href: string) => (pathname.startsWith(href) ? 'page' : undefined);

  // Move focus to first menu link when menu opens
  useEffect(() => {
    if (open) menuRef.current?.querySelector<HTMLAnchorElement>('a')?.focus();
  }, [open]);

  // Escape closes menu and restores focus to hamburger button
  useEffect(() => {
    if (!open) return;
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        setOpen(false);
        buttonRef.current?.focus();
      }
    }
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [open]);

  return (
    <header className="sticky top-0 z-40 border-b border-leaf-line bg-leaf text-brand-deep">
      <div className="mx-auto flex h-[calc(var(--header-h)_-_1px)] max-w-[1240px] items-center justify-between gap-6 px-5">
        <Link
          href="/"
          onClick={() => setOpen(false)}
          aria-label="Hikelah home. Walking trails across Singapore"
          className={`flex items-center gap-3 min-[861px]:gap-[18px] ${focusRing}`}
        >
          <Image
            src="/assets/img/hikelah-logo.webp"
            alt=""
            width={662}
            height={214}
            priority
            unoptimized
            className="h-[46px] w-auto min-[861px]:h-[58px]"
          />
          <span className="border-l border-[#8FA661] pl-3 text-sm font-medium leading-[18px] min-[861px]:pl-[18px] min-[861px]:text-base min-[861px]:leading-[21px]">
            Walking trails
            <br />
            across Singapore
          </span>
        </Link>

        <nav aria-label="Main" className="-mr-[18px] hidden min-[861px]:block">
          <ul className="flex gap-3">
            {navLinks.map(link => (
              <li key={link.href}>
                <Link
                  href={link.href}
                  aria-current={current(link.href)}
                  className={`group inline-flex min-h-12 items-center gap-[9px] px-[18px] text-[19px] font-semibold ${focusRing}`}
                >
                  <LineIcon name={link.icon} size={22} strokeWidth={1.9} className="text-brand-dark" />
                  <span
                    className={`bg-[linear-gradient(currentColor,currentColor)] bg-[position:0_100%] bg-no-repeat py-1 transition-[background-size] duration-300 ${
                      current(link.href)
                        ? 'bg-[length:100%_3px]'
                        : 'bg-[length:0_3px] group-hover:bg-[length:100%_3px] group-focus-visible:bg-[length:100%_3px]'
                    }`}
                  >
                    {link.label}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        <button
          ref={buttonRef}
          type="button"
          className={`-mr-2.5 flex h-12 w-12 items-center justify-center min-[861px]:hidden ${focusRing}`}
          onClick={() => setOpen(o => !o)}
          aria-label={open ? 'Close menu' : 'Open menu'}
          aria-expanded={open}
          aria-controls="phone-menu"
        >
          <LineIcon name={open ? 'close' : 'menu'} size={28} strokeWidth={2.2} />
        </button>
      </div>

      {open && (
        <nav id="phone-menu" aria-label="Main" className="absolute inset-x-0 top-full border-b border-leaf-line bg-leaf px-5 pb-5 shadow-lg min-[861px]:hidden">
          <ul ref={menuRef}>
            {navLinks.map(link => (
              <li key={link.href} className="border-t border-leaf-line">
                <Link
                  href={link.href}
                  aria-current={current(link.href)}
                  onClick={() => setOpen(false)}
                  className={`flex min-h-[60px] items-center gap-3.5 font-display text-2xl font-semibold aria-[current=page]:underline aria-[current=page]:decoration-[3px] aria-[current=page]:underline-offset-8 ${focusRing}`}
                >
                  <LineIcon name={link.icon} size={26} strokeWidth={1.9} className="text-brand-dark" />
                  {link.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      )}
    </header>
  );
}
