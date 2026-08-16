# Prompt for Claude Code / OpenCode — "SMB Back Office" AI Agent

Copy everything below the line into your coding agent as the initial project prompt. Adjust the business name and integrations before running.

---

## PROJECT BRIEF

Build **"Frontdesk"** (working name — feel free to suggest a better one), a multi-tenant SaaS platform where each small business (contractor, clinic, salon, small retailer) gets an AI agent that acts as their back office:

1. **Answers calls and texts** (via phone number provisioned per business), understands intent, and either answers FAQs, books an appointment, or escalates to a human.
2. **Books and reminds appointments** — syncs with the owner's calendar, prevents double-booking, sends automated SMS/email reminders, handles rescheduling and cancellations conversationally.
3. **Chases unpaid invoices** — monitors invoice due dates, sends a graduated sequence of polite-to-firm reminders by text/email, and can accept payment via a link (Stripe).
4. **Reconciles books** — ingests transactions (bank feed or CSV), auto-categorizes them, flags anomalies, and produces a simple weekly P&L summary for the owner.

The end customer is a non-technical small business owner. The product must feel like "hiring a very competent assistant," not like using software. Every agent action should be visible/auditable in a simple dashboard, and the owner must always be able to override or take back control of a conversation.

## NON-NEGOTIABLE PRINCIPLES

- **Human-in-the-loop for money and cancellations.** The agent can draft/send payment reminders and propose appointment changes, but any refund, discount, or cancellation of a paid appointment above a configurable threshold requires explicit owner approval before it executes.
- **Every agent action is logged and reversible where possible** (appointment created/moved, message sent, invoice reminder sent, transaction categorized). Build an audit log from day one, not as an afterthought.
- **Fail loud, not silent.** If the agent isn't confident (ambiguous request, angry customer, out-of-scope question), it must escalate to the owner via SMS/dashboard notification rather than guess.
- **Multi-tenant from the start.** Data must be strictly isolated per business (row-level security), since a leak here is an existential trust problem.

## TECH STACK (use unless you have a strong justification to deviate — explain any deviation before implementing it)

- **Backend:** Node.js + TypeScript, Fastify or NestJS for the API.
- **Agent orchestration:** Claude API (Sonnet class model) with tool use / function calling for the conversational agent; keep the orchestration logic in a dedicated `agent/` service so the model can be swapped later.
- **Database:** PostgreSQL (via Supabase or plain Postgres + Prisma) with row-level security for multi-tenancy.
- **Background jobs / scheduling:** a queue (BullMQ + Redis) for reminders, invoice chasing sequences, and calendar sync polling.
- **Telephony & SMS:** Twilio (Programmable Voice + Messaging) — use Twilio's speech-to-text for calls, and a Claude-powered response loop for both voice and SMS.
- **Calendar integration:** Google Calendar API first (most common for SMBs); design the integration behind an interface so Outlook/Calendly can be added later.
- **Payments/invoicing:** Stripe (Invoicing + Payment Links).
- **Bookkeeping/reconciliation:** Plaid for bank feed ingestion (or CSV import as a fallback for MVP), plus a rules-based + LLM-assisted categorization engine.
- **Frontend:** Next.js + TypeScript + Tailwind, a single owner-facing dashboard (mobile-friendly — most SMB owners will check this from their phone).
- **Auth:** Clerk or Auth0 for owner accounts; separate signed magic links for any customer-facing confirmation pages (no account required for end customers).
- **Infra:** Docker Compose for local dev; deployable to Fly.io or Render for MVP (avoid over-engineering Kubernetes at this stage).

## DATA MODEL (design and generate Prisma schema for at least these entities)

- `Business` (tenant), `User` (owner/staff), `Customer`, `Appointment`, `Conversation` + `Message` (unified across SMS/voice/dashboard), `Invoice` + `Payment`, `Transaction` (bank feed), `AgentAction` (audit log with type, payload, status: proposed/approved/executed/rejected), `EscalationEvent`.

## AGENT ARCHITECTURE

Design the agent as a set of **tools** the LLM can call, not a monolithic prompt:

- `check_calendar_availability`, `book_appointment`, `reschedule_appointment`, `cancel_appointment`
- `send_reminder`, `send_invoice_reminder`, `create_payment_link`
- `categorize_transaction`, `flag_anomaly`
- `escalate_to_owner` (always available, always a safe fallback)

Each tool call above a risk threshold should create an `AgentAction` in "proposed" state and only execute after either auto-approval rules (e.g., "reminders under $X always auto-send") or explicit owner approval via the dashboard/SMS reply ("Approve? Reply YES").

Maintain conversation context per customer per channel so a customer can text, then call, and the agent has continuity.

## MVP SCOPE (build in this order — do not try to do everything in phase 1)

**Phase 1 — Core booking + reminders (single business, single calendar)**

1. Twilio number provisioning + inbound SMS webhook → Claude agent → reply.
2. Google Calendar read/write integration.
3. Book/reschedule/cancel appointment via conversation.
4. Automated reminder job (24h and 2h before appointment).
5. Minimal owner dashboard: conversations list, appointments calendar view, manual override/takeover button.

**Phase 2 — Invoicing** 6. Stripe invoice creation (manual or triggered post-appointment). 7. Reminder sequence engine (day 0/3/7/14, escalating tone) with payment link. 8. Owner approval flow for anything beyond the standard sequence.

**Phase 3 — Voice** 9. Inbound call handling via Twilio Voice + speech-to-text, same agent core. 10. Voicemail-to-text summary + callback task if agent can't resolve.

**Phase 4 — Bookkeeping** 11. CSV import, then Plaid bank feed. 12. Auto-categorization + weekly P&L summary emailed to owner. 13. Anomaly flagging (duplicate charges, unusual amounts).

## WHAT I WANT FROM YOU (the coding agent), STEP BY STEP

1. Propose the repo structure (monorepo with `apps/api`, `apps/dashboard`, `packages/agent`, `packages/db`) and confirm before scaffolding.
2. Set up the Prisma schema and multi-tenant row-level security first — get this reviewed before writing feature code.
3. Build Phase 1 end-to-end (a working SMS booking flow against a test Twilio number and a test Google Calendar) before touching Phase 2.
4. Write integration tests for every agent tool (mock Twilio/Google/Stripe) — the agent's tool-calling behavior is the highest-risk part of this system and needs test coverage, not just the CRUD layer.
5. At each phase boundary, stop and summarize what was built, what's stubbed/mocked, and what I need to configure (API keys, webhook URLs) before it works against real accounts.
6. Flag any place where you had to make a product decision I didn't specify (e.g., exact reminder cadence, escalation thresholds) so I can confirm or adjust it.

Ask me clarifying questions now if anything above is ambiguous before you start scaffolding.
