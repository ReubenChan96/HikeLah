import localFont from 'next/font/local';

// Fonts live in the repo (app/fonts/), so builds never download them from Google.
// Both are variable fonts (one file covers every weight), Latin subset, from Fontsource.
// Licences: app/fonts/*-OFL.txt.

/** Body text: Inter. Sets --font-sans, which tailwind.config.ts uses for font-sans. */
export const sans = localFont({
  src: './fonts/Inter-latin-variable.woff2',
  weight: '100 900',
  variable: '--font-sans',
  display: 'swap',
});

/** Headings: Baloo 2. Sets --font-display, used by the font-display class. */
export const display = localFont({
  src: './fonts/Baloo2-latin-variable.woff2',
  weight: '400 800',
  variable: '--font-display',
  display: 'swap',
});
