import type { Anomaly, Transaction } from "@/types/finance";
import { expensesOf } from "@/lib/finance-utils";

function mean(values: number[]): number {
  if (values.length === 0) return 0;
  return values.reduce((sum, value) => sum + value, 0) / values.length;
}

function stddev(values: number[], avg: number): number {
  if (values.length < 2) return 0;
  const variance = values.reduce((sum, value) => sum + (value - avg) ** 2, 0) / (values.length - 1);
  return Math.sqrt(variance);
}

function iqrBounds(values: number[]): { low: number; high: number } {
  const sorted = [...values].sort((a, b) => a - b);
  const q1 = sorted[Math.floor((sorted.length - 1) * 0.25)] ?? 0;
  const q3 = sorted[Math.floor((sorted.length - 1) * 0.75)] ?? 0;
  const iqr = q3 - q1;
  return { low: q1 - 1.5 * iqr, high: q3 + 1.5 * iqr };
}

export function detectAnomalies(transactions: Transaction[]): Anomaly[] {
  const expenses = expensesOf(transactions);
  const byCategory = new Map<string, Transaction[]>();
  for (const transaction of expenses) {
    const list = byCategory.get(transaction.category) ?? [];
    list.push(transaction);
    byCategory.set(transaction.category, list);
  }

  const anomalies: Anomaly[] = [];
  for (const [category, items] of byCategory) {
    if (items.length < 4) continue;
    const amounts = items.map((item) => item.amountCents);
    const avg = mean(amounts);
    const deviation = stddev(amounts, avg);
    const bounds = iqrBounds(amounts);

    for (const item of items) {
      const zScore = deviation === 0 ? 0 : (item.amountCents - avg) / deviation;
      const outsideIqr = item.amountCents > bounds.high || item.amountCents < bounds.low;
      if (Math.abs(zScore) < 2.2 && !outsideIqr) continue;
      if (item.amountCents <= avg) continue;

      const severity =
        Math.abs(zScore) >= 3 || item.amountCents > avg * 2.5
          ? "high"
          : Math.abs(zScore) >= 2.5
            ? "medium"
            : "low";
      anomalies.push({
        transactionId: item.id,
        category,
        amountCents: item.amountCents,
        zScore: Number(zScore.toFixed(2)),
        reason: `${item.description} is unusually large for ${category} compared with your typical spend.`,
        severity,
      });
    }
  }

  return anomalies.sort((a, b) => Math.abs(b.zScore) - Math.abs(a.zScore));
}
