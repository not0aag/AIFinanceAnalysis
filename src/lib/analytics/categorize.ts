import { CATEGORY_KEYWORDS } from "@/lib/categories";

export function categorizeLocally(description: string, merchant?: string): string {
  const haystack = `${merchant ?? ""} ${description}`.toLowerCase();
  let best: { category: string; score: number } | null = null;

  for (const [category, keywords] of Object.entries(CATEGORY_KEYWORDS)) {
    const score = keywords.reduce(
      (total, keyword) => (haystack.includes(keyword) ? total + keyword.length : total),
      0,
    );
    if (score > 0 && (!best || score > best.score)) {
      best = { category, score };
    }
  }

  if (best) return best.category;
  if (/(payroll|salary|deposit|paycheck)/i.test(haystack)) return "Salary";
  return "Other";
}

export function inferTransactionType(
  amountCents: number,
  category?: string,
  explicit?: "income" | "expense",
): "income" | "expense" {
  if (explicit) return explicit;
  if (amountCents < 0) return "expense";
  if (
    category &&
    ["Salary", "Freelance", "Investments", "Refunds", "Other Income"].includes(category)
  ) {
    return "income";
  }
  return amountCents > 0 && explicit === undefined && category?.toLowerCase().includes("income")
    ? "income"
    : amountCents < 0
      ? "expense"
      : "expense";
}
