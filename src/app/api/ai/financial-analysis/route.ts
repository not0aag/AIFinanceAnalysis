import { NextResponse } from "next/server";
import { handleRouteError } from "@/lib/api";
import { isDemoMode } from "@/lib/env";
import { getSessionUser } from "@/lib/auth";
import { getPrisma } from "@/lib/prisma";
import { mapBudget, mapGoal, mapSettings, mapTransaction } from "@/lib/data/mappers";
import { calculateHealthScore } from "@/lib/analytics/health-score";
import { detectAnomalies } from "@/lib/analytics/anomalies";
import { forecastSpending } from "@/lib/analytics/forecast";
import { detectRecurringCharges } from "@/lib/analytics/recurring";
import { buildLocalInsights } from "@/lib/analytics/insights";
import { generateDemoSnapshot } from "@/lib/data/seed";
import { clientKey, rateLimit } from "@/lib/rate-limit";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  try {
    const limited = rateLimit(clientKey(request, "analysis"), 15);
    if (!limited.ok) return NextResponse.json({ error: "Rate limit exceeded" }, { status: 429 });
    const context = await loadContext();
    return NextResponse.json({
      source: "local",
      health: calculateHealthScore(
        context.transactions,
        context.budgets,
        context.goals,
        context.settings,
      ),
      forecast: forecastSpending(context.transactions),
      anomalies: detectAnomalies(context.transactions),
      recurring: detectRecurringCharges(context.transactions),
      insights: buildLocalInsights(
        context.transactions,
        context.budgets,
        context.goals,
        context.settings,
      ),
    });
  } catch (error) {
    return handleRouteError(error);
  }
}

async function loadContext() {
  if (isDemoMode()) return generateDemoSnapshot();
  const user = await getSessionUser();
  if (!user) throw new Error("Authentication required");
  const prisma = getPrisma();
  const [transactions, budgets, goals, settings] = await Promise.all([
    prisma.transaction.findMany({ where: { userId: user.id } }),
    prisma.budget.findMany({ where: { userId: user.id } }),
    prisma.goal.findMany({ where: { userId: user.id }, include: { contributions: true } }),
    prisma.settings.findUnique({ where: { userId: user.id } }),
  ]);
  return {
    transactions: transactions.map(mapTransaction),
    budgets: budgets.map(mapBudget),
    goals: goals.map(mapGoal),
    settings: mapSettings(settings, user),
  };
}
