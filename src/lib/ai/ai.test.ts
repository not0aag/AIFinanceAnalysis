import { describe, expect, it } from "vitest";
import { extractJsonPayload } from "@/lib/ai/json";
import { answerLocally } from "@/lib/ai/chat";
import { localProvider } from "@/lib/ai/local-provider";
import { generateDemoSnapshot } from "@/lib/data/seed";

describe("ai helpers", () => {
  it("parses fenced JSON from a model", () => {
    expect(extractJsonPayload('```json\n{"ok":true}\n```')).toEqual({ ok: true });
  });

  it("answers grounded questions from local analytics", () => {
    const snapshot = generateDemoSnapshot(new Date("2026-06-20T12:00:00.000Z"));
    const last = answerLocally("What was my last transaction?", snapshot);
    expect(last.toLowerCase()).toContain("latest transaction");
    expect(answerLocally("What is my health score?", snapshot)).toMatch(/health/i);
    expect(localProvider.categorize("Spotify")).toBe("Subscriptions");
    expect(localProvider.chat("Forecast next month", snapshot).source).toBe("local");
  });
});
