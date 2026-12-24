import type { CategoryForecast, SpendingForecast, Transaction } from "@/types/finance";
import { expensesOf, formatMonthLabel, monthKey } from "@/lib/finance-utils";

function mean(values: number[]): number {
  if (values.length === 0) return 0;
  return values.reduce((sum, value) => sum + value, 0) / values.length;
}

function stddev(values: number[]): number {
  if (values.length < 2) return 0;
  const avg = mean(values);
  const variance = values.reduce((sum, value) => sum + (value - avg) ** 2, 0) / (values.length - 1);
  return Math.sqrt(variance);
}

function trendOf(values: number[]): CategoryForecast["trend"] {
  if (values.length < 2) return "stable";
  const recent = mean(values.slice(-2));
  const older = mean(values.slice(0, -2).length ? values.slice(0, -2) : values.slice(0, 1));
  if (older === 0) return recent > 0 ? "increasing" : "stable";
  const change = (recent - older) / older;
  if (change > 0.08) return "increasing";
  if (change < -0.08) return "decreasing";
  return "stable";
}

export function forecastSpending(transactions: Transaction[]): SpendingForecast {
  const expenses = expensesOf(transactions);
  const months = Array.from(new Set(expenses.map((item) => monthKey(item.date)))).sort();
  const history = months.map((month) => ({
    month: formatMonthLabel(month),
    amountCents: expenses
      .filter((item) => monthKey(item.date) === month)
      .reduce((sum, item) => sum + item.amountCents, 0),
  }));

  const monthlyAmounts = history.map((row) => row.amountCents);
  const window = monthlyAmounts.slice(-6);
  const avg = mean(window);
  const deviation = stddev(window);
  const trend = trendOf(window);
  const trendFactor = trend === "increasing" ? 1.06 : trend === "decreasing" ? 0.95 : 1;
  const nextMonthCents = Math.max(0, Math.round(avg * trendFactor));
  const band = Math.round(Math.max(deviation, avg * 0.08));

  const categories = Array.from(new Set(expenses.map((item) => item.category)));
  const byCategory: CategoryForecast[] = categories.map((category) => {
    const series = months.map((month) =>
      expenses
        .filter((item) => item.category === category && monthKey(item.date) === month)
        .reduce((sum, item) => sum + item.amountCents, 0),
    );
    const recent = series.slice(-6);
    const categoryAvg = mean(recent);
    const categoryDev = stddev(recent);
    const categoryTrend = trendOf(recent);
    const factor =
      categoryTrend === "increasing" ? 1.05 : categoryTrend === "decreasing" ? 0.96 : 1;
    const next = Math.max(0, Math.round(categoryAvg * factor));
    const categoryBand = Math.round(Math.max(categoryDev, categoryAvg * 0.1));
    return {
      category,
      nextMonthCents: next,
      lowCents: Math.max(0, next - categoryBand),
      highCents: next + categoryBand,
      confidence: Math.min(92, 48 + recent.filter((value) => value > 0).length * 7),
      trend: categoryTrend,
    };
  });

  return {
    nextMonthCents,
    lowCents: Math.max(0, nextMonthCents - band),
    highCents: nextMonthCents + band,
    confidence: Math.min(93, 50 + window.length * 7),
    byCategory: byCategory.sort((a, b) => b.nextMonthCents - a.nextMonthCents),
    history,
  };
}
