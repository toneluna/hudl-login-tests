import { expect, test } from '../fixtures';

test.describe('Login page UI', () => {
  test('shows the email step', { tag: ['@ui', '@smoke'] }, async ({ loginPage }) => {
    await expect(loginPage.emailInput).toBeVisible();
    await expect(loginPage.continueButton).toBeEnabled();
    await expect(loginPage.createAccountLink).toBeVisible();
  });

  test('social login options are present', { tag: '@ui' }, async ({ loginPage }) => {
    await expect(loginPage.googleButton).toBeVisible();
    await expect(loginPage.facebookButton).toBeVisible();
    await expect(loginPage.appleButton).toBeVisible();
  });
});
