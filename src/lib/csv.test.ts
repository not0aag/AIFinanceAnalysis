import { describe, expect, it } from "vitest";
import {
  guessMapping,
  parseCsvText,
  previewMappedRows,
  previewToTransactions,
  transactionsToCsv,
} from "@/lib/csv";
import { generateDemoSnapshot } from "@/lib/data/seed";

describe("csv", () => {
  it("parses headers and guesses a mapping", () => {
    const parsed = parseCsvText("Date,Description,Amount\n2026-06-01,Coffee,-4.50\n");
    expect(parsed.headers).toEqual(["Date", "Description", "Amount"]);
    expect(guessMapping(parsed.headers).amount).toBe("Amount");
  });

  it("previews, dedupes, and exports transactions", () => {
    const snapshot = generateDemoSnapshot(new Date("2026-06-20T12:00:00.000Z"));
    const parsed = parseCsvText("Date,Description,Amount\n2026-06-18,Neighborhood cafe,-12.40\n");
    const preview = previewMappedRows(
      parsed.rows,
      guessMapping(parsed.headers),
      snapshot.transactions,
    );
    expect(preview[0]?.category).toBe("Food & Dining");
    const imported = previewToTransactions(preview, "demo-user", "acct-checking");
    expect(imported).toHaveLength(1);
    const csv = transactionsToCsv(imported);
    expect(csv).toContain("Neighborhood cafe");
  });
});
