import { NextResponse } from "next/server";
import { isErrorResponse, requireUser } from "@/lib/auth";
import { handleRouteError, readJson } from "@/lib/api";
import { getPrisma } from "@/lib/prisma";
import { mapSettings } from "@/lib/data/mappers";
import { settingsInputSchema } from "@/lib/validation";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const user = await requireUser();
    if (isErrorResponse(user)) return user;
    const settings = await getPrisma().settings.findUnique({ where: { userId: user.id } });
    return NextResponse.json(mapSettings(settings, user));
  } catch (error) {
    return handleRouteError(error);
  }
}

export async function PATCH(request: Request) {
  try {
    const user = await requireUser();
    if (isErrorResponse(user)) return user;
    const body = settingsInputSchema.parse(await readJson(request));
    const prisma = getPrisma();
    if (body.displayName) {
      await prisma.user.update({ where: { id: user.id }, data: { name: body.displayName } });
    }
    const settings = await prisma.settings.upsert({
      where: { userId: user.id },
      update: {
        currency: body.currency,
        locale: body.locale,
        theme: body.theme,
        monthlyIncomeCents: body.monthlyIncomeCents,
        emergencyFundCents: body.emergencyFundCents,
      },
      create: {
        userId: user.id,
        currency: body.currency ?? "USD",
        locale: body.locale ?? "en-US",
        theme: body.theme ?? "system",
        monthlyIncomeCents: body.monthlyIncomeCents ?? 0,
        emergencyFundCents: body.emergencyFundCents ?? 0,
      },
    });
    return NextResponse.json(
      mapSettings(settings, { ...user, name: body.displayName ?? user.name }),
    );
  } catch (error) {
    return handleRouteError(error);
  }
}
