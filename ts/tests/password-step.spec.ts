import { expect, test } from '../fixtures';

test.describe('Password step', () => {
  test('wrong password shows a generic error', { tag: '@negative' }, async ({ passwordStep }) => {
    await passwordStep.submitPassword('not-the-password');
    await expect(passwordStep.errorMessage('Incorrect username or password.')).toBeVisible();
    await expect(passwordStep.passwordInput).toBeVisible();
  });

  test('password is masked by default', { tag: '@ui' }, async ({ passwordStep }) => {
    await expect(passwordStep.passwordInput).toHaveAttribute('type', 'password');
  });

  test('toggle reveals and hides the password', { tag: '@ui' }, async ({ passwordStep }) => {
    await passwordStep.passwordInput.fill('example-password');
    await passwordStep.passwordToggle.click();
    await expect(passwordStep.passwordInput).toHaveAttribute('type', 'text');
    await passwordStep.passwordToggle.click();
    await expect(passwordStep.passwordInput).toHaveAttribute('type', 'password');
  });
});
