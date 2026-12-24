import type { Account, Budget, Goal, Transaction, UserSettings } from "@/types/finance";

export function mapAccount(account: {
  id: string;
  userId: string;
  name: string;
  type: string;
  balanceCents: number;
  createdAt: Date;
  updatedAt: Date;
}): Account {
  return {
    id: account.id,
    userId: account.userId,
    name: account.name,
    type: account.type as Account["type"],
    balanceCents: account.balanceCents,
    createdAt: account.createdAt.toISOString(),
    updatedAt: account.updatedAt.toISOString(),
  };
}

export function mapTransaction(transaction: {
  id: string;
  userId: string;
  accountId: string;
  amountCents: number;
  description: string;
  merchant: string | null;
  category: string;
  date: Date;
  type: string;
  notes: string | null;
  tags: string[];
  recurring: boolean;
  createdAt: Date;
  updatedAt: Date;
}): Transaction {
  return {
    id: transaction.id,
    userId: transaction.userId,
    accountId: transaction.accountId,
    amountCents: transaction.amountCents,
    description: transaction.description,
    merchant: transaction.merchant ?? undefined,
    category: transaction.category,
    date: transaction.date.toISOString(),
    type: transaction.type as Transaction["type"],
    notes: transaction.notes ?? undefined,
    tags: transaction.tags,
    recurring: transaction.recurring,
    createdAt: transaction.createdAt.toISOString(),
    updatedAt: transaction.updatedAt.toISOString(),
  };
}

export function mapBudget(budget: {
  id: string;
  userId: string;
  category: string;
  amountCents: number;
  period: string;
  rollover: boolean;
  alertAt: number;
  startDate: Date;
  endDate: Date | null;
  createdAt: Date;
  updatedAt: Date;
}): Budget {
  return {
    id: budget.id,
    userId: budget.userId,
    category: budget.category,
    amountCents: budget.amountCents,
    period: budget.period as Budget["period"],
    rollover: budget.rollover,
    alertAt: budget.alertAt,
    startDate: budget.startDate.toISOString(),
    endDate: budget.endDate?.toISOString(),
    createdAt: budget.createdAt.toISOString(),
    updatedAt: budget.updatedAt.toISOString(),
  };
}

export function mapGoal(goal: {
  id: string;
  userId: string;
  name: string;
  targetCents: number;
  currentCents: number;
  deadline: Date;
  category: string;
  priority: string;
  notes: string | null;
  createdAt: Date;
  updatedAt: Date;
  contributions: {
    id: string;
    goalId: string;
    amountCents: number;
    date: Date;
    note: string | null;
  }[];
}): Goal {
  return {
    id: goal.id,
    userId: goal.userId,
    name: goal.name,
    targetCents: goal.targetCents,
    currentCents: goal.currentCents,
    deadline: goal.deadline.toISOString(),
    category: goal.category as Goal["category"],
    priority: goal.priority as Goal["priority"],
    notes: goal.notes ?? undefined,
    contributions: goal.contributions.map((item) => ({
      id: item.id,
      goalId: item.goalId,
      amountCents: item.amountCents,
      date: item.date.toISOString(),
      note: item.note ?? undefined,
    })),
    createdAt: goal.createdAt.toISOString(),
    updatedAt: goal.updatedAt.toISOString(),
  };
}

export function mapSettings(
  settings: {
    currency: string;
    locale: string;
    theme: string;
    monthlyIncomeCents: number;
    emergencyFundCents: number;
  } | null,
  user: { email: string; name: string | null },
): UserSettings {
  return {
    currency: settings?.currency ?? "USD",
    locale: settings?.locale ?? "en-US",
    theme: (settings?.theme as UserSettings["theme"]) ?? "system",
    monthlyIncomeCents: settings?.monthlyIncomeCents ?? 0,
    emergencyFundCents: settings?.emergencyFundCents ?? 0,
    displayName: user.name ?? user.email.split("@")[0] ?? "You",
    email: user.email,
  };
}
