import type { Config } from 'tailwindcss';

const config: Config = {
  content: [
    './app/**/*.{ts,tsx}',
    './components/**/*.{ts,tsx}',
  ],
  theme: {
    extend: {
      colors: {
        brand: {
          dark:  '#3D550C',
          mid:   '#4A7212',
          light: '#6BA51A',
          pale:  '#f0f7e6',
          bg:    '#FFF9EC',
          deep:  '#24380A',
        },
        sun: {
          DEFAULT: '#F6B93B',
          light:   '#FAD27A',
        },
        // The header's leaf green, its hairlines, and the footer's paler one.
        leaf: { DEFAULT: '#CBDBA3', line: '#A8BC7B', mist: '#E9F0D8' },
        ink: '#1F2A14',
      },
      fontFamily: {
        sans: ['var(--font-sans)', 'sans-serif'],
        // Both variables are set on <html> by app/fonts.ts
        display: ['var(--font-display)', 'var(--font-sans)', 'sans-serif'],
      },
    },
  },
  plugins: [],
};

export default config;
