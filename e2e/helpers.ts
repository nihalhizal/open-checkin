import { Page, expect } from '@playwright/test';

/** Starts every test in English, independent of the brand default. */
export async function useEnglish(page: Page): Promise<void> {
  await page.addInitScript(() => localStorage.setItem('open-checkin.locale', 'en'));
}

export async function findBooking(
  page: Page,
  brand: string,
  reference: string,
  lastName: string,
): Promise<void> {
  await page.goto(`/${brand}/find`);
  await page.getByLabel('Booking reference').fill(reference);
  await page.getByLabel('Last name').fill(lastName);
  await page.getByRole('button', { name: 'Find my booking' }).click();
  await expect(page).toHaveURL(new RegExp(`/${brand}/passengers$`));
}
