import { describe, expect, it } from "vitest";
import { sanitizeText, transactionInputSchema, validateEmail } from "@/lib/validation";
import { rateLimit } from "@/lib/rate-limit";
import { cn, createId } from "@/lib/utils";
import { isExpenseCategory } from "@/lib/categories";

describe("validation and helpers", () => {
  it("accepts a valid transaction payload", () => {
    const parsed = transactionInputSchema.parse({
      amountCents: 1299,
      description: "Coffee",
      category: "Food & Dining",
      date: "2026-06-01",
      type: "expense",
    });
    expect(parsed.amountCents).toBe(1299);
  });

  it("validates emails and sanitizes text", () => {
    expect(validateEmail("maya@example.com")).toBe(true);
    expect(sanitizeText("<script>hi</script>")).toBe("scripthi/script");
  });

  it("rate limits repeated keys", () => {
    const key = `test-${Date.now()}`;
    expect(rateLimit(key, 1).ok).toBe(true);
    expect(rateLimit(key, 1).ok).toBe(false);
  });

  it("creates ids and class names", () => {
    expect(createId("txn").startsWith("txn_")).toBe(true);
    expect(cn("a", false && "b", "c")).toContain("a");
    expect(isExpenseCategory("Housing")).toBe(true);
  });
});
