import { test, expect } from '../src/fixtures/pages.fixtures';
import { testUsers } from '../src/data/users';
import { generateArticleData } from '../src/utils/articleData';

test.describe('Article creation', () => {
  test('Create Article -> Valid Title, Description and Body -> Article is published, listed first in Global Feed, and can be deleted', async ({
    page,
    header,
    loginPage,
    homePage,
    editorPage,
    articlePage,
  }) => {
    const user = testUsers.existingUser;
    const article = generateArticleData();

    await test.step('Arrange - open the sign in page from the home page', async () => {
      await homePage.goto();
      await header.goToSignIn();
      await expect(page).toHaveURL('/login');
    });

    await test.step('Act - sign in with valid credentials', async () => {
      await loginPage.login(user.email, user.password);
    });

    await test.step('Assert - user is redirected home and logged in', async () => {
      await expect(page).toHaveURL('/');
      await header.expectUserLoggedIn(user.username);
    });

    await test.step('Act - open the new article editor', async () => {
      await header.goToNewArticle();
      await expect(page).toHaveURL('/editor');
    });

    await test.step('Act - fill in the article form and publish it', async () => {
      await editorPage.publishArticle(article);
    });

    await test.step('Assert - article details page is opened with the created content', async () => {
      await expect(page).toHaveURL(/\/article\//);
      await articlePage.expectArticleDetails(article);
    });

    await test.step('Assert - Edit/Delete Article actions are visible to the right of the username', async () => {
      await articlePage.expectAuthorActionsVisible(user.username);
      await articlePage.expectAuthorActionsToRightOfUsername(user.username);
    });

    await test.step('Assert - comments block is visible below the article', async () => {
      await articlePage.expectCommentsSectionVisible();
    });

    await test.step('Act - navigate back to the home page', async () => {
      await header.goToHome();
      await expect(page).toHaveURL('/');
    });

    await test.step('Assert - Global Feed tab is active and the new article is listed first', async () => {
      await homePage.expectGlobalFeedActive();
      await homePage.expectFirstArticleTitle(article.title);
    });

    await test.step('Act - open the newly created article from the feed', async () => {
      await homePage.openFirstArticle();
    });

    await test.step('Assert - the created article page is opened', async () => {
      await expect(page).toHaveURL(/\/article\//);
      await expect(articlePage.titleHeading).toHaveText(article.title);
    });

    await test.step('Act - delete the article', async () => {
      await articlePage.deleteArticle();
    });

    await test.step('Assert - user is redirected home and the article no longer appears in the feed', async () => {
      await expect(page).toHaveURL('/');
      await expect(homePage.articlePreviews.filter({ hasText: article.title })).toHaveCount(0);
    });
  });
});
