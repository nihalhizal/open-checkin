import { expect, test } from '@playwright/test';
import { expectNoA11yViolations } from './a11y';

test.beforeEach(async ({ page }) => {
  // Start every test in English, independent of the brand default.
  await page.addInitScript(() => localStorage.setItem('open-checkin.locale', 'en'));
});

test('finds a booking and lists its passengers', async ({ page }) => {
  await page.goto('/');
  await expect(page).toHaveURL(/\/orvenna\/find$/);

  await page.getByLabel('Booking reference').fill('orv7k2');
  await page.getByLabel('Last name').fill('yilmaz');
  await page.getByRole('button', { name: 'Find my booking' }).click();

  await expect(page).toHaveURL(/\/orvenna\/passengers$/);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Who is checking in?');
  const passengers = page.getByRole('list', { name: 'Passengers on booking ORV7K2' });
  await expect(passengers.getByRole('listitem')).toHaveCount(2);
  await expect(page.locator('[aria-current="step"]')).toContainText('Passengers');
  await expectNoA11yViolations(page);
});

test('explains when no booking matches', async ({ page }) => {
  await page.goto('/orvenna/find');

  await page.getByLabel('Booking reference').fill('ORV7K2');
  await page.getByLabel('Last name').fill('Nobody');
  await page.getByRole('button', { name: 'Find my booking' }).click();

  await expect(page.getByRole('alert')).toContainText('We could not find a booking');
  await expect(page.getByRole('alert')).toBeFocused();
  await expectNoA11yViolations(page);
});

test('sends deep links without a booking back to the start', async ({ page }) => {
  await page.goto('/pikko/passengers');
  await expect(page).toHaveURL(/\/pikko\/find$/);
});

test('switches language at runtime', async ({ page }) => {
  await page.goto('/orvenna/find');

  await page.getByRole('button', { name: 'Türkçe' }).click();

  await expect(page.getByRole('button', { name: 'Rezervasyonumu bul' })).toBeVisible();
  await expect(page.locator('html')).toHaveAttribute('lang', 'tr');
  await expect(page).toHaveTitle(/^Rezervasyon · Orvenna Airways/);
});

for (const brand of ['orvenna', 'pikko'] as const) {
  test(`find booking page of ${brand} has no detectable a11y violations`, async ({ page }) => {
    await page.goto(`/${brand}/find`);
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();

    // Also check the validation state, which adds error colours and ARIA attributes.
    await page.getByRole('button', { name: 'Find my booking' }).click();
    await expect(page.getByText('Enter your booking reference.')).toBeVisible();

    await expectNoA11yViolations(page);
  });
}
