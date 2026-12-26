import { expect, test } from '@playwright/test';
import { openTrailList, openTrailPage, picture, SAMPLE_WEATHER } from './phone';

// Three journeys a parent makes on a phone. The Google map needs a key that
// these tests don't have, so nothing here checks lines, pins or the map's
// look: see "What they can't see" in docs/browser-tests.md.

const EASY_WALK = 'Bukit Batok Nature Park Walking Trail'; // tests/browser/seed.sql
const LONG_WALK = 'Bukit Timah to Mandai';
const RIDGE_WALK = 'Mount Faber to Labrador';

test.beforeEach(async ({ context }) => {
  await context.route('**/api/weather?*', route => route.fulfill({ json: SAMPLE_WEATHER }));
  await context.route('https://www.google.com/**', route => route.fulfill({ body: 'Google Maps would open here' }));
});

test('someone looking for an easy walk can find one in Explore', async ({ page }) => {
  await openTrailList(page);
  await expect(page.getByRole('button', { name: LONG_WALK })).toBeVisible();

  await page.getByRole('button', { name: 'Basic', exact: true }).tap();
  await expect(page.getByRole('button', { name: LONG_WALK })).toBeHidden();
  await expect(page.getByRole('button', { name: EASY_WALK })).toBeInViewport();
  await picture(page, '1-explore-basic-trails');

  await page.getByRole('button', { name: EASY_WALK }).tap();
  await expect(page.getByRole('heading', { name: EASY_WALK })).toBeInViewport();
  await picture(page, '2-explore-trail-open-NO-GOOGLE-MAP');
});

test('a trail page answers how long, how hard and how to get there', async ({ page }) => {
  await openTrailPage(page, RIDGE_WALK);
  await expect(page.getByText('8.2 km', { exact: true })).toBeVisible();
  await expect(page.getByText('Intermediate', { exact: true }).first()).toBeVisible();
  await expect(page.getByRole('link', { name: /walk there from harbourfront mrt/i })).toBeVisible();
  await expect(page.getByText(SAMPLE_WEATHER.advice.headline)).toBeVisible();

  // Nothing sticks out past the edge of the phone.
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  expect(overflow).toBe(0);
  await picture(page, '3-trail-page-NO-GOOGLE-MAP', { fullPage: true });
});

test('from a trail page you can reach its place on the map and directions to the start', async ({ page, context }) => {
  await openTrailPage(page, RIDGE_WALK);

  await page.getByRole('link', { name: 'See it on the trail map' }).tap();
  await expect(page).toHaveURL(/\/explore\?trail=\d+$/);
  await expect(page.getByRole('heading', { name: RIDGE_WALK })).toBeInViewport();
  // Proves the picture shows no real map. If this fails, a key has reached the tests.
  await expect(page.getByText('The map needs a Google Maps key')).toBeVisible();
  await picture(page, '4-trail-on-explore-NO-GOOGLE-MAP');

  const newTab = context.waitForEvent('page');
  await page.getByRole('link', { name: /^(get )?directions/i }).tap();
  await expect(await newTab).toHaveURL(
    url => url.pathname === '/maps/dir/' && url.searchParams.get('destination') === 'HarbourFront MRT Station, Singapore',
  );
});
