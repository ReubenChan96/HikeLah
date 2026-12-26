import { defineConfig, devices } from '@playwright/test';

// Browser tests: the main journeys at phone size (docs/browser-tests.md).

const PORT = 3100;

export default defineConfig({
  testDir: 'tests/browser',
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  reporter: process.env.CI ? [['github'], ['list']] : 'list',
  use: {
    // Android Chrome, narrowed to a common iPhone width.
    ...devices['Pixel 7'],
    viewport: { width: 390, height: 844 },
    baseURL: `http://localhost:${PORT}`,
    locale: 'en-SG',
    timezoneId: 'Asia/Singapore',
    contextOptions: { reducedMotion: 'reduce' },
    trace: 'retain-on-failure',
  },
  webServer: {
    command: `npx next start -p ${PORT}`,
    url: `http://localhost:${PORT}/useful-links`,
    // Always our own server: one already running could be reading the live database.
    reuseExistingServer: false,
    env: {
      // Set here so a developer's .env can never point these tests at the live
      // database, and so the result is the same with and without a map key.
      DATABASE_URL: 'postgresql://ci:ci@localhost:5432/ci',
      GOOGLE_MAPS_API_KEY: '',
    },
  },
});
