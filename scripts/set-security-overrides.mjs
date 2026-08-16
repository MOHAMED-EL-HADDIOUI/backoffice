import fs from "node:fs";

const workspacePath = "pnpm-workspace.yaml";
const current = fs.readFileSync(workspacePath, "utf8");
const match = current.match(/^overrides:\s*(\{.*\})\s*$/m);
const overrides = match ? JSON.parse(match[1]) : {};
Object.assign(overrides, {
  qs: "6.15.2",
  "path-to-regexp": "0.1.13",
  "body-parser": "1.20.6",
  lodash: "4.17.23",
  "nanoid@3": "3.3.18",
  "nanoid@5": "5.1.16",
});
const patched = `packages:\n  - "."\noverrides: ${JSON.stringify(overrides)}\npatchedDependencies:\n  "wouter@3.7.1": "patches/wouter@3.7.1.patch"\n`;
fs.writeFileSync(workspacePath, patched, "utf8");
console.log(
  JSON.stringify(
    {
      overrides: Object.entries(overrides).filter(([key]) =>
        [
          "qs",
          "path-to-regexp",
          "body-parser",
          "lodash",
          "nanoid@3",
          "nanoid@5",
        ].includes(key)
      ),
    },
    null,
    2
  )
);
