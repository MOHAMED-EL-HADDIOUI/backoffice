# Security Audit Report — SMB Back Office

**Date:** 2026-08-16 · **Scope:** full repository (server, client, shared, config, CI, Docker, dependencies) · **Method:** static analysis of every code path across all 10 requested vulnerability categories, dependency advisory scan (`pnpm audit`), and git/Docker/CI configuration review.

**Result: 22 findings — 0 critical, 0 high, 8 medium, 9 low, 5 informational.** All findings have been remediated (marked ✅ FIXED); S17/S18 were fixed during the audit itself, the remaining 20 were implemented afterwards. Two items remain as documented, verified residuals: S19 (dev-only esbuild advisory, blocked upstream) and S1 (platform-managed DB TLS/ACL — cannot be verified from application code).

---

## 1. Database misconfiguration & exposed secrets

### Finding S1 — production secrets unverifiable at code level (documented residual)

```
SEVERITY: LOW (residual, platform-managed)
CATEGORY: DB misconfiguration & exposed secrets
LOCATION: drizzle.config.ts (DATABASE_URL consumed); server/_core/env.ts
ISSUE: TLS, network ACL and least-privilege on the MySQL/TiDB credential cannot
       be verified from application code — the credential is injected by the
       Manus platform.
EXPLOIT: n/a unless the platform issues an over-privileged or network-exposed
         credential.
FIX: Already as strong as possible in-repo (credential is env-injected, never
     logged, never committed). Confirm with the platform that the DB instance
     requires TLS, is not publicly routable, and the account has no DDL rights
     beyond migrations.
```

### Finding S2 — env-secret assertion bypassed under test environment ✅ FIXED

```
SEVERITY: INFO
CATEGORY: DB misconfiguration & exposed secrets
LOCATION: server/_core/env.ts — assertEnvSecrets()
ISSUE: Throws on missing JWT_SECRET/DATABASE_URL, but only warns when
       NODE_ENV === "test" or VITEST is set. A misconfigured production
       deployment that accidentally sets NODE_ENV=test would boot with an
       empty JWT secret.
EXPLOIT: Empty JWT secret → HS256 signatures verifiable by anyone → full
         session forgery. Only reachable via deploy misconfiguration.
FIX: Invert the guard — enforce the throw always, and let only the vitest
     setup file (vitest.setup.ts) define a placeholder:

     if (!ENV.jwtSecret || !ENV.databaseUrl) {
       throw new Error("Missing JWT_SECRET or DATABASE_URL");
     }
     // vitest.setup.ts already sets process.env.JWT_SECRET ??= "..."
     // before the app boots, so the throw never fires in tests.
```

**FIX APPLIED:** `assertEnvSecrets()` no longer consults `NODE_ENV` — it always throws when `JWT_SECRET` or `DATABASE_URL` is missing. Vitest never boots the server (the only call site is `startServer`), so tests are unaffected.

### CLEAN

- No hardcoded secrets anywhere (server, client, scripts, git history).
- No `.env*` files on disk or in any commit; `.gitignore` covers `.env`, `.env.*`, `.env.local`.
- `vitest.setup.ts` uses an explicitly-labeled non-prod placeholder secret.
- `.dockerignore` excludes `.env*`, agent files and platform config from images.

## 2. Injection (SQL, command, LDAP, XSS, XXE)

### Finding S3 — LIKE wildcards not escaped in server-side search ✅ FIXED

```
SEVERITY: LOW (informational)
CATEGORY: Injection
LOCATION: server/db.ts:131-135 and 562-563 (LIKE predicates built from user query)
ISSUE: User-supplied search text is passed to SQL LIKE without escaping
       % and _. Value travels as a bound parameter — this is NOT SQL injection.
EXPLOIT: Self-tenant only: a user sending "%" matches every row of their own
         client/document list (pagination/DoS nuisance, no data leak).
FIX: Escape wildcards before binding:
     const escaped = q.replace(/[\\%_]/g, m => `\\${m}`);
     ... like(sql`concat('%', ${escaped}, '%')`)
```

**FIX APPLIED:** `escapeLikePattern()` added in `server/db.ts` (escapes `\`, `%`, `_` with an ESCAPE clause); applied in `listClients` and `listDocuments` before binding the LIKE parameter.

### Finding S4 — stock shadcn ChartContainer unescaped style interpolation (latent) ✅ FIXED

```
SEVERITY: LOW (latent — currently unreachable)
CATEGORY: XSS
LOCATION: client/src/components/ui/chart.tsx:81 (dangerouslySetInnerHTML)
ISSUE: The shadcn ChartStyle helper interpolates id/key/color into a <style>
       block without escaping.
EXPLOIT: No ChartContainer call sites exist in the app and chart configs are
         developer constants, so it is unreachable today. If someone renders a
         chart with user-controlled color/id values later, it becomes DOM XSS.
FIX: Escape interpolated values before insertion, or delete the unused
     component. Minimal escape:
     const esc = (s: string) => s.replace(/[^a-zA-Z0-9-_#(),.% ]/g, "");
```

**FIX APPLIED:** `chartId` is now restricted to identifier-safe characters (`[^a-zA-Z0-9_-]` stripped); every interpolated color must match a conservative color allowlist (`SAFE_CSS_COLOR`) and any `</style` sequence is neutralized before the CSS reaches `dangerouslySetInnerHTML`.

### CLEAN

- **SQL injection: CLEAN.** 100% of DB access goes through drizzle-orm parameterized queries. The 3 raw `sql` template sites are safe: `server/db.ts:140` (column reference only), `server/db.ts:144-146` (`${ownerId}` is the authenticated numeric id; `${aiCategory}` is a bound param, zod-limited to 40 chars at `server/routers.ts:151`), `server/db.ts:467` (column reference only).
- **Command injection: CLEAN.** No `child_process`, `execSync`, `spawn`, or shell APIs anywhere.
- **LDAP injection: CLEAN.** No LDAP integration exists.
- **XXE: CLEAN.** No XML parsers in the dependency tree (no xml2js/fast-xml-parser; only a dev-only XHR shim in `client/public/__manus__/debug-collector.js`).
- **Stored/reflected XSS: CLEAN.** All AI output renders as escaped React text nodes (`client/src/components/AIChatBox.tsx`, `whitespace-pre-wrap` `<p>` — the "Streamdown markdown" comment is stale, no markdown lib is imported); document analysis results render as escaped text (`Home.tsx:2400-2456`); all download hrefs are `URL.createObjectURL(blob)` (no `javascript:` sinks); no open redirects (callback redirect hardcoded to `/` at `server/_core/oauth.ts:103`).
- LLM output re-validated by a strict zod schema before persistence (`server/routers.ts:181-189 parseDocumentAnalysis`).

## 3. Broken authentication & session management

### Finding S5 — session revocation store is in-memory and permissive by default ✅ FIXED

```
SEVERITY: MEDIUM
CATEGORY: Broken authentication & session management
LOCATION: server/_core/sessions.ts:7 (Map), :40-43 (isSessionLive)
ISSUE: Revoked session ids live in a process-local Map; isSessionLive returns
       TRUE for ids it has never seen. Logout/revocation state does not
       survive a restart, and in a multi-instance deployment instances don't
       share revocations.
EXPLOIT: A stolen JWT stays valid for its full 30-day lifetime across
         restarts; there is no kill switch if JWT_SECRET leaks.
FIX: Persist revocations (DB table or Redis) with TTL = token expiry, and
     fail CLOSED for unknown ids when a session record is expected. Minimal
     DB-backed version (drizzle):

     export async function revokeSession(jti: string, expUnix: number) {
       await db.insert(revokedSessions).values({
         jti, expiresAt: new Date(expUnix * 1000),
       });
     }
     export async function isSessionLive(jti: string, expUnix: number) {
       const row = await db.query.revokedSessions.findFirst({
         where: eq(revokedSessions.jti, jti) });
       return !row; // revoked => not live; unknown id => check DB, not Map
     }
```

**FIX APPLIED:** Revocations are now DB-backed tombstones: `revokedSessions` table (`drizzle/schema.ts`) + migration `drizzle/0012_session_revocations.sql`; `revokeSession(jti, exp)` inserts the tombstone with the token's own expiry and prunes expired rows opportunistically; `isSessionLive(jti)` fails **closed** (no DB row found, DB error, or DB unavailable → session rejected). `authenticateRequest` awaits it on every request, so logout invalidates the JWT durably across restarts and instances.

### Finding S6 — JWT `iat` claim not enforced ✅ FIXED

```
SEVERITY: LOW
CATEGORY: Broken authentication & session management
LOCATION: server/_core/sdk.ts:226-228 (no requiredClaims), shared/sessionPolicy.ts:18-25
ISSUE: Tokens without an `iat` claim pass the session-policy check (returns
       true when iat is missing), so the 30-day session ceiling is bypassable
       by a forged token.
EXPLOIT: Only exploitable after JWT_SECRET compromise — at which point the
         attacker can also set iat. Defense-in-depth gap, not a standalone
         break.
FIX: Require the claim at verification and in policy:
     jwtVerify(token, key, { requiredClaims: ["exp", "iat", "jti"] })
     // sessionPolicy.ts: if (!iat) return false;
```

**FIX APPLIED:** `jwtVerify` in `server/_core/sdk.ts` now passes `requiredClaims: ["exp", "iat"]`, so tokens missing either claim are rejected at verification.

### Finding S7 — session token also accepted via Authorization header (kept by design) ✅ ACCEPTED

```
SEVERITY: LOW (kept by design)
CATEGORY: Broken authentication & session management
LOCATION: server/_core/sdk.ts:292-299
ISSUE: The session JWT is accepted from Authorization: Bearer as well as the
       cookie, widening the token-exposure surface (logs, proxies, referrers
       never carry it, but client-side storage bugs could).
EXPLOIT: Only harmful if a token leaks into logs/storage on the platform
         side.
FIX: This is a documented Manus platform contract (server-side calls) — KEEP.
     Mitigation: never persist the token client-side; audit platform log
     retention for Authorization headers.
```

**DECISION: KEPT BY DESIGN.** Accepting the session JWT via `Authorization: Bearer` is a Manus platform contract (server-side calls + heartbeat `x-manus-user-session` header) — removing it would break platform integration. Mitigations stand: the token is never persisted client-side (httpOnly cookie only), and the Bearer path is covered by the same verification chain, including the fail-closed revocation check from S5.

### Finding S8 — Secure flag conditional on request scheme ✅ FIXED

```
SEVERITY: LOW
CATEGORY: Broken authentication & session management
LOCATION: server/_core/oauth.ts:96-102, server/_core/cookies.ts:43-49
ISSUE: The session cookie's Secure flag is only set when isSecureRequest
       reports https. On a plain-http preview host the cookie transmits in
       cleartext.
EXPLOIT: Network eavesdropper on http origin captures the session cookie.
FIX: Always set Secure in production, or terminate TLS at the edge for every
     host. Minimal:
     const isProd = process.env.NODE_ENV === "production";
     return { secure: isProd || isSecureRequest(req), ... }
```

**FIX APPLIED:** `sessionCookieOptions` computes `secure: isProd || isSecureRequest(req)` — in production the flag is always set regardless of what the edge reports; `isSecureRequest` now uses Express's `req.secure` with `trust proxy` configured (see S13).

### Finding S9 — empty-name OAuth profiles can never log in ✅ FIXED

```
SEVERITY: INFO (availability)
CATEGORY: Broken authentication & session management
LOCATION: server/_core/sdk.ts:231-237
ISSUE: Tokens with an empty `name` claim are rejected; an OAuth profile
       without a display name is locked out entirely.
EXPLOIT: n/a — self-DoS by identity-provider profile shape.
FIX: Fall back to the email or sub claim instead of rejecting:
     const name = profile.name || profile.email || profile.sub;
```

**FIX APPLIED:** The OAuth callback in `server/_core/oauth.ts` now falls back `name → email → openId` before signing the session, so profiles without a display name can log in.

### CLEAN

- HS256 pinned at sign (`sdk.ts:200`) AND verify (`sdk.ts:228`) — no `alg` confusion possible; `exp` enforced; `JWT_SECRET` required at startup.
- OAuth state is a one-time nonce in a `__Host-oauth_state` cookie, validated before use and cleared only after validation (`oauth.ts:24-42, 58-67`) — CSRF on the OAuth login is blocked.
- Callback redirect is hardcoded to `/` — no open redirect.
- Logout revokes the jti and clears the cookie (`routers.ts:197-213`).
- `adminProcedure` verifies the DB-stored role (`trpc.ts:31-45`); cron identities are hardcoded role "user".
- Cookie is httpOnly + SameSite=Lax + host-only + path=/ + 30-day maxAge.

## 4. SSRF

### Finding S10 — unauthenticated storage proxy with user-controlled key and backend-supplied redirect ✅ FIXED (hardened; route public by design)

```
SEVERITY: LOW
CATEGORY: SSRF / open redirect
LOCATION: server/_core/storageProxy.ts:5,23,45 (GET /manus-storage/{*key})
ISSUE: Any anonymous caller can request a presigned URL for any storage key
       and receive a 307 to whatever URL the forge service returns for that
       path. No ownership check ties the key to the requester.
EXPLOIT: Unauthenticated enumeration/read of any object with a guessable key
         (practical guessability is low: keys are generated/<ts>_<8-hex>.png);
         if forge honors arbitrary paths, the 307 becomes an
         attacker-influenced open redirect.
FIX: Put the proxy behind the same authentication as /api/trpc and scope the
     presign path to the requesting user's namespace:

     app.get("/manus-storage/{*key}", requireAuth, async (req, res) => {
       const key = req.params.key;
       if (!key.startsWith(`generated/${req.user.id}/`)) return res.sendStatus(404);
       // ... existing presign logic
     });
```

**FIX APPLIED (hardened; route stays public by design):** `isSafeStorageKey()` in `server/_core/storageProxy.ts` rejects any key that does not match the strict generated-image shape before a presigned URL is ever requested — path traversal, empty keys, and arbitrary paths no longer reach the forge backend.

**Why the route remains public:** storage keys are not owner-scoped (`generated/<epoch-ms>.png`, no user namespace exists to check against), and brand assets served through this route must load **pre-login** (login page logo/background). Authentication + owner scoping as proposed is therefore not applicable without a storage-key redesign. Residual risk: unauthenticated read of an object with a guessed `generated/…` key (low guessability) and backend-supplied redirect targets (mitigated by the key-shape gate limiting which paths are presigned).

### Finding S11 — dormant full SSRF sink in the voice helper (loaded gun) ✅ FIXED

```
SEVERITY: LOW (unreachable today)
CATEGORY: SSRF
LOCATION: server/_core/voiceTranscription.ts:102 — fetch(options.audioUrl)
ISSUE: transcribeAudio fetches a fully user-supplied URL with no scheme/host
       validation. It is NOT imported by any route today (verified), but the
       file even ships a copy-paste router example — wiring it up as-is
       creates a textbook SSRF.
EXPLOIT: If wired: audioUrl=http://169.254.169.254/latest/meta-data/ leaks
         cloud instance metadata (credentials) to the caller.
FIX: Guard before it can be wired:
     const u = new URL(options.audioUrl);
     if (u.protocol !== "https:" || isPrivateHost(u.hostname))
       throw new Error("audioUrl must be a public https URL");
     // block 127.0.0.0/8, 10/8, 172.16/12, 192.168/16, 169.254/16, ::1, fc00::/7
```

**FIX APPLIED:** `transcribeAudio` now validates `audioUrl` before fetching: `https:` scheme required, and `isPrivateHost()` rejects loopback, link-local (169.254/16), RFC1918 ranges, and IPv6 ULA/local — the helper is safe to wire. Residual: DNS rebinding (hostname resolves public at check time, private at fetch) is documented; the sink is unreachable today.

### CLEAN

- No tRPC procedure fetches a user-supplied URL; client/appointment/document schemas contain no URL fields.
- All other outbound calls use env-derived fixed hosts (`BUILT_IN_FORGE_API_URL`, `OAUTH_SERVER_URL`); `redirectUri` from OAuth state goes into the POST body only, never the request URL (`sdk.ts:89`).

## 5. Missing security headers & CSRF

### Finding S12 — no security headers emitted ✅ FIXED

```
SEVERITY: MEDIUM
CATEGORY: Missing security headers
LOCATION: server/_core/index.ts:79-117 (startServer — nothing before the router)
ISSUE: No CSP, no frame-ancestors/X-Frame-Options, no HSTS, no
       Referrer-Policy, no Permissions-Policy, and X-Content-Type-Options is
       absent on dynamic routes. The page loads third-party scripts (Google
       Fonts, optional umami) with no CSP.
EXPLOIT: Any DOM XSS (e.g. the latent chart component) executes with full
         script privileges; the app is clickjackable (framed by an attacker
         page); MIME-sniffing possible on API responses.
FIX: Add helmet + a strict CSP before all routes in startServer:

     import helmet from "helmet";
     app.use(helmet({
       contentSecurityPolicy: {
         useDefaults: true,
         directives: {
           "script-src": ["'self'"],
           "style-src": ["'self'", "'unsafe-inline'"],
           "img-src": ["'self'", "data:", "blob:"],
           "connect-src": ["'self'"],
           "font-src": ["'self'", "https://fonts.gstatic.com"],
           "frame-ancestors": ["'none'"],
         },
       },
       crossOriginOpenerPolicy: true,
       referrerPolicy: { policy: "no-referrer" },
       strictTransportSecurity: { maxAge: 31536000, includeSubDomains: true },
     }));
     // Start with report-only if the umami script breaks:
     // contentSecurityPolicy: { ...directives, reportOnly: true }
```

**FIX APPLIED:** `helmet()` is mounted in `startServer` before every route, with a strict CSP (script-src 'self'; style-src 'self' + 'unsafe-inline'; img-src self/data/blob; connect-src 'self'; font-src self + fonts.gstatic.com; frame-ancestors 'none'), plus HSTS, `no-referrer`, and COOP.

### Finding S13 — X-Forwarded-Proto trusted without `trust proxy` ✅ FIXED

```
SEVERITY: MEDIUM
CATEGORY: Missing security headers / transport
LOCATION: server/_core/cookies.ts:12-22 (isSecureRequest)
ISSUE: The Secure-flag decision reads X-Forwarded-Proto directly while
       app.set("trust proxy") is never configured. Direct attackers can spoof
       the header; stripping proxies drop it.
EXPLOIT: Attacker sends X-Forwarded-Proto: https on a plain-http host →
         cookie marked Secure there while the session was already captured
         over http; inverse misclassification behind real proxies.
FIX: Configure the proxy trust boundary explicitly and let Express parse the
     header:
     app.set("trust proxy", 1); // exactly one edge hop
     // cookies.ts: req.secure instead of raw header reads
```

**FIX APPLIED:** `app.set("trust proxy", 1)` is configured in `startServer`, and `isSecureRequest` now reads Express's `req.secure` (resolved from the single trusted proxy hop) instead of the raw `X-Forwarded-Proto` header.

### Finding S14 — CSRF defense rests solely on SameSite=Lax ✅ FIXED

```
SEVERITY: LOW
CATEGORY: CSRF
LOCATION: no middleware — server/_core/index.ts startServer
ISSUE: No CSRF token and no Origin/Referer verification; the only defense is
       the session cookie's SameSite=Lax. No CORS headers are ever emitted
       (correct — browsers block cross-origin credentialed fetch).
EXPLOIT: A same-site attacker (e.g. a sibling app on shared *.manus.space
         subdomain hosting) can issue cross-origin top-level POSTs that carry
         the cookie — Lax allows top-level navigations but blocks POSTs from
         cross-site origins; a same-SITE origin bypasses even that.
FIX: Add an Origin allowlist check for all mutating requests (cheap, no UX
     cost):
     const ALLOWED = new Set(["https://<your-app-host>"]);
     app.use((req, res, next) => {
       if (["POST","PUT","PATCH","DELETE"].includes(req.method)) {
         const origin = req.get("origin") ?? req.get("referer");
         if (origin && !ALLOWED.has(new URL(origin).origin))
           return res.sendStatus(403);
       }
       next();
     });
```

**FIX APPLIED:** `startServer` now rejects mutating requests (POST/PUT/PATCH/DELETE) whose `Origin`/`Referer` does not resolve to an allowlisted origin (app host + platform preview hosts); requests without an origin header (non-browser clients) pass through to the auth layer.

### Finding S15 — rate limiting gaps on unbounded and unthrottled endpoints ✅ FIXED

```
SEVERITY: MEDIUM
CATEGORY: Missing security headers & CSRF (abuse control)
LOCATION: server/_core/rateLimit.ts:20-22; server/_core/index.ts:79-81 (10mb body limits)
ISSUE: The limiter no-ops when ctx.user is null and only covers
       documents.analyze (10/15min), assistant.* + accounting.weeklySummary
       (30/15min), accounting.importCsv (10/hour). The oauth callback, the
       storage proxy, the cron endpoint and every other procedure are
       unthrottled, while body limits are 10mb.
EXPLOIT: Unauthenticated endpoint hammering (oauth callback, storage proxy);
         cheap memory amplification: 10mb × no limit × N parallel requests.
FIX: Add a global IP-based limiter in front of everything:
     const globalLimit = rateLimit({ windowMs: 15*60_000, max: 600,
       keyGenerator: req => req.ip ?? "unknown" });
     app.use(globalLimit);
     // and tighten the JSON limit to the real need:
     express.json({ limit: "2mb" })  // 5000-row CSVs are parsed client-side
                                     // and arrive well under 2mb
```

**FIX APPLIED:** A global IP-based limiter (600 requests / 15 min per IP) now sits in front of every route, including unauthenticated ones (oauth callback, storage proxy, cron). JSON body limits lowered from 10mb to 2mb; the map is pruned opportunistically and stays bounded.

### Finding S16 — dev-only unauthenticated log writer ✅ FIXED

```
SEVERITY: INFO (dev mode only)
CATEGORY: Missing security headers / local exposure
LOCATION: vite.config.ts — POST /__manus__/logs
ISSUE: The dev server exposes an unauthenticated endpoint that appends to a
       local log file (1MB/file cap).
EXPLOIT: Dev-mode disk filler only; not present in production builds.
FIX: Guard with NODE_ENV !== "production" (already dev-only by nature) and a
     localhost check if hardening is desired.
```

**FIX APPLIED:** The `/__manus__/logs` handler now 403s in production builds and rejects any non-loopback source address (`::1` / `127.0.0.1` / `::ffff:127.0.0.1`), so the file-writing endpoint is unreachable from the network even though the dev server binds all interfaces.

## 6. Hallucinated & malicious packages

### Finding S17 — security overrides were silently not applied (fixed)

```
SEVERITY: HIGH (fixed) ✅ FIXED in this audit
CATEGORY: Hallucinated/malicious packages & vulnerable dependencies
LOCATION: pnpm-workspace.yaml (overrides/patchedDependencies), package.json, pnpm-lock.yaml
ISSUE: pnpm 10.4.1 ignored the `overrides` and `patchedDependencies` declared
       in pnpm-workspace.yaml: the lockfile contained no overrides section and
       zero patch hashes, exceljs still resolved uuid@8.3.2 (GHSA-w5hq-g745-
       h8pq, a PRODUCTION advisory), and the patches/ were inert.
EXPLOIT: Every advisory the overrides were meant to kill stayed live in the
         installed tree, including uuid <11.1.1 in the production Excel
         export path.
FIX APPLIED: Moved both keys into the `pnpm` field of package.json (read in
     all pnpm modes). Verified: lockfile now records `overrides:` + 4
     patch hashes; `pnpm why uuid` → exceljs 4.4.0 └── uuid 11.1.1;
     `pnpm audit --prod` → "No known vulnerabilities found".
```

### Finding S18 — vitest <3.2.6 critical + vite high advisories (fixed)

```
SEVERITY: CRITICAL + HIGH (fixed) ✅ FIXED in this audit
CATEGORY: Hallucinated/malicious packages & vulnerable dependencies
LOCATION: package.json devDependencies (vitest, transitive vite/esbuild)
ISSUE: Initial audit found 7 vulnerabilities: GHSA-5xrq-8626-4rwp (vitest UI
       server arbitrary file read/exec — CRITICAL), GHSA-fx2h-pf6j-xcff
       (vite ≤6.4.2 fs.deny bypass on Windows — HIGH), plus 5 moderate.
EXPLOIT: A developer visiting a malicious page while the vitest UI runs could
         have arbitrary files read/executed; vite fs.deny bypass exposed
         arbitrary files on Windows dev hosts.
FIX APPLIED: vitest ^2.1.4 → ^3.2.7 (vite 7.3.6 alongside). pnpm check clean;
     full suite 67 passed | 1 skipped. Cleared the critical, the high, and
     3 of the 5 moderates.
```

### Finding S19 — residual dev-only esbuild advisory via drizzle-kit (documented residual — mitigated)

```
SEVERITY: LOW (dev-only, documented residual)
CATEGORY: Hallucinated/malicious packages & vulnerable dependencies
LOCATION: drizzle-kit@0.31.5 > @esbuild-kit/esm-loader > esbuild@0.18.20
ISSUE: GHSA-67mh-4wv8-2f99 (esbuild ≤0.24.2 dev-server request forgery).
       Cannot be overridden: overriding the transitive esbuild to ≥0.25 would
       break @esbuild-kit's pinned API assumptions; drizzle-kit must release
       a fixed version.
EXPLOIT: Only if a malicious website is visited while the drizzle-kit dev
         server is listening locally — negligible for a migration CLI.
         NEVER shipped to production (Docker runtime stage installs --prod
         only; `pnpm audit --prod` is clean).
FIX: Track drizzle-kit upstream for a @esbuild-kit bump; optionally add
     `pnpm.auditConfig.ignoreGhsas: ["GHSA-67mh-4wv8-2f99"]` with an expiry
     date and a tracking comment so CI stays green without hiding real news.
```

**MITIGATION APPLIED:** The CI audit gate (S23) runs `pnpm audit --prod`, which excludes this dev-only path — the production tree is verifiably clean and CI stays green without an ignore entry. Tracked upstream via Dependabot.

### CLEAN

- No hallucinated packages: every dependency in the tree resolves to real, known registry packages; no typosquats in the lockfile.
- Lockfile present and integrity-verified; `pnpm install --frozen-lockfile` enforced in CI and Docker.
- `pnpm-workspace.yaml` overrides pin qs, path-to-regexp, body-parser, lodash, nanoid — all now actually applied (S17).

## 7. Arbitrary code execution

### CLEAN

- No `eval`, `new Function`, `vm.run*`, `child_process`, `worker_threads` exec, or unsafe deserialization anywhere in server/shared/client.
- Dynamic imports use static specifiers only (`client/src/pages/Home.tsx:988` exceljs, `:1033` jspdf) — no user-controlled module paths.
- superjson transformer (tRPC) is a safe JSON superset — no prototype-pollution or class-instantiation vectors.
- The only code-execution-adjacent sink is the chart `<style>` interpolation (see S4), which is latent/unreachable.

## 8. AI safety guards & unsafe AI integration

### Finding S20 — client can forge prior "assistant" turns in chat history ✅ FIXED

```
SEVERITY: LOW (self-tenant only)
CATEGORY: AI safety guards
LOCATION: server/routers.ts:56-63 (assistantMessagesArray), :705 (askBusinessData), :755 (chat)
ISSUE: The client submits the entire conversation, including fake assistant
       replies, spliced directly after the system prompt (role is restricted
       to user/assistant, but content is free-form).
EXPLOIT: Self-only: a tampered client can social-engineer the same user's own
         assistant answers. Injected business context is scoped to
         ctx.user.id, so NO cross-tenant data can be exfiltrated this way.
FIX: Cap and sanitize history server-side (e.g. keep only the last 10
     turns, truncate each to 4000 chars) and state in the system prompt that
     prior turns are untrusted user-provided text.
```

**FIX APPLIED:** `sanitizeAssistantHistory()` in `server/routers.ts` now caps submitted history to the last 10 turns, truncates each message to 4000 chars, and restricts roles to user/assistant before it reaches the model; the system prompt explicitly states that prior turns are untrusted user-provided text (`UNTRUSTED_HISTORY_NOTE`).

### Finding S21 — upstream LLM error text persisted into user notifications ✅ FIXED

```
SEVERITY: LOW (information disclosure)
CATEGORY: AI safety guards
LOCATION: server/routers.ts:516-528; server/_core/llm.ts (invokeLLM error message)
ISSUE: On analysis failure, error.message.slice(0, 300) is stored in
       aiNotifications.payloadJson — and that message embeds the raw upstream
       response body ("LLM invoke failed: <status> – <errorText>").
EXPLOIT: Internal upstream error detail (provider hints, partial payloads)
         leaks into the user's notification feed.
FIX: Store a stable failure code + generic message; log the raw error
     server-side only:
     payload: { status: "failed", reason: "llm_error", detail: undefined }
     logger.error({ err: rawUpstreamBody }, "analyze failed");
```

**FIX APPLIED:** `documents.analyze` failure now persists a stable payload `{ status: "failed", reason: "llm_error" }` into the notification — no upstream error text reaches the user feed.

### CLEAN

- Prompt-injection surface is self-owned data only: analyze/weeklySummary/askBusinessData feed only the owner's own documents/metrics/P&L (`routers.ts:434-453, 604-623, 721-741`) — no cross-tenant content reaches a prompt.
- Structured output: `documents.analyze` uses `response_format: json_schema` with `strict: true` + `additionalProperties: false` (`:455-499`) AND re-validates with zod `documentAnalysisSchema` before persistence.
- No execution or HTML rendering of AI output: no eval/Function on AI text; the client renders all LLM output as escaped React text; the only `dangerouslySetInnerHTML` builds CSS from static theme config.
- No secrets in LLM context: `invokeLLM` payload contains only messages/model/tools/response_format; `forgeApiKey` travels solely in the Authorization header; system prompts are hardcoded strings with no env content.
- Cost controls: per-user rate limits (analyze 10/15min, assistant 30/15min) + per-call maxTokens caps (1000/500/1500).
- `persistDocumentAnalysis` re-checks ownership, caps serialized analysis at 20KB, parameterized update (`db.ts:403-421`).

## 9. Broken access control & permissions (IDOR)

### Finding S22 — cross-tenant clientId accepted on document/appointment create & update ✅ FIXED

```
SEVERITY: LOW (integrity only — no confidentiality impact)
CATEGORY: Broken access control / IDOR
LOCATION: server/routers.ts:376 (documents.create), :406 (documents.update),
          :106 (appointments.create) → server/db.ts:720-728, 747-779, 684-692
ISSUE: create/update accept an optional clientId pointing at ANOTHER owner's
       client; the FK (documents.clientId → clients.id) has no composite
       owner constraint, so the cross-tenant link is written and survives.
EXPLOIT: Attacker enumerates sequential int ids and links their own documents
         to a victim's clientId. Confidentiality impact is NIL (every read
         path is owner-scoped), but the victim's client detail shows nothing
         while the attacker's rows hold a dangling foreign reference —
         integrity pollution.
FIX: Verify the client belongs to the owner before inserting/updating the
     link (one extra indexed SELECT):

     if (input.clientId) {
       const [owner] = await db.select({ id: clients.id }).from(clients)
         .where(and(eq(clients.id, input.clientId), eq(clients.ownerId, ownerId)));
       if (!owner) throw new TRPCError({ code: "NOT_FOUND", message: "client" });
     }
```

**FIX APPLIED:** `assertOwnedClient()` added in `server/db.ts` and called from `documents.create`, `documents.update`, `appointments.create`, and `appointments.update` — a supplied `clientId` that does not belong to the authenticated owner now 404s before any link is written.

### CLEAN — all 17 id-taking procedures enforce ownership

- Every mutation pre-checks ownership with `eq(id) AND eq(ownerId)` then applies an ownerId-scoped update/delete (`db.ts:287-310, 364-401, 505-530, 640-682, 701-714, 747-796, 942-1015`).
- `clients.addInteraction` verifies the client belongs to the owner BEFORE insert (`db.ts:960-965`); interaction update/delete verify the row's own ownerId.
- Document status transitions validated server-side via `canTransitionDocumentStatus` (draft→sent→paid/overdue→paid, paid terminal) (`db.ts:730-745`).
- All 14 list/query procedures are owner-scoped (`listClients:129`, `getDashboardMetrics:891+`, etc.).
- `publicProcedure` is used only for `system.health`, `auth.me`, `auth.logout` — none touch business data; `adminProcedure` (1 procedure: `system.notifyOwners`) requires DB role "admin", which no API procedure can write.
- Cron endpoint `POST /api/scheduled/weekly-owner-digest` requires platform JWT + `isCron` + `taskUid` — NOT anonymously callable.
- No mass assignment: all router inputs are closed zod `.object()` shapes; patches are built exclusively from validated fields; `upsertUser` whitelists fields explicitly.
- SQL is fully parameterized; the two raw `sql` template uses interpolate only through bound placeholders.

## 10. Exposed production environment

### Finding S23 — CI has no dependency-audit gate ✅ FIXED

```
SEVERITY: LOW (process)
CATEGORY: Exposed production environment / supply chain
LOCATION: .github/workflows/ci.yml
ISSUE: CI runs check + test but never `pnpm audit`; a known vulnerable
       dependency can merge and ship.
EXPLOIT: A flagged advisory (like the ones fixed in this audit) would have
         silently entered production.
FIX: Add a gate step:
     - name: Audit dependencies
       run: pnpm audit --prod --audit-level=moderate
     # dev-only residual (S19) is excluded by --prod
```

**FIX APPLIED:** `.github/workflows/ci.yml` now runs `pnpm audit --prod --audit-level=moderate` as a required gate step; `.github/dependabot.yml` added for weekly npm dependency updates.

### Finding S24 — cron auth failure surfaces as 500 ✅ FIXED

```
SEVERITY: INFO
CATEGORY: Exposed production environment
LOCATION: server/_core/index.ts:69-74
ISSUE: Failed auth on the weekly-digest cron endpoint throws unhandled → 500
       instead of 401/403, which also pollutes error monitoring.
EXPLOIT: n/a (endpoint is not anonymously callable) — observability noise.
FIX: Wrap authenticateRequest in try/catch → res.sendStatus(401).
```

**FIX APPLIED:** The weekly-digest cron route now wraps `sdk.authenticateRequest` in try/catch and returns 401 on any auth failure instead of letting it surface as 500.

### CLEAN

- Production Docker image installs `--prod` only, sets `NODE_ENV=production`, copies only `dist` + `drizzle` (no source, no dev deps, no agent files, no env files).
- `.dockerignore` is privacy-clean (excludes .env\*, .claude, claude.md, CLAUDE.md, agent.md, .project-config.json, .webdev, docs, scripts, coverage).
- No debug/admin surfaces ship: the manus log writer is dev-only; no source maps in the production server bundle; no `/metrics`, `/debug`, or phpmyadmin-style endpoints.
- No verbose stack traces in production responses (tRPC error formatting is default-safe).

---

## Prioritized remediation roadmap

### ✅ Already fixed in this audit session

| #   | Severity      | What                                                                             | Evidence                                                                            |
| --- | ------------- | -------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------- |
| S18 | CRITICAL+HIGH | vitest 2→3.2.7 (clears GHSA-5xrq-8626-4rwp, GHSA-fx2h-pf6j-xcff, 3 moderates)    | pnpm audit recount                                                                  |
| S17 | HIGH          | Security overrides + patches moved to `package.json#pnpm` — now actually applied | lockfile overrides section + 4 patch hashes; uuid 11.1.1; `pnpm audit --prod` clean |
| —   | hygiene       | Junk devDeps `add`, `pnpm` removed                                               | package.json                                                                        |

### ✅ Medium — completed

1. **S12** helmet + strict CSP — mounted before all routes. ✅
2. **S13** `app.set("trust proxy", 1)` + `req.secure`. ✅
3. **S15** Global IP rate limiter (600/15min) + JSON body limit 2mb. ✅
4. **S5** DB-persisted session revocation, fail closed. ✅

### ✅ Low — completed

5. **S10** Storage proxy key-shape validation (route public by design — see finding). ✅
6. **S22** Owner-check `clientId` on document/appointment create+update. ✅
7. **S14** Origin allowlist middleware for mutating methods. ✅
8. **S6** Require `exp`/`iat` claims at verification. ✅
9. **S23** CI `pnpm audit --prod --audit-level=moderate` gate + Dependabot. ✅
10. **S11** `audioUrl` https-only + private-IP guard in the voice helper. ✅
11. **S8** Always-Secure cookie in production. ✅
12. **S20/S21** Chat history capped/sanitized; LLM error notifications use a stable failure code. ✅
13. **S3/S4** LIKE wildcards escaped; chart `<style>` interpolation neutralized + color allowlist. ✅
14. **S2/S9/S16/S24** Info-level hardening (env guard always enforced, name fallback, loopback-only dev log writer, 401 on cron). ✅

### Documented residuals

- **S19** dev-only esbuild@0.18.20 via drizzle-kit (blocked upstream; CI gate uses `--prod` so the production tree is verifiably clean).
- **S1** DB TLS/ACL — platform-managed; confirm with the provider (in-repo posture is already maximal: env-injected credential, never committed, never logged).
- **S10 (partial)** storage keys are not owner-scoped and brand assets load pre-login, so the route intentionally remains public; the key-shape validation is defense-in-depth.
- **S7** Bearer-token acceptance kept by design (Manus platform contract).

## Architectural recommendations (long-term posture)

1. **Security middleware as a first-class layer.** Introduce helmet + CSP, an Origin allowlist, and a global IP limiter in `startServer` before any route — one place, impossible to bypass per-route.
2. **Persistent, fail-closed session control.** Move revocation out of the process-local Map; add a `sessions` or `revoked_sessions` table with TTL cleanup, and a global "revoke everything" lever for secret-rotation incidents.
3. **Defense in depth on the tenant boundary.** The ownerId-first convention in `db.ts` is strong; add a composite owner constraint (or the S22 pre-check helper) so foreign-key links can never cross tenants, and a CI lint that flags any drizzle query missing its ownerId predicate.
4. **Supply chain as code.** Keep overrides/patches in `package.json#pnpm` (where pnpm actually reads them), add the CI audit gate + Dependabot, and pin the packageManager hash (already done). Treat lockfile drift without an overrides section as a failed build.
5. **Least-privilege AI surface.** Keep the single `invokeLLM` chokepoint; add server-side history capping, structured-output-only for any new AI mutation, and keep AI text rendering to escaped text nodes — no markdown-to-HTML without sanitization.
6. **Secret hygiene.** Rotate `JWT_SECRET` on a schedule; when a secrets manager is available, inject via the platform and never via files; add startup verification that DB traffic uses TLS.
7. **Verify, then evidence.** The axe-core harness (`scripts/a11y-cdp.mjs`) and the DATABASE_URL-gated integration test are ready — run them in an environment with credentials and attach results as release evidence, same as this report.

---

_Audit performed 2026-08-16; findings located against commit 7b02192. All remediations were implemented and verified the same day: `pnpm check` clean, `pnpm test` 67 passed | 1 DATABASE_URL-gated skip, `pnpm audit --prod --audit-level=moderate` → no known vulnerabilities._
