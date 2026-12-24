import { describe, expect, it } from "vitest";
import { generateDemoSnapshot } from "@/lib/data/seed";
import { categorizeLocally } from "@/lib/analytics/categorize";
import { detectAnomalies } from "@/lib/analytics/anomalies";
import { detectRecurringCharges, monthlyRecurringCents } from "@/lib/analytics/recurring";
import { forecastSpending } from "@/lib/analytics/forecast";
import { calculateHealthScore } from "@/lib/analytics/health-score";
import { buildLocalInsights } from "@/lib/analytics/insights";

describe("local analytics", () => {
  const snapshot = generateDemoSnapshot(new Date("2026-06-20T12:00:00.000Z"));

  it("categorizes merchants from keywords", () => {
    expect(categorizeLocally("Monthly Netflix")).toBe("Subscriptions");
    expect(categorizeLocally("Trader Joe's run")).toBe("Groceries");
    expect(categorizeLocally("Unknown vendor")).toBe("Other");
  });

  it("detects recurring charges in the seed data", () => {
    const charges = detectRecurringCharges(snapshot.transactions);
    expect(charges.some((charge) => charge.merchant === "Netflix")).toBe(true);
    expect(monthlyRecurringCents(charges)).toBeGreaterThan(0);
  });

  it("forecasts next month with a confidence band", () => {
    const forecast = forecastSpending(snapshot.transactions);
    expect(forecast.nextMonthCents).toBeGreaterThan(0);
    expect(forecast.highCents).toBeGreaterThanOrEqual(forecast.nextMonthCents);
    expect(forecast.byCategory.length).toBeGreaterThan(3);
  });

  it("computes a health score with a breakdown", () => {
    const health = calculateHealthScore(
      snapshot.transactions,
      snapshot.budgets,
      snapshot.goals,
      snapshot.settings,
    );
    expect(health.score).toBeGreaterThan(0);
    expect(health.breakdown).toHaveLength(5);
  });

  it("flags unusually large category spend and builds insights", () => {
    const anomalies = detectAnomalies(snapshot.transactions);
    expect(Array.isArray(anomalies)).toBe(true);
    const insights = buildLocalInsights(
      snapshot.transactions,
      snapshot.budgets,
      snapshot.goals,
      snapshot.settings,
    );
    expect(insights.length).toBeGreaterThan(2);
    expect(insights.every((insight) => insight.source === "local")).toBe(true);
  });
});
