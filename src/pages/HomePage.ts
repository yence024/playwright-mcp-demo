import { expect, Locator, Page } from '@playwright/test';

/**
 * Home page (/) - lists articles in "Your Feed" / "Global Feed" tabs.
 */
export class HomePage {
  readonly page: Page;
  readonly globalFeedTab: Locator;
  readonly yourFeedTab: Locator;
  readonly articlePreviews: Locator;

  constructor(page: Page) {
    this.page = page;
    this.globalFeedTab = page.locator('.feed-toggle .nav-link', { hasText: 'Global Feed' });
    this.yourFeedTab = page.locator('.feed-toggle .nav-link', { hasText: 'Your Feed' });
    this.articlePreviews = page.locator('.article-preview');
  }

  async goto(): Promise<void> {
    await this.page.goto('/');
  }

  get firstArticlePreview(): Locator {
    return this.articlePreviews.first();
  }

  get firstArticleLink(): Locator {
    return this.firstArticlePreview.locator('a[href^="/article/"]').first();
  }

  async expectGlobalFeedActive(): Promise<void> {
    await expect(this.globalFeedTab).toHaveClass(/active/);
  }

  async expectFirstArticleTitle(title: string): Promise<void> {
    await expect(this.firstArticlePreview.getByRole('heading', { level: 1 })).toHaveText(title);
  }

  async openFirstArticle(): Promise<void> {
    await this.firstArticleLink.click();
  }
}
