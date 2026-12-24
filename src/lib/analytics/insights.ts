import type {
  Budget,
  Goal,
  Insight,
  RecurringCharge,
  Transaction,
  UserSettings,
} from "@/types/finance";
import { calculateHealthScore } from "@/lib/analytics/health-score";
import { detectAnomalies } from "@/lib/analytics/anomalies";
import { detectRecurringCharges, monthlyRecurringCents } from "@/lib/analytics/recurring";
import { forecastSpending } from "@/lib/analytics/forecast";
import { calculateFinancialMetrics, groupByCategory } from "@/lib/finance-utils";
import { formatCents } from "@/lib/money";
import { createId } from "@/lib/utils";

export function buildLocalInsights(
  transactions: Transaction[],
  budgets: Budget[],
  goals: Goal[],
  settings: UserSettings,
): Insight[] {
  const now = new Date().toISOString();
  const metrics = calculateFinancialMetrics(transactions, "month");
  const health = calculateHealthScore(transactions, budgets, goals, settings);
  const anomalies = detectAnomalies(transactions);
  const recurring = detectRecurringCharges(transactions);
  const forecast = forecastSpending(transactions);
  const categories = groupByCategory(transactions.filter((item) => item.date >= startOfMonthIso()));
  const top = Object.entries(categories).sort((a, b) => b[1] - a[1])[0];
  const insights: Insight[] = [];

  insights.push({
    id: createId("ins"),
    userId: "local",
    type: health.score >= 70 ? "achievement" : "recommendation",
    title: `Health score ${health.score}`,
    content: health.summary,
    source: "local",
    impact: health.score >= 70 ? "medium" : "high",
    actionItems: health.breakdown
      .filter((item) => item.score / item.max < 0.6)
      .map((item) => `Improve ${item.label.toLowerCase()}: ${item.detail}`),
    createdAt: now,
  });

  if (metrics.savingsRate < 10) {
    insights.push({
      id: createId("ins"),
      userId: "local",
      type: "warning",
      title: "Savings rate is thin",
      content: `This month you kept ${metrics.savingsRate.toFixed(1)}% of income. Trimming discretionary spend can rebuild a buffer quickly.`,
      source: "local",
      impact: "high",
      actionItems: ["Set a transfer to savings on payday", "Cap dining and shopping for two weeks"],
      potentialSavingsCents: Math.round(metrics.expenseCents * 0.08),
      createdAt: now,
    });
  } else {
    insights.push({
      id: createId("ins"),
      userId: "local",
      type: "achievement",
      title: "Savings rate is on track",
      content: `You are keeping ${metrics.savingsRate.toFixed(1)}% of income this month, with net cash flow of ${formatCents(metrics.netCents, settings.currency, settings.locale)}.`,
      source: "local",
      impact: "medium",
      actionItems: ["Keep automating savings", "Review one budget that is close to its limit"],
      createdAt: now,
    });
  }

  if (top) {
    insights.push({
      id: createId("ins"),
      userId: "local",
      type: "recommendation",
      title: `${top[0]} is your largest category`,
      content: `${top[0]} accounts for ${formatCents(top[1], settings.currency, settings.locale)} this month. A focused budget here has the most leverage.`,
      source: "local",
      impact: "medium",
      actionItems: [
        `Create or tighten a ${top[0]} budget`,
        "Scan the merchant list for repeat charges",
      ],
      createdAt: now,
    });
  }

  if (recurring.length > 0) {
    const monthly = monthlyRecurringCents(recurring);
    insights.push({
      id: createId("ins"),
      userId: "local",
      type: "opportunity",
      title: `${recurring.length} recurring charges detected`,
      content: `Subscriptions and repeating bills total about ${formatCents(monthly, settings.currency, settings.locale)} per month. ${recurring[0]?.merchant} is the largest.`,
      source: "local",
      impact: "medium",
      actionItems: ["Cancel unused subscriptions", "Move annual plans to a dedicated sinking fund"],
      potentialSavingsCents: Math.round(monthly * 0.15),
      createdAt: now,
    });
  }

  if (anomalies[0]) {
    insights.push({
      id: createId("ins"),
      userId: "local",
      type: "warning",
      title: "Unusual spend detected",
      content: anomalies[0].reason,
      source: "local",
      impact: anomalies[0].severity,
      actionItems: [
        "Confirm the charge is expected",
        "Add a note so it is easier to recognize next time",
      ],
      createdAt: now,
    });
  }

  insights.push({
    id: createId("ins"),
    userId: "local",
    type: "prediction",
    title: "Next month spend forecast",
    content: `Local models expect about ${formatCents(forecast.nextMonthCents, settings.currency, settings.locale)} in expenses next month, with a likely range of ${formatCents(forecast.lowCents, settings.currency, settings.locale)} to ${formatCents(forecast.highCents, settings.currency, settings.locale)}.`,
    source: "local",
    impact: "medium",
    actionItems: ["Compare the forecast with your remaining budget", "Pre-fund known annual bills"],
    createdAt: now,
  });

  return insights;
}

function startOfMonthIso(): string {
  const date = new Date();
  date.setDate(1);
  date.setHours(0, 0, 0, 0);
  return date.toISOString();
}

export function summarizeRecurring(charges: RecurringCharge[]): string {
  if (charges.length === 0) return "No recurring charges were detected yet.";
  return charges
    .slice(0, 5)
    .map((charge) => `${charge.merchant} (${charge.cadence})`)
    .join(", ");
}
