import { NextResponse } from "next/server";
import { isErrorResponse, requireUser } from "@/lib/auth";
import { handleRouteError, readJson } from "@/lib/api";
import { getPrisma } from "@/lib/prisma";
import { mapGoal } from "@/lib/data/mappers";
import { goalInputSchema } from "@/lib/validation";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const user = await requireUser();
    if (isErrorResponse(user)) return user;
    const goals = await getPrisma().goal.findMany({
      where: { userId: user.id },
      include: { contributions: true },
    });
    return NextResponse.json(goals.map(mapGoal));
  } catch (error) {
    return handleRouteError(error);
  }
}

export async function POST(request: Request) {
  try {
    const user = await requireUser();
    if (isErrorResponse(user)) return user;
    const body = goalInputSchema.parse(await readJson(request));
    const created = await getPrisma().goal.create({
      data: {
        userId: user.id,
        name: body.name,
        targetCents: body.targetCents,
        currentCents: body.currentCents ?? 0,
        deadline: new Date(body.deadline),
        category: body.category,
        priority: body.priority,
        notes: body.notes,
      },
      include: { contributions: true },
    });
    return NextResponse.json(mapGoal(created), { status: 201 });
  } catch (error) {
    return handleRouteError(error);
  }
}
