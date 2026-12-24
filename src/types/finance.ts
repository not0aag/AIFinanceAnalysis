export type TransactionType = "income" | "expense";
export type BudgetPeriod = "weekly" | "monthly";
export type GoalCategory = "savings" | "debt" | "investment" | "purchase" | "other";
export type GoalPriority = "low" | "medium" | "high";
export type InsightType =
  "warning" | "opportunity" | "achievement" | "prediction" | "recommendation";
export type InsightImpact = "high" | "medium" | "low";
export type InsightSource = "local" | "ai";
export type RecurringCadence = "weekly" | "biweekly" | "monthly" | "yearly";
export type AppMode = "demo" | "authenticated";

export interface Account {
  id: string;
  userId: string;
  name: string;
  type: "checking" | "savings" | "credit";
  balanceCents: number;
  createdAt: string;
  updatedAt: string;
}

export interface Transaction {
  id: string;
  userId: string;
  accountId: string;
  amountCents: number;
  description: string;
  merchant?: string;
  category: string;
  date: string;
  type: TransactionType;
  notes?: string;
  tags: string[];
  recurring: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface Budget {
  id: string;
  userId: string;
  category: string;
  amountCents: number;
  period: BudgetPeriod;
  rollover: boolean;
  alertAt: number;
  startDate: string;
  endDate?: string;
  createdAt: string;
  updatedAt: string;
}

export interface GoalContribution {
  id: string;
  goalId: string;
  amountCents: number;
  date: string;
  note?: string;
}

export interface Goal {
  id: string;
  userId: string;
  name: string;
  targetCents: number;
  currentCents: number;
  deadline: string;
  category: GoalCategory;
  priority: GoalPriority;
  notes?: string;
  contributions: GoalContribution[];
  createdAt: string;
  updatedAt: string;
}

export interface Insight {
  id: string;
  userId: string;
  type: InsightType;
  title: string;
  content: string;
  source: InsightSource;
  impact: InsightImpact;
  actionItems: string[];
  potentialSavingsCents?: number;
  createdAt: string;
}

export interface RecurringCharge {
  id: string;
  merchant: string;
  category: string;
  amountCents: number;
  cadence: RecurringCadence;
  lastSeen: string;
  nextDate: string;
  occurrences: number;
  confidence: number;
  transactionIds: string[];
}

export interface UserSettings {
  currency: string;
  locale: string;
  theme: "light" | "dark" | "system";
  monthlyIncomeCents: number;
  emergencyFundCents: number;
  displayName: string;
  email: string;
}

export interface FinanceSnapshot {
  accounts: Account[];
  transactions: Transaction[];
  budgets: Budget[];
  goals: Goal[];
  settings: UserSettings;
}

export interface HealthScoreBreakdown {
  key: string;
  label: string;
  score: number;
  max: number;
  detail: string;
}

export interface HealthScore {
  score: number;
  grade: "Excellent" | "Good" | "Fair" | "Needs attention";
  breakdown: HealthScoreBreakdown[];
  summary: string;
}

export interface CategoryForecast {
  category: string;
  nextMonthCents: number;
  lowCents: number;
  highCents: number;
  confidence: number;
  trend: "increasing" | "decreasing" | "stable";
}

export interface SpendingForecast {
  nextMonthCents: number;
  lowCents: number;
  highCents: number;
  confidence: number;
  byCategory: CategoryForecast[];
  history: { month: string; amountCents: number }[];
}

export interface Anomaly {
  transactionId: string;
  category: string;
  amountCents: number;
  zScore: number;
  reason: string;
  severity: "high" | "medium" | "low";
}

export interface FinancialMetrics {
  incomeCents: number;
  expenseCents: number;
  netCents: number;
  savingsRate: number;
  incomeChange: number;
  expenseChange: number;
  netChange: number;
  topCategory: string;
  transactionCount: number;
  averageExpenseCents: number;
}

export interface AppStatus {
  mode: AppMode;
  demoMode: boolean;
  databaseConfigured: boolean;
  supabaseConfigured: boolean;
  openaiConfigured: boolean;
  aiSource: InsightSource;
}
