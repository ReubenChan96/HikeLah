import { expect, test } from '@playwright/test';
import { homeBanner, RELEASES } from '@/lib/releaseNotes';
import { openTrailList, openTrailPage, picture, SAMPLE_WEATHER, sidewaysScroll } from './phone';

// Six journeys a parent makes on a phone. The Google map needs a key that
// these tests don't have, so nothing here checks lines, pins or the map's
// look: see "What they can't see" in docs/browser-tests.md.

const EASY_WALK = 'Bukit Batok Nature Park Walking Trail'; // tests/browser/seed.sql
const LONG_WALK = 'Bukit Timah to Mandai';
const RIDGE_WALK = 'Mount Faber to Labrador';

test.beforeEach(async ({ context }) => {
  await context.route('**/api/weather?*', route => route.fulfill({ json: SAMPLE_WEATHER }));
  await context.route('https://www.google.com/**', route => route.fulfill({ body: 'Google Maps would open here' }));
});

test('the home page fits a phone and leads to the Basic walks', async ({ page }) => {
  await page.goto('/');
  const heading = page.getByRole('heading', { level: 1 });
  await expect(heading).toBeInViewport();
  await expect(page.getByRole('link', { name: 'Explore trails' }).first()).toBeInViewport();
  // Nothing sticks out past the edge of the phone.
  expect(await sidewaysScroll(page)).toBe(0);
  await picture(page, '0-home', { fullPage: true });

  await page.getByRole('link', { name: 'Basic trails' }).tap();
  await expect(page).toHaveURL(/\/explore\?f=level-basic$/);
  await expect(page.getByRole('button', { name: 'Basic', exact: true })).toHaveAttribute('aria-pressed', 'true');
});

test('the home page banner leads to the release notes', async ({ page }) => {
  await page.goto('/');
  const banner = page.getByRole('link', { name: /see what's new/i });
  // The banner comes down by itself after BANNER_DAYS (lib/releaseNotes.ts), and the footer link stays.
  await (homeBanner(new Date()) ? banner : page.getByRole('link', { name: "What's new" })).tap();

  await expect(page).toHaveURL(/\/whats-new$/);
  await expect(page.getByRole('heading', { level: 1, name: "What's new on Hikelah" })).toBeInViewport();
  await expect(page.getByRole('heading', { level: 2 }).first()).toHaveText(RELEASES[0].title);
  expect(await sidewaysScroll(page)).toBe(0);
  await picture(page, '5-whats-new', { fullPage: true });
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
  expect(await sidewaysScroll(page)).toBe(0);
  await picture(page, '3-trail-page-NO-GOOGLE-MAP', { fullPage: true });
});

test('a trail page shows what the animals and plants look like', async ({ page }) => {
  await openTrailPage(page, EASY_WALK);
  const section = page.getByRole('region', { name: 'What you might spot' });
  await expect(section.getByRole('img')).toHaveCount(3);

  // The cards sit side by side to swipe, and the second one peeks in to show there's more.
  const cards = section.getByRole('listitem').filter({ has: page.getByRole('img') });
  await cards.first().scrollIntoViewIfNeeded();
  await expect(cards.nth(1)).toBeInViewport();
  await expect(cards.nth(2)).not.toBeInViewport();
  const top = async (n: number) => (await cards.nth(n).boundingBox())?.y ?? NaN;
  await expect.poll(async () => (await top(1)) - (await top(0))).toBe(0);

  // The photos load as they come near the screen, so pass each one before its picture.
  for (const photo of await section.getByRole('img').all()) await photo.scrollIntoViewIfNeeded();
  await expect(section.getByRole('link', { name: 'Photo', exact: true })).toHaveCount(3);
  await expect(section.getByText('In the photo: rambutan')).toBeVisible();
  expect(await sidewaysScroll(page)).toBe(0);
  for (const n of [0, 1, 2]) {
    await cards.nth(n).scrollIntoViewIfNeeded();
    await picture(page, `6-what-to-spot-${n + 1}`);
  }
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
