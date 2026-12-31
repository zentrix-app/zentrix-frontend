import { expect, test } from 'playwright/test';

import { ROUTES } from '@/config/routes';

// Broker SSO credentials; the authenticated flow is skipped when they are absent.
const SSO_USERNAME = process.env.E2E_SSO_USERNAME;
const SSO_PASSWORD = process.env.E2E_SSO_PASSWORD;
const SSO_USERNAME_SELECTOR =
  process.env.E2E_SSO_USERNAME_SELECTOR ?? 'input[type="email"], input[name="username"]';
const SSO_PASSWORD_SELECTOR = process.env.E2E_SSO_PASSWORD_SELECTOR ?? 'input[type="password"]';
const SSO_SUBMIT_SELECTOR = process.env.E2E_SSO_SUBMIT_SELECTOR ?? 'button[type="submit"]';
const SSO_TIMEOUT_MS = 30_000;

test.describe('smoke', () => {
  test('redirects an anonymous visitor from the dashboard to sign-in', async ({ page }) => {
    await page.goto(ROUTES.DASHBOARD.AI_CASHFLOW);

    await expect(page).toHaveURL(new RegExp(`${ROUTES.AUTH.SIGN_IN}`));
  });

  test('renders the sign-in page with the broker SSO button', async ({ page }) => {
    await page.goto(ROUTES.AUTH.SIGN_IN);

    await expect(page.getByRole('main').getByRole('button').first()).toBeVisible();
    await expect(page.locator('input[type="password"]')).toHaveCount(0);
  });

  test('signs in through broker SSO and lands on the dashboard home', async ({ page }) => {
    test.skip(!SSO_USERNAME || !SSO_PASSWORD, 'E2E_SSO_USERNAME / E2E_SSO_PASSWORD not set');

    await page.goto(ROUTES.AUTH.SIGN_IN);
    await page.getByRole('main').getByRole('button').first().click();
    await page
      .locator(SSO_USERNAME_SELECTOR)
      .first()
      .fill(SSO_USERNAME ?? '');
    await page
      .locator(SSO_PASSWORD_SELECTOR)
      .first()
      .fill(SSO_PASSWORD ?? '');
    await page.locator(SSO_SUBMIT_SELECTOR).first().click();

    await expect(page).toHaveURL(new RegExp(ROUTES.DASHBOARD.TRADES), {
      timeout: SSO_TIMEOUT_MS
    });
  });
});
