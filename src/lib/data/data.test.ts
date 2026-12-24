import { describe, expect, it } from "vitest";
import { generateDemoSnapshot } from "@/lib/data/seed";
import {
  migrateLegacyBudgets,
  migrateLegacyGoals,
  migrateLegacyTransactions,
  readLegacyLocalStorage,
} from "@/lib/data/migration";
import { clearDemoDb, loadDemoSnapshot, resetDemoData } from "@/lib/data/demo-store";

describe("demo data", () => {
  it("seeds a multi-month ledger with budgets and goals", () => {
    const snapshot = generateDemoSnapshot(new Date("2026-06-20T12:00:00.000Z"));
    expect(snapshot.transactions.length).toBeGreaterThan(80);
    expect(snapshot.budgets.length).toBeGreaterThan(3);
    expect(snapshot.goals.length).toBe(3);
    expect(snapshot.transactions.every((item) => Number.isInteger(item.amountCents))).toBe(true);
  });

  it("migrates legacy localStorage payloads from dollars to cents", () => {
    const transactions = migrateLegacyTransactions([
      { name: "Coffee", amount: -4.5, category: "Food & Dining", date: "2026-06-01" },
    ]);
    expect(transactions[0]?.amountCents).toBe(450);
    expect(
      migrateLegacyGoals([{ name: "Trip", targetAmount: 1000, currentAmount: 200 }])[0]
        ?.targetCents,
    ).toBe(100000);
    expect(migrateLegacyBudgets([{ category: "Groceries", allocated: 300 }])[0]?.amountCents).toBe(
      30000,
    );
    const storage = {
      getItem: (key: string) =>
        key === "finance-ai-transactions"
          ? JSON.stringify([{ name: "Tea", amount: -3, date: "2026-06-02" }])
          : null,
    };
    expect(readLegacyLocalStorage(storage).transactions).toHaveLength(1);
  });

  it("loads and resets the IndexedDB demo store", async () => {
    await clearDemoDb();
    const first = await loadDemoSnapshot();
    expect(first.transactions.length).toBeGreaterThan(50);
    const reset = await resetDemoData();
    expect(reset.goals).toHaveLength(3);
  });
});
