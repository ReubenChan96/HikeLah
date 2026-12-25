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
        ink: '#1F2A14',
      },
      fontFamily: {
        sans: ['Inter', 'sans-serif'],
        // Set by next/font on pages that load Baloo 2 (the home page)
        display: ['var(--font-display)', 'Inter', 'sans-serif'],
      },
    },
  },
  plugins: [],
};

export default config;
