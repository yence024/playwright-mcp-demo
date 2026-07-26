import { test, expect } from '../src/fixtures/pages.fixtures';
import { testUsers } from '../src/data/users';
import { invalidEmails, invalidPasswords, securityPayloads, longString } from '../src/utils/testData';

/**
 * Login (/login) test suite for the Conduit demo app.
 *
 * Observed behavior used as the basis for these tests:
 * - Sign in button is disabled via Angular form validation until both email
 *   and password fields are non-empty (client-side "required" validation,
 *   no native HTML5 `required`/`type=email` attributes were found).
 * - Password field is a native `type="password"` input (masked, not logged).
 * - On submit, the app calls `POST https://conduit-api.bondaracademy.com/api/users/login`
 *   with body `{ "user": { "email": ..., "password": ... } }`.
 * - Invalid credentials -> API returns HTTP 403 and the UI renders
 *   `.error-messages li` with the text "email or password is invalid".
 * - Valid credentials -> API returns HTTP 200 with a user object (token,
 *   username, image, bio), the app redirects to `/`, and the header shows
 *   the username link in place of "Sign in"/"Sign up".
 * - No visible "Forgot password" or "Remember me" controls were found on
 *   this page, so those scenarios are not covered.
 */
test.describe('Login', () => {
  test.describe('Happy path', () => {
    test('Valid email and password -> redirected to home page and username shown in header', async ({
      page,
      header,
      loginPage,
      homePage,
    }) => {
      const user = testUsers.existingUser;

      await test.step('Arrange - open the login page', async () => {
        await homePage.goto();
        await header.goToSignIn();
        await expect(page).toHaveURL('/login');
      });

      await test.step('Act - sign in with valid credentials', async () => {
        await loginPage.login(user.email, user.password);
      });

      await test.step('Assert - redirected home and logged in as the expected user', async () => {
        await expect(page).toHaveURL('/');
        await header.expectUserLoggedIn(user.username);
        await expect(header.signInLink).toBeHidden();
        await expect(header.signUpLink).toBeHidden();
      });
    });

    test('Logged in user session persists across page reload', async ({
      page,
      header,
      loginPage,
      homePage,
    }) => {
      const user = testUsers.existingUser;

      await homePage.goto();
      await header.goToSignIn();
      await loginPage.login(user.email, user.password);
      await expect(page).toHaveURL('/');

      await page.reload();

      await test.step('Assert - user remains logged in after reload', async () => {
        await header.expectUserLoggedIn(user.username);
      });
    });
  });

  test.describe('Negative', () => {
    test('Valid email with wrong password -> "email or password is invalid" error shown, user stays on /login', async ({
      page,
      loginPage,
    }) => {
      await loginPage.goto();
      await loginPage.login(testUsers.existingUser.email, invalidPasswords.wrong);

      await test.step('Assert - inline error is displayed and page does not navigate away', async () => {
        await loginPage.expectErrorMessage('email or password is invalid');
        await expect(page).toHaveURL('/login');
      });
    });

    test('Non-existent email -> "email or password is invalid" error shown', async ({ page, loginPage }) => {
      await loginPage.goto();
      await loginPage.login(invalidEmails.nonExistent, 'SomePassword1!');

      await loginPage.expectErrorMessage('email or password is invalid');
      await expect(page).toHaveURL('/login');
    });

    test('Malformed email (no @) -> API rejects and error is shown', async ({ page, loginPage }) => {
      await loginPage.goto();
      await loginPage.login(invalidEmails.malformed, 'SomePassword1!');

      await loginPage.expectErrorMessage('email or password is invalid');
      await expect(page).toHaveURL('/login');
    });

    test('Empty email with password filled -> Sign in button stays disabled', async ({ loginPage }) => {
      await loginPage.goto();
      await loginPage.fillPassword('SomePassword1!');

      await loginPage.expectSignInButtonDisabled();
    });

    test('Empty password with email filled -> Sign in button stays disabled', async ({ loginPage }) => {
      await loginPage.goto();
      await loginPage.fillEmail(testUsers.existingUser.email);

      await loginPage.expectSignInButtonDisabled();
    });

    test('Both fields empty -> Sign in button stays disabled', async ({ loginPage }) => {
      await loginPage.goto();

      await loginPage.expectSignInButtonDisabled();
    });

    test('Whitespace-only email and password -> Sign in button remains disabled or login is rejected', async ({
      page,
      loginPage,
    }) => {
      await loginPage.goto();
      await loginPage.fillEmail('   ');
      await loginPage.fillPassword('   ');

      // Angular treats whitespace as non-empty; if the button becomes enabled, submit and expect a
      // server-side rejection. Branching intentionally reflects two valid app behaviors, not test flakiness.
      const isDisabled = await loginPage.signInButton.isDisabled();
      if (!isDisabled) {
        await loginPage.signInButton.click();
        // eslint-disable-next-line playwright/no-conditional-expect
        await expect(loginPage.errorMessages).toBeVisible();
        // eslint-disable-next-line playwright/no-conditional-expect
        await expect(page).toHaveURL('/login');
      } else {
        await loginPage.expectSignInButtonDisabled();
      }
    });
  });

  test.describe('Boundary', () => {
    test('Very long email/password values are rejected gracefully without crashing the page', async ({
      page,
      loginPage,
    }) => {
      const value = longString();
      await loginPage.goto();
      await loginPage.login(`${value}@example.com`, value);

      await loginPage.expectErrorMessage('email or password is invalid');
      await expect(page).toHaveURL('/login');
    });

    test('Single-character email and password are rejected without a crash', async ({ page, loginPage }) => {
      await loginPage.goto();
      await loginPage.login(invalidEmails.singleChar, invalidPasswords.singleChar);

      await loginPage.expectErrorMessage('email or password is invalid');
      await expect(page).toHaveURL('/login');
    });
  });

  test.describe('UI', () => {
    test('Login page renders the expected structure: heading, fields, sign in button, and sign up link', async ({
      page,
      loginPage,
    }) => {
      await loginPage.goto();

      await expect(page.getByRole('heading', { name: 'Sign in' })).toBeVisible();
      await expect(loginPage.emailInput).toBeVisible();
      await expect(loginPage.passwordInput).toBeVisible();
      await expect(loginPage.signInButton).toBeVisible();
      await expect(page.getByRole('link', { name: 'Need an account?' })).toBeVisible();
    });

    test('Password field masks input (type=password)', async ({ loginPage }) => {
      await loginPage.goto();
      await expect(loginPage.passwordInput).toHaveAttribute('type', 'password');
    });

    test('Error message container is hidden until an invalid login attempt occurs', async ({ loginPage }) => {
      await loginPage.goto();
      await expect(loginPage.errorMessages).toHaveCount(0);

      await loginPage.login('bad@example.com', 'badpassword');
      await expect(loginPage.errorMessages).toBeVisible();
    });

    test('"Need an account?" link navigates to the register page', async ({ page, loginPage }) => {
      await loginPage.goto();
      await page.getByRole('link', { name: 'Need an account?' }).click();

      await expect(page).toHaveURL('/register');
    });
  });

  test.describe('Accessibility', () => {
    test('Email and password fields are reachable and operable via keyboard (Tab order)', async ({
      page,
      loginPage,
    }) => {
      await loginPage.goto();

      await loginPage.emailInput.focus();
      await expect(loginPage.emailInput).toBeFocused();

      await page.keyboard.type(testUsers.existingUser.email);
      await page.keyboard.press('Tab');
      await expect(loginPage.passwordInput).toBeFocused();

      await page.keyboard.type(testUsers.existingUser.password);
      await page.keyboard.press('Enter');

      await expect(page).toHaveURL('/');
    });

    test('Email and password inputs expose accessible names for assistive technology', async ({
      page,
      loginPage,
    }) => {
      await loginPage.goto();

      // getByRole with an accessible name only succeeds if the field is properly labeled/named.
      await expect(page.getByRole('textbox', { name: 'Email' })).toBeVisible();
      await expect(page.getByRole('textbox', { name: 'Password' })).toBeVisible();
    });

    test('Sign in heading uses a semantic heading element', async ({ page, loginPage }) => {
      await loginPage.goto();
      await expect(page.getByRole('heading', { name: 'Sign in' })).toBeVisible();
    });
  });

  test.describe('Security', () => {
    test('SQL-injection style input in email/password does not authenticate or error out unexpectedly', async ({
      page,
      loginPage,
    }) => {
      await loginPage.goto();
      await loginPage.login(securityPayloads.sqlInjection, securityPayloads.sqlInjection);

      await loginPage.expectErrorMessage('email or password is invalid');
      await expect(page).toHaveURL('/login');
    });

    test('XSS payload in email field is not executed or reflected unescaped', async ({ page, loginPage }) => {
      let dialogAppeared = false;
      page.on('dialog', async (dialog) => {
        dialogAppeared = true;
        await dialog.dismiss();
      });

      await loginPage.goto();
      await loginPage.login(securityPayloads.xssScript, 'SomePassword1!');

      await expect(page).toHaveURL('/login');
      expect(dialogAppeared).toBe(false);
    });

    test('Password value is never sent in the URL and is only submitted over the login API POST body', async ({
      page,
      loginPage,
    }) => {
      const password = 'SuperSecretPassword1!';
      const urlsSeen: string[] = [];

      page.on('request', (request) => {
        urlsSeen.push(request.url());
      });

      await loginPage.goto();
      const [loginRequest] = await Promise.all([
        page.waitForRequest((req) => req.url().includes('/api/users/login') && req.method() === 'POST'),
        loginPage.login(testUsers.existingUser.email.replace(/.*/, 'unused@example.com'), password),
      ]);

      expect(urlsSeen.some((url) => url.includes(password))).toBe(false);
      expect(loginRequest.postData() ?? '').toContain(password);
    });

    test('Failed login response does not leak whether the email exists (same generic error for bad email vs bad password)', async ({
      loginPage,
    }) => {
      await loginPage.goto();
      await loginPage.login('definitely-not-registered@example.com', 'whatever123');
      await loginPage.expectErrorMessage('email or password is invalid');

      await loginPage.goto();
      await loginPage.login(testUsers.existingUser.email, 'wrong-password');
      await loginPage.expectErrorMessage('email or password is invalid');
    });
  });

  test.describe('API', () => {
    test('POST /api/users/login with valid credentials returns 200 and a user object with a token', async ({
      api,
    }) => {
      const response = await api.post('/api/users/login', {
        data: { user: { email: testUsers.existingUser.email, password: testUsers.existingUser.password } },
      });

      expect(response.status()).toBe(200);
      const body = await response.json();
      expect(body.user.email).toBe(testUsers.existingUser.email);
      expect(body.user.username).toBe(testUsers.existingUser.username);
      expect(typeof body.user.token).toBe('string');
      expect(body.user.token.length).toBeGreaterThan(0);
    });

    test('POST /api/users/login with invalid credentials returns 403 with an errors payload', async ({
      api,
    }) => {
      const response = await api.post('/api/users/login', {
        data: { user: { email: 'bad@example.com', password: 'wrongpassword' } },
      });

      expect(response.status()).toBe(403);
      const body = await response.json();
      expect(body.errors).toBeDefined();
    });

    test('Login request payload sent by the UI is well-formed JSON with expected shape', async ({
      page,
      loginPage,
    }) => {
      await loginPage.goto();

      const [request] = await Promise.all([
        page.waitForRequest((req) => req.url().includes('/api/users/login') && req.method() === 'POST'),
        loginPage.login(testUsers.existingUser.email, testUsers.existingUser.password),
      ]);

      const payload = JSON.parse(request.postData() || '{}');
      expect(payload).toHaveProperty('user.email', testUsers.existingUser.email);
      expect(payload).toHaveProperty('user.password', testUsers.existingUser.password);
    });
  });

  test.describe('Performance (informational)', () => {
    test('Login API responds within an acceptable time budget', async ({ page, loginPage }) => {
      await loginPage.goto();

      const start = Date.now();
      const [response] = await Promise.all([
        page.waitForResponse(
          (res) => res.url().includes('/api/users/login') && res.request().method() === 'POST'
        ),
        loginPage.login(testUsers.existingUser.email, testUsers.existingUser.password),
      ]);
      const durationMs = Date.now() - start;

      expect(response.status()).toBe(200);
      // Informational budget; adjust threshold based on agreed SLA.
      expect(durationMs).toBeLessThan(5000);
    });
  });
});
