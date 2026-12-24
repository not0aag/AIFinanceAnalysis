import { NextResponse } from "next/server";
import { isErrorResponse, requireUser } from "@/lib/auth";
import { handleRouteError } from "@/lib/api";
import { getPrisma } from "@/lib/prisma";
import { mapTransaction } from "@/lib/data/mappers";
import { transactionsToCsv } from "@/lib/csv";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const user = await requireUser();
    if (isErrorResponse(user)) return user;
    const transactions = await getPrisma().transaction.findMany({
      where: { userId: user.id },
      orderBy: { date: "desc" },
    });
    const csv = transactionsToCsv(transactions.map(mapTransaction));
    return new NextResponse(csv, {
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": 'attachment; filename="finance-ai-transactions.csv"',
      },
    });
  } catch (error) {
    return handleRouteError(error);
  }
}
