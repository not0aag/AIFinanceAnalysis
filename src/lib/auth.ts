import { NextResponse } from "next/server";
import { isDemoMode, isSupabaseConfigured } from "@/lib/env";
import { getPrisma } from "@/lib/prisma";
import { createClient } from "@/lib/supabase/server";

export interface SessionUser {
  id: string;
  email: string;
  name: string | null;
}

export async function getSessionUser(): Promise<SessionUser | null> {
  if (isDemoMode() || !isSupabaseConfigured()) return null;

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user?.email) return null;

  const prisma = getPrisma();
  const record = await prisma.user.upsert({
    where: { email: user.email },
    update: {
      supabaseId: user.id,
      name: user.user_metadata?.name ?? user.email.split("@")[0],
    },
    create: {
      email: user.email,
      supabaseId: user.id,
      name: user.user_metadata?.name ?? user.email.split("@")[0],
      settings: { create: {} },
      accounts: {
        create: [
          { name: "Checking", type: "checking", balanceCents: 0 },
          { name: "Savings", type: "savings", balanceCents: 0 },
        ],
      },
    },
  });

  return { id: record.id, email: record.email, name: record.name };
}

export async function requireUser(): Promise<SessionUser | NextResponse> {
  if (isDemoMode()) {
    return NextResponse.json(
      {
        error:
          "This endpoint requires authenticated server mode. Demo mode stores data in the browser.",
      },
      { status: 401 },
    );
  }

  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: "Authentication required" }, { status: 401 });
  }
  return user;
}

export function isErrorResponse(value: SessionUser | NextResponse): value is NextResponse {
  return value instanceof NextResponse;
}
