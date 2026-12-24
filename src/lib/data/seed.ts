import type {
  Account,
  Budget,
  FinanceSnapshot,
  Goal,
  Transaction,
  UserSettings,
} from "@/types/finance";
import { createId } from "@/lib/utils";

export const DEMO_USER_ID = "demo-user";
export const DEMO_CHECKING_ID = "acct-checking";
export const DEMO_SAVINGS_ID = "acct-savings";

function mulberry32(seed: number) {
  return function next() {
    let t = (seed += 0x6d2b79f5);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function isoDate(year: number, month: number, day: number): string {
  return new Date(Date.UTC(year, month, day, 12, 0, 0)).toISOString();
}

function pick<T>(rng: () => number, items: T[]): T {
  return items[Math.floor(rng() * items.length)] as T;
}

export function createDemoSettings(): UserSettings {
  return {
    currency: "USD",
    locale: "en-US",
    theme: "system",
    monthlyIncomeCents: 620_000,
    emergencyFundCents: 1_240_000,
    displayName: "Maya Chen",
    email: "maya@financeai.demo",
  };
}

export function createDemoAccounts(now = new Date()): Account[] {
  const stamp = now.toISOString();
  return [
    {
      id: DEMO_CHECKING_ID,
      userId: DEMO_USER_ID,
      name: "Everyday Checking",
      type: "checking",
      balanceCents: 486_250,
      createdAt: stamp,
      updatedAt: stamp,
    },
    {
      id: DEMO_SAVINGS_ID,
      userId: DEMO_USER_ID,
      name: "Emergency Savings",
      type: "savings",
      balanceCents: 1_240_000,
      createdAt: stamp,
      updatedAt: stamp,
    },
  ];
}

export function generateDemoSnapshot(now = new Date()): FinanceSnapshot {
  const rng = mulberry32(20261224);
  const transactions: Transaction[] = [];
  const monthsBack = 9;

  const pushTx = (
    date: string,
    description: string,
    amountCents: number,
    category: string,
    type: "income" | "expense",
    merchant?: string,
    recurring = false,
    accountId = DEMO_CHECKING_ID,
  ) => {
    transactions.push({
      id: createId("txn"),
      userId: DEMO_USER_ID,
      accountId,
      amountCents,
      description,
      merchant,
      category,
      date,
      type,
      notes: undefined,
      tags: recurring ? ["recurring"] : [],
      recurring,
      createdAt: date,
      updatedAt: date,
    });
  };

  for (let offset = monthsBack; offset >= 0; offset -= 1) {
    const cursor = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - offset, 1));
    const year = cursor.getUTCFullYear();
    const month = cursor.getUTCMonth();
    const lastDay = new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
    const isCurrent = offset === 0;
    const dayCap = isCurrent ? Math.min(now.getUTCDate(), lastDay) : lastDay;

    if (dayCap >= 1) {
      pushTx(
        isoDate(year, month, 1),
        "Payroll deposit",
        620_000,
        "Salary",
        "income",
        "Northwind Labs",
        true,
      );
      pushTx(
        isoDate(year, month, 1),
        "Rent payment",
        185_000,
        "Housing",
        "expense",
        "Cedar Court Apartments",
        true,
      );
    }
    if (dayCap >= 2) {
      pushTx(
        isoDate(year, month, 2),
        "Transfer to savings",
        80_000,
        "Savings",
        "expense",
        "Emergency Savings",
        true,
        DEMO_SAVINGS_ID,
      );
    }
    if (dayCap >= 3) {
      pushTx(
        isoDate(year, month, 3),
        "Netflix",
        1_599,
        "Subscriptions",
        "expense",
        "Netflix",
        true,
      );
      pushTx(
        isoDate(year, month, 3),
        "Spotify",
        1_199,
        "Subscriptions",
        "expense",
        "Spotify",
        true,
      );
    }
    if (dayCap >= 5) {
      pushTx(
        isoDate(year, month, 5),
        "Gym membership",
        4_900,
        "Subscriptions",
        "expense",
        "Atlas Fitness",
        true,
      );
      pushTx(
        isoDate(year, month, 6),
        "Electric bill",
        8_400 + Math.round(rng() * 1800),
        "Utilities",
        "expense",
        "Austin Energy",
        true,
      );
      pushTx(
        isoDate(year, month, 7),
        "Internet",
        7_999,
        "Utilities",
        "expense",
        "Google Fiber",
        true,
      );
    }
    if (dayCap >= 8) {
      pushTx(
        isoDate(year, month, 8),
        "Car insurance",
        12_400,
        "Insurance",
        "expense",
        "Geico",
        true,
      );
    }

    const groceryDays = [4, 11, 18, 25].filter((day) => day <= dayCap);
    for (const day of groceryDays) {
      pushTx(
        isoDate(year, month, day),
        "Weekly groceries",
        7_200 + Math.round(rng() * 3800),
        "Groceries",
        "expense",
        pick(rng, ["Trader Joe's", "H-E-B", "Whole Foods"]),
      );
    }

    const diningDays = [6, 9, 13, 16, 20, 23, 27].filter((day) => day <= dayCap);
    for (const day of diningDays) {
      pushTx(
        isoDate(year, month, day),
        pick(rng, ["Dinner out", "Coffee", "Lunch", "Takeout"]),
        1_200 + Math.round(rng() * 4200),
        "Food & Dining",
        "expense",
        pick(rng, ["Starbucks", "Chipotle", "Local Bistro", "DoorDash"]),
      );
    }

    const transitDays = [5, 12, 19, 26].filter((day) => day <= dayCap);
    for (const day of transitDays) {
      pushTx(
        isoDate(year, month, day),
        pick(rng, ["Rideshare", "Fuel", "Transit pass"]),
        1_800 + Math.round(rng() * 3600),
        "Transportation",
        "expense",
        pick(rng, ["Uber", "Shell", "CapMetro"]),
      );
    }

    if (dayCap >= 14) {
      pushTx(
        isoDate(year, month, 14),
        "Household shopping",
        3_400 + Math.round(rng() * 5000),
        "Shopping",
        "expense",
        pick(rng, ["Amazon", "Target"]),
      );
    }
    if (dayCap >= 21) {
      pushTx(
        isoDate(year, month, 21),
        pick(rng, ["Movie night", "Concert tickets", "Game purchase"]),
        2_200 + Math.round(rng() * 4500),
        "Entertainment",
        "expense",
        pick(rng, ["Alamo Drafthouse", "Steam", "Ticketmaster"]),
      );
    }
    if (offset === 4 && dayCap >= 17) {
      pushTx(isoDate(year, month, 17), "Weekend flight", 42_800, "Travel", "expense", "Southwest");
      pushTx(isoDate(year, month, 18), "Hotel stay", 31_200, "Travel", "expense", "Marriott");
    }
    if (offset === 2 && dayCap >= 10) {
      pushTx(
        isoDate(year, month, 10),
        "Dental cleaning",
        18_500,
        "Healthcare",
        "expense",
        "Bright Smile Dental",
      );
    }
    if (offset === 1 && dayCap >= 22) {
      pushTx(
        isoDate(year, month, 22),
        "Freelance project",
        95_000,
        "Freelance",
        "income",
        "Studio North",
      );
    }
    if (isCurrent && dayCap >= 9) {
      pushTx(isoDate(year, month, 9), "Pharmacy", 2_740, "Healthcare", "expense", "CVS");
    }
  }

  transactions.sort((a, b) => a.date.localeCompare(b.date));

  const stamp = now.toISOString();
  const monthStart = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1)).toISOString();

  const budgets: Budget[] = [
    budget("Housing", 185_000, monthStart, stamp),
    budget("Groceries", 45_000, monthStart, stamp),
    budget("Food & Dining", 28_000, monthStart, stamp),
    budget("Transportation", 16_000, monthStart, stamp),
    budget("Subscriptions", 9_000, monthStart, stamp),
    budget("Entertainment", 12_000, monthStart, stamp, true),
    budget("Shopping", 15_000, monthStart, stamp),
  ];

  const goals: Goal[] = [
    goal(
      "Emergency fund",
      1_800_000,
      1_240_000,
      addMonths(now, 8),
      "savings",
      "high",
      stamp,
      [
        { amountCents: 80_000, monthsAgo: 3 },
        { amountCents: 80_000, monthsAgo: 2 },
        { amountCents: 80_000, monthsAgo: 1 },
      ],
      now,
    ),
    goal(
      "Japan trip",
      450_000,
      168_000,
      addMonths(now, 6),
      "purchase",
      "medium",
      stamp,
      [
        { amountCents: 40_000, monthsAgo: 2 },
        { amountCents: 48_000, monthsAgo: 1 },
      ],
      now,
    ),
    goal(
      "Pay off card",
      220_000,
      90_000,
      addMonths(now, 5),
      "debt",
      "high",
      stamp,
      [
        { amountCents: 30_000, monthsAgo: 2 },
        { amountCents: 30_000, monthsAgo: 1 },
      ],
      now,
    ),
  ];

  return {
    accounts: createDemoAccounts(now),
    transactions,
    budgets,
    goals,
    settings: createDemoSettings(),
  };
}

function budget(
  category: string,
  amountCents: number,
  startDate: string,
  stamp: string,
  rollover = false,
): Budget {
  return {
    id: createId("bdg"),
    userId: DEMO_USER_ID,
    category,
    amountCents,
    period: "monthly",
    rollover,
    alertAt: 80,
    startDate,
    createdAt: stamp,
    updatedAt: stamp,
  };
}

function addMonths(now: Date, months: number): string {
  const date = new Date(now);
  date.setMonth(date.getMonth() + months);
  return date.toISOString();
}

function goal(
  name: string,
  targetCents: number,
  currentCents: number,
  deadline: string,
  category: Goal["category"],
  priority: Goal["priority"],
  stamp: string,
  contributions: { amountCents: number; monthsAgo: number }[],
  now: Date,
): Goal {
  const id = createId("goal");
  return {
    id,
    userId: DEMO_USER_ID,
    name,
    targetCents,
    currentCents,
    deadline,
    category,
    priority,
    contributions: contributions.map((item) => {
      const date = new Date(now);
      date.setMonth(date.getMonth() - item.monthsAgo);
      return {
        id: createId("gcon"),
        goalId: id,
        amountCents: item.amountCents,
        date: date.toISOString(),
      };
    }),
    createdAt: stamp,
    updatedAt: stamp,
  };
}
