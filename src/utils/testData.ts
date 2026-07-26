/**
 * Reusable, intention-revealing test data building blocks shared across specs.
 * Keeping these values centralized avoids duplicated "magic strings" and makes
 * boundary/negative/security payloads easy to audit and extend in one place.
 */

/** A string long enough to exercise boundary-value handling (e.g. very long email/password inputs). */
export function longString(length = 300, char = 'a'): string {
  return char.repeat(length);
}

/** Common invalid/malformed email variants used across negative and boundary test cases. */
export const invalidEmails = {
  malformed: 'not-an-email',
  singleChar: 'a',
  nonExistent: 'no-such-user@example.com',
} as const;

/** Common invalid password variants used across negative and boundary test cases. */
export const invalidPasswords = {
  wrong: 'wrong-password-123',
  singleChar: 'b',
} as const;

/** Security-focused payloads for injection/XSS style negative testing. */
export const securityPayloads = {
  sqlInjection: "' OR '1'='1",
  xssScript: '<script>alert(1)</script>@example.com',
} as const;
