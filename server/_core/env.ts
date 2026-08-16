export const ENV = {
  appId: process.env.VITE_APP_ID ?? "",
  cookieSecret: process.env.JWT_SECRET ?? "",
  databaseUrl: process.env.DATABASE_URL ?? "",
  oAuthServerUrl: process.env.OAUTH_SERVER_URL ?? "",
  ownerOpenId: process.env.OWNER_OPEN_ID ?? "",
  isProduction: process.env.NODE_ENV === "production",
  forgeApiUrl: process.env.BUILT_IN_FORGE_API_URL ?? "",
  forgeApiKey: process.env.BUILT_IN_FORGE_API_KEY ?? "",
};

/**
 * Fail fast at startup when a secret the server cannot run without is missing.
 * Without JWT_SECRET every signature/verification attempt throws deep inside
 * jose; without DATABASE_URL every DB helper silently returns empty results.
 * In test environments we only warn so unit tests stay runnable without infra.
 */
export function assertEnvSecrets(): void {
  const missing = [
    !ENV.cookieSecret ? "JWT_SECRET" : null,
    !ENV.databaseUrl ? "DATABASE_URL" : null,
  ].filter((name): name is string => name !== null);

  if (missing.length === 0) return;

  const message = `[env] Missing required environment variables: ${missing.join(", ")}`;
  if (process.env.NODE_ENV === "test" || process.env.VITEST) {
    console.warn(message);
    return;
  }
  throw new Error(message);
}

