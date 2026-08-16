<div align="center">

<img width="320" height="72" alt="logo" src="https://github.com/user-attachments/assets/e93cde47-71da-4e8d-828f-579d0d2d357c" /><svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 72" width="320" height="72" role="img" aria-label="SMB Back Office">
<defs>
<linearGradient id="tile" x1="0" y1="0" x2="1" y2="1">
<stop offset="0" stop-color="#4f46e5"/>
<stop offset="1" stop-color="#9333ea"/>
</linearGradient>
</defs>
<rect x="4" y="8" width="56" height="56" rx="14" fill="url(#tile)"/>
<rect x="16" y="38" width="7" height="15" rx="2" fill="#ffffff" opacity="0.95"/>
<rect x="28" y="29" width="7" height="24" rx="2" fill="#ffffff" opacity="0.85"/>
<rect x="40" y="20" width="7" height="33" rx="2" fill="#ffffff" opacity="0.75"/>
<path d="M15 27 L30 18 L45 27" fill="none" stroke="#ffffff" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>
</svg>

### The all-in-one back office for freelancers & small businesses

**CRM** · **Appointments** · **Quotes & Invoices** · **Accounting** · **AI Assistant**

[![Portfolio](https://img.shields.io/badge/Portfolio-mohamedelhaddioui.netlify.app-4f46e5?logo=googlechrome&logoColor=white)](https://mohamedelhaddioui.netlify.app/)
[![LinkedIn](https://img.shields.io/badge/LinkedIn-Mohamed%20El%20Haddioui-0A66C2?logo=linkedin&logoColor=white)](https://www.linkedin.com/in/mohamed-el-haddioui-ba8ba8170/)
[![GitHub](https://img.shields.io/badge/GitHub-backoffice-181717?logo=github&logoColor=white)](https://github.com/MOHAMED-EL-HADDIOUI/backoffice)
[![Email](https://img.shields.io/badge/Email-mohamedelhaddiouioffcile%40gmail.com-EA4335?logo=gmail&logoColor=white)](mailto:mohamedelhaddiouioffcile@gmail.com)

![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?logo=typescript&logoColor=white)
![React 19](https://img.shields.io/badge/React_19-61DAFB?logo=react&logoColor=black)
![Express](https://img.shields.io/badge/Express-000000?logo=express&logoColor=white)
![tRPC](https://img.shields.io/badge/tRPC-2596BE?logo=trpc&logoColor=white)
![Drizzle ORM](https://img.shields.io/badge/Drizzle_ORM-C5F74F?logo=drizzle&logoColor=black)
![MySQL](https://img.shields.io/badge/MySQL_TiDB-4479A1?logo=mysql&logoColor=white)
![Vite](https://img.shields.io/badge/Vite-646CFF?logo=vite&logoColor=white)
![Vitest](https://img.shields.io/badge/Vitest-6E9F43?logo=vitest&logoColor=white)
![pnpm](https://img.shields.io/badge/pnpm-F69220?logo=pnpm&logoColor=white)

</div>

---

> 💬 _“Running a small business shouldn't feel like a second job.”_
>
> **SMB Back Office** brings everything a freelancer needs day to day into a single, fast, modern interface — plus an AI assistant that answers your questions with **your real numbers**, not hallucinations.

<div align="center">

|           🧩            |                  ✅                  |           🌍           |                🤖                |
| :---------------------: | :----------------------------------: | :--------------------: | :------------------------------: |
|      **8 modules**      |         **68 Vitest tests**          |    **3 languages**     |        **1 AI assistant**        |
| integrated in one shell | all green, from contracts to parsers | fr · en · ar, with RTL | grounded in your real KPIs & P&L |

</div>

<p align="center">
  <a href="#why-smb-back-office">Why</a> ·
  <a href="#features">Features</a> ·
  <a href="#quick-start">Quick start</a> ·
  <a href="#architecture">Architecture</a> ·
  <a href="#security--isolation">Security</a> ·
  <a href="#testing--quality">Testing</a> ·
  <a href="#under-the-hood">Under the hood</a> ·
  <a href="#known-limitations">Limitations</a> ·
  <a href="#contact">Contact</a>
</p>

---

## 💡 Why SMB Back Office

Because freelancers spend too much time juggling a spreadsheet for accounting, a calendar for appointments, emails for quotes… and their memory for everything else. This platform replaces the juggling with **a single screen**: your clients, your appointments, your documents, your bank transactions and your numbers — with an AI that knows your data by heart.

## ✨ Features

|                           |                                                                                                                    |
| ------------------------- | ------------------------------------------------------------------------------------------------------------------ |
| 📈 **Dashboard**          | KPIs and a period P&L summary, ready to be queried by the assistant                                                |
| 🗂️ **CRM**                | Clients, interactions and sales tracking, with search and server-side pagination                                   |
| 📅 **Appointments**       | Booking and an integrated planning view                                                                            |
| 🧾 **Quotes & Invoices**  | Document generation with AI analysis (strict JSON schema)                                                          |
| 📊 **Accounting**         | Multi-encoding bank CSV import, automatic categorization, anomaly detection, Excel-safe CSV export of transactions |
| 🤖 **AI Assistant**       | Ask about your KPIs and P&L in plain language, grounded in real data                                               |
| 🌍 **Multilingual & RTL** | French-first interface, with fr / en / ar support                                                                  |
| 🔔 **Notifications**      | Anomaly alerts, analysis results and weekly digests                                                                |

## 🚀 Quick start

**Stack**: Node.js · pnpm · React 19 · Express · tRPC · Drizzle ORM · MySQL/TiDB

```bash
pnpm install        # install dependencies
pnpm db:push        # generate and run migrations (requires DATABASE_URL)
pnpm dev            # start the dev server (Express + Vite)
```

Environment variables (`DATABASE_URL`, `JWT_SECRET`, OAuth, etc.) are injected by the Manus platform — see `server/_core/env.ts`.

### Toolbox

| Command                            | Purpose                                                |
| ---------------------------------- | ------------------------------------------------------ |
| `pnpm dev`                         | Dev server with Vite                                   |
| `pnpm test`                        | Full Vitest test suite                                 |
| `pnpm exec vitest run <file>`      | Run a single test file                                 |
| `pnpm exec vitest run -t "<name>"` | Run tests matching a name                              |
| `pnpm check`                       | TypeScript type check (`tsc --noEmit`)                 |
| `pnpm format`                      | Format code with Prettier                              |
| `pnpm build`                       | Production build: `vite build` + esbuild server bundle |
| `pnpm start`                       | Run the production build (`node dist/index.js`)        |
| `pnpm db:push`                     | `drizzle-kit generate && drizzle-kit migrate`          |

<details>
<summary>💡 <strong>Practical notes</strong> (Windows, lint, drizzle-kit)</summary>

- There is no lint script: code style is enforced only by `pnpm check` (TypeScript) and `pnpm format` (Prettier).
- The dev/build scripts use POSIX inline env syntax (`NODE_ENV=development tsx …`). On Windows PowerShell, run them through Git Bash.
- Every drizzle-kit command requires `DATABASE_URL` (`drizzle.config.ts` throws without it). After editing `drizzle/schema.ts`, re-run `pnpm drizzle-kit generate`.

</details>

> ⚠️ **Build note**: the production build is memory-bound during Vite optimization in constrained environments — it needs a larger Node heap (`NODE_OPTIONS=--max-old-space-size=4096 pnpm build`). This is a resource limit, not an application error; a CI environment with a default or larger heap completes it.

## 🏗️ Architecture

### Frontend — `client/src`

`DashboardLayout` provides the shell and persistent navigation; routes (`/`, `/settings`, 404) are defined in `App.tsx`. `Home.tsx` composes all the views — Dashboard, CRM, Appointments, Documents, Accounting and AI Assistant — as components within a single file. `LanguageContext` and `ThemeContext` wrap the application; the existing shadcn/ui primitives (`components/ui/`) are reused for controls, states and accessibility.

### Backend — `server`

Express app started from `server/_core/index.ts`: tRPC mounted at `/api/trpc`, OAuth routes, a storage proxy and the cron endpoint `POST /api/scheduled/weekly-owner-digest`. `routers.ts` is the single `appRouter` — namespaces `system`, `auth`, `notifications`, `dashboard`, `clients`, `appointments`, `documents`, `accounting`, `assistant` — with procedures protected by Manus OAuth. `db.ts` centralizes all Drizzle helpers with **systematic isolation by `ownerId`** — the tenant boundary. Client and document lists accept bounded search and server-side pagination. Accounting imports are validated, decoded with the selected encoding, categorized and checked for anomalies.

### Data — `drizzle/schema.ts`

MySQL/TiDB relational schema, migrations in `drizzle/00NN_*.sql`. Business dates are persisted in **UTC** and converted to the local timezone only at display time. Imported files are never stored in the database.

**The journey of a bank import, end to end:**

```
📄 Bank CSV
   ↓  🖥️ parsed client-side (size-limited, encoding chosen)
📦 Structured rows (max 5000)
   ↓  🔐 validated with Zod (accounting.importCsv)
🧮 Categorization + anomaly detection (batched inserts)
   ↓  🔔 owner notified
📊 Transactions ready for the P&L… and for the AI assistant
```

## 🔐 Security & isolation

- ✅ All business procedures go through `protectedProcedure`
- ✅ Every SQL query carries the `ownerId` predicate (clients, interactions, documents, appointments, transactions, anomalies, audit)
- ✅ Systematic Zod validation: amounts, statuses, dates, import sizes, AI periods
- ✅ Plain-text React rendering — no HTML injection
- ✅ Size-bounded CSV import, incomplete formats rejected
- ✅ Rate limiting on the AI, import and analysis endpoints
- ✅ Startup fails fast on missing `JWT_SECRET` / `DATABASE_URL`; session cookie is `httpOnly` + `SameSite=Lax`
- ✅ Foreign keys with `ON DELETE CASCADE`; interactions verified to belong to the owner's client
- ✅ Transactional, idempotent bank imports — a SHA-256 fingerprint with a unique `(ownerId, importFingerprint)` constraint rejects duplicate files
- ✅ Excel exports neutralize formula prefixes (`=`, `+`, `-`, `@`) via `toSafeSpreadsheetCell`

## 🧪 Testing & quality

The suite includes **68 Vitest tests** covering authentication, business rules, route contracts, the bank parser, exports, i18n and CRM audit. **67 run green in any environment; 1 database-bound integration test (`transactionImport`) requires `DATABASE_URL`** and is skipped otherwise. A GitHub Actions CI workflow (`.github/workflows/ci.yml`) runs `check` + `test` on every push and PR.

📄 Detailed report: [`docs/production-readiness.md`](docs/production-readiness.md)

**Convention**: Vitest runs in a node environment over `server/**/*.test.ts` and `shared/**/*.test.ts` (no client-side tests). Router contract tests invoke `appRouter.createCaller(fakeContext)` with a hand-built `TrpcContext` — no HTTP server, no mocking framework. When adding a procedure, add a contract test covering its input validation.

## 🔍 Under the hood

- 📦 `pnpm-workspace.yaml` pins security overrides (`qs`, `path-to-regexp`, `body-parser`, `lodash`…) and `patchedDependencies` (`exceljs@4.4.0`, `wouter@3.7.1` in `patches/`) — do not remove them when bumping dependencies
- 📄 `docs/` holds the delivery evidence: `production-readiness.md`, `release-spec-matrix.md`, accessibility and audit artifacts; `scripts/` contains the CDP tooling that generated them; `todo.md` is the delivery checklist (in French)
- 📝 `smb-backoffice-agent-prompt.md` is the original product brief (the Twilio/Stripe/Plaid “Frontdesk” agent); the implementation intentionally diverges from it (Manus template stack: Express + tRPC + Drizzle/MySQL + Forge OAuth) — read it as product intent, not as implementation guidance
- 🔒 `.gitignore` deliberately excludes agent files (`.claude/`, `claude.md`, `agent.md`) and Manus platform artifacts — do not force-add them to Git
- 📍 Path aliases: `@` → `client/src`, `@shared` → `shared`, `@assets` → `attached_assets`

## 🚧 Known limitations

In full transparency:

- Client, document and appointment CRUD is wired end-to-end in the UI (create, edit, delete, status transitions); the dashboard quick-action opens the client-creation dialog and the accounting module exports a genuine Excel-safe CSV (BOM, CRLF, RFC 4180 quoting, formula-injection neutralization)
- The AI assistant and document analysis depend on the platform LLM (`BUILT_IN_FORGE_API_URL`) — answers are grounded in real data, but availability is tied to the Forge environment
- A dedicated **axe-core / screen-reader accessibility review has not been executed yet**; static a11y contracts (skip-link, landmarks, focus order, labels) are tested, and an executable axe-core harness now ships in `scripts/a11y-cdp.mjs` (injects axe-core via CDP and reports violations per route) — it awaits any environment with a debuggable Chrome and an authenticated session
- One database-bound integration test (`transactionImport`) requires a live `DATABASE_URL` and is skipped in environments without one

---

## 📬 Contact

<div align="center">

|                  |                                                                                         |
| ---------------- | --------------------------------------------------------------------------------------- |
| 🌐 **Portfolio** | [mohamedelhaddioui.netlify.app](https://mohamedelhaddioui.netlify.app/)                 |
| 💼 **LinkedIn**  | [Mohamed El Haddioui](https://www.linkedin.com/in/mohamed-el-haddioui-ba8ba8170/)       |
| 🐙 **GitHub**    | [MOHAMED-EL-HADDIOUI/backoffice](https://github.com/MOHAMED-EL-HADDIOUI/backoffice.git) |
| ✉️ **Email**     | [mohamedelhaddiouioffcile@gmail.com](mailto:mohamedelhaddiouioffcile@gmail.com)         |

Crafted with ❤️ by **Mohamed El Haddioui** — [⬆️ back to top](#readme)

</div>
