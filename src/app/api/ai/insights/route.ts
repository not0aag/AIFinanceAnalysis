import { NextResponse } from "next/server";
import { handleRouteError } from "@/lib/api";
import { isDemoMode, isOpenAIConfigured } from "@/lib/env";
import { getSessionUser } from "@/lib/auth";
import { getPrisma } from "@/lib/prisma";
import { mapBudget, mapGoal, mapSettings, mapTransaction } from "@/lib/data/mappers";
import { buildLocalInsights } from "@/lib/analytics/insights";
import { generateDemoSnapshot } from "@/lib/data/seed";
import { getOpenAIClient, getModelName } from "@/lib/openai";
import { extractJsonPayload } from "@/lib/ai/json";
import { clientKey, rateLimit } from "@/lib/rate-limit";
import { z } from "zod";

export const dynamic = "force-dynamic";

const aiInsightSchema = z.array(
  z.object({
    type: z.enum(["warning", "opportunity", "achievement", "prediction", "recommendation"]),
    title: z.string(),
    content: z.string(),
    impact: z.enum(["high", "medium", "low"]),
    actionItems: z.array(z.string()).optional(),
  }),
);

export async function POST(request: Request) {
  try {
    const limited = rateLimit(clientKey(request, "insights"), 15);
    if (!limited.ok) return NextResponse.json({ error: "Rate limit exceeded" }, { status: 429 });
    const context = await loadContext();
    const local = buildLocalInsights(
      context.transactions,
      context.budgets,
      context.goals,
      context.settings,
    );

    if (!isOpenAIConfigured()) {
      return NextResponse.json({ insights: local, source: "local" });
    }

    try {
      const client = getOpenAIClient();
      const completion = await client!.chat.completions.create({
        model: getModelName(),
        temperature: 0.3,
        messages: [
          {
            role: "system",
            content:
              'Return JSON array of insights: [{"type":"recommendation","title":"...","content":"...","impact":"medium","actionItems":["..."]}]',
          },
          {
            role: "user",
            content: JSON.stringify({
              metricsHint: local.map((item) => item.title),
              transactionCount: context.transactions.length,
            }),
          },
        ],
      });
      const parsed = aiInsightSchema.parse(
        extractJsonPayload(completion.choices[0]?.message?.content ?? "[]"),
      );
      return NextResponse.json({
        insights: parsed.map((item, index) => ({
          id: `ai_${index}`,
          userId: "ai",
          source: "ai" as const,
          createdAt: new Date().toISOString(),
          actionItems: item.actionItems ?? [],
          ...item,
        })),
        source: "ai",
      });
    } catch {
      return NextResponse.json({ insights: local, source: "local", fallback: true });
    }
  } catch (error) {
    return handleRouteError(error);
  }
}

async function loadContext() {
  if (isDemoMode()) return generateDemoSnapshot();
  const user = await getSessionUser();
  if (!user) throw new Error("Authentication required");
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
