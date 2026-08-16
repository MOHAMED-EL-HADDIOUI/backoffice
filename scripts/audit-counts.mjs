import fs from "node:fs";
const file = process.argv[2] ?? "/tmp/smb-pnpm-audit-after.json";
const report = JSON.parse(fs.readFileSync(file, "utf8"));
console.log(
  JSON.stringify(
    {
      metadata: report.metadata?.vulnerabilities ?? null,
      actionCount: report.actions?.length ?? 0,
    },
    null,
    2
  )
);
