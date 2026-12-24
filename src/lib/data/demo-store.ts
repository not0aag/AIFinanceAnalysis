import { openDB, type DBSchema, type IDBPDatabase } from "idb";
import type {
  Account,
  Budget,
  FinanceSnapshot,
  Goal,
  Transaction,
  UserSettings,
} from "@/types/finance";
import { generateDemoSnapshot } from "@/lib/data/seed";
import { readLegacyLocalStorage } from "@/lib/data/migration";

interface FinanceDB extends DBSchema {
  accounts: { key: string; value: Account };
  transactions: { key: string; value: Transaction };
  budgets: { key: string; value: Budget };
  goals: { key: string; value: Goal };
  meta: { key: string; value: { key: string; value: unknown } };
}

const DB_NAME = "finance-ai";
const DB_VERSION = 1;

let dbPromise: Promise<IDBPDatabase<FinanceDB>> | null = null;

function getDb() {
  if (!dbPromise) {
    dbPromise = openDB<FinanceDB>(DB_NAME, DB_VERSION, {
      upgrade(db) {
        db.createObjectStore("accounts", { keyPath: "id" });
        db.createObjectStore("transactions", { keyPath: "id" });
        db.createObjectStore("budgets", { keyPath: "id" });
        db.createObjectStore("goals", { keyPath: "id" });
        db.createObjectStore("meta", { keyPath: "key" });
      },
    });
  }
  return dbPromise;
}

async function replaceAll<T extends { id: string }>(
  store: "accounts" | "transactions" | "budgets" | "goals",
  values: T[],
) {
  const db = await getDb();
  const tx = db.transaction(store, "readwrite");
  await tx.store.clear();
  for (const value of values) {
    await tx.store.put(value as never);
  }
  await tx.done;
}

export async function loadDemoSnapshot(): Promise<FinanceSnapshot> {
  const db = await getDb();
  const seeded = await db.get("meta", "seeded");
  if (!seeded) {
    const legacy =
      typeof localStorage === "undefined"
        ? { transactions: [], goals: [], budgets: [] }
        : readLegacyLocalStorage(localStorage);
    const snapshot = generateDemoSnapshot();
    if (legacy.transactions.length > 0)
      snapshot.transactions = [...snapshot.transactions, ...legacy.transactions];
    if (legacy.goals.length > 0) snapshot.goals = [...legacy.goals, ...snapshot.goals];
    if (legacy.budgets.length > 0) snapshot.budgets = [...snapshot.budgets, ...legacy.budgets];
    await persistSnapshot(snapshot);
    await db.put("meta", { key: "seeded", value: true });
    return snapshot;
  }

  const [accounts, transactions, budgets, goals, settingsRow] = await Promise.all([
    db.getAll("accounts"),
    db.getAll("transactions"),
    db.getAll("budgets"),
    db.getAll("goals"),
    db.get("meta", "settings"),
  ]);

  const fallback = generateDemoSnapshot();
  return {
    accounts: accounts.length ? accounts : fallback.accounts,
    transactions: transactions.sort((a, b) => b.date.localeCompare(a.date)),
    budgets,
    goals,
    settings: (settingsRow?.value as UserSettings | undefined) ?? fallback.settings,
  };
}

export async function persistSnapshot(snapshot: FinanceSnapshot): Promise<void> {
  const db = await getDb();
  await replaceAll("accounts", snapshot.accounts);
  await replaceAll("transactions", snapshot.transactions);
  await replaceAll("budgets", snapshot.budgets);
  await replaceAll("goals", snapshot.goals);
  await db.put("meta", { key: "settings", value: snapshot.settings });
}

export async function resetDemoData(): Promise<FinanceSnapshot> {
  const snapshot = generateDemoSnapshot();
  await persistSnapshot(snapshot);
  const db = await getDb();
  await db.put("meta", { key: "seeded", value: true });
  return snapshot;
}

export async function clearDemoDb(): Promise<void> {
  const db = await getDb();
  await Promise.all([
    db.clear("accounts"),
    db.clear("transactions"),
    db.clear("budgets"),
    db.clear("goals"),
    db.clear("meta"),
  ]);
}
