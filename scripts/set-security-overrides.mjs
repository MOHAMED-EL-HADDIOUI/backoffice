import fs from "node:fs";

// One-off script that merged the security pins below into the `overrides`
// block of pnpm-workspace.yaml (a no-op once they are present). It rewrites
// only the overrides block — `packages`, the supply-chain settings and
// `patchedDependencies` are left untouched. The pins are the fixed values
// below, so no untrusted data flows into the merged object.
const workspacePath = "pnpm-workspace.yaml";
const current = fs.readFileSync(workspacePath, "utf8");
const match = current.match(/^overrides:\s*(\{.*\})\s*$/m);
const overrides = match ? JSON.parse(match[1]) : {};
const pins = {
  qs: "6.15.2",
  "path-to-regexp": "0.1.13",
  "body-parser": "1.20.6",
  lodash: "4.17.23",
  "nanoid@3": "3.3.18",
  "nanoid@5": "5.1.16",
};
const merged = { ...overrides, ...pins };
const patched = current.replace(
  /^overrides:.*$/m,
  `overrides: ${JSON.stringify(merged)}`
);
fs.writeFileSync(workspacePath, patched, "utf8");
console.log(
  JSON.stringify(
    {
      overrides: Object.entries(merged)
        .filter(([key]) => Object.keys(pins).includes(key))
        .map(([name, version]) => ({ name, version })),
    },
    null,
    2
  )
);
