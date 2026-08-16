import fs from "node:fs";

const packagePath = "package.json";
const workspacePath = "pnpm-workspace.yaml";
const pkg = JSON.parse(fs.readFileSync(packagePath, "utf8"));
const overrides = pkg.pnpm?.overrides ?? {};
const workspace = `packages:\n  - "."\noverrides: ${JSON.stringify(overrides)}\npatchedDependencies:\n  "wouter@3.7.1": "patches/wouter@3.7.1.patch"\n`;
fs.writeFileSync(workspacePath, workspace, "utf8");
if (pkg.pnpm) delete pkg.pnpm;
fs.writeFileSync(packagePath, `${JSON.stringify(pkg, null, 2)}\n`, "utf8");
console.log(
  `Moved ${Object.keys(overrides).length} pnpm overrides to ${workspacePath}`
);
