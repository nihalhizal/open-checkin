import AxeBuilder from '@axe-core/playwright';
import { Page, expect } from '@playwright/test';

/** Fails the test on any WCAG 2.1 A/AA violation axe can detect on the current page. */
export async function expectNoA11yViolations(page: Page): Promise<void> {
  const results = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
    .analyze();
  expect(results.violations.map((v) => `${v.id}: ${v.help}`)).toEqual([]);
}
