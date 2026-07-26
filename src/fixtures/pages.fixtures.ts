import { test as base, request, APIRequestContext } from '@playwright/test';
import { HeaderComponent } from '../pages/components/HeaderComponent';
import { LoginPage } from '../pages/LoginPage';
import { HomePage } from '../pages/HomePage';
import { EditorPage } from '../pages/EditorPage';
import { ArticlePage } from '../pages/ArticlePage';

/** Base URL of the Conduit REST API, independent of the web app's baseURL. */
const API_BASE_URL = process.env.API_BASE_URL ?? 'https://conduit-api.bondaracademy.com';

type PageFixtures = {
  header: HeaderComponent;
  loginPage: LoginPage;
  homePage: HomePage;
  editorPage: EditorPage;
  articlePage: ArticlePage;
  api: APIRequestContext;
};

/**
 * Extends the base Playwright test with page object fixtures so specs can
 * consume page objects via dependency injection instead of instantiating them.
 */
export const test = base.extend<PageFixtures>({
  header: async ({ page }, use) => {
    await use(new HeaderComponent(page));
  },
  loginPage: async ({ page }, use) => {
    await use(new LoginPage(page));
  },
  homePage: async ({ page }, use) => {
    await use(new HomePage(page));
  },
  editorPage: async ({ page }, use) => {
    await use(new EditorPage(page));
  },
  articlePage: async ({ page }, use) => {
    await use(new ArticlePage(page));
  },
  /** Standalone request context scoped to the Conduit API, for pure API tests (no browser page needed). */
  // eslint-disable-next-line no-empty-pattern -- Playwright fixtures require the destructuring form.
  api: async ({}, use) => {
    const context = await request.newContext({ baseURL: API_BASE_URL });
    await use(context);
    await context.dispose();
  },
});

export { expect } from '@playwright/test';
