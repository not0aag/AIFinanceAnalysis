import { NextResponse } from "next/server";
import { isErrorResponse, requireUser } from "@/lib/auth";
import { handleRouteError, readJson } from "@/lib/api";
import { getPrisma } from "@/lib/prisma";
import { mapBudget } from "@/lib/data/mappers";
import { budgetInputSchema } from "@/lib/validation";

export const dynamic = "force-dynamic";

export async function PATCH(request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    const user = await requireUser();
    if (isErrorResponse(user)) return user;
    const { id } = await context.params;
    const body = budgetInputSchema.partial().parse(await readJson(request));
    const prisma = getPrisma();
    const existing = await prisma.budget.findFirst({ where: { id, userId: user.id } });
    if (!existing) return NextResponse.json({ error: "Budget not found" }, { status: 404 });
    const updated = await prisma.budget.update({
      where: { id },
      data: {
        category: body.category,
        amountCents: body.amountCents,
        period: body.period,
        rollover: body.rollover,
        alertAt: body.alertAt,
        startDate: body.startDate ? new Date(body.startDate) : undefined,
      },
    });
    return NextResponse.json(mapBudget(updated));
  } catch (error) {
    return handleRouteError(error);
  }
}

export async function DELETE(_request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    const user = await requireUser();
    if (isErrorResponse(user)) return user;
    const { id } = await context.params;
    const prisma = getPrisma();
    const existing = await prisma.budget.findFirst({ where: { id, userId: user.id } });
    if (!existing) return NextResponse.json({ error: "Budget not found" }, { status: 404 });
    await prisma.budget.delete({ where: { id } });
    return NextResponse.json({ ok: true });
  } catch (error) {
    return handleRouteError(error);
  }
}
