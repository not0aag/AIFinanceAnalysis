"use client";

import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import type {
  AppStatus,
  Budget,
  FinanceSnapshot,
  Goal,
  Transaction,
  UserSettings,
} from "@/types/finance";
import { loadDemoSnapshot, persistSnapshot, resetDemoData } from "@/lib/data/demo-store";
import { DEMO_CHECKING_ID, DEMO_USER_ID } from "@/lib/data/seed";
import { createId } from "@/lib/utils";
import { toast } from "sonner";

interface FinanceContextValue extends FinanceSnapshot {
  status: AppStatus | null;
  loading: boolean;
  refresh: () => Promise<void>;
  addTransaction: (
    input: Omit<Transaction, "id" | "userId" | "createdAt" | "updatedAt" | "accountId"> & {
      accountId?: string;
    },
  ) => Promise<void>;
  updateTransaction: (id: string, patch: Partial<Transaction>) => Promise<void>;
  deleteTransaction: (id: string) => Promise<void>;
  importTransactions: (transactions: Transaction[]) => Promise<void>;
  addBudget: (input: Omit<Budget, "id" | "userId" | "createdAt" | "updatedAt">) => Promise<void>;
  updateBudget: (id: string, patch: Partial<Budget>) => Promise<void>;
  deleteBudget: (id: string) => Promise<void>;
  addGoal: (
    input: Omit<Goal, "id" | "userId" | "createdAt" | "updatedAt" | "contributions">,
  ) => Promise<void>;
  contributeToGoal: (id: string, amountCents: number, note?: string) => Promise<void>;
  deleteGoal: (id: string) => Promise<void>;
  updateSettings: (patch: Partial<UserSettings>) => Promise<void>;
  resetDemo: () => Promise<void>;
}

const FinanceContext = createContext<FinanceContextValue | null>(null);

const emptySnapshot: FinanceSnapshot = {
  accounts: [],
  transactions: [],
  budgets: [],
  goals: [],
  settings: {
    currency: "USD",
    locale: "en-US",
    theme: "system",
    monthlyIncomeCents: 0,
    emergencyFundCents: 0,
    displayName: "You",
    email: "",
  },
};

export function FinanceProvider({ children }: { children: React.ReactNode }) {
  const [status, setStatus] = useState<AppStatus | null>(null);
  const [snapshot, setSnapshot] = useState<FinanceSnapshot>(emptySnapshot);
  const [loading, setLoading] = useState(true);
  const snapshotRef = useRef(snapshot);
  snapshotRef.current = snapshot;
  const loadGeneration = useRef(0);
  const loadingRef = useRef(loading);
  loadingRef.current = loading;

  const persistIfDemo = useCallback(
    async (updater: (current: FinanceSnapshot) => FinanceSnapshot) => {
      const started = Date.now();
      while (loadingRef.current && Date.now() - started < 5000) {
        await new Promise((resolve) => setTimeout(resolve, 25));
      }
      const next = updater(snapshotRef.current);
      snapshotRef.current = next;
      setSnapshot(next);
      if (!status || status.demoMode) {
        await persistSnapshot(next);
      }
    },
    [status],
  );

  const refresh = useCallback(async () => {
    const generation = ++loadGeneration.current;
    setLoading(true);
    try {
      const health = (await fetch("/api/health").then((res) => res.json())) as AppStatus;
      if (generation !== loadGeneration.current) return;
      setStatus(health);
      if (health.demoMode) {
        const loaded = await loadDemoSnapshot();
        if (generation !== loadGeneration.current) return;
        snapshotRef.current = loaded;
        setSnapshot(loaded);
      } else {
        const response = await fetch("/api/snapshot");
        if (!response.ok) throw new Error("Unable to load your finances");
        const loaded = (await response.json()) as FinanceSnapshot;
        if (generation !== loadGeneration.current) return;
        snapshotRef.current = loaded;
        setSnapshot(loaded);
      }
    } catch (error) {
      console.error(error);
      toast.error("Could not load financial data");
    } finally {
      if (generation === loadGeneration.current) setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const addTransaction: FinanceContextValue["addTransaction"] = async (input) => {
    if (status && !status.demoMode) {
      const response = await fetch("/api/transactions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(input),
      });
      if (!response.ok) throw new Error("Failed to save transaction");
      await refresh();
      return;
    }
    const now = new Date().toISOString();
    const transaction: Transaction = {
      ...input,
      id: createId("txn"),
      userId: DEMO_USER_ID,
      accountId: input.accountId ?? DEMO_CHECKING_ID,
      tags: input.tags ?? [],
      createdAt: now,
      updatedAt: now,
    };
    await persistIfDemo((current) => ({
      ...current,
      transactions: [transaction, ...current.transactions],
    }));
  };

  const updateTransaction = async (id: string, patch: Partial<Transaction>) => {
    if (status && !status.demoMode) {
      const response = await fetch(`/api/transactions/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(patch),
      });
      if (!response.ok) throw new Error("Failed to update transaction");
      await refresh();
      return;
    }
    await persistIfDemo((current) => ({
      ...current,
      transactions: current.transactions.map((item) =>
        item.id === id ? { ...item, ...patch, updatedAt: new Date().toISOString() } : item,
      ),
    }));
  };

  const deleteTransaction = async (id: string) => {
    if (status && !status.demoMode) {
      const response = await fetch(`/api/transactions/${id}`, { method: "DELETE" });
      if (!response.ok) throw new Error("Failed to delete transaction");
      await refresh();
      return;
    }
    await persistIfDemo((current) => ({
      ...current,
      transactions: current.transactions.filter((item) => item.id !== id),
    }));
  };

  const importTransactions = async (transactions: Transaction[]) => {
    if (status && !status.demoMode) {
      await refresh();
      return;
    }
    await persistIfDemo((current) => ({
      ...current,
      transactions: [...transactions, ...current.transactions],
    }));
  };

  const addBudget: FinanceContextValue["addBudget"] = async (input) => {
    if (status && !status.demoMode) {
      const response = await fetch("/api/budgets", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(input),
      });
      if (!response.ok) throw new Error("Failed to save budget");
      await refresh();
      return;
    }
    const now = new Date().toISOString();
    await persistIfDemo((current) => ({
      ...current,
      budgets: [
        ...current.budgets,
        { ...input, id: createId("bdg"), userId: DEMO_USER_ID, createdAt: now, updatedAt: now },
      ],
    }));
  };

  const updateBudget = async (id: string, patch: Partial<Budget>) => {
    if (status && !status.demoMode) {
      await fetch(`/api/budgets/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(patch),
      });
      await refresh();
      return;
    }
    await persistIfDemo((current) => ({
      ...current,
      budgets: current.budgets.map((item) => (item.id === id ? { ...item, ...patch } : item)),
    }));
  };

  const deleteBudget = async (id: string) => {
    if (status && !status.demoMode) {
      await fetch(`/api/budgets/${id}`, { method: "DELETE" });
      await refresh();
      return;
    }
    await persistIfDemo((current) => ({
      ...current,
      budgets: current.budgets.filter((item) => item.id !== id),
    }));
  };

  const addGoal: FinanceContextValue["addGoal"] = async (input) => {
    if (status && !status.demoMode) {
      const response = await fetch("/api/goals", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(input),
      });
      if (!response.ok) throw new Error("Failed to save goal");
      await refresh();
      return;
    }
    const now = new Date().toISOString();
    await persistIfDemo((current) => ({
      ...current,
      goals: [
        ...current.goals,
        {
          ...input,
          id: createId("goal"),
          userId: DEMO_USER_ID,
          contributions: [],
          createdAt: now,
          updatedAt: now,
        },
      ],
    }));
  };

  const contributeToGoal = async (id: string, amountCents: number, note?: string) => {
    if (status && !status.demoMode) {
      await fetch(`/api/goals/${id}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ amountCents, note }),
      });
      await refresh();
      return;
    }
    await persistIfDemo((current) => ({
      ...current,
      goals: current.goals.map((goal) =>
        goal.id === id
          ? {
              ...goal,
              currentCents: goal.currentCents + amountCents,
              contributions: [
                ...goal.contributions,
                {
                  id: createId("gcon"),
                  goalId: id,
                  amountCents,
                  date: new Date().toISOString(),
                  note,
                },
              ],
            }
          : goal,
      ),
    }));
  };

  const deleteGoal = async (id: string) => {
    if (status && !status.demoMode) {
      await fetch(`/api/goals/${id}`, { method: "DELETE" });
      await refresh();
      return;
    }
    await persistIfDemo((current) => ({
      ...current,
      goals: current.goals.filter((item) => item.id !== id),
    }));
  };

  const updateSettings = async (patch: Partial<UserSettings>) => {
    if (status && !status.demoMode) {
      await fetch("/api/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(patch),
      });
      await refresh();
      return;
    }
    await persistIfDemo((current) => ({ ...current, settings: { ...current.settings, ...patch } }));
  };

  const resetDemo = async () => {
    const next = await resetDemoData();
    setSnapshot(next);
  };

  const value: FinanceContextValue = {
    ...snapshot,
    status,
    loading,
    refresh,
    addTransaction,
    updateTransaction,
    deleteTransaction,
    importTransactions,
    addBudget,
    updateBudget,
    deleteBudget,
    addGoal,
    contributeToGoal,
    deleteGoal,
    updateSettings,
    resetDemo,
  };

  return <FinanceContext.Provider value={value}>{children}</FinanceContext.Provider>;
}

export function useFinance() {
  const context = useContext(FinanceContext);
  if (!context) throw new Error("useFinance must be used within FinanceProvider");
  return context;
}
