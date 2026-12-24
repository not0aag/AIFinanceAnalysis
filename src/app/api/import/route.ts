import { NextResponse } from "next/server";
import { isErrorResponse, requireUser } from "@/lib/auth";
import { handleRouteError, readJson } from "@/lib/api";
import { getPrisma } from "@/lib/prisma";
import { previewMappedRows, previewToTransactions } from "@/lib/csv";
import { z } from "zod";

export const dynamic = "force-dynamic";

const importSchema = z.object({
  rows: z.array(z.record(z.string())),
  mapping: z.object({
    date: z.string(),
    description: z.string(),
    amount: z.string(),
    category: z.string().optional(),
    type: z.string().optional(),
    merchant: z.string().optional(),
    notes: z.string().optional(),
  }),
});

export async function POST(request: Request) {
  try {
    const user = await requireUser();
    if (isErrorResponse(user)) return user;
    const body = importSchema.parse(await readJson(request));
    const prisma = getPrisma();
    const [account, existing] = await Promise.all([
      prisma.account.findFirst({ where: { userId: user.id } }),
      prisma.transaction.findMany({ where: { userId: user.id } }),
    ]);
    if (!account) return NextResponse.json({ error: "No account found" }, { status: 400 });

    const preview = previewMappedRows(
      body.rows,
      body.mapping,
      existing.map((item) => ({
        id: item.id,
        userId: item.userId,
        accountId: item.accountId,
        amountCents: item.amountCents,
        description: item.description,
        merchant: item.merchant ?? undefined,
        category: item.category,
        date: item.date.toISOString(),
        type: item.type as "income" | "expense",
        notes: item.notes ?? undefined,
        tags: item.tags,
        recurring: item.recurring,
        createdAt: item.createdAt.toISOString(),
        updatedAt: item.updatedAt.toISOString(),
      })),
    );
    const transactions = previewToTransactions(preview, user.id, account.id);
    if (transactions.length > 0) {
      await prisma.transaction.createMany({
        data: transactions.map((item) => ({
          userId: user.id,
          accountId: account.id,
          amountCents: item.amountCents,
          description: item.description,
          merchant: item.merchant,
          category: item.category,
          date: new Date(item.date),
          type: item.type,
          notes: item.notes,
          tags: item.tags,
          recurring: false,
        })),
      });
    }
    return NextResponse.json({
      imported: transactions.length,
      skipped: preview.length - transactions.length,
    });
  } catch (error) {
    return handleRouteError(error);
  }
}
