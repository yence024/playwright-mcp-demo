import { expect, Locator, Page } from '@playwright/test';
import { ArticleData } from './EditorPage';

/**
 * Article details page (/article/:slug) - shows the published article, author
 * actions (Edit/Delete) when owned by the current user, and the comments block.
 */
export class ArticlePage {
  readonly page: Page;
  readonly titleHeading: Locator;
  readonly articleContent: Locator;
  readonly authorBanner: Locator;
  readonly editArticleButton: Locator;
  readonly deleteArticleButton: Locator;
  readonly commentInput: Locator;
  readonly postCommentButton: Locator;

  constructor(page: Page) {
    this.page = page;
    this.titleHeading = page.getByRole('heading', { level: 1 });
    this.articleContent = page.locator('.article-content');
    this.authorBanner = page.locator('.article-meta').first();
    this.editArticleButton = page.getByRole('link', { name: 'Edit Article' }).first();
    this.deleteArticleButton = page.getByRole('button', { name: 'Delete Article' }).first();
    this.commentInput = page.getByRole('textbox', { name: 'Write a comment...' });
    this.postCommentButton = page.getByRole('button', { name: 'Post Comment' });
  }

  authorLink(username: string): Locator {
    return this.authorBanner.getByRole('link', { name: username, exact: true });
  }

  async expectArticleDetails(article: ArticleData): Promise<void> {
    await expect(this.titleHeading).toHaveText(article.title);
    await expect(this.articleContent).toContainText(article.body);
  }

  async expectAuthorActionsVisible(username: string): Promise<void> {
    await expect(this.authorLink(username)).toBeVisible();
    await expect(this.editArticleButton).toBeVisible();
    await expect(this.deleteArticleButton).toBeVisible();
  }

  /** Confirms the Edit/Delete buttons are positioned to the right of the username, in the banner. */
  async expectAuthorActionsToRightOfUsername(username: string): Promise<void> {
    const usernameBox = await this.authorLink(username).boundingBox();
    const editBox = await this.editArticleButton.boundingBox();
    const deleteBox = await this.deleteArticleButton.boundingBox();

    expect(usernameBox).not.toBeNull();
    expect(editBox).not.toBeNull();
    expect(deleteBox).not.toBeNull();
    expect(editBox!.x).toBeGreaterThan(usernameBox!.x);
    expect(deleteBox!.x).toBeGreaterThan(usernameBox!.x);
  }

  /** Confirms the comments block renders below the article content. */
  async expectCommentsSectionVisible(): Promise<void> {
    await expect(this.commentInput).toBeVisible();
    await expect(this.postCommentButton).toBeVisible();

    const contentBox = await this.articleContent.boundingBox();
    const commentBox = await this.commentInput.boundingBox();
    expect(contentBox).not.toBeNull();
    expect(commentBox).not.toBeNull();
    expect(commentBox!.y).toBeGreaterThan(contentBox!.y);
  }

  async deleteArticle(): Promise<void> {
    await this.deleteArticleButton.click();
  }
}
