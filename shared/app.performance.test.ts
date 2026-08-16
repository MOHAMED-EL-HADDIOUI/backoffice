import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const appSource = readFileSync(
  new URL("../client/src/App.tsx", import.meta.url),
  "utf8"
);

describe("App bundle boundaries", () => {
  it("loads the heavy Home and Settings pages dynamically", () => {
    expect(appSource).toContain('lazy(() => import("./pages/Home"))');
    expect(appSource).toContain('lazy(() => import("./pages/Settings"))');
    expect(appSource).toContain("<Suspense");
  });
});
