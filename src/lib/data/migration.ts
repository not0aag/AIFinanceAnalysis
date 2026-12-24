import type { Budget, Goal, Transaction } from "@/types/finance";
import { dollarsToCents } from "@/lib/money";
import { DEMO_CHECKING_ID, DEMO_USER_ID } from "@/lib/data/seed";
import { createId } from "@/lib/utils";

interface LegacyTransaction {
  id?: string | number;
  name?: string;
  description?: string;
  amount?: number;
  category?: string;
  date?: string;
  type?: "income" | "expense";
  merchant?: string;
  notes?: string;
  tags?: string[];
}

interface LegacyGoal {
  id?: string;
  name?: string;
  targetAmount?: number;
  currentAmount?: number;
  deadline?: string;
  category?: Goal["category"];
  priority?: Goal["priority"];
  notes?: string;
}

interface LegacyBudget {
  id?: string;
  category?: string;
  allocated?: number;
  amount?: number;
  period?: "weekly" | "monthly";
}

export function migrateLegacyTransactions(raw: unknown): Transaction[] {
  if (!Array.isArray(raw)) return [];
  const now = new Date().toISOString();
  return raw
    .map((item) => item as LegacyTransaction)
    .filter((item) => item && (item.name || item.description) && typeof item.amount === "number")
    .map((item) => {
      const amount = item.amount ?? 0;
      const type = item.type ?? (amount >= 0 ? "income" : "expense");
      const date =
        item.date && !Number.isNaN(Date.parse(item.date)) ? new Date(item.date).toISOString() : now;
      return {
        id: String(item.id ?? createId("txn")),
        userId: DEMO_USER_ID,
        accountId: DEMO_CHECKING_ID,
        amountCents: Math.abs(dollarsToCents(amount)),
        description: item.description || item.name || "Imported transaction",
        merchant: item.merchant,
        category: item.category || "Other",
        date,
        type,
        notes: item.notes,
        tags: item.tags ?? [],
        recurring: false,
        createdAt: date,
        updatedAt: now,
      } satisfies Transaction;
    });
}

export function migrateLegacyGoals(raw: unknown): Goal[] {
  if (!Array.isArray(raw)) return [];
  const now = new Date().toISOString();
  return raw
    .map((item) => item as LegacyGoal)
    .filter((item) => item?.name && typeof item.targetAmount === "number")
    .map((item) => ({
      id: item.id ?? createId("goal"),
      userId: DEMO_USER_ID,
      name: item.name ?? "Goal",
      targetCents: dollarsToCents(item.targetAmount ?? 0),
      currentCents: dollarsToCents(item.currentAmount ?? 0),
      deadline: item.deadline ? new Date(item.deadline).toISOString() : now,
      category: item.category ?? "savings",
      priority: item.priority ?? "medium",
      notes: item.notes,
      contributions: [],
      createdAt: now,
      updatedAt: now,
    }));
}

export function migrateLegacyBudgets(raw: unknown): Budget[] {
  if (!Array.isArray(raw)) return [];
  const now = new Date().toISOString();
  return raw
    .map((item) => item as LegacyBudget)
    .filter((item) => item?.category && (item.allocated || item.amount))
    .map((item) => ({
      id: item.id ?? createId("bdg"),
      userId: DEMO_USER_ID,
      category: item.category ?? "Other",
      amountCents: dollarsToCents(item.allocated ?? item.amount ?? 0),
      period: item.period === "weekly" ? "weekly" : "monthly",
      rollover: false,
      alertAt: 80,
      startDate: now,
      createdAt: now,
      updatedAt: now,
    }));
}

export function readLegacyLocalStorage(storage: Pick<Storage, "getItem"> | null): {
  transactions: Transaction[];
  goals: Goal[];
  budgets: Budget[];
} {
  if (!storage) return { transactions: [], goals: [], budgets: [] };
  const parse = (key: string) => {
    const value = storage.getItem(key);
    if (!value) return null;
    try {
      return JSON.parse(value) as unknown;
    } catch {
      return null;
    }
  };

  return {
    transactions: migrateLegacyTransactions(parse("finance-ai-transactions")),
    goals: migrateLegacyGoals(parse("finance-ai-goals")),
    budgets: migrateLegacyBudgets(parse("finance-ai-budgets")),
  };
}
