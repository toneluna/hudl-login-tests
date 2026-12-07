import { expect, type Locator, type Page } from '@playwright/test';

/** Page object for Hudl's two-step login flow: email first, then password. */
export class LoginPage {
  static readonly PATH = '/login';

  // Step 1: email
  readonly emailInput: Locator;
  readonly continueButton: Locator;
  readonly createAccountLink: Locator;
  readonly googleButton: Locator;
  readonly facebookButton: Locator;
  readonly appleButton: Locator;

  // Step 2: password
  readonly passwordInput: Locator;
  readonly forgotPasswordLink: Locator;
  readonly editEmailLink: Locator;
  readonly passwordToggle: Locator;

  constructor(readonly page: Page) {
    this.emailInput = page.getByLabel(/^Email/);
    this.continueButton = page.getByRole('button', { name: 'Continue', exact: true });
    this.createAccountLink = page.getByRole('link', { name: 'Create Account' });
    this.googleButton = page.getByRole('button', { name: /with Google/i });
    this.facebookButton = page.getByRole('button', { name: /with Facebook/i });
    this.appleButton = page.getByRole('button', { name: /with Apple/i });

    this.passwordInput = page.getByLabel(/^Password/);
    this.forgotPasswordLink = page.getByRole('link', { name: 'Forgot Password?' });
    this.editEmailLink = page.getByRole('link', { name: 'Edit' });
    this.passwordToggle = page.getByRole('button', { name: /(show|hide).*password/i });
  }

  async open(): Promise<void> {
    await this.page.goto(LoginPage.PATH);
    await expect(this.page).toHaveURL(/identity\.hudl\.com/);
    await expect(this.emailInput).toBeVisible();
  }

  async submitEmail(email: string): Promise<void> {
    await this.emailInput.fill(email);
    await this.continueButton.click();
  }

  async submitPassword(password: string): Promise<void> {
    await this.passwordInput.fill(password);
    await this.continueButton.click();
  }

  errorMessage(text: string): Locator {
    return this.page.getByText(text, { exact: true });
  }
}
