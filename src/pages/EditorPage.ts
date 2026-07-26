import { Locator, Page } from '@playwright/test';

export interface ArticleData {
  title: string;
  description: string;
  body: string;
}

/**
 * Article editor page (/editor) - used to compose and publish a new article.
 */
export class EditorPage {
  readonly page: Page;
  readonly titleInput: Locator;
  readonly descriptionInput: Locator;
  readonly bodyInput: Locator;
  readonly tagsInput: Locator;
  readonly publishButton: Locator;

  constructor(page: Page) {
    this.page = page;
    this.titleInput = page.getByRole('textbox', { name: 'Article Title' });
    this.descriptionInput = page.getByRole('textbox', { name: "What's this article about?" });
    this.bodyInput = page.getByRole('textbox', { name: 'Write your article (in markdown)' });
    this.tagsInput = page.getByRole('textbox', { name: 'Enter tags' });
    this.publishButton = page.getByRole('button', { name: 'Publish Article' });
  }

  async fillArticleForm(article: ArticleData): Promise<void> {
    await this.titleInput.fill(article.title);
    await this.descriptionInput.fill(article.description);
    await this.bodyInput.fill(article.body);
  }

  async publishArticle(article: ArticleData): Promise<void> {
    await this.fillArticleForm(article);
    await this.publishButton.click();
  }
}
