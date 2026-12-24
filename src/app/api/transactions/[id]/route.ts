import { NextResponse } from "next/server";
import { isErrorResponse, requireUser } from "@/lib/auth";
import { handleRouteError, readJson } from "@/lib/api";
import { getPrisma } from "@/lib/prisma";
import { mapTransaction } from "@/lib/data/mappers";
import { transactionUpdateSchema } from "@/lib/validation";

export const dynamic = "force-dynamic";

export async function PATCH(request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    const user = await requireUser();
    if (isErrorResponse(user)) return user;
    const { id } = await context.params;
    const body = transactionUpdateSchema.parse(await readJson(request));
    const prisma = getPrisma();
    const existing = await prisma.transaction.findFirst({ where: { id, userId: user.id } });
    if (!existing) return NextResponse.json({ error: "Transaction not found" }, { status: 404 });

    const updated = await prisma.transaction.update({
      where: { id },
      data: {
        amountCents: body.amountCents,
        description: body.description,
        merchant: body.merchant,
        category: body.category,
        date: body.date ? new Date(body.date) : undefined,
        type: body.type,
        notes: body.notes,
        tags: body.tags,
        recurring: body.recurring,
      },
    });
    return NextResponse.json(mapTransaction(updated));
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
    const existing = await prisma.transaction.findFirst({ where: { id, userId: user.id } });
    if (!existing) return NextResponse.json({ error: "Transaction not found" }, { status: 404 });
    await prisma.transaction.delete({ where: { id } });
    return NextResponse.json({ ok: true });
  } catch (error) {
    return handleRouteError(error);
  }
}
