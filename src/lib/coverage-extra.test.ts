import { describe, expect, it } from "vitest";
import { generateDemoSnapshot } from "@/lib/data/seed";
import { answerLocally, buildGroundedPrompt } from "@/lib/ai/chat";
import { localProvider } from "@/lib/ai/local-provider";
import { inferTransactionType } from "@/lib/analytics/categorize";
import { summarizeRecurring } from "@/lib/analytics/insights";
import { detectRecurringCharges } from "@/lib/analytics/recurring";
import { mapAccount, mapBudget, mapGoal, mapSettings, mapTransaction } from "@/lib/data/mappers";
import { handleRouteError, jsonError, readJson } from "@/lib/api";
import { calculateFinancialMetrics, startOfPeriod } from "@/lib/finance-utils";
import { extractJsonPayload } from "@/lib/ai/json";
import { getOpenAIClient } from "@/lib/openai";
import { isKnownCategory } from "@/lib/validation";
import { ZodError } from "zod";

describe("additional lib coverage", () => {
  const snapshot = generateDemoSnapshot(new Date("2026-06-20T12:00:00.000Z"));

  it("covers remaining chat intents", () => {
    expect(answerLocally("hello", { ...snapshot, transactions: [] })).toMatch(
      /do not have any transactions/i,
    );
    expect(answerLocally("forecast next month", snapshot)).toMatch(/expect/i);
    expect(answerLocally("show subscriptions", snapshot)).toMatch(/recurring/i);
    expect(answerLocally("how are my budgets", snapshot)).toMatch(/budget/i);
    expect(answerLocally("goal progress", snapshot)).toMatch(/goal/i);
    expect(answerLocally("how much did I spend", snapshot)).toMatch(/spent/i);
    expect(answerLocally("what is my income", snapshot)).toMatch(/income/i);
    expect(answerLocally("tell me something useful", snapshot)).toMatch(/transactions/i);
    expect(buildGroundedPrompt("hi", snapshot)).toContain("User question");
    expect(localProvider.insights(snapshot).length).toBeGreaterThan(0);
  });

  it("maps prisma records and handles route errors", async () => {
    const now = new Date("2026-06-01T00:00:00.000Z");
    expect(
      mapAccount({
        id: "a",
        userId: "u",
        name: "Checking",
        type: "checking",
        balanceCents: 100,
        createdAt: now,
        updatedAt: now,
      }).name,
    ).toBe("Checking");
    expect(
      mapTransaction({
        id: "t",
        userId: "u",
        accountId: "a",
        amountCents: 100,
        description: "Coffee",
        merchant: null,
        category: "Food & Dining",
        date: now,
        type: "expense",
        notes: null,
        tags: [],
        recurring: false,
        createdAt: now,
        updatedAt: now,
      }).merchant,
    ).toBeUndefined();
    expect(
      mapBudget({
        id: "b",
        userId: "u",
        category: "Housing",
        amountCents: 100,
        period: "monthly",
        rollover: false,
        alertAt: 80,
        startDate: now,
        endDate: null,
        createdAt: now,
        updatedAt: now,
      }).period,
    ).toBe("monthly");
    expect(
      mapGoal({
        id: "g",
        userId: "u",
        name: "Trip",
        targetCents: 100,
        currentCents: 10,
        deadline: now,
        category: "purchase",
        priority: "low",
        notes: null,
        createdAt: now,
        updatedAt: now,
        contributions: [],
      }).name,
    ).toBe("Trip");
    expect(mapSettings(null, { email: "maya@demo.test", name: null }).displayName).toBe("maya");
    expect(jsonError("nope", 400).status).toBe(400);
    expect(handleRouteError(new ZodError([])).status).toBe(400);
    expect(handleRouteError(new Error("Authentication required")).status).toBe(401);
    expect(handleRouteError(new Error("boom")).status).toBe(500);
    await expect(
      readJson(new Request("http://localhost", { method: "POST", body: "{" })),
    ).rejects.toBeInstanceOf(ZodError);
  });

  it("covers remaining helpers", () => {
    expect(inferTransactionType(-100)).toBe("expense");
    expect(inferTransactionType(100, "Salary", "income")).toBe("income");
    expect(summarizeRecurring([])).toMatch(/No recurring/);
    expect(summarizeRecurring(detectRecurringCharges(snapshot.transactions))).toMatch(
      /Netflix|Spotify|Rent|Gym|Austin|Google|Geico|Northwind|Emergency/i,
    );
    expect(startOfPeriod("year", new Date("2026-06-20")).getMonth()).toBe(0);
    expect(
      calculateFinancialMetrics(snapshot.transactions, "year", new Date("2026-06-20"))
        .transactionCount,
    ).toBeGreaterThan(0);
    expect(() => extractJsonPayload("no json here")).toThrow();
    expect(getOpenAIClient()).toBeNull();
    expect(isKnownCategory("Housing")).toBe(true);
  });
});
