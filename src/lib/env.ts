import { z } from "zod";

const optionalString = z
  .string()
  .optional()
  .transform((value) => {
    const trimmed = value?.trim();
    return trimmed ? trimmed : undefined;
  });

const envSchema = z.object({
  DATABASE_URL: optionalString,
  NEXT_PUBLIC_SUPABASE_URL: optionalString,
  NEXT_PUBLIC_SUPABASE_ANON_KEY: optionalString,
  OPENAI_API_KEY: optionalString,
  OPENAI_MODEL: optionalString,
  NODE_ENV: z.enum(["development", "test", "production"]).optional(),
});

export type ParsedEnv = z.infer<typeof envSchema>;

const PLACEHOLDER_MARKERS = [
  "placeholder",
  "your_",
  "your-",
  "example.supabase",
  "dummy-key",
  "changeme",
  "replace-me",
];

export function isPlaceholderValue(value: string | undefined): boolean {
  if (!value) return true;
  const normalized = value.toLowerCase();
  return PLACEHOLDER_MARKERS.some((marker) => normalized.includes(marker));
}

export function parseEnv(source: Record<string, string | undefined> = process.env): ParsedEnv {
  return envSchema.parse({
    DATABASE_URL: source.DATABASE_URL,
    NEXT_PUBLIC_SUPABASE_URL: source.NEXT_PUBLIC_SUPABASE_URL,
    NEXT_PUBLIC_SUPABASE_ANON_KEY: source.NEXT_PUBLIC_SUPABASE_ANON_KEY,
    OPENAI_API_KEY: source.OPENAI_API_KEY,
    OPENAI_MODEL: source.OPENAI_MODEL,
    NODE_ENV: source.NODE_ENV,
  });
}

export function isDatabaseConfigured(
  source: Record<string, string | undefined> = process.env,
): boolean {
  const env = parseEnv(source);
  return Boolean(env.DATABASE_URL) && !isPlaceholderValue(env.DATABASE_URL);
}

export function isSupabaseConfigured(
  source: Record<string, string | undefined> = process.env,
): boolean {
  const env = parseEnv(source);
  return (
    Boolean(env.NEXT_PUBLIC_SUPABASE_URL) &&
    Boolean(env.NEXT_PUBLIC_SUPABASE_ANON_KEY) &&
    !isPlaceholderValue(env.NEXT_PUBLIC_SUPABASE_URL) &&
    !isPlaceholderValue(env.NEXT_PUBLIC_SUPABASE_ANON_KEY)
  );
}

export function isOpenAIConfigured(
  source: Record<string, string | undefined> = process.env,
): boolean {
  const env = parseEnv(source);
  return Boolean(env.OPENAI_API_KEY) && !isPlaceholderValue(env.OPENAI_API_KEY);
}

export function isDemoMode(source: Record<string, string | undefined> = process.env): boolean {
  return !(isDatabaseConfigured(source) && isSupabaseConfigured(source));
}

export function getOpenAIModel(source: Record<string, string | undefined> = process.env): string {
  return parseEnv(source).OPENAI_MODEL ?? "gpt-4o-mini";
}

export function getPublicRuntimeConfig(source: Record<string, string | undefined> = process.env) {
  const demoMode = isDemoMode(source);
  return {
    demoMode,
    mode: demoMode ? ("demo" as const) : ("authenticated" as const),
    databaseConfigured: isDatabaseConfigured(source),
    supabaseConfigured: isSupabaseConfigured(source),
    openaiConfigured: isOpenAIConfigured(source),
    aiSource: isOpenAIConfigured(source) ? ("ai" as const) : ("local" as const),
  };
}
