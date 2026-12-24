import type { Budget, Goal, HealthScore, Transaction, UserSettings } from "@/types/finance";
import {
  budgetSpentCents,
  goalProgress,
  monthlyTotals,
  totalExpenseCents,
  totalIncomeCents,
} from "@/lib/finance-utils";
import { clamp } from "@/lib/money";

function gradeFor(score: number): HealthScore["grade"] {
  if (score >= 85) return "Excellent";
  if (score >= 70) return "Good";
  if (score >= 50) return "Fair";
  return "Needs attention";
}

export function calculateHealthScore(
  transactions: Transaction[],
  budgets: Budget[],
  goals: Goal[],
  settings: UserSettings,
): HealthScore {
  const months = monthlyTotals(transactions).slice(-6);
  const latest = months[months.length - 1];
  const income =
    latest?.incomeCents || settings.monthlyIncomeCents || totalIncomeCents(transactions);
  const expenses = latest?.expenseCents || totalExpenseCents(transactions);
  const savingsRate = income > 0 ? ((income - expenses) / income) * 100 : 0;
  const savingsScore = clamp(Math.round((savingsRate / 25) * 30), 0, 30);

  let budgetScore = 12;
  if (budgets.length > 0) {
    const ratios = budgets.map((budget) => {
      const spent = budgetSpentCents(budget, transactions);
      return budget.amountCents > 0 ? spent / budget.amountCents : 0;
    });
    const adherence = ratios.filter((ratio) => ratio <= 1).length / ratios.length;
    const overage = ratios.reduce((sum, ratio) => sum + Math.max(0, ratio - 1), 0) / ratios.length;
    budgetScore = clamp(Math.round(adherence * 20 - overage * 10), 0, 20);
  }

  const monthlyExpense = months.length
    ? Math.round(months.reduce((sum, row) => sum + row.expenseCents, 0) / months.length)
    : expenses;
  const emergencyMonths = monthlyExpense > 0 ? settings.emergencyFundCents / monthlyExpense : 0;
  const emergencyScore = clamp(Math.round((emergencyMonths / 6) * 20), 0, 20);

  const expenseSeries = months.map((row) => row.expenseCents);
  const avgExpense = expenseSeries.length
    ? expenseSeries.reduce((sum, value) => sum + value, 0) / expenseSeries.length
    : 0;
  const variance =
    expenseSeries.length > 1
      ? expenseSeries.reduce((sum, value) => sum + (value - avgExpense) ** 2, 0) /
        (expenseSeries.length - 1)
      : 0;
  const volatility = avgExpense > 0 ? Math.sqrt(variance) / avgExpense : 0;
  const volatilityScore = clamp(Math.round((1 - Math.min(volatility, 1)) * 15), 0, 15);

  const goalScore =
    goals.length === 0
      ? 8
      : clamp(
          Math.round(
            (goals.reduce((sum, goal) => sum + goalProgress(goal), 0) / goals.length / 100) * 15,
          ),
          0,
          15,
        );

  const score = savingsScore + budgetScore + emergencyScore + volatilityScore + goalScore;
  const breakdown = [
    {
      key: "savings",
      label: "Savings rate",
      score: savingsScore,
      max: 30,
      detail: `You saved ${savingsRate.toFixed(1)}% of income in the latest month. A 20–25% rate is a strong target.`,
    },
    {
      key: "budgets",
      label: "Budget adherence",
      score: budgetScore,
      max: 20,
      detail:
        budgets.length === 0
          ? "Add category budgets to unlock a fuller adherence score."
          : "Scores how often spending stays inside the limits you set.",
    },
    {
      key: "emergency",
      label: "Emergency fund",
      score: emergencyScore,
      max: 20,
      detail: `Current reserves cover about ${emergencyMonths.toFixed(1)} months of typical spending. Six months is the usual goal.`,
    },
    {
      key: "volatility",
      label: "Spending stability",
      score: volatilityScore,
      max: 15,
      detail: "Lower month-to-month swings make cash flow easier to plan.",
    },
    {
      key: "goals",
      label: "Goal progress",
      score: goalScore,
      max: 15,
      detail:
        goals.length === 0
          ? "Create a goal to track progress toward a concrete target."
          : "Average completion across your active goals.",
    },
  ];

  const grade = gradeFor(score);
  return {
    score,
    grade,
    breakdown,
    summary: `Financial health is ${grade.toLowerCase()} at ${score}/100, led by a ${savingsRate.toFixed(1)}% savings rate.`,
  };
}
