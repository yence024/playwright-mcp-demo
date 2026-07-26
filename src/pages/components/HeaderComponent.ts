import { expect, Locator, Page } from '@playwright/test';

/**
 * Shared top navigation bar, present on every page of the Conduit application.
 */
export class HeaderComponent {
  readonly page: Page;
  readonly nav: Locator;
  readonly homeLink: Locator;
  readonly newArticleLink: Locator;
  readonly settingsLink: Locator;
  readonly signInLink: Locator;
  readonly signUpLink: Locator;

  constructor(page: Page) {
    this.page = page;
    this.nav = page.locator('app-layout-header');
    this.homeLink = this.nav.getByRole('link', { name: 'Home' });
    this.newArticleLink = this.nav.getByRole('link', { name: 'New Article' });
    this.settingsLink = this.nav.getByRole('link', { name: 'Settings' });
    this.signInLink = this.nav.getByRole('link', { name: 'Sign in' });
    this.signUpLink = this.nav.getByRole('link', { name: 'Sign up' });
  }

  /** The logged-in user's link, e.g. "yence", shown on the right of the nav bar. */
  usernameLink(username: string): Locator {
    return this.nav.getByRole('link', { name: username, exact: true });
  }

  async goToSignIn(): Promise<void> {
    await this.signInLink.click();
  }

  async goToNewArticle(): Promise<void> {
    await this.newArticleLink.click();
  }

  async goToHome(): Promise<void> {
    await this.homeLink.click();
  }

  async expectUserLoggedIn(username: string): Promise<void> {
    await expect(this.usernameLink(username)).toBeVisible();
    await expect(this.signInLink).toBeHidden();
  }
}
