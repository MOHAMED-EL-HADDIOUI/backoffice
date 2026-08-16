import { describe, expect, it } from "vitest";
import { calculateProfitAndLoss, detectTransactionAnomalies } from "./business";

describe("accounting business rules", () => {
  it("calculates revenue, expenses and net result", () => {
    expect(
      calculateProfitAndLoss([
        { description: "Vente", amount: 2400 },
        { description: "Outil", amount: -89 },
        { description: "Coworking", amount: -320 },
      ])
    ).toEqual({ revenue: 2400, expenses: 409, net: 1991 });
  });

  it("flags duplicates and unusually large transactions", () => {
    const anomalies = detectTransactionAnomalies([
      { description: "Virement client", amount: 4850 },
      { description: "Virement client", amount: 4850 },
      { description: "Investissement", amount: 6500 },
    ]);
    expect(anomalies).toHaveLength(2);
    expect(anomalies[0]?.kind).toBe("duplicate");
    expect(anomalies[1]?.kind).toBe("unusual_amount");
  });
});
