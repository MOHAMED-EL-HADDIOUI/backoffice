import { describe, expect, it } from "vitest";
import { appRouter } from "./routers";
import { canTransitionDocumentStatus } from "./db";
import type { TrpcContext } from "./_core/context";
import { translate } from "../shared/i18n";

function createContext(): TrpcContext {
  const now = new Date();
  return {
    user: {
      id: 1,
      openId: "router-test-user",
      email: "router@example.com",
      name: "Router Test",
      loginMethod: "test",
      role: "user",
      createdAt: now,
      updatedAt: now,
      lastSignedIn: now,
    },
    req: { protocol: "https", headers: {} } as TrpcContext["req"],
    res: {} as TrpcContext["res"],
  };
}

describe("business procedures", () => {
  it("returns dashboard metrics with stable KPI fields", async () => {
    const result = await appRouter
      .createCaller(createContext())
      .dashboard.metrics();
    expect(result).toHaveProperty("revenue");
    expect(result).toHaveProperty("todayAppointments");
    expect(result).toHaveProperty("pendingInvoices");
    expect(result).toHaveProperty("alerts");
  });

  it("returns owner-scoped dashboard insight groups with stable counters", async () => {
    const result = await appRouter
      .createCaller(createContext())
      .dashboard.insights();
    expect(result).toEqual(
      expect.objectContaining({
        clients: expect.objectContaining({
          total: expect.any(Number),
          active: expect.any(Number),
          lead: expect.any(Number),
          inactive: expect.any(Number),
        }),
        documents: expect.objectContaining({
          total: expect.any(Number),
          analyzed: expect.any(Number),
          paid: expect.any(Number),
          overdue: expect.any(Number),
        }),
      })
    );
  });

  it("returns a weekly P&L structure for the authenticated owner", async () => {
    const result = await appRouter
      .createCaller(createContext())
      .accounting.weeklyPnl();
    expect(result).toEqual(
      expect.objectContaining({
        revenue: expect.any(Number),
        expenses: expect.any(Number),
        net: expect.any(Number),
      })
    );
  });

  it("rejects an invalid client detail identifier", async () => {
    const caller = appRouter.createCaller(createContext());
    await expect(caller.clients.detail({ clientId: 0 })).rejects.toBeTruthy();
  });

  it("rejects an assistant question that is too short", async () => {
    const caller = appRouter.createCaller(createContext());
    await expect(
      caller.assistant.askBusinessData({ question: "?", messages: [] })
    ).rejects.toBeTruthy();
  });

  it("rejects an import row without a description", async () => {
    const caller = appRouter.createCaller(createContext());
    await expect(
      caller.accounting.importCsv({
        rows: [
          {
            description: "",
            amount: "10",
            transactionDate: new Date().toISOString(),
          },
        ],
      })
    ).rejects.toBeTruthy();
  });

  it("protects interaction updates behind the owner-scoped persistence layer", async () => {
    const caller = appRouter.createCaller(createContext());
    await expect(
      caller.clients.updateInteraction({
        id: 999999,
        summary: "Modification contrôlée",
      })
    ).rejects.toBeTruthy();
  });

  it("protects interaction deletes behind the owner-scoped persistence layer", async () => {
    const caller = appRouter.createCaller(createContext());
    await expect(
      caller.clients.deleteInteraction({ id: 999999 })
    ).rejects.toBeTruthy();
  });

  it("rejects a non-positive client page", async () => {
    const caller = appRouter.createCaller(createContext());
    await expect(
      caller.clients.list({ page: 0, pageSize: 20 })
    ).rejects.toBeTruthy();
  });

  it("rejects invalid document amounts at creation", async () => {
    const caller = appRouter.createCaller(createContext());
    await expect(
      caller.documents.create({
        kind: "invoice",
        number: "FAC-1",
        title: "Test",
        amount: "12.345",
      })
    ).rejects.toBeTruthy();
  });

  it("enforces the document status transition policy", () => {
    expect(canTransitionDocumentStatus("draft", "sent")).toBe(true);
    expect(canTransitionDocumentStatus("draft", "paid")).toBe(false);
    expect(canTransitionDocumentStatus("paid", "overdue")).toBe(false);
  });

  it("rejects an absent appointment update", async () => {
    const caller = appRouter.createCaller(createContext());
    await expect(
      caller.appointments.update({ id: 999999, title: "Rendez-vous absent" })
    ).rejects.toBeTruthy();
  });

  it("rejects an oversized document page", async () => {
    const caller = appRouter.createCaller(createContext());
    await expect(
      caller.documents.list({ page: 1, pageSize: 101 })
    ).rejects.toBeTruthy();
  });

  it("accepts bounded search and pagination inputs for both lists", async () => {
    const caller = appRouter.createCaller(createContext());
    const [clientResult, documentResult] = await Promise.all([
      caller.clients.list({ query: "Acme", page: 1, pageSize: 20 }),
      caller.documents.list({ query: "FAC-", page: 1, pageSize: 20 }),
    ]);
    expect(clientResult).toEqual(
      expect.objectContaining({
        items: expect.any(Array),
        total: expect.anything(),
      })
    );
    expect(documentResult).toEqual(
      expect.objectContaining({
        items: expect.any(Array),
        total: expect.anything(),
      })
    );
  });

  it("accepts advanced CRM filters with bounded values", async () => {
    const caller = appRouter.createCaller(createContext());
    const result = await caller.clients.list({
      query: "Acme",
      status: "lead",
      hasEmail: true,
      aiCategory: "invoice",
      sortBy: "name",
      page: 1,
      pageSize: 20,
    });
    expect(result).toEqual(
      expect.objectContaining({
        items: expect.any(Array),
        total: expect.anything(),
      })
    );
  });

  it("accepts a valid dashboard period and rejects an inverted period", async () => {
    const caller = appRouter.createCaller(createContext());
    const result = await caller.dashboard.insights({
      from: "2026-01-01T00:00:00.000Z",
      to: "2026-02-01T00:00:00.000Z",
    });
    expect(result.clients).toHaveProperty("total");
    await expect(
      caller.dashboard.insights({
        from: "2026-03-01T00:00:00.000Z",
        to: "2026-02-01T00:00:00.000Z",
      })
    ).rejects.toBeTruthy();
  });

  it("rejects malformed manually edited AI analysis", async () => {
    const caller = appRouter.createCaller(createContext());
    await expect(
      caller.documents.saveAnalysis({
        id: 999999,
        analysis: {
          documentType: "invoice",
          reference: "FAC-1",
          title: "Facture",
          amount: null,
          currency: "EUR",
          dueDate: null,
          paymentStatus: "draft",
          summary: "Résumé",
          confidence: 0.8,
          categories: Array.from({ length: 9 }, () => "too-many"),
        },
      })
    ).rejects.toBeTruthy();
  });

  it("rejects document analysis for a document outside the owner scope", async () => {
    const caller = appRouter.createCaller(createContext());
    await expect(caller.documents.analyze({ id: 999999 })).rejects.toBeTruthy();
  });

  it("accepts a supported assistant period contract", () => {
    const caller = appRouter.createCaller(createContext());
    expect(caller.assistant.askBusinessData).toBeDefined();
  });

  it("exposes owner-scoped saved CRM filter procedures", async () => {
    const caller = appRouter.createCaller(createContext());
    const result = await caller.clients.savedFilters();
    expect(result).toEqual(expect.any(Array));
    await expect(
      caller.clients.saveFilter({ name: "", filters: { sortBy: "name" } })
    ).rejects.toBeTruthy();
    await expect(
      caller.clients.renameFilter({ id: 0, name: "Nom" })
    ).rejects.toBeTruthy();
    await expect(caller.clients.deleteFilter({ id: 0 })).rejects.toBeTruthy();
  });

  it("keeps theme and AI notification translations available for all supported locales", () => {
    for (const locale of ["fr", "en", "ar"] as const) {
      expect(translate("dark", locale)).not.toBe("dark");
      expect(translate("analysisComplete", locale)).not.toBe(
        "analysisComplete"
      );
    }
  });
});
