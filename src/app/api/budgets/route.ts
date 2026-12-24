import { NextResponse } from "next/server";
import { isErrorResponse, requireUser } from "@/lib/auth";
import { handleRouteError, readJson } from "@/lib/api";
import { getPrisma } from "@/lib/prisma";
import { mapBudget } from "@/lib/data/mappers";
import { budgetInputSchema } from "@/lib/validation";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const user = await requireUser();
    if (isErrorResponse(user)) return user;
    const budgets = await getPrisma().budget.findMany({ where: { userId: user.id } });
    return NextResponse.json(budgets.map(mapBudget));
  } catch (error) {
    return handleRouteError(error);
  }
}

export async function POST(request: Request) {
  try {
    const user = await requireUser();
    if (isErrorResponse(user)) return user;
    const body = budgetInputSchema.parse(await readJson(request));
    const created = await getPrisma().budget.create({
      data: {
        userId: user.id,
        category: body.category,
        amountCents: body.amountCents,
        period: body.period,
        rollover: body.rollover ?? false,
        alertAt: body.alertAt ?? 80,
        startDate: body.startDate ? new Date(body.startDate) : new Date(),
      },
    });
    return NextResponse.json(mapBudget(created), { status: 201 });
  } catch (error) {
    return handleRouteError(error);
  }
}
