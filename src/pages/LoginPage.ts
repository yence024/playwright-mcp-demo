import { expect, Locator, Page } from '@playwright/test';

/**
 * Login page (/login) - authenticates an existing user with email and password.
 */
export class LoginPage {
  readonly page: Page;
  readonly emailInput: Locator;
  readonly passwordInput: Locator;
  readonly signInButton: Locator;
  readonly errorMessages: Locator;

  constructor(page: Page) {
    this.page = page;
    this.emailInput = page.getByRole('textbox', { name: 'Email' });
    this.passwordInput = page.getByRole('textbox', { name: 'Password' });
    this.signInButton = page.getByRole('button', { name: 'Sign in' });
    this.errorMessages = page.locator('.error-messages li');
  }

  async goto(): Promise<void> {
    await this.page.goto('/login');
  }

  async login(email: string, password: string): Promise<void> {
    await this.emailInput.fill(email);
    await this.passwordInput.fill(password);
    await this.signInButton.click();
  }

  /** Fills only the email field, leaving password untouched (used for boundary/negative flows). */
  async fillEmail(email: string): Promise<void> {
    await this.emailInput.fill(email);
  }

  /** Fills only the password field, leaving email untouched (used for boundary/negative flows). */
  async fillPassword(password: string): Promise<void> {
    await this.passwordInput.fill(password);
  }

  async expectErrorMessage(message: string): Promise<void> {
    await expect(this.errorMessages).toContainText(message);
  }

  async expectSignInButtonDisabled(): Promise<void> {
    await expect(this.signInButton).toBeDisabled();
  }
}
