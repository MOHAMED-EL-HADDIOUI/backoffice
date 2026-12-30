<div align="center">

  <img src="docs/logo.svg" width="88" height="88" alt="Backoffice logo" />

  <h1>Backoffice</h1>
  <p><strong>Run the business. Not the busywork.</strong></p>
  <p>One workspace for clients, appointments, documents, accounting, and business intelligence.</p>

  [![CI](https://github.com/MOHAMED-EL-HADDIOUI/backoffice/actions/workflows/ci.yml/badge.svg)](https://github.com/MOHAMED-EL-HADDIOUI/backoffice/actions/workflows/ci.yml)
  ![React 19](https://img.shields.io/badge/React-19-149ECA?logo=react&logoColor=white)
  ![TypeScript](https://img.shields.io/badge/TypeScript-5.9-3178C6?logo=typescript&logoColor=white)
  ![Node.js](https://img.shields.io/badge/Node.js-22-339933?logo=nodedotjs&logoColor=white)
  [![MIT License](https://img.shields.io/badge/License-MIT-6658f5.svg)](LICENSE)

  **8 business modules** · **French / English / Arabic** · **RTL support** · **AI grounded in business data**

</div>

---

## The work behind the work shouldn't slow you down.

Small businesses often manage customers, appointments, quotes, invoices, bank transactions, and reporting across disconnected tools. The information exists, but it is scattered — and answering a simple question about the business can take longer than doing the work itself.

**Backoffice brings those everyday operations into one owner-scoped workspace.** It combines a practical business dashboard with CRM, scheduling, documents, accounting workflows, and an AI assistant that can explain the numbers already recorded in the business.

> **One workspace. A clearer picture of the business. Less administrative context switching.**

## What you can do

| Module | Purpose |
| --- | --- |
| **Business dashboard** | Review business KPIs, period P&L summaries, and persisted anomalies. |
| **CRM** | Manage clients, leads, interactions, search, and paginated records. |
| **Appointments** | Create, update, and cancel appointments with validated dates. |
| **Quotes & invoices** | Create and manage business documents, amounts, due dates, and lifecycle statuses. |
| **Accounting** | Import bank CSVs, categorize transactions, detect anomalies, review P&L, and export data. |
| **AI assistant** | Ask questions about business KPIs and P&L using the authenticated owner's data as context. |
| **Document analysis** | Run structured AI-assisted document analysis with schema validation and persisted results. |
| **Notifications** | Review analysis outcomes, anomaly alerts, and owner-specific notifications. |

The interface supports **French, English, and Arabic**, including right-to-left layouts, plus Light / Dark / System appearance preferences.

## From bank statement to business insight

Accounting imports are designed to avoid sending raw bank files to the server. The browser parses the selected file, applies size and row limits, and sends structured data for server-side validation.

\`\`\`mermaid
flowchart TD
    A["Bank CSV selected"] --> B["Browser-side parsing"]
    B --> C["Normalize rows & encoding"]
    C --> D["Zod validation"]
    D --> E["Owner-scoped transactional import"]
    E --> F["Categorization & anomaly checks"]
    F --> G["Transactions and P&L"]
    G --> H["Dashboard and AI assistant context"]
\`\`\`

- CSV parsing supports multiple separators and manually selected encodings.
- The import path is size-bounded and rejects incomplete or invalid formats.
- A SHA-256 import fingerprint and owner-scoped uniqueness constraint help prevent importing the same statement twice.
- Transaction insertion is performed in a database transaction.
- CSV/XLSX exports neutralize spreadsheet formula prefixes to reduce formula-injection risk.

The assistant uses structured business metrics and period calculations as its context. It is an interface for exploring the data — not an accounting system of record or a substitute for reviewing source transactions. AI availability depends on the configured platform LLM service, and generated analysis should be reviewed.

## Architecture

The application uses a React frontend, a typed tRPC API, shared business helpers, and a centralized database layer.

    client/
      React 19 · Vite · Tailwind CSS
      Dashboard · CRM · Appointments · Documents · Accounting · AI
                      |
                      v
    server/
      Express · tRPC · Zod validation · OAuth-protected procedures
                      |
              +-------+--------+
              |                |
              v                v
          shared/          server/db.ts
      CSV · i18n · exports   Drizzle access
      business rules         owner-scoped queries
              |                |
              +-------+--------+
                      |
                      v
                 MySQL / TiDB

Useful entry points:

- **client/src/pages/Home.tsx** — primary workspace and module composition.
- **client/src/contexts/** — language and theme preferences.
- **server/routers.ts** — typed business API procedures.
- **server/db.ts** — centralized Drizzle helpers and owner isolation.
- **server/_core/** — Express bootstrap, OAuth, sessions, LLM, and platform services.
- **shared/bankCsv.ts** — bank CSV parsing.
- **shared/transactionImport.ts** — normalized transaction-import logic.
- **shared/i18n.ts** — FR / EN / AR translations.
- **docs/** — readiness, release, audit, and engineering evidence.

## Technology

| Layer | Technologies |
| --- | --- |
| Frontend | React 19 · Vite · TypeScript · Tailwind CSS 4 · Radix / shadcn/ui · Recharts |
| API | Express · tRPC · Zod · TanStack Query |
| Persistence | MySQL / TiDB · Drizzle ORM |
| AI | Platform LLM integration · structured output validation |
| Documents & exports | ExcelJS · jsPDF · safe CSV export |
| Quality | Vitest · TypeScript strict checks · Prettier |
| CI | GitHub Actions · pnpm · dependency audit |

## Run locally

### Prerequisites

- Node.js 22 (the version used by the repository CI workflow).
- pnpm 10.34.5 (pinned by the packageManager field).
- A reachable MySQL / TiDB database.
- OAuth provider configuration for authenticated application flows.

### Install

    corepack enable
    pnpm install --frozen-lockfile

### Configure environment

Provide the required values through your local environment or deployment secret manager:

| Variable | Purpose |
| --- | --- |
| DATABASE_URL | MySQL / TiDB connection string |
| JWT_SECRET | Session signing secret |
| OAUTH_SERVER_URL | OAuth identity provider |
| VITE_APP_ID | Registered application identifier |
| BUILT_IN_FORGE_API_URL | Optional platform LLM / storage endpoint |
| BUILT_IN_FORGE_API_KEY | Credential for configured platform services |
| PORT | HTTP port; defaults to 3000 |

Never commit secrets or production credentials. The application fails fast when DATABASE_URL or JWT_SECRET is missing. AI features require a working platform LLM configuration.

### Prepare the database and start

    pnpm db:push
    pnpm dev

The development server starts the Express API and Vite application. Some platform-dependent authentication and AI flows require valid OAuth / Forge configuration; this repository is not a turnkey standalone identity-provider deployment.

### Useful commands

    pnpm check       # TypeScript validation
    pnpm test        # Vitest suite
    pnpm build       # Vite client + esbuild server bundle
    pnpm start       # Run the production bundle
    pnpm format      # Format tracked project files

On Windows, the development script's POSIX environment syntax is best run from Git Bash or WSL.

## Security and data boundaries

Security controls implemented in the application include:

- OAuth-protected business procedures.
- Owner-scoped database access for clients, interactions, documents, appointments, transactions, anomalies, and audit records.
- Zod validation and bounded inputs for business procedures and imports.
- Transactional, idempotent bank imports with an owner-scoped SHA-256 fingerprint.
- Rate limiting for AI, document analysis, import, and export paths.
- Session cookies configured with HttpOnly and SameSite protections.
- Spreadsheet formula-prefix neutralization on exports.
- React text rendering and strict schema validation for AI document-analysis output.

See [the security audit](docs/security-audit.md) and [the production-readiness report](docs/production-readiness.md). These are dated engineering records, not a substitute for reviewing the current deployment configuration.

## Validation and known boundaries

The repository documents **68 Vitest tests**: 67 can run without an external database, while one database-bound integration test requires a configured DATABASE_URL. The GitHub Actions workflow runs the dependency audit, TypeScript check, and test suite on pushes and pull requests.

The readiness report records the core workflows as validated for advanced preproduction, with remaining release evidence still required:

- An authenticated axe-core / screen-reader review has not yet been completed.
- The appointment workflow supports create/update/cancel, but some calendar navigation interactions remain intentionally limited.
- A real authenticated browser export should be included in release verification.
- AI quality and availability depend on the configured provider and should be monitored in the target environment.

For the latest evidence and limitations, consult **docs/production-readiness.md**, **docs/audit-evidence.md**, and **docs/release-spec-matrix.md**.

## Contributing

1. Create a focused branch from main.
2. Keep user-facing copy translated across French, English, and Arabic.
3. Add route-contract or shared-helper tests for new business behavior.
4. Run pnpm check and pnpm test before opening a pull request.

Never commit environment files, session cookies, OAuth tokens, customer records, or bank statements.

## License

MIT — see [LICENSE](LICENSE).

## Author

**Mohamed El Haddioui**

- [Portfolio](https://mohamedelhaddioui.netlify.app/)
- [LinkedIn](https://www.linkedin.com/in/mohamed-el-haddioui-ba8ba8170/)
- [GitHub](https://github.com/MOHAMED-EL-HADDIOUI)

---

<div align="center">

**Backoffice** — your business has enough moving parts. Your tools shouldn't add more.

</div>
