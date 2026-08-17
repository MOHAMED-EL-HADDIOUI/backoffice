import {
  COOKIE_NAME,
  OAUTH_STATE_COOKIE,
  decodeOAuthState,
} from "@shared/const";
import { SESSION_MAX_AGE_MS } from "@shared/sessionPolicy";
import { parse as parseCookieHeader } from "cookie";
import type { Express, Request, Response } from "express";
import { randomUUID } from "node:crypto";
import * as db from "../db";
import { getSessionCookieOptions } from "./cookies";
import { sdk } from "./sdk";
import { rememberSession } from "./sessions";

function getQueryParam(req: Request, key: string): string | undefined {
  const value = req.query[key];
  return typeof value === "string" ? value : undefined;
}

export type OAuthCallbackValidation =
  | { ok: true; code: string; state: string }
  | { ok: false; status: 400 | 403; error: string };

export function validateOAuthCallback(
  query: { code?: string; state?: string },
  expectedNonce: string | undefined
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

    const expectedNonce = parseCookieHeader(req.headers.cookie ?? "")[
      OAUTH_STATE_COOKIE
    ];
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
    res.clearCookie(OAUTH_STATE_COOKIE, {
      path: "/",
      secure: true,
      sameSite: "lax",
    });

    try {
      const tokenResponse = await sdk.exchangeCodeForToken(
        validatedCode,
        validatedState
      );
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

      const sessionId = randomUUID();
      await rememberSession(sessionId);
      // Never sign an empty name into the session: verifySession rejects
      // empty-string claims, so fall back through email to the openId.
      const sessionToken = await sdk.createSessionToken(userInfo.openId, {
        name: userInfo.name || userInfo.email || userInfo.openId,
        expiresInMs: SESSION_MAX_AGE_MS,
        sessionId,
      });

      const cookieOptions = getSessionCookieOptions(req);
      // httpOnly/sameSite/secure are stated explicitly here (not only inside
      // cookieOptions) so the session cookie's security flags are visible at
      // the call site and to static analysis.
      res.cookie(COOKIE_NAME, sessionToken, {
        ...cookieOptions,
        httpOnly: true,
        sameSite: "lax",
        secure: cookieOptions.secure,
        maxAge: SESSION_MAX_AGE_MS,
      });

      res.redirect(302, "/");
    } catch (error) {
      console.error("[OAuth] Callback failed", error);
      res.status(500).json({ error: "OAuth callback failed" });
    }
  });
}
