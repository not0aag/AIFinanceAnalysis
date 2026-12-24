import OpenAI from "openai";
import { getOpenAIModel, isOpenAIConfigured, parseEnv } from "@/lib/env";

let client: OpenAI | null = null;

export function getOpenAIClient(): OpenAI | null {
  if (!isOpenAIConfigured()) return null;
  if (!client) {
    const env = parseEnv();
    client = new OpenAI({ apiKey: env.OPENAI_API_KEY });
  }
  return client;
}

export function getModelName(): string {
  return getOpenAIModel();
}
