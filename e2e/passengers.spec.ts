import { expect, test } from '@playwright/test';
import { expectNoA11yViolations } from './a11y';
import { findBooking, useEnglish } from './helpers';

test.beforeEach(async ({ page }) => useEnglish(page));

test('completes missing passport details and continues to seats', async ({ page }) => {
  await findBooking(page, 'orvenna', 'ORV7K2', 'Yılmaz');

  const continueButton = page.getByRole('button', { name: 'Continue to seats' });
  await expect(continueButton).toHaveAttribute('aria-disabled', 'true');

  const form = page.getByRole('form', { name: 'Passport details for Can Yılmaz' });
  await form.getByRole('button', { name: 'Save details' }).click();
  await expect(form.getByText('Enter the passport number.')).toBeVisible();
  await expectNoA11yViolations(page);

  await form.getByLabel('Passport number').fill('U7654321');
  await form.getByLabel('Nationality').selectOption('TR');
  await form.getByLabel('Expiry date').fill('2031-06-30');
  await form.getByRole('button', { name: 'Save details' }).click();

  await expect(form).toBeHidden();
  await expect(page.getByRole('checkbox', { name: 'Can Yılmaz' })).toBeFocused();
  await expect(continueButton).toHaveAttribute('aria-disabled', 'false');

  await continueButton.click();
  await expect(page).toHaveURL(/\/orvenna\/seats$/);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Choose seats');
});

test('blocks seat selection by deep link until details are complete', async ({ page }) => {
  await findBooking(page, 'pikko', 'PKK4LW', 'Aydın');

  // Client-side navigation keeps the session; the guard sends us back.
  await page.evaluate(() => history.pushState({}, '', '/pikko/seats'));
  await page.evaluate(() => dispatchEvent(new PopStateEvent('popstate')));

  await expect(page).toHaveURL(/\/pikko\/passengers$/);
});

test('keeps an infant together with the accompanying adult', async ({ page }) => {
  await findBooking(page, 'orvenna', 'ORV3IN', 'Demir');

  await page.getByRole('checkbox', { name: 'Elif Demir' }).uncheck();
  await expect(page.getByRole('checkbox', { name: 'Deniz Demir' })).not.toBeChecked();

  await page.getByRole('checkbox', { name: 'Deniz Demir' }).check();
  await expect(page.getByRole('checkbox', { name: 'Elif Demir' })).toBeChecked();
});
