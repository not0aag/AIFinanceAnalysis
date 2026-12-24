"use client";

import { useMemo } from "react";
import Link from "next/link";
import { useFinance } from "@/components/finance-provider";
import { Card, CardHint, CardTitle } from "@/components/ui/card";
import dynamic from "next/dynamic";

const CashflowChart = dynamic(
  () => import("@/components/charts").then((mod) => mod.CashflowChart),
  {
    ssr: false,
    loading: () => <div className="h-72 animate-pulse rounded-xl bg-black/5 dark:bg-white/5" />,
  },
);
const CategoryDonut = dynamic(
  () => import("@/components/charts").then((mod) => mod.CategoryDonut),
  {
    ssr: false,
    loading: () => <div className="h-72 animate-pulse rounded-xl bg-black/5 dark:bg-white/5" />,
  },
);
import { SpendHeatmap } from "@/components/spend-heatmap";
import {
  calculateFinancialMetrics,
  formatMonthLabel,
  groupByCategory,
  groupByMerchant,
  monthlyTotals,
} from "@/lib/finance-utils";
import { formatCents, formatPercent } from "@/lib/money";
import { calculateHealthScore } from "@/lib/analytics/health-score";

export default function DashboardPage() {
  const { transactions, budgets, goals, settings } = useFinance();
  const metrics = useMemo(() => calculateFinancialMetrics(transactions, "month"), [transactions]);
  const health = useMemo(
    () => calculateHealthScore(transactions, budgets, goals, settings),
    [transactions, budgets, goals, settings],
  );
  const months = monthlyTotals(transactions)
    .slice(-8)
    .map((row) => ({ ...row, month: formatMonthLabel(row.month) }));
  const categories = Object.entries(
    groupByCategory(transactions.filter((item) => item.date >= monthStart())),
  )
    .map(([name, value]) => ({ name, value }))
    .sort((a, b) => b.value - a.value);
  const merchants = groupByMerchant(transactions.filter((item) => item.date >= monthStart())).slice(
    0,
    5,
  );
  const recent = [...transactions].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 6);
  const money = (cents: number) => formatCents(cents, settings.currency, settings.locale);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-semibold tracking-tight">Overview</h1>
        <p className="text-[var(--color-muted)]">
          This month at a glance, with local analytics running in the background.
        </p>
      </div>
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <Stat
          label="Income"
          value={money(metrics.incomeCents)}
          hint={`${formatPercent(metrics.incomeChange)} vs last month`}
        />
        <Stat
          label="Expenses"
          value={money(metrics.expenseCents)}
          hint={`${formatPercent(metrics.expenseChange)} vs last month`}
        />
        <Stat
          label="Net cash flow"
          value={money(metrics.netCents)}
          hint={`Savings rate ${formatPercent(metrics.savingsRate)}`}
        />
        <Stat label="Health score" value={`${health.score}`} hint={health.grade} />
      </div>
      <div className="grid gap-4 xl:grid-cols-2">
        <Card>
          <CardTitle>Income vs expenses</CardTitle>
          <CardHint>Monthly totals from your ledger</CardHint>
          <CashflowChart data={months} currency={settings.currency} locale={settings.locale} />
        </Card>
        <Card>
          <CardTitle>Category mix</CardTitle>
          <CardHint>Where this month’s spending went</CardHint>
          <CategoryDonut data={categories} currency={settings.currency} locale={settings.locale} />
        </Card>
      </div>
      <div className="grid gap-4 xl:grid-cols-3">
        <Card>
          <CardTitle>Daily spend</CardTitle>
          <SpendHeatmap
            transactions={transactions}
            currency={settings.currency}
            locale={settings.locale}
          />
        </Card>
        <Card>
          <CardTitle>Top merchants</CardTitle>
          <ul className="mt-4 space-y-3">
            {merchants.map((merchant) => (
              <li key={merchant.name} className="flex justify-between text-sm">
                <span>{merchant.name}</span>
                <span>{money(merchant.amountCents)}</span>
              </li>
            ))}
          </ul>
        </Card>
        <Card>
          <CardTitle>Recent activity</CardTitle>
          <ul className="mt-4 space-y-3">
            {recent.map((item) => (
              <li key={item.id} className="flex justify-between gap-3 text-sm">
                <span>{item.description}</span>
                <span>
                  {item.type === "income" ? "+" : "-"}
                  {money(item.amountCents)}
                </span>
              </li>
            ))}
          </ul>
          <Link
            href="/dashboard/transactions"
            className="mt-4 inline-block text-sm text-teal-700 dark:text-teal-300"
          >
            View all transactions
          </Link>
        </Card>
      </div>
    </div>
  );
}

function Stat({ label, value, hint }: { label: string; value: string; hint: string }) {
  return (
    <Card>
      <p className="text-sm text-[var(--color-muted)]">{label}</p>
      <p className="mt-2 text-2xl font-semibold">{value}</p>
      <p className="mt-1 text-xs text-[var(--color-muted)]">{hint}</p>
    </Card>
  );
}

function monthStart() {
  const date = new Date();
  date.setDate(1);
  date.setHours(0, 0, 0, 0);
  return date.toISOString();
}
