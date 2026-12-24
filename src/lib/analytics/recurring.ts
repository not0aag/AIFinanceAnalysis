import type { RecurringCadence, RecurringCharge, Transaction } from "@/types/finance";
import { expensesOf } from "@/lib/finance-utils";
import { createId } from "@/lib/utils";

function daysBetween(a: string, b: string): number {
  return Math.abs(new Date(b).getTime() - new Date(a).getTime()) / 86_400_000;
}

function inferCadence(intervals: number[]): RecurringCadence | null {
  if (intervals.length === 0) return null;
  const avg = intervals.reduce((sum, value) => sum + value, 0) / intervals.length;
  if (avg >= 6 && avg <= 8) return "weekly";
  if (avg >= 12 && avg <= 16) return "biweekly";
  if (avg >= 26 && avg <= 35) return "monthly";
  if (avg >= 350 && avg <= 380) return "yearly";
  return null;
}

function addCadence(dateIso: string, cadence: RecurringCadence): string {
  const date = new Date(dateIso);
  if (cadence === "weekly") date.setDate(date.getDate() + 7);
  if (cadence === "biweekly") date.setDate(date.getDate() + 14);
  if (cadence === "monthly") date.setMonth(date.getMonth() + 1);
  if (cadence === "yearly") date.setFullYear(date.getFullYear() + 1);
  return date.toISOString();
}

export function detectRecurringCharges(transactions: Transaction[]): RecurringCharge[] {
  const groups = new Map<string, Transaction[]>();
  for (const transaction of expensesOf(transactions).filter(
    (item) => item.category !== "Savings",
  )) {
    const key = (transaction.merchant || transaction.description).trim().toLowerCase();
    const list = groups.get(key) ?? [];
    list.push(transaction);
    groups.set(key, list);
  }

  const results: RecurringCharge[] = [];
  for (const items of groups.values()) {
    if (items.length < 3) continue;
    const sorted = [...items].sort((a, b) => a.date.localeCompare(b.date));
    const amounts = sorted.map((item) => item.amountCents);
    const avgAmount = amounts.reduce((sum, value) => sum + value, 0) / amounts.length;
    const amountStable = amounts.every(
      (amount) => Math.abs(amount - avgAmount) / avgAmount <= 0.12,
    );
    if (!amountStable) continue;

    const intervals: number[] = [];
    for (let i = 1; i < sorted.length; i += 1) {
      intervals.push(daysBetween(sorted[i - 1].date, sorted[i].date));
    }
    const cadence = inferCadence(intervals);
    if (!cadence) continue;

    const last = sorted[sorted.length - 1];
    const confidence = Math.min(98, 55 + sorted.length * 8);
    results.push({
      id: createId("rec"),
      merchant: last.merchant || last.description,
      category: last.category,
      amountCents: Math.round(avgAmount),
      cadence,
      lastSeen: last.date,
      nextDate: addCadence(last.date, cadence),
      occurrences: sorted.length,
      confidence,
      transactionIds: sorted.map((item) => item.id),
    });
  }

  return results.sort((a, b) => b.amountCents - a.amountCents);
}

export function monthlyRecurringCents(charges: RecurringCharge[]): number {
  return charges.reduce((sum, charge) => {
    if (charge.cadence === "weekly") return sum + charge.amountCents * 4;
    if (charge.cadence === "biweekly") return sum + charge.amountCents * 2;
    if (charge.cadence === "yearly") return sum + Math.round(charge.amountCents / 12);
    return sum + charge.amountCents;
  }, 0);
}
