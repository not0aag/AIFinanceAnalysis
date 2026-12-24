import { NextResponse } from "next/server";
import { handleRouteError, readJson } from "@/lib/api";
import { chatInputSchema } from "@/lib/validation";
import { isDemoMode, isOpenAIConfigured } from "@/lib/env";
import { getSessionUser } from "@/lib/auth";
import { getPrisma } from "@/lib/prisma";
import { mapBudget, mapGoal, mapSettings, mapTransaction } from "@/lib/data/mappers";
import { answerLocally, buildGroundedPrompt } from "@/lib/ai/chat";
import { getOpenAIClient, getModelName } from "@/lib/openai";
import { clientKey, rateLimit } from "@/lib/rate-limit";
import { generateDemoSnapshot } from "@/lib/data/seed";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  try {
    const limited = rateLimit(clientKey(request, "chat"), 20);
    if (!limited.ok) return NextResponse.json({ error: "Rate limit exceeded" }, { status: 429 });
    const body = chatInputSchema.parse(await readJson(request));

    const context = await loadChatContext();
    const local = answerLocally(body.message, context);

    if (!isOpenAIConfigured()) {
      return NextResponse.json({ content: local, source: "local" });
    }

    try {
      const client = getOpenAIClient();
      const completion = await client!.chat.completions.create({
        model: getModelName(),
        temperature: 0.4,
        messages: [
          {
            role: "system",
            content:
              "You are Finance AI, a careful personal-finance assistant. Use the provided computed figures. Be concise and specific.",
          },
          ...(body.history ?? []).map((item) => ({ role: item.role, content: item.content })),
          { role: "user", content: buildGroundedPrompt(body.message, context) },
        ],
      });
      const content = completion.choices[0]?.message?.content?.trim() || local;
      return NextResponse.json({ content, source: "ai" });
    } catch {
      return NextResponse.json({ content: local, source: "local", fallback: true });
    }
  } catch (error) {
    return handleRouteError(error);
  }
}

async function loadChatContext() {
  if (isDemoMode()) {
    const snapshot = generateDemoSnapshot();
    return snapshot;
  }
  const user = await getSessionUser();
  if (!user) {
    throw new Error("Authentication required");
  }
  const prisma = getPrisma();
  const [transactions, budgets, goals, settings] = await Promise.all([
    prisma.transaction.findMany({ where: { userId: user.id } }),
    prisma.budget.findMany({ where: { userId: user.id } }),
    prisma.goal.findMany({ where: { userId: user.id }, include: { contributions: true } }),
    prisma.settings.findUnique({ where: { userId: user.id } }),
  ]);
  return {
    transactions: transactions.map(mapTransaction),
    budgets: budgets.map(mapBudget),
    goals: goals.map(mapGoal),
    settings: mapSettings(settings, user),
  };
}
