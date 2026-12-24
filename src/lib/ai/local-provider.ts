import { categorizeLocally } from "@/lib/analytics/categorize";
import { buildLocalInsights } from "@/lib/analytics/insights";
import { answerLocally, type ChatContext } from "@/lib/ai/chat";
import type { Insight } from "@/types/finance";

export const localProvider = {
  name: "local" as const,
  categorize(description: string, merchant?: string) {
    return categorizeLocally(description, merchant);
  },
  insights(context: ChatContext): Insight[] {
    return buildLocalInsights(
      context.transactions,
      context.budgets,
      context.goals,
      context.settings,
    );
  },
  chat(message: string, context: ChatContext) {
    return {
      source: "local" as const,
      content: answerLocally(message, context),
    };
  },
};
