import { NextResponse } from "next/server";
import { handleRouteError, readJson } from "@/lib/api";
import { categorizeInputSchema } from "@/lib/validation";
import { categorizeLocally } from "@/lib/analytics/categorize";
import { getOpenAIClient, getModelName } from "@/lib/openai";
import { isOpenAIConfigured } from "@/lib/env";
import { clientKey, rateLimit } from "@/lib/rate-limit";
import { ALL_CATEGORIES } from "@/lib/categories";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  try {
    const limited = rateLimit(clientKey(request, "categorize"), 40);
    if (!limited.ok) return NextResponse.json({ error: "Rate limit exceeded" }, { status: 429 });
    const body = categorizeInputSchema.parse(await readJson(request));
    const local = categorizeLocally(body.description, body.merchant);

    if (!isOpenAIConfigured()) {
      return NextResponse.json({ category: local, source: "local" });
    }

    try {
      const client = getOpenAIClient();
      const completion = await client!.chat.completions.create({
        model: getModelName(),
        temperature: 0,
        messages: [
          {
            role: "system",
            content: `Categorize the transaction into one of: ${ALL_CATEGORIES.join(", ")}. Reply with the category name only.`,
          },
          { role: "user", content: `${body.merchant ?? ""} ${body.description}` },
        ],
      });
      const category = completion.choices[0]?.message?.content?.trim() || local;
      return NextResponse.json({
        category: (ALL_CATEGORIES as readonly string[]).includes(category) ? category : local,
        source: "ai",
      });
    } catch {
      return NextResponse.json({ category: local, source: "local", fallback: true });
    }
  } catch (error) {
    return handleRouteError(error);
  }
}
