/**
 * Test user credentials for the Conduit demo application.
 * Values can be overridden via environment variables (e.g. in CI) to avoid
 * committing real secrets; fallbacks below are for local/demo use only.
 */
export const testUsers = {
  existingUser: {
    email: process.env.CONDUIT_USER_EMAIL ?? 'segui.yence@gmail.com',
    password: process.env.CONDUIT_USER_PASSWORD ?? '123456789',
    username: 'yence',
  },
};
