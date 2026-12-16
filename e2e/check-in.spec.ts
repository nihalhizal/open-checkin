import { expect, test } from '@playwright/test';
import { expectNoA11yViolations } from './a11y';
import { calmSeatFeed, findBooking, goToSeats, useEnglish } from './helpers';

test.beforeEach(async ({ page }) => {
  await useEnglish(page);
  await calmSeatFeed(page);
});

const FREE_SEAT = /^Seat \d+[A-F], \w+, included in your fare, available$/;

test('checks in end to end and prints a boarding pass', async ({ page }) => {
  await goToSeats(page, 'orvenna', 'ORV9CF', 'Kaya');
  const seatId = await page
    .getByRole('button', { name: FREE_SEAT })
    .first()
    .getAttribute('data-seat');
  await page.locator(`[data-seat="${seatId}"]`).click();
  await expect(page.getByRole('timer')).toBeVisible();
  await page.getByRole('button', { name: 'Continue to review' }).click();

  await expect(page.getByRole('heading', { level: 1, name: 'Review and check in' })).toBeVisible();
  await expectNoA11yViolations(page);

  // The statement is required: submitting without it keeps the user here.
  await page.getByRole('button', { name: 'Check in' }).click();
  await expect(page.getByText('Confirm the dangerous goods statement to check in.')).toBeVisible();
  await expect(page.getByRole('checkbox')).toBeFocused();

  await page.getByRole('checkbox').check();
  await page.getByRole('button', { name: 'Check in' }).click();

  await expect(page).toHaveURL(/\/orvenna\/boarding-pass$/);
  const pass = page.getByRole('article', { name: 'Boarding pass for Emre Kaya' });
  await expect(pass).toContainText(seatId!);
  await expect(pass).toContainText('Demo boarding pass. Not valid for travel.');
  await expectNoA11yViolations(page);

  // Print view: only the passes, without header, progress or buttons.
  await page.emulateMedia({ media: 'print' });
  await expect(page.getByRole('banner')).toBeHidden();
  await expect(page.getByRole('button', { name: 'Print boarding passes' })).toBeHidden();
  await expect(pass).toBeVisible();
  await page.emulateMedia({ media: 'screen' });

  // Check-in is done: going back to seats lands on the boarding pass again.
  await page.goBack();
  await expect(page).toHaveURL(/\/orvenna\/boarding-pass$/);
});

test('assigns free random seats on a low-cost airline', async ({ page }) => {
  await findBooking(page, 'pikko', 'PKK4LW', 'Aydın');
  await page.getByRole('checkbox', { name: 'Ece Aydın' }).uncheck();
  await page.getByRole('button', { name: 'Continue to seats' }).click();
  await page.getByRole('button', { name: 'Skip: get a free random seat' }).click();
  await page.getByRole('button', { name: 'Skip: get a free random seat' }).click();
  await page.getByRole('button', { name: 'Continue to review' }).click();

  await expect(page.getByText('Free seat, assigned at check-in')).toHaveCount(2);
  await page.getByRole('checkbox').check();
  await page.getByRole('button', { name: 'Check in' }).click();

  await expect(page).toHaveURL(/\/pikko\/boarding-pass$/);
  const passes = page.getByRole('article');
  await expect(passes).toHaveCount(2);
  await expect(passes.first()).toContainText('Seat assigned by the airline');
  await expectNoA11yViolations(page);
});

test('shows the boarding pass in Turkish with local times', async ({ page }) => {
  await goToSeats(page, 'orvenna', 'ORV9CF', 'Kaya');
  await page.getByRole('button', { name: FREE_SEAT }).first().click();
  await expect(page.getByRole('timer')).toBeVisible();
  await page.getByRole('button', { name: 'Continue to review' }).click();
  await page.getByRole('checkbox').check();
  await page.getByRole('button', { name: 'Check in' }).click();
  await expect(page).toHaveURL(/\/orvenna\/boarding-pass$/);

  await page.getByRole('button', { name: 'Türkçe' }).click();

  await expect(page.getByRole('heading', { level: 1, name: 'Check-in tamamlandı' })).toBeVisible();
  await expect(page.getByRole('article', { name: 'Emre Kaya için biniş kartı' })).toContainText(
    'Saatler Amsterdam yerel saatidir.',
  );
});
