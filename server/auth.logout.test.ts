import { describe, expect, it } from "vitest";
import { appRouter } from "./routers";
import { sdk } from "./_core/sdk";
import { TRPCError } from "@trpc/server";
import { COOKIE_NAME } from "../shared/const";
import type { TrpcContext } from "./_core/context";

type CookieCall = {
  name: string;
  options: Record<string, unknown>;
};

type AuthenticatedUser = NonNullable<TrpcContext["user"]>;

function createAuthContext(): {
  ctx: TrpcContext;
  clearedCookies: CookieCall[];
} {
  const clearedCookies: CookieCall[] = [];

  const user: AuthenticatedUser = {
    id: 1,
    openId: "sample-user",
    email: "sample@example.com",
    name: "Sample User",
    loginMethod: "manus",
    role: "user",
    createdAt: new Date(),
    updatedAt: new Date(),
    lastSignedIn: new Date(),
  };

  const ctx: TrpcContext = {
    user,
    req: {
      // Express derives `secure` from `protocol` behind `trust proxy`; the
      // bare mock sets both the way a real HTTPS request would.
      protocol: "https",
      secure: true,
      headers: {},
    } as TrpcContext["req"],
    res: {
      clearCookie: (name: string, options: Record<string, unknown>) => {
        clearedCookies.push({ name, options });
      },
    } as TrpcContext["res"],
  };

  return { ctx, clearedCookies };
}

describe("auth.session", () => {
  it("vérifie une session signée valide et refuse une session absente", async () => {
    const token = await sdk.signSession(
      {
        openId: "session-user",
        appId: "test-app",
        name: "Session User",
      },
      { expiresInMs: 60_000 }
    );

    await expect(sdk.verifySession(token)).resolves.toMatchObject({
      openId: "session-user",
      appId: "test-app",
      name: "Session User",
    });
    await expect(sdk.verifySession(undefined)).resolves.toBeNull();
  });

  it("refuse une session expirée sans propager d’erreur JWT", async () => {
    const token = await sdk.signSession(
      {
        openId: "expired-user",
        appId: "test-app",
        name: "Expired User",
      },
      { expiresInMs: -1 }
    );

    await expect(sdk.verifySession(token)).resolves.toBeNull();
  });
});

describe("auth.protected", () => {
  it("refuse une procédure protégée lorsque le contexte est non authentifié", async () => {
    const caller = appRouter.createCaller({
      user: null,
      req: {} as TrpcContext["req"],
      res: {} as TrpcContext["res"],
    });

    await expect(
      caller.clients.list({ page: 1, pageSize: 20 })
    ).rejects.toMatchObject({
      code: "UNAUTHORIZED",
    } satisfies Partial<TRPCError>);
  });
});

describe("auth.logout", () => {
  it("clears the session cookie and reports success", async () => {
    const { ctx, clearedCookies } = createAuthContext();
    const caller = appRouter.createCaller(ctx);

    const result = await caller.auth.logout();

    expect(result).toEqual({ success: true });
    expect(clearedCookies).toHaveLength(1);
    expect(clearedCookies[0]?.name).toBe(COOKIE_NAME);
    expect(clearedCookies[0]?.options).toMatchObject({
      maxAge: -1,
      secure: true,
      sameSite: "lax",
      httpOnly: true,
      path: "/",
    });
  });
});
