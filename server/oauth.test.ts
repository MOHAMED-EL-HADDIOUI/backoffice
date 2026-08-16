import { describe, expect, it } from "vitest";
import { validateOAuthCallback } from "./_core/oauth";

describe("OAuth callback validation", () => {
  it("refuse code ou state manquant", () => {
    expect(
      validateOAuthCallback({ code: undefined, state: "state" }, "nonce")
    ).toEqual({
      ok: false,
      status: 400,
      error: "code and state are required",
    });
  });

  it("refuse un state dont le nonce ne correspond pas au cookie", () => {
    expect(
      validateOAuthCallback(
        { code: "code", state: "bad-state" },
        "expected-nonce"
      )
    ).toMatchObject({
      ok: false,
      status: 403,
      error: "invalid oauth state",
    });
  });
});
