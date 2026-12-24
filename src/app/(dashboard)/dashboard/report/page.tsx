"use client";

import { useFinance } from "@/components/finance-provider";
import { Button } from "@/components/ui/button";
import { calculateFinancialMetrics, groupByCategory } from "@/lib/finance-utils";
import { calculateHealthScore } from "@/lib/analytics/health-score";
import { forecastSpending } from "@/lib/analytics/forecast";
import { formatCents } from "@/lib/money";

export default function ReportPage() {
  const finance = useFinance();
  const metrics = calculateFinancialMetrics(finance.transactions, "month");
  const health = calculateHealthScore(
    finance.transactions,
    finance.budgets,
    finance.goals,
    finance.settings,
  );
  const forecast = forecastSpending(finance.transactions);
  const categories = Object.entries(groupByCategory(finance.transactions));
  const money = (cents: number) =>
    formatCents(cents, finance.settings.currency, finance.settings.locale);

  return (
    <div className="space-y-6">
      <div className="no-print flex justify-between">
        <h1 className="text-3xl font-semibold">Monthly report</h1>
        <Button onClick={() => window.print()}>Print or save PDF</Button>
      </div>
      <article className="space-y-4 rounded-2xl border border-[var(--color-border)] bg-[var(--color-card)] p-6">
        <h2 className="text-2xl font-semibold">
          Finance AI report for {finance.settings.displayName}
        </h2>
        <p>
          Health score: {health.score} ({health.grade})
        </p>
        <p>Income: {money(metrics.incomeCents)}</p>
        <p>Expenses: {money(metrics.expenseCents)}</p>
        <p>Net: {money(metrics.netCents)}</p>
        <p>
          Next month forecast: {money(forecast.nextMonthCents)} ({money(forecast.lowCents)} –{" "}
          {money(forecast.highCents)})
        </p>
        <h3 className="pt-4 text-lg font-semibold">Spending by category</h3>
        <ul>
          {categories.map(([name, value]) => (
            <li key={name}>
              {name}: {money(value)}
            </li>
          ))}
        </ul>
      </article>
    </div>
  );
}
