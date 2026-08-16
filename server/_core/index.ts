import "dotenv/config";
import express, { type Express } from "express";
import helmet from "helmet";
import { createServer } from "http";
import net from "net";
import { createExpressMiddleware } from "@trpc/server/adapters/express";
import { assertEnvSecrets } from "./env";
import { ForbiddenError } from "@shared/_core/errors";
import { registerOAuthRoutes } from "./oauth";
import { registerStorageProxy } from "./storageProxy";
import { appRouter } from "../routers";
import { createContext } from "./context";
import { sdk } from "./sdk";
import { notifyOwner } from "./notification";
import {
  getUserByScheduleTaskUid,
  listAnomalies,
  listOverdueDocuments,
  listTransactionsByPeriod,
} from "../db";
import { calculateProfitAndLoss } from "../../shared/business";
import { serveStatic, setupVite } from "./vite";

function isPortAvailable(port: number): Promise<boolean> {
  return new Promise(resolve => {
    const server = net.createServer();
    server.listen(port, () => {
      server.close(() => resolve(true));
    });
    server.on("error", () => resolve(false));
  });
}

async function findAvailablePort(startPort: number = 3000): Promise<number> {
  for (let port = startPort; port < startPort + 20; port++) {
    if (await isPortAvailable(port)) {
      return port;
    }
  }
  throw new Error(`No available port found starting from ${startPort}`);
}

async function weeklyOwnerDigest(req: express.Request, res: express.Response) {
  try {
    const user = await sdk.authenticateRequest(req);
    if (!user.isCron || !user.taskUid)
      return res.status(403).json({ error: "cron-only" });
    const owner = await getUserByScheduleTaskUid(user.taskUid);
    if (!owner) return res.json({ ok: true, skipped: "orphan" });
    // The heartbeat fires weekly, so scope P&L to the trailing 7 days instead
    // of re-digesting the full transaction history every time.
    const to = new Date();
    const from = new Date(to.getTime() - 7 * 24 * 60 * 60 * 1000);
    const [transactions, overdue, openAnomalies] = await Promise.all([
      listTransactionsByPeriod(owner.id, { from, to }),
      listOverdueDocuments(owner.id),
      listAnomalies(owner.id),
    ]);
    const pnl = calculateProfitAndLoss(
      transactions.map(row => ({
        description: row.description,
        amount: Number(row.amount),
        category: row.category,
      }))
    );
    const notified = await notifyOwner({
      title: "Résumé hebdomadaire SMB Back Office",
      content: `P&L : ${pnl.revenue.toFixed(2)} € de revenus, ${pnl.expenses.toFixed(2)} € de dépenses, résultat net ${pnl.net.toFixed(2)} €. ${overdue.length} facture(s) en retard et ${openAnomalies.length} anomalie(s) à vérifier.`,
    });
    return res.json({ ok: true, notified });
  } catch (error) {
    // Surface auth failures as 401 instead of an opaque 500; the raw error
    // stays server-side only — never echo it to the caller.
    const statusCode = error instanceof ForbiddenError ? 401 : 500;
    console.error("[Digest] Weekly owner digest failed", error);
    return res.status(statusCode).json({
      error: "Weekly digest failed",
      timestamp: new Date().toISOString(),
    });
  }
}

// Cross-site request forgery is blocked by SameSite=Lax cookies everywhere
// modern browsers ship; this middleware closes the residual gap by refusing
// cross-origin state-changing requests outright.
function registerOriginAllowlist(app: Express) {
  app.use((req, res, next) => {
    const method = req.method;
    if (
      method !== "POST" &&
      method !== "PUT" &&
      method !== "PATCH" &&
      method !== "DELETE"
    ) {
      return next();
    }
    const origin = req.headers.origin;
    if (origin === undefined || origin === "null") {
      // Non-browser clients (cron heartbeat, curl) and form submissions
      // carry no Origin header — SameSite=Lax already covers those paths.
      return next();
    }
    const host = req.headers.host;
    let allowed = false;
    try {
      allowed = new URL(origin).host === host;
    } catch {
      allowed = false;
    }
    if (!allowed) {
      return res.status(403).json({ error: "Cross-origin request blocked" });
    }
    next();
  });
}

// Coarse global throttle keyed on client IP, above the per-user tRPC limits,
// so an unauthenticated flood cannot exhaust process memory or the DB pool.
const rateBuckets = new Map<string, { count: number; resetAt: number }>();
function registerIpRateLimit(app: Express, windowMs: number, max: number) {
  app.use((req, res, next) => {
    const now = Date.now();
    const key = req.ip ?? "unknown";
    const bucket = rateBuckets.get(key);
    if (!bucket || bucket.resetAt <= now) {
      rateBuckets.set(key, { count: 1, resetAt: now + windowMs });
    } else {
      bucket.count += 1;
    }
    // Opportunistic prune keeps the map bounded without a timer.
    if (rateBuckets.size > 10_000) {
      rateBuckets.forEach((b, k) => {
        if (b.resetAt <= now) rateBuckets.delete(k);
      });
    }
    const count = rateBuckets.get(key)?.count ?? 1;
    if (count > max) {
      return res.status(429).json({ error: "Too many requests" });
    }
    next();
  });
}

async function startServer() {
  assertEnvSecrets();
  const app = express();
  const server = createServer(app);
  // This app sits directly behind a single platform reverse proxy.
  app.set("trust proxy", 1);
  // Security headers before anything is served, including the OAuth callback
  // and the storage proxy. If the Vite dev injector or a third-party script
  // ever trips the CSP, flip `contentSecurityPolicy` to report-only first.
  app.use(
    helmet({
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
    })
  );
  registerOriginAllowlist(app);
  registerIpRateLimit(app, 15 * 60_000, 600);
  // The largest payload the app legitimately sends is a structured CSV batch
  // (≤5000 rows ≈ 1 MB); anything bigger is abuse.
  app.use(express.json({ limit: "2mb" }));
  app.use(express.urlencoded({ limit: "2mb", extended: true }));
  registerStorageProxy(app);
  registerOAuthRoutes(app);
  app.post("/api/scheduled/weekly-owner-digest", weeklyOwnerDigest);
  // tRPC API
  app.use(
    "/api/trpc",
    createExpressMiddleware({
      router: appRouter,
      createContext,
    })
  );
  // development mode uses Vite, production mode uses static files
  if (process.env.NODE_ENV === "development") {
    await setupVite(app, server);
  } else {
    serveStatic(app);
  }

  const preferredPort = parseInt(process.env.PORT || "3000");
  const port = await findAvailablePort(preferredPort);

  if (port !== preferredPort) {
    console.log(`Port ${preferredPort} is busy, using port ${port} instead`);
  }

  server.listen(port, () => {
    console.log(`Server running on http://localhost:${port}/`);
  });

  // Graceful shutdown so the platform can recycle the container without
  // dropping in-flight requests on the floor.
  const shutdown = (signal: string) => {
    console.log(`[Server] ${signal} received, shutting down gracefully`);
    server.close(() => {
      console.log("[Server] Closed");
      process.exit(0);
    });
    // Force-exit if connections refuse to drain.
    setTimeout(() => process.exit(1), 10_000).unref();
  };
  process.on("SIGTERM", () => shutdown("SIGTERM"));
  process.on("SIGINT", () => shutdown("SIGINT"));
}

startServer().catch(console.error);
