import { NextResponse } from "next/server";
import { isErrorResponse, requireUser } from "@/lib/auth";
import { handleRouteError, readJson } from "@/lib/api";
import { getPrisma } from "@/lib/prisma";
import { mapGoal } from "@/lib/data/mappers";
import { goalContributionSchema, goalInputSchema } from "@/lib/validation";

export const dynamic = "force-dynamic";

export async function PATCH(request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    const user = await requireUser();
    if (isErrorResponse(user)) return user;
    const { id } = await context.params;
    const body = goalInputSchema.partial().parse(await readJson(request));
    const prisma = getPrisma();
    const existing = await prisma.goal.findFirst({ where: { id, userId: user.id } });
    if (!existing) return NextResponse.json({ error: "Goal not found" }, { status: 404 });
    const updated = await prisma.goal.update({
      where: { id },
      data: {
        name: body.name,
        targetCents: body.targetCents,
        currentCents: body.currentCents,
        deadline: body.deadline ? new Date(body.deadline) : undefined,
        category: body.category,
        priority: body.priority,
        notes: body.notes,
      },
      include: { contributions: true },
    });
    return NextResponse.json(mapGoal(updated));
  } catch (error) {
    return handleRouteError(error);
  }
}

export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    const user = await requireUser();
    if (isErrorResponse(user)) return user;
    const { id } = await context.params;
    const body = goalContributionSchema.parse(await readJson(request));
    const prisma = getPrisma();
    const existing = await prisma.goal.findFirst({ where: { id, userId: user.id } });
    if (!existing) return NextResponse.json({ error: "Goal not found" }, { status: 404 });
    await prisma.goalContribution.create({
      data: {
        goalId: id,
        amountCents: body.amountCents,
        date: body.date ? new Date(body.date) : new Date(),
        note: body.note,
      },
    });
    const updated = await prisma.goal.update({
      where: { id },
      data: { currentCents: existing.currentCents + body.amountCents },
      include: { contributions: true },
    });
    return NextResponse.json(mapGoal(updated));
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
    const existing = await prisma.goal.findFirst({ where: { id, userId: user.id } });
    if (!existing) return NextResponse.json({ error: "Goal not found" }, { status: 404 });
    await prisma.goal.delete({ where: { id } });
    return NextResponse.json({ ok: true });
  } catch (error) {
    return handleRouteError(error);
  }
}
