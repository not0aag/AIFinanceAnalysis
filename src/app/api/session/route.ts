import { NextResponse } from "next/server";
import { getPublicRuntimeConfig } from "@/lib/env";
import { getSessionUser } from "@/lib/auth";
import { handleRouteError } from "@/lib/api";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const config = getPublicRuntimeConfig();
    if (config.demoMode) {
      return NextResponse.json({ ...config, user: null });
    }
    const user = await getSessionUser();
    return NextResponse.json({ ...config, user });
  } catch (error) {
    return handleRouteError(error);
  }
}
