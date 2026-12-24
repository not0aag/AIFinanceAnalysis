import { describe, expect, it } from "vitest";
import {
  getOpenAIModel,
  getPublicRuntimeConfig,
  isDatabaseConfigured,
  isDemoMode,
  isOpenAIConfigured,
  isPlaceholderValue,
  isSupabaseConfigured,
} from "@/lib/env";

describe("env", () => {
  it("treats missing and placeholder values as unconfigured", () => {
    expect(isPlaceholderValue(undefined)).toBe(true);
    expect(isPlaceholderValue("https://placeholder.supabase.co")).toBe(true);
    expect(isDemoMode({})).toBe(true);
    expect(isDatabaseConfigured({})).toBe(false);
    expect(isSupabaseConfigured({})).toBe(false);
    expect(isOpenAIConfigured({ OPENAI_API_KEY: "dummy-key-for-build" })).toBe(false);
  });

  it("detects a fully configured authenticated runtime", () => {
    const source = {
      DATABASE_URL: "postgresql://finance:secret@localhost:5432/finance",
      NEXT_PUBLIC_SUPABASE_URL: "https://abcd.supabase.co",
      NEXT_PUBLIC_SUPABASE_ANON_KEY: "anon-real-key",
      OPENAI_API_KEY: "sk-live-example",
      OPENAI_MODEL: "gpt-4o-mini",
    };
    expect(isDemoMode(source)).toBe(false);
    expect(isOpenAIConfigured(source)).toBe(true);
    expect(getOpenAIModel(source)).toBe("gpt-4o-mini");
    expect(getPublicRuntimeConfig(source).aiSource).toBe("ai");
  });
});
