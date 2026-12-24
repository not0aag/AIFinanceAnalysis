import { NextResponse } from "next/server";
import { isErrorResponse, requireUser } from "@/lib/auth";
import { handleRouteError, readJson } from "@/lib/api";
import { getPrisma } from "@/lib/prisma";
import { mapTransaction } from "@/lib/data/mappers";
import { transactionInputSchema } from "@/lib/validation";
import { categorizeLocally } from "@/lib/analytics/categorize";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const user = await requireUser();
    if (isErrorResponse(user)) return user;
    const transactions = await getPrisma().transaction.findMany({
      where: { userId: user.id },
      orderBy: { date: "desc" },
    });
    return NextResponse.json(transactions.map(mapTransaction));
  } catch (error) {
    return handleRouteError(error);
  }
}

export async function POST(request: Request) {
  try {
    const user = await requireUser();
    if (isErrorResponse(user)) return user;
    const body = transactionInputSchema.parse(await readJson(request));
    const prisma = getPrisma();
    const account =
      (body.accountId
        ? await prisma.account.findFirst({ where: { id: body.accountId, userId: user.id } })
        : await prisma.account.findFirst({ where: { userId: user.id } })) ?? null;
    if (!account) {
      return NextResponse.json({ error: "No account found for this user" }, { status: 400 });
    }

    const created = await prisma.transaction.create({
      data: {
        userId: user.id,
        accountId: account.id,
        amountCents: body.amountCents,
        description: body.description,
        merchant: body.merchant,
        category: body.category || categorizeLocally(body.description, body.merchant),
        date: new Date(body.date),
        type: body.type,
        notes: body.notes,
        tags: body.tags ?? [],
        recurring: body.recurring ?? false,
      },
    });
    return NextResponse.json(mapTransaction(created), { status: 201 });
  } catch (error) {
    return handleRouteError(error);
  }
}
