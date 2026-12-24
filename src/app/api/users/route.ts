import { NextResponse } from "next/server";
import { isErrorResponse, requireUser } from "@/lib/auth";
import { handleRouteError } from "@/lib/api";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const user = await requireUser();
    if (isErrorResponse(user)) return user;
    return NextResponse.json({ id: user.id, email: user.email, name: user.name });
  } catch (error) {
    return handleRouteError(error);
  }
}

export async function POST() {
  return NextResponse.json(
    { error: "User accounts are created through authentication, not this endpoint." },
    { status: 405 },
  );
}
