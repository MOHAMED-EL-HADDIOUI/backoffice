import { COOKIE_NAME, ONE_YEAR_MS, OAUTH_STATE_COOKIE, decodeOAuthState } from "@shared/const";
import { parse as parseCookieHeader } from "cookie";
import type { Express, Request, Response } from "express";
import * as db from "../db";
import { getSessionCookieOptions } from "./cookies";
import { sdk } from "./sdk";

function getQueryParam(req: Request, key: string): string | undefined {
  const value = req.query[key];
  return typeof value === "string" ? value : undefined;
}

export type OAuthCallbackValidation =
  | { ok: true; code: string; state: string }
  | { ok: false; status: 400 | 403; error: string };

export function validateOAuthCallback(
  query: { code?: string; state?: string },
  expectedNonce: string | undefined,
): OAuthCallbackValidation {
  if (!query.code || !query.state) {
    return { ok: false, status: 400, error: "code and state are required" };
  }

  try {
    const { nonce } = decodeOAuthState(query.state);
    if (!nonce || nonce !== expectedNonce) {
      return { ok: false, status: 403, error: "invalid oauth state" };
    }
  } catch {
    return { ok: false, status: 403, error: "invalid oauth state" };
  }

  return { ok: true, code: query.code, state: query.state };
}

export function registerOAuthRoutes(app: Express) {
  app.get("/api/oauth/callback", async (req: Request, res: Response) => {
    const code = getQueryParam(req, "code");
    const state = getQueryParam(req, "state");

    const expectedNonce = parseCookieHeader(req.headers.cookie ?? "")[OAUTH_STATE_COOKIE];
    const validation = validateOAuthCallback({ code, state }, expectedNonce);
    if (!validation.ok) {
      res.status(validation.status).json({ error: validation.error });
      return;
    }

    // CSRF guard: the nonce in `state` must match the one-time cookie that
    // startLogin set in the browser that began this login. The cookie is cleared
    // only after validation, so a failed callback cannot consume a valid state.
    const validatedCode = validation.code;
    const validatedState = validation.state;
    res.clearCookie(OAUTH_STATE_COOKIE, { path: "/", secure: true, sameSite: "none" });

    try {
      const tokenResponse = await sdk.exchangeCodeForToken(validatedCode, validatedState);
      const userInfo = await sdk.getUserInfo(tokenResponse.accessToken);

      if (!userInfo.openId) {
        res.status(400).json({ error: "openId missing from user info" });
        return;
      }

      await db.upsertUser({
        openId: userInfo.openId,
        name: userInfo.name || null,
        email: userInfo.email ?? null,
        loginMethod: userInfo.loginMethod ?? userInfo.platform ?? null,
        lastSignedIn: new Date(),
      });

      const sessionToken = await sdk.createSessionToken(userInfo.openId, {
        name: userInfo.name || "",
        expiresInMs: ONE_YEAR_MS,
      });

      const cookieOptions = getSessionCookieOptions(req);
      res.cookie(COOKIE_NAME, sessionToken, { ...cookieOptions, maxAge: ONE_YEAR_MS });

      res.redirect(302, "/");
    } catch (error) {
      console.error("[OAuth] Callback failed", error);
      res.status(500).json({ error: "OAuth callback failed" });
    }
  });
}
