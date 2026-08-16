import fs from "node:fs";
const reportPath = process.argv[2] ?? "/tmp/smb-pnpm-audit.json";
const report = JSON.parse(fs.readFileSync(reportPath, "utf8"));
const actions = report.actions ?? [];
const unique = new Map();
for (const action of actions) {
  if (!unique.has(action.module))
    unique.set(action.module, {
      module: action.module,
      target: action.target,
      paths: [],
    });
  for (const resolve of action.resolves ?? []) {
    unique.get(action.module).paths.push(resolve.path);
  }
}
console.log(
  JSON.stringify(
    {
      metadata: report.metadata?.vulnerabilities ?? {},
      updates: [...unique.values()],
    },
    null,
    2
  )
);
