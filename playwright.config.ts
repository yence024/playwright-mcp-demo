import { defineConfig, devices } from '@playwright/test';

/**
 * Read environment variables from file.
 * https://github.com/motdotla/dotenv
 */
import dotenv from 'dotenv';
import path from 'path';
dotenv.config({ path: path.resolve(__dirname, '.env') });

/**
 * Known environments for this app. `BASE_URL`/`API_BASE_URL` env vars always win when set;
 * otherwise `TEST_ENV` (defaulting to "prod") selects one of the presets below.
 */
const environments = {
  prod: {
    baseURL: 'https://conduit.bondaracademy.com',
    apiBaseURL: 'https://conduit-api.bondaracademy.com',
  },
} as const;

type EnvName = keyof typeof environments;

const selectedEnv: EnvName = (process.env.TEST_ENV as EnvName) ?? 'prod';
const envConfig = environments[selectedEnv] ?? environments.prod;

const resolvedBaseURL = process.env.BASE_URL ?? envConfig.baseURL;
const resolvedApiBaseURL = process.env.API_BASE_URL ?? envConfig.apiBaseURL;

// Make the resolved API base URL available to fixtures (e.g. src/fixtures/pages.fixtures.ts)
// without requiring every spec to import this config file directly.
process.env.API_BASE_URL = resolvedApiBaseURL;

/**
 * See https://playwright.dev/docs/test-configuration.
 */
export default defineConfig({
  testDir: './tests',
  /* Run tests in files in parallel */
  fullyParallel: true,
  /* Fail the build on CI if you accidentally left test.only in the source code. */
  forbidOnly: !!process.env.CI,
  /* Retry on CI only */
  retries: process.env.CI ? 2 : 0,
  /* Opt out of parallel tests on CI. */
  workers: process.env.CI ? 1 : undefined,
  /* Reporter to use. See https://playwright.dev/docs/test-reporters */
  reporter: [
    ['list'],
    ['html', { outputFolder: 'playwright-report', open: 'never' }],
    ['json', { outputFile: `test-results/results${process.env.REPORT_SUFFIX ?? ''}.json` }],
    ['junit', { outputFile: `test-results/junit${process.env.REPORT_SUFFIX ?? ''}.xml` }],
  ],
  /* Shared settings for all the projects below. See https://playwright.dev/docs/api/class-testoptions. */
  use: {
    /* Base URL to use in actions like `await page.goto('')`. */
    baseURL: resolvedBaseURL,

    /* Collect trace, screenshot and video evidence to aid failure diagnosis. */
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
    video: 'retain-on-failure',
  },

  /* Configure projects for major browsers */
  projects: [
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'] },
    },

    // {
    //   name: 'firefox',
    //   use: { ...devices['Desktop Firefox'] },
    // },

    // {
    //   name: 'webkit',
    //   use: { ...devices['Desktop Safari'] },
    // },

    /* Test against mobile viewports. */
    // {
    //   name: 'Mobile Chrome',
    //   use: { ...devices['Pixel 5'] },
    // },
    // {
    //   name: 'Mobile Safari',
    //   use: { ...devices['iPhone 12'] },
    // },

    /* Test against branded browsers. */
    // {
    //   name: 'Microsoft Edge',
    //   use: { ...devices['Desktop Edge'], channel: 'msedge' },
    // },
    // {
    //   name: 'Google Chrome',
    //   use: { ...devices['Desktop Chrome'], channel: 'chrome' },
    // },
  ],

  /* Run your local dev server before starting the tests */
  // webServer: {
  //   command: 'npm run start',
  //   url: 'http://localhost:3000',
  //   reuseExistingServer: !process.env.CI,
  // },
});
