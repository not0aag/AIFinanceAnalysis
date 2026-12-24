import type { Budget, Goal, Transaction, UserSettings } from "@/types/finance";
import { calculateFinancialMetrics, groupByCategory } from "@/lib/finance-utils";
import { calculateHealthScore } from "@/lib/analytics/health-score";
import { detectRecurringCharges } from "@/lib/analytics/recurring";
import { forecastSpending } from "@/lib/analytics/forecast";
import { formatCents } from "@/lib/money";

export interface ChatContext {
  transactions: Transaction[];
  budgets: Budget[];
  goals: Goal[];
  settings: UserSettings;
}

export function answerLocally(message: string, context: ChatContext): string {
  const question = message.toLowerCase();
  const { transactions, budgets, goals, settings } = context;
  const metrics = calculateFinancialMetrics(transactions, "month");
  const money = (cents: number) => formatCents(cents, settings.currency, settings.locale);

  if (transactions.length === 0) {
    return "I do not have any transactions yet. Add one or import a CSV and I can walk through spending, budgets, and forecasts.";
  }

  if (
    /(last|latest|recent).*(transaction|purchase|charge)/.test(question) ||
    question.includes("last transaction")
  ) {
    const last = [...transactions].sort((a, b) => b.date.localeCompare(a.date))[0];
    if (!last) return "No transactions are available yet.";
    const sign = last.type === "income" ? "+" : "-";
    return `Your latest transaction was ${sign}${money(last.amountCents)} for ${last.description} in ${last.category} on ${new Date(last.date).toLocaleDateString(settings.locale)}.`;
  }

  if (/(health|score)/.test(question)) {
    const health = calculateHealthScore(transactions, budgets, goals, settings);
    return `${health.summary} The weakest area is ${[...health.breakdown].sort((a, b) => a.score / a.max - b.score / b.max)[0]?.label ?? "savings"}.`;
  }

  if (/(forecast|next month|predict)/.test(question)) {
    const forecast = forecastSpending(transactions);
    return `I expect about ${money(forecast.nextMonthCents)} in expenses next month, with a likely range of ${money(forecast.lowCents)} to ${money(forecast.highCents)}. Confidence is ${forecast.confidence}%.`;
  }

  if (/(subscription|recurring|netflix|spotify)/.test(question)) {
    const charges = detectRecurringCharges(transactions);
    if (charges.length === 0)
      return "I have not found repeating charges yet. Recurring detection needs at least three similar payments.";
    return `I found ${charges.length} recurring charges. The largest is ${charges[0]?.merchant} at ${money(charges[0]?.amountCents ?? 0)} ${charges[0]?.cadence}.`;
  }

  if (/(budget)/.test(question)) {
    if (budgets.length === 0)
      return "You have not created budgets yet. Start with Housing, Groceries, and Dining — those usually move the needle first.";
    return `You have ${budgets.length} budgets. This month you spent ${money(metrics.expenseCents)} against income of ${money(metrics.incomeCents)}.`;
  }

  if (/(goal|save for|emergency)/.test(question)) {
    if (goals.length === 0)
      return "No goals are set yet. An emergency fund covering three to six months of expenses is a strong first target.";
    const top = [...goals].sort(
      (a, b) => b.currentCents / b.targetCents - a.currentCents / a.targetCents,
    )[0];
    return `You are tracking ${goals.length} goals. ${top?.name} is furthest along at ${Math.round(((top?.currentCents ?? 0) / (top?.targetCents || 1)) * 100)}%.`;
  }

  if (/(save|saving|improv|cut back|reduce)/.test(question)) {
    const categories = Object.entries(groupByCategory(transactions)).sort((a, b) => b[1] - a[1]);
    const top = categories[0];
    if (!top)
      return "Track a few weeks of expenses and I can point to the easiest savings opportunities.";
    return `Your largest expense category overall is ${top[0]} at ${money(top[1])}. Cutting that category by 15% would free about ${money(Math.round(top[1] * 0.15))}. This month your savings rate is ${metrics.savingsRate.toFixed(1)}%.`;
  }

  if (/(spend|expense|spent)/.test(question)) {
    return `This month you spent ${money(metrics.expenseCents)} across ${metrics.transactionCount} transactions. ${metrics.topCategory} is the top category.`;
  }

  if (/(income|earn|paycheck|salary)/.test(question)) {
    return `This month income is ${money(metrics.incomeCents)}. After expenses of ${money(metrics.expenseCents)}, net cash flow is ${money(metrics.netCents)}.`;
  }

  return `I can see ${transactions.length} transactions. This month: income ${money(metrics.incomeCents)}, expenses ${money(metrics.expenseCents)}, savings rate ${metrics.savingsRate.toFixed(1)}%. Ask about spending, forecasts, subscriptions, budgets, or your health score.`;
}

export function buildGroundedPrompt(message: string, context: ChatContext): string {
  const metrics = calculateFinancialMetrics(context.transactions, "month");
  const health = calculateHealthScore(
    context.transactions,
    context.budgets,
    context.goals,
    context.settings,
  );
  const forecast = forecastSpending(context.transactions);
  return [
    "Use only these computed figures. Do not invent balances.",
    `Income this month: ${metrics.incomeCents} cents`,
    `Expenses this month: ${metrics.expenseCents} cents`,
    `Savings rate: ${metrics.savingsRate.toFixed(1)}%`,
    `Health score: ${health.score}`,
    `Forecast next month: ${forecast.nextMonthCents} cents`,
    `Transaction count: ${context.transactions.length}`,
    `User question: ${message}`,
  ].join("\n");
}
