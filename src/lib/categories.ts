export const EXPENSE_CATEGORIES = [
  "Housing",
  "Groceries",
  "Food & Dining",
  "Transportation",
  "Utilities",
  "Subscriptions",
  "Entertainment",
  "Shopping",
  "Healthcare",
  "Travel",
  "Education",
  "Insurance",
  "Savings",
  "Other",
] as const;

export const INCOME_CATEGORIES = [
  "Salary",
  "Freelance",
  "Investments",
  "Refunds",
  "Other Income",
] as const;

export const ALL_CATEGORIES = [...INCOME_CATEGORIES, ...EXPENSE_CATEGORIES] as const;

export type ExpenseCategory = (typeof EXPENSE_CATEGORIES)[number];
export type IncomeCategory = (typeof INCOME_CATEGORIES)[number];
export type CategoryName = (typeof ALL_CATEGORIES)[number];

export const CATEGORY_COLORS: Record<string, string> = {
  Housing: "#0f766e",
  Groceries: "#059669",
  "Food & Dining": "#d97706",
  Transportation: "#2563eb",
  Utilities: "#7c3aed",
  Subscriptions: "#db2777",
  Entertainment: "#ea580c",
  Shopping: "#4f46e5",
  Healthcare: "#0891b2",
  Travel: "#0d9488",
  Education: "#65a30d",
  Insurance: "#475569",
  Savings: "#16a34a",
  Other: "#64748b",
  Salary: "#15803d",
  Freelance: "#0f766e",
  Investments: "#1d4ed8",
  Refunds: "#0369a1",
  "Other Income": "#334155",
};

export const CATEGORY_KEYWORDS: Record<string, string[]> = {
  Housing: ["rent", "mortgage", "apartment", "hoa", "landlord", "lease"],
  Groceries: [
    "grocery",
    "whole foods",
    "trader joe",
    "safeway",
    "kroger",
    "aldi",
    "costco",
    "market",
  ],
  "Food & Dining": [
    "restaurant",
    "cafe",
    "coffee",
    "starbucks",
    "doordash",
    "uber eats",
    "grubhub",
    "chipotle",
    "mcdonald",
    "pizza",
    "dining",
  ],
  Transportation: [
    "uber",
    "lyft",
    "gas",
    "shell",
    "chevron",
    "metro",
    "transit",
    "parking",
    "fuel",
  ],
  Utilities: [
    "electric",
    "water",
    "internet",
    "comcast",
    "verizon",
    "at&t",
    "utility",
    "pg&e",
    "power",
  ],
  Subscriptions: [
    "netflix",
    "spotify",
    "hulu",
    "disney",
    "icloud",
    "youtube",
    "adobe",
    "github",
    "gym",
    "membership",
  ],
  Entertainment: ["cinema", "movie", "concert", "steam", "playstation", "xbox", "ticketmaster"],
  Shopping: ["amazon", "target", "walmart", "best buy", "ikea", "nike", "store"],
  Healthcare: ["pharmacy", "cvs", "walgreens", "doctor", "clinic", "dental", "hospital", "health"],
  Travel: ["airline", "hotel", "airbnb", "united", "delta", "marriott", "booking"],
  Education: ["tuition", "udemy", "coursera", "bookstore", "course"],
  Insurance: ["insurance", "geico", "state farm", "allstate", "premium"],
  Savings: ["transfer to savings", "emergency fund", "brokerage"],
  Salary: ["payroll", "salary", "direct deposit", "paycheck"],
  Freelance: ["invoice", "freelance", "consulting", "stripe payout"],
  Investments: ["dividend", "interest", "brokerage"],
  Refunds: ["refund", "return", "reimbursement"],
};

export function isExpenseCategory(category: string): boolean {
  return (EXPENSE_CATEGORIES as readonly string[]).includes(category);
}
