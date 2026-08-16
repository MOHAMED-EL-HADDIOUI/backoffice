/**
 * Vitest setup: provide just enough environment for unit tests that exercise
 * crypto-bound code without requiring platform-injected secrets. Tests that
 * need a real database gate themselves on DATABASE_URL (see
 * server/transactionImport.test.ts).
 */
process.env.JWT_SECRET ??= "vitest-insecure-secret-do-not-use-in-prod";
