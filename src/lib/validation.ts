import { z } from "zod";
import { ALL_CATEGORIES } from "@/lib/categories";

const isoDate = z
  .string()
  .min(1)
  .refine((value) => !Number.isNaN(Date.parse(value)), "Invalid date");

export const transactionTypeSchema = z.enum(["income", "expense"]);
export const budgetPeriodSchema = z.enum(["weekly", "monthly"]);
export const goalCategorySchema = z.enum(["savings", "debt", "investment", "purchase", "other"]);
export const goalPrioritySchema = z.enum(["low", "medium", "high"]);

export const transactionInputSchema = z.object({
  accountId: z.string().min(1).optional(),
  amountCents: z.number().int().positive().max(100_000_000),
  description: z.string().trim().min(1).max(200),
  merchant: z.string().trim().max(100).optional(),
  category: z.string().trim().min(1).max(50),
  date: isoDate,
  type: transactionTypeSchema,
  notes: z.string().trim().max(500).optional(),
  tags: z.array(z.string().trim().min(1).max(30)).max(10).optional(),
  recurring: z.boolean().optional(),
});

export const transactionUpdateSchema = transactionInputSchema.partial();

export const budgetInputSchema = z.object({
  category: z.string().trim().min(1).max(50),
  amountCents: z.number().int().positive().max(100_000_000),
  period: budgetPeriodSchema,
  rollover: z.boolean().optional(),
  alertAt: z.number().int().min(1).max(100).optional(),
  startDate: isoDate.optional(),
});

export const goalInputSchema = z.object({
  name: z.string().trim().min(1).max(80),
  targetCents: z.number().int().positive().max(1_000_000_000),
  currentCents: z.number().int().min(0).optional(),
  deadline: isoDate,
  category: goalCategorySchema,
  priority: goalPrioritySchema,
  notes: z.string().trim().max(500).optional(),
});

export const goalContributionSchema = z.object({
  amountCents: z.number().int().positive().max(100_000_000),
  date: isoDate.optional(),
  note: z.string().trim().max(200).optional(),
});

export const settingsInputSchema = z.object({
  currency: z.string().trim().min(3).max(3).optional(),
  locale: z.string().trim().min(2).max(20).optional(),
  theme: z.enum(["light", "dark", "system"]).optional(),
  monthlyIncomeCents: z.number().int().min(0).optional(),
  emergencyFundCents: z.number().int().min(0).optional(),
  displayName: z.string().trim().min(1).max(80).optional(),
});

export const chatInputSchema = z.object({
  message: z.string().trim().min(1).max(2000),
  history: z
    .array(
      z.object({
        role: z.enum(["user", "assistant"]),
        content: z.string().max(4000),
      }),
    )
    .max(20)
    .optional(),
});

export const categorizeInputSchema = z.object({
  description: z.string().trim().min(1).max(200),
  merchant: z.string().trim().max(100).optional(),
});

export const csvRowSchema = z.object({
  date: isoDate,
  description: z.string().trim().min(1),
  amountCents: z.number().int(),
  category: z.string().optional(),
  type: transactionTypeSchema.optional(),
  merchant: z.string().optional(),
  notes: z.string().optional(),
});

export const csvMappingSchema = z.object({
  date: z.string().min(1),
  description: z.string().min(1),
  amount: z.string().min(1),
  category: z.string().optional(),
  type: z.string().optional(),
  merchant: z.string().optional(),
  notes: z.string().optional(),
});

export function isKnownCategory(category: string): boolean {
  return (ALL_CATEGORIES as readonly string[]).includes(category);
}

export function validateEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

export function sanitizeText(input: string, max = 1000): string {
  return input.replace(/[<>]/g, "").trim().slice(0, max);
}
