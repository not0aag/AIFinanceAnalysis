import { describe, expect, it } from "vitest";
import {
  budgetSpentCents,
  calculateFinancialMetrics,
  cashflowSeries,
  filterTransactions,
  goalProgress,
  groupByMerchant,
  monthlyTotals,
  projectedGoalDate,
} from "@/lib/finance-utils";
import type { Budget, Goal, Transaction } from "@/types/finance";

const now = new Date("2026-06-15T12:00:00.000Z");

function tx(
  partial: Partial<Transaction> & Pick<Transaction, "amountCents" | "type" | "date" | "category">,
): Transaction {
  return {
    id: partial.id ?? crypto.randomUUID(),
    userId: "u1",
    accountId: "a1",
    description: partial.description ?? "Item",
    merchant: partial.merchant,
    notes: undefined,
    tags: [],
    recurring: false,
    createdAt: partial.date,
    updatedAt: partial.date,
    ...partial,
  };
}

describe("finance-utils", () => {
  const transactions = [
    tx({
      amountCents: 500000,
      type: "income",
      date: "2026-06-01T12:00:00.000Z",
      category: "Salary",
    }),
    tx({
      amountCents: 180000,
      type: "expense",
      date: "2026-06-02T12:00:00.000Z",
      category: "Housing",
      merchant: "Landlord",
    }),
    tx({
      amountCents: 4200,
      type: "expense",
      date: "2026-06-08T12:00:00.000Z",
      category: "Groceries",
      merchant: "Market",
    }),
    tx({
      amountCents: 510000,
      type: "income",
      date: "2026-05-01T12:00:00.000Z",
      category: "Salary",
    }),
    tx({
      amountCents: 180000,
      type: "expense",
      date: "2026-05-02T12:00:00.000Z",
      category: "Housing",
      merchant: "Landlord",
    }),
  ];

  it("calculates monthly metrics", () => {
    const metrics = calculateFinancialMetrics(transactions, "month", now);
    expect(metrics.incomeCents).toBe(500000);
    expect(metrics.expenseCents).toBe(184200);
    expect(metrics.topCategory).toBe("Housing");
    expect(metrics.savingsRate).toBeGreaterThan(50);
  });

  it("groups merchants and months", () => {
    expect(groupByMerchant(transactions)[0]?.name).toBe("Landlord");
    expect(monthlyTotals(transactions)).toHaveLength(2);
    expect(cashflowSeries(transactions).at(-1)?.balanceCents).toBeGreaterThan(0);
  });

  it("filters and tracks budgets and goals", () => {
    expect(filterTransactions(transactions, { search: "market" })).toHaveLength(1);
    const budget: Budget = {
      id: "b1",
      userId: "u1",
      category: "Groceries",
      amountCents: 20000,
      period: "monthly",
      rollover: false,
      alertAt: 80,
      startDate: "2026-06-01T00:00:00.000Z",
      createdAt: "2026-06-01T00:00:00.000Z",
      updatedAt: "2026-06-01T00:00:00.000Z",
    };
    expect(budgetSpentCents(budget, transactions, now)).toBe(4200);
    const goal: Goal = {
      id: "g1",
      userId: "u1",
      name: "Trip",
      targetCents: 100000,
      currentCents: 40000,
      deadline: "2026-12-01T00:00:00.000Z",
      category: "purchase",
      priority: "medium",
      contributions: [
        { id: "c1", goalId: "g1", amountCents: 20000, date: "2026-04-01T00:00:00.000Z" },
        { id: "c2", goalId: "g1", amountCents: 20000, date: "2026-05-01T00:00:00.000Z" },
      ],
      createdAt: "2026-04-01T00:00:00.000Z",
      updatedAt: "2026-05-01T00:00:00.000Z",
    };
    expect(goalProgress(goal)).toBe(40);
    expect(projectedGoalDate(goal, now)).toBeTruthy();
  });
});
