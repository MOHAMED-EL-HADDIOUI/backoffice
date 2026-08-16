import "dotenv/config";
import express from "express";
import { createServer } from "http";
import net from "net";
import { createExpressMiddleware } from "@trpc/server/adapters/express";
import { registerOAuthRoutes } from "./oauth";
import { registerStorageProxy } from "./storageProxy";
import { appRouter } from "../routers";
import { createContext } from "./context";
import { sdk } from "./sdk";
import { notifyOwner } from "./notification";
import { getUserByScheduleTaskUid, listAnomalies, listOverdueDocuments, listTransactions } from "../db";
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
    if (!user.isCron || !user.taskUid) return res.status(403).json({ error: "cron-only" });
    const owner = await getUserByScheduleTaskUid(user.taskUid);
    if (!owner) return res.json({ ok: true, skipped: "orphan" });
    const [transactions, overdue, openAnomalies] = await Promise.all([listTransactions(owner.id), listOverdueDocuments(owner.id), listAnomalies(owner.id)]);
    const pnl = calculateProfitAndLoss(transactions.map((row) => ({ description: row.description, amount: Number(row.amount), category: row.category })));
    const notified = await notifyOwner({ title: "Résumé hebdomadaire SMB Back Office", content: `P&L : ${pnl.revenue.toFixed(2)} € de revenus, ${pnl.expenses.toFixed(2)} € de dépenses, résultat net ${pnl.net.toFixed(2)} €. ${overdue.length} facture(s) en retard et ${openAnomalies.length} anomalie(s) à vérifier.` });
    return res.json({ ok: true, notified, ownerId: owner.id });
  } catch (error) {
    return res.status(500).json({ error: String(error), timestamp: new Date().toISOString() });
  }
}

async function startServer() {
  const app = express();
  const server = createServer(app);
  // Configure body parser with larger size limit for file uploads
  app.use(express.json({ limit: "50mb" }));
  app.use(express.urlencoded({ limit: "50mb", extended: true }));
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
}

startServer().catch(console.error);
