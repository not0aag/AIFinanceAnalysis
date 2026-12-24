"use client";

import { useMemo, useState } from "react";
import { useFinance } from "@/components/finance-provider";
import { Card, CardHint, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import dynamic from "next/dynamic";

const CategoryDonut = dynamic(
  () => import("@/components/charts").then((mod) => mod.CategoryDonut),
  { ssr: false },
);
const ForecastChart = dynamic(
  () => import("@/components/charts").then((mod) => mod.ForecastChart),
  { ssr: false },
);
const TrendChart = dynamic(() => import("@/components/charts").then((mod) => mod.TrendChart), {
  ssr: false,
});
import {
  calculateFinancialMetrics,
  cashflowSeries,
  formatMonthLabel,
  groupByCategory,
  monthlyTotals,
} from "@/lib/finance-utils";
import { forecastSpending } from "@/lib/analytics/forecast";
import { detectAnomalies } from "@/lib/analytics/anomalies";
import { formatCents } from "@/lib/money";
import Link from "next/link";

export default function AnalyticsPage() {
  const { transactions, settings } = useFinance();
  const [period, setPeriod] = useState<"month" | "quarter" | "year">("month");
  const metrics = useMemo(
    () => calculateFinancialMetrics(transactions, period),
    [transactions, period],
  );
  const forecast = useMemo(() => forecastSpending(transactions), [transactions]);
  const anomalies = useMemo(() => detectAnomalies(transactions).slice(0, 6), [transactions]);
  const months = monthlyTotals(transactions).map((row) => ({
    ...row,
    month: formatMonthLabel(row.month),
  }));
  const categories = Object.entries(groupByCategory(transactions)).map(([name, value]) => ({
    name,
    value,
  }));
  const savings = cashflowSeries(transactions).map((row) => ({
    month: formatMonthLabel(row.month),
    amountCents: row.balanceCents,
  }));
  const money = (cents: number) => formatCents(cents, settings.currency, settings.locale);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-3xl font-semibold">Analytics</h1>
          <p className="text-[var(--color-muted)]">
            Compare periods, inspect cash flow, and review the forecast.
          </p>
        </div>
        <div className="flex gap-2">
          {(["month", "quarter", "year"] as const).map((item) => (
            <Button
              key={item}
              variant={period === item ? "primary" : "secondary"}
              onClick={() => setPeriod(item)}
            >
              {item}
            </Button>
          ))}
          <Link href="/dashboard/report">
            <Button variant="secondary">Print report</Button>
          </Link>
        </div>
      </div>
      <div className="grid gap-4 md:grid-cols-3">
        <Card>
          <CardTitle>Income</CardTitle>
          <p className="mt-2 text-2xl font-semibold">{money(metrics.incomeCents)}</p>
        </Card>
        <Card>
          <CardTitle>Expenses</CardTitle>
          <p className="mt-2 text-2xl font-semibold">{money(metrics.expenseCents)}</p>
        </Card>
        <Card>
          <CardTitle>Forecast</CardTitle>
          <p className="mt-2 text-2xl font-semibold">{money(forecast.nextMonthCents)}</p>
          <CardHint>
            Range {money(forecast.lowCents)} – {money(forecast.highCents)}
          </CardHint>
        </Card>
      </div>
      <div className="grid gap-4 xl:grid-cols-2">
        <Card>
          <CardTitle>Spending trend</CardTitle>
          <TrendChart
            data={months.map((row) => ({ month: row.month, amountCents: row.expenseCents }))}
            currency={settings.currency}
            locale={settings.locale}
          />
        </Card>
        <Card>
          <CardTitle>Cumulative savings</CardTitle>
          <TrendChart data={savings} currency={settings.currency} locale={settings.locale} />
        </Card>
      </div>
      <div className="grid gap-4 xl:grid-cols-2">
        <Card>
          <CardTitle>All-time categories</CardTitle>
          <CategoryDonut data={categories} currency={settings.currency} locale={settings.locale} />
        </Card>
        <Card>
          <CardTitle>Forecast fan</CardTitle>
          <ForecastChart
            history={forecast.history}
            forecastCents={forecast.nextMonthCents}
            currency={settings.currency}
            locale={settings.locale}
          />
          <ul className="mt-4 space-y-2 text-sm">
            {forecast.byCategory.slice(0, 5).map((item) => (
              <li key={item.category} className="flex justify-between">
                <span>{item.category}</span>
                <span>
                  {money(item.nextMonthCents)} · {item.trend}
                </span>
              </li>
            ))}
          </ul>
        </Card>
      </div>
      <Card>
        <CardTitle>Anomaly timeline</CardTitle>
        <ul className="mt-4 space-y-3 text-sm">
          {anomalies.length === 0 ? <li>No unusual charges stood out.</li> : null}
          {anomalies.map((item) => (
            <li key={item.transactionId}>
              {item.reason} ({item.severity})
            </li>
          ))}
        </ul>
      </Card>
    </div>
  );
}
