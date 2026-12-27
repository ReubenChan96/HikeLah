import { expect, type Page } from '@playwright/test';
import type { WeatherReport } from '@/lib/neaClient';

/** A fixed answer, so the tests don't depend on data.gov.sg or on today's rain. */
export const SAMPLE_WEATHER: WeatherReport = {
  advice: { verdict: 'go', headline: 'Good time for a walk', reasons: ['Sample weather for the browser tests.'] },
  nowcast: { area: 'Bukit Merah', text: 'Partly Cloudy (Day)', validText: null },
  readings: {},
  today: [],
  general: null,
  updatedAt: null,
  missing: [],
};

/** Keeps a picture with the pull request (the phone-screenshots artifact). Names say when the map can't show. */
export async function picture(page: Page, name: string, options: { fullPage?: boolean } = {}) {
  await page.screenshot({ path: `phone-screenshots/${name}.png`, ...options });
}

/** How many pixels the page can scroll sideways: more than 0 means something is wider than the phone. */
export function sidewaysScroll(page: Page): Promise<number> {
  return page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
}

/** Opens Explore and pulls the trail list up over the map, the way a phone starts. */
export async function openTrailList(page: Page) {
  await page.goto('/explore');
  const list = page.getByRole('button', { name: 'List', exact: true });
  // A tap before React has started does nothing, so tap again until the sheet moves.
  await expect(async () => {
    if (await list.isVisible()) await list.tap();
    await expect(page.getByRole('button', { name: 'Map', exact: true })).toBeVisible({ timeout: 1000 });
  }).toPass();
}

/** From Explore to one trail's own page. */
export async function openTrailPage(page: Page, trail: string) {
  await openTrailList(page);
  await page.getByRole('button', { name: trail }).tap();
  await page.getByRole('link', { name: /details/i }).tap();
  await expect(page.getByRole('heading', { level: 1, name: trail })).toBeInViewport();
}
