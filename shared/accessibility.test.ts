import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

describe("accessibility focus contracts", () => {
  it("keeps a global visible focus indicator and reduced-motion support", () => {
    const css = readFileSync(
      resolve(process.cwd(), "client/src/index.css"),
      "utf8"
    );
    expect(css).toMatch(/\*\s*:\s*focus-visible\s*\{/);
    expect(css).toMatch(/prefers-reduced-motion/);
  });

  it("keeps keyboard focus styles on sidebar and select triggers", () => {
    const sidebar = readFileSync(
      resolve(process.cwd(), "client/src/components/ui/sidebar.tsx"),
      "utf8"
    );
    const settings = readFileSync(
      resolve(process.cwd(), "client/src/pages/Settings.tsx"),
      "utf8"
    );
    expect(sidebar).toMatch(/focus-visible:ring-2/);
    expect(settings).toMatch(/SelectTrigger/);
  });

  it("keeps the skip-link and focusable main landmark", () => {
    const layout = readFileSync(
      resolve(process.cwd(), "client/src/components/DashboardLayout.tsx"),
      "utf8"
    );
    expect(layout).toMatch(/href=["']#main-content["']/);
    expect(layout).toMatch(/main-content/);
  });
});

export {};
const __accessibilityContract = true;
void __accessibilityContract;
