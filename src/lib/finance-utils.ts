import type { Budget, FinancialMetrics, Goal, Transaction } from "@/types/finance";
import { percentChange, sumCents } from "@/lib/money";

export type PeriodKey = "week" | "month" | "quarter" | "year";

export function startOfPeriod(period: PeriodKey, now = new Date()): Date {
  const date = new Date(now);
  date.setHours(0, 0, 0, 0);
  if (period === "week") {
    const day = date.getDay();
    date.setDate(date.getDate() - day);
    return date;
  }
  if (period === "month") {
    date.setDate(1);
    return date;
  }
  if (period === "quarter") {
    date.setMonth(Math.floor(date.getMonth() / 3) * 3, 1);
    return date;
  }
  date.setMonth(0, 1);
  return date;
}

export function previousPeriodRange(
  period: PeriodKey,
  now = new Date(),
): { start: Date; end: Date } {
  const currentStart = startOfPeriod(period, now);
  const end = new Date(currentStart);
  const start = new Date(currentStart);
  if (period === "week") start.setDate(start.getDate() - 7);
  if (period === "month") start.setMonth(start.getMonth() - 1);
  if (period === "quarter") start.setMonth(start.getMonth() - 3);
  if (period === "year") start.setFullYear(start.getFullYear() - 1);
  return { start, end };
}

export function inRange(dateIso: string, start: Date, end?: Date): boolean {
  const date = new Date(dateIso);
  if (date < start) return false;
  if (end && date >= end) return false;
  return true;
}

export function monthKey(dateIso: string): string {
  const date = new Date(dateIso);
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
}

export function formatMonthLabel(key: string): string {
  const [year, month] = key.split("-").map(Number);
  return new Date(year, (month ?? 1) - 1, 1).toLocaleDateString("en-US", {
    month: "short",
    year: "2-digit",
  });
}

export function signedAmount(transaction: Transaction): number {
  return transaction.type === "income" ? transaction.amountCents : -transaction.amountCents;
}

export function expensesOf(transactions: Transaction[]): Transaction[] {
  return transactions.filter((transaction) => transaction.type === "expense");
}

export function incomeOf(transactions: Transaction[]): Transaction[] {
  return transactions.filter((transaction) => transaction.type === "income");
}

export function totalExpenseCents(transactions: Transaction[]): number {
  return sumCents(expensesOf(transactions).map((transaction) => transaction.amountCents));
}

export function totalIncomeCents(transactions: Transaction[]): number {
  return sumCents(incomeOf(transactions).map((transaction) => transaction.amountCents));
}

export function groupByCategory(transactions: Transaction[]): Record<string, number> {
  return expensesOf(transactions).reduce<Record<string, number>>((acc, transaction) => {
    acc[transaction.category] = (acc[transaction.category] ?? 0) + transaction.amountCents;
    return acc;
  }, {});
}

export function groupByMerchant(
  transactions: Transaction[],
): { name: string; amountCents: number; count: number }[] {
  const map = new Map<string, { amountCents: number; count: number }>();
  for (const transaction of expensesOf(transactions).filter(
    (item) => item.category !== "Savings",
  )) {
    const name = transaction.merchant || transaction.description;
    const current = map.get(name) ?? { amountCents: 0, count: 0 };
    current.amountCents += transaction.amountCents;
    current.count += 1;
    map.set(name, current);
  }
  return Array.from(map.entries())
    .map(([name, data]) => ({ name, ...data }))
    .sort((a, b) => b.amountCents - a.amountCents);
}

export function monthlyTotals(
  transactions: Transaction[],
): { month: string; incomeCents: number; expenseCents: number }[] {
  const map = new Map<string, { incomeCents: number; expenseCents: number }>();
  for (const transaction of transactions) {
    const key = monthKey(transaction.date);
    const current = map.get(key) ?? { incomeCents: 0, expenseCents: 0 };
    if (transaction.type === "income") current.incomeCents += transaction.amountCents;
    else current.expenseCents += transaction.amountCents;
    map.set(key, current);
  }
  return Array.from(map.entries())
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([month, totals]) => ({ month, ...totals }));
}

export function dailySpend(transactions: Transaction[]): Record<string, number> {
  return expensesOf(transactions).reduce<Record<string, number>>((acc, transaction) => {
    const day = transaction.date.slice(0, 10);
    acc[day] = (acc[day] ?? 0) + transaction.amountCents;
    return acc;
  }, {});
}

export function calculateFinancialMetrics(
  transactions: Transaction[],
  period: PeriodKey = "month",
  now = new Date(),
): FinancialMetrics {
  const start = startOfPeriod(period, now);
  const previous = previousPeriodRange(period, now);
  const current = transactions.filter((transaction) => inRange(transaction.date, start));
  const prior = transactions.filter((transaction) =>
    inRange(transaction.date, previous.start, previous.end),
  );

  const incomeCents = totalIncomeCents(current);
  const expenseCents = totalExpenseCents(current);
  const prevIncome = totalIncomeCents(prior);
  const prevExpense = totalExpenseCents(prior);
  const netCents = incomeCents - expenseCents;
  const prevNet = prevIncome - prevExpense;
  const categories = groupByCategory(current);
  const topCategory = Object.entries(categories).sort((a, b) => b[1] - a[1])[0]?.[0] ?? "None";
  const expenseCount = expensesOf(current).length;

  return {
    incomeCents,
    expenseCents,
    netCents,
    savingsRate: incomeCents > 0 ? ((incomeCents - expenseCents) / incomeCents) * 100 : 0,
    incomeChange: percentChange(incomeCents, prevIncome),
    expenseChange: percentChange(expenseCents, prevExpense),
    netChange: percentChange(netCents, prevNet),
    topCategory,
    transactionCount: current.length,
    averageExpenseCents: expenseCount > 0 ? Math.round(expenseCents / expenseCount) : 0,
  };
}

export function budgetSpentCents(
  budget: Budget,
  transactions: Transaction[],
  now = new Date(),
): number {
  const start = new Date(budget.startDate);
  const periodStart =
    budget.period === "weekly" ? startOfPeriod("week", now) : startOfPeriod("month", now);
  const effectiveStart = start > periodStart ? start : periodStart;
  return totalExpenseCents(
    transactions.filter(
      (transaction) =>
        transaction.category === budget.category && inRange(transaction.date, effectiveStart),
    ),
  );
}

export function goalProgress(goal: Goal): number {
  if (goal.targetCents <= 0) return 0;
  return Math.min(100, (goal.currentCents / goal.targetCents) * 100);
}

export function projectedGoalDate(goal: Goal, now = new Date()): string | null {
  if (goal.currentCents >= goal.targetCents) return now.toISOString();
  const contributions = [...goal.contributions].sort((a, b) => a.date.localeCompare(b.date));
  if (contributions.length < 2) return null;
  const first = new Date(contributions[0].date).getTime();
  const last = new Date(contributions[contributions.length - 1].date).getTime();
  const days = Math.max(1, (last - first) / 86_400_000);
  const contributed = contributions.reduce((sum, item) => sum + item.amountCents, 0);
  const perDay = contributed / days;
  if (perDay <= 0) return null;
  const remaining = goal.targetCents - goal.currentCents;
  const eta = new Date(now.getTime() + (remaining / perDay) * 86_400_000);
  return eta.toISOString();
}

export function cashflowSeries(
  transactions: Transaction[],
): { month: string; netCents: number; balanceCents: number }[] {
  const months = monthlyTotals(transactions);
  let balance = 0;
  return months.map((row) => {
    const netCents = row.incomeCents - row.expenseCents;
    balance += netCents;
    return { month: row.month, netCents, balanceCents: balance };
  });
}

export function filterTransactions(
  transactions: Transaction[],
  query: {
    search?: string;
    type?: "all" | "income" | "expense";
    category?: string;
    from?: string;
    to?: string;
  },
): Transaction[] {
  const search = query.search?.trim().toLowerCase();
  return transactions.filter((transaction) => {
    if (query.type && query.type !== "all" && transaction.type !== query.type) return false;
    if (query.category && query.category !== "all" && transaction.category !== query.category)
      return false;
    if (query.from && transaction.date < query.from) return false;
    if (query.to && transaction.date > `${query.to}T23:59:59.999Z`) return false;
    if (!search) return true;
    const haystack = [
      transaction.description,
      transaction.merchant,
      transaction.category,
      transaction.notes,
      ...transaction.tags,
    ]
      .filter(Boolean)
      .join(" ")
      .toLowerCase();
    return haystack.includes(search);
  });
}
