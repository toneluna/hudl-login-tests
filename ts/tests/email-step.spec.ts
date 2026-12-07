import { expect, test, UNKNOWN_EMAIL } from '../fixtures';

test.describe('Email step', () => {
  const validationCases = [
    { id: 'empty-email', email: '', error: 'Please enter your email address' },
    { id: 'invalid-format', email: 'abc', error: 'Enter a valid email.' },
  ];

  for (const { id, email, error } of validationCases) {
    test(`shows a validation error: ${id}`, { tag: '@negative' }, async ({ loginPage }) => {
      await loginPage.submitEmail(email);
      await expect(loginPage.errorMessage(error)).toBeVisible();
      await expect(loginPage.passwordInput).toHaveCount(0);
    });
  }

  test('unknown email advances to the password step', { tag: '@smoke' }, async ({ loginPage }) => {
    await loginPage.submitEmail(UNKNOWN_EMAIL);
    await expect(loginPage.passwordInput).toBeVisible();
    await expect(loginPage.forgotPasswordLink).toBeVisible();
    await expect(loginPage.editEmailLink).toBeVisible();
  });

  test('Enter key submits the email', async ({ loginPage }) => {
    await loginPage.emailInput.fill(UNKNOWN_EMAIL);
    await loginPage.emailInput.press('Enter');
    await expect(loginPage.passwordInput).toBeVisible();
  });
});
