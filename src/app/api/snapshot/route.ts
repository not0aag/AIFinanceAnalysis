import { NextResponse } from "next/server";
import { isErrorResponse, requireUser } from "@/lib/auth";
import { handleRouteError } from "@/lib/api";
import { getPrisma } from "@/lib/prisma";
import { mapAccount, mapBudget, mapGoal, mapSettings, mapTransaction } from "@/lib/data/mappers";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const user = await requireUser();
    if (isErrorResponse(user)) return user;
    const prisma = getPrisma();
    const [accounts, transactions, budgets, goals, settings] = await Promise.all([
      prisma.account.findMany({ where: { userId: user.id } }),
      prisma.transaction.findMany({ where: { userId: user.id }, orderBy: { date: "desc" } }),
      prisma.budget.findMany({ where: { userId: user.id } }),
      prisma.goal.findMany({ where: { userId: user.id }, include: { contributions: true } }),
      prisma.settings.findUnique({ where: { userId: user.id } }),
    ]);

    return NextResponse.json({
      accounts: accounts.map(mapAccount),
      transactions: transactions.map(mapTransaction),
      budgets: budgets.map(mapBudget),
      goals: goals.map(mapGoal),
      settings: mapSettings(settings, user),
    });
  } catch (error) {
    return handleRouteError(error);
  }
}
