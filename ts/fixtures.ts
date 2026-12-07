import { test as base, expect } from '@playwright/test';
import { LoginPage } from './pages/LoginPage';

// Same reserved example.com address the Python suite uses: it can never belong
// to a real account, so negative tests never touch real users.
export const UNKNOWN_EMAIL = 'no.such.user.12345@example.com';

type Fixtures = {
  /** Login page, opened on the email step. */
  loginPage: LoginPage;
  /** Login page advanced to the password step with a non-existent account. */
  passwordStep: LoginPage;
};

export const test = base.extend<Fixtures>({
  loginPage: async ({ page }, use) => {
    const login = new LoginPage(page);
    await login.open();
    await use(login);
  },
  passwordStep: async ({ loginPage }, use) => {
    await loginPage.submitEmail(UNKNOWN_EMAIL);
    await expect(loginPage.passwordInput).toBeVisible();
    await use(loginPage);
  },
});

export { expect };
