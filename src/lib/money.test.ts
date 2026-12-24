import { describe, expect, it } from "vitest";
import {
  centsToDollars,
  dollarsToCents,
  formatCents,
  parseAmountToCents,
  percentChange,
  sumCents,
} from "@/lib/money";

describe("money", () => {
  it("converts dollars to integer cents without float drift", () => {
    expect(dollarsToCents(19.99)).toBe(1999);
    expect(dollarsToCents(200)).toBe(20000);
    expect(centsToDollars(1999)).toBe(19.99);
  });

  it("parses currency strings", () => {
    expect(parseAmountToCents("$1,234.56")).toBe(123456);
    expect(parseAmountToCents("-42.10")).toBe(-4210);
    expect(parseAmountToCents("nope")).toBe(0);
  });

  it("formats cents for display", () => {
    expect(formatCents(123456)).toBe("$1,234.56");
    expect(formatCents(-500, "USD", "en-US", { signed: true })).toBe("-$5.00");
    expect(formatCents(500, "USD", "en-US", { signed: true })).toBe("+$5.00");
  });

  it("sums and compares values", () => {
    expect(sumCents([100, 250, 50])).toBe(400);
    expect(percentChange(120, 100)).toBe(20);
    expect(percentChange(10, 0)).toBe(100);
  });
});
