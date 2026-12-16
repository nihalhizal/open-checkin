import { expect, test } from '@playwright/test';
import { expectNoA11yViolations } from './a11y';
import { calmSeatFeed, findBooking, goToSeats, useEnglish } from './helpers';

test.beforeEach(async ({ page }) => {
  await useEnglish(page);
  await calmSeatFeed(page);
});

const FREE_SEAT = /^Seat \d+[A-F], \w+, included in your fare, available$/;

test('holds a seat and continues to review', async ({ page }) => {
  await goToSeats(page, 'orvenna', 'ORV9CF', 'Kaya');

  const seatId = await page
    .getByRole('button', { name: FREE_SEAT })
    .first()
    .getAttribute('data-seat');
  // Locate by seat number: the name changes once the seat is held.
  const seat = page.locator(`[data-seat="${seatId}"]`);
  await seat.click();

  await expect(
    page.getByRole('timer', { name: `Time left to confirm seat ${seatId}` }),
  ).toBeVisible();
  await expect(seat).toHaveAccessibleName(/chosen for Emre Kaya$/);
  await expectNoA11yViolations(page);

  await page.getByRole('button', { name: 'Continue to review' }).click();
  await expect(page).toHaveURL(/\/orvenna\/review$/);
  await expect(page.getByRole('main').getByRole('listitem')).toContainText(`Emre Kaya: ${seatId}`);
});

test('explains a seat conflict and keeps focus on the map', async ({ page }) => {
  await goToSeats(page, 'orvenna', 'ORV9CF', 'Kaya');

  const contested = page.getByRole('button', { name: /^Seat 3C,/ });
  await expect(contested).toHaveAccessibleName(/available$/);
  await contested.click();

  await expect(
    page.getByText('Seat 3C was just taken by another passenger. Please choose another seat.'),
  ).toBeVisible();
  await expect(contested).toHaveAccessibleName(/taken$/);
  await expect(contested).toBeFocused();
  await expect(page.getByRole('button', { name: 'Continue to review' })).toHaveAttribute(
    'aria-disabled',
    'true',
  );
});

test('chooses a seat with the keyboard only', async ({ page }) => {
  await goToSeats(page, 'orvenna', 'ORV9CF', 'Kaya');

  const start = page.locator('button.seat[tabindex="0"]');
  await start.focus();
  const startId = await start.getAttribute('data-seat');
  await page.keyboard.press('End');
  await page.keyboard.press('Home');
  await expect(page.locator(`[data-seat="${startId!.replace(/[A-F]$/, 'A')}"]`)).toBeFocused();

  // Walk down the A column until a free seat is focused, then choose it with Enter.
  for (let i = 0; i < 30; i++) {
    const focused = page.locator('button.seat:focus');
    if ((await focused.getAttribute('data-state')) === 'available') break;
    await page.keyboard.press('ArrowDown');
  }
  const chosen = await page.locator('button.seat:focus').getAttribute('data-seat');
  await page.keyboard.press('Enter');

  await expect(page.locator(`[data-seat="${chosen}"]`)).toHaveAccessibleName(
    /chosen for Emre Kaya$/,
  );
});

test('gives everyone a free random seat on a low-cost airline', async ({ page }) => {
  await findBooking(page, 'pikko', 'PKK4LW', 'Aydın');
  // Ece's passport is missing; check in the two adults only.
  await page.getByRole('checkbox', { name: 'Ece Aydın' }).uncheck();
  await page.getByRole('button', { name: 'Continue to seats' }).click();
  await expect(page.getByRole('grid')).toBeVisible();
  await expectNoA11yViolations(page);

  await page.getByRole('button', { name: 'Skip: get a free random seat' }).click();
  await page.getByRole('button', { name: 'Skip: get a free random seat' }).click();

  const rail = page.getByRole('list', { name: 'Passengers who need a seat' });
  await expect(rail.getByText('Free random seat')).toHaveCount(2);
  await page.getByRole('button', { name: 'Continue to review' }).click();
  await expect(page).toHaveURL(/\/pikko\/review$/);
});

test('sends a deep link to review back to seat selection', async ({ page }) => {
  await goToSeats(page, 'orvenna', 'ORV9CF', 'Kaya');

  await page.evaluate(() => history.pushState({}, '', '/orvenna/review'));
  await page.evaluate(() => dispatchEvent(new PopStateEvent('popstate')));

  await expect(page).toHaveURL(/\/orvenna\/seats$/);
});
