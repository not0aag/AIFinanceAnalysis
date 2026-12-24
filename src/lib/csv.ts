import Papa from "papaparse";
import type { Transaction } from "@/types/finance";
import { categorizeLocally } from "@/lib/analytics/categorize";
import { parseAmountToCents } from "@/lib/money";
import { csvMappingSchema } from "@/lib/validation";
import { createId } from "@/lib/utils";

export interface CsvPreviewRow {
  date: string;
  description: string;
  amountCents: number;
  category: string;
  type: "income" | "expense";
  merchant?: string;
  notes?: string;
  duplicate: boolean;
}

export interface CsvParseResult {
  headers: string[];
  rows: Record<string, string>[];
}

export function parseCsvText(text: string): CsvParseResult {
  const parsed = Papa.parse<Record<string, string>>(text, {
    header: true,
    skipEmptyLines: true,
    transformHeader: (header) => header.trim(),
  });
  const headers = parsed.meta.fields?.filter(Boolean) ?? [];
  return { headers, rows: parsed.data };
}

export function guessMapping(headers: string[]) {
  const find = (...candidates: string[]) =>
    headers.find((header) =>
      candidates.some((candidate) => header.toLowerCase().includes(candidate)),
    );

  return {
    date: find("date", "posted", "time") ?? headers[0] ?? "",
    description: find("description", "memo", "name", "payee") ?? headers[1] ?? "",
    amount: find("amount", "value", "debit") ?? headers[2] ?? "",
    category: find("category"),
    type: find("type", "direction"),
    merchant: find("merchant", "payee"),
    notes: find("note", "memo"),
  };
}

export function fingerprint(row: {
  date: string;
  description: string;
  amountCents: number;
}): string {
  return `${row.date.slice(0, 10)}|${row.description.trim().toLowerCase()}|${row.amountCents}`;
}

export function previewMappedRows(
  rows: Record<string, string>[],
  mappingInput: unknown,
  existing: Transaction[],
): CsvPreviewRow[] {
  const mapping = csvMappingSchema.parse(mappingInput);
  const existingKeys = new Set(
    existing.map((transaction) =>
      fingerprint({
        date: transaction.date,
        description: transaction.description,
        amountCents:
          transaction.type === "expense" ? -transaction.amountCents : transaction.amountCents,
      }),
    ),
  );

  return rows
    .map((row) => {
      const rawAmount = row[mapping.amount] ?? "0";
      const signedCents = parseAmountToCents(rawAmount);
      const explicitType = row[mapping.type ?? ""]?.toLowerCase();
      const type: "income" | "expense" =
        explicitType === "income" || explicitType === "credit"
          ? "income"
          : explicitType === "expense" || explicitType === "debit"
            ? "expense"
            : signedCents < 0
              ? "expense"
              : signedCents > 0 && /income|payroll|salary/i.test(row[mapping.description] ?? "")
                ? "income"
                : signedCents < 0
                  ? "expense"
                  : "expense";
      const amountCents = Math.abs(signedCents);
      const description = (row[mapping.description] ?? "").trim();
      const dateValue = row[mapping.date] ?? "";
      const parsedDate = new Date(dateValue);
      const date = Number.isNaN(parsedDate.getTime())
        ? new Date().toISOString()
        : parsedDate.toISOString();
      const merchant = mapping.merchant ? row[mapping.merchant] : undefined;
      const category =
        (mapping.category ? row[mapping.category] : undefined)?.trim() ||
        categorizeLocally(description, merchant);
      const preview: CsvPreviewRow = {
        date,
        description,
        amountCents,
        category,
        type:
          signedCents > 0 && type === "expense" && /deposit|payroll|salary/i.test(description)
            ? "income"
            : type,
        merchant: merchant?.trim() || undefined,
        notes: mapping.notes ? row[mapping.notes] : undefined,
        duplicate: false,
      };
      const signed = preview.type === "expense" ? -preview.amountCents : preview.amountCents;
      preview.duplicate = existingKeys.has(fingerprint({ date, description, amountCents: signed }));
      return preview;
    })
    .filter((row) => row.description && row.amountCents > 0);
}

export function previewToTransactions(
  rows: CsvPreviewRow[],
  userId: string,
  accountId: string,
): Transaction[] {
  const now = new Date().toISOString();
  return rows
    .filter((row) => !row.duplicate)
    .map((row) => ({
      id: createId("txn"),
      userId,
      accountId,
      amountCents: row.amountCents,
      description: row.description,
      merchant: row.merchant,
      category: row.category,
      date: row.date,
      type: row.type,
      notes: row.notes,
      tags: ["imported"],
      recurring: false,
      createdAt: now,
      updatedAt: now,
    }));
}

export function transactionsToCsv(transactions: Transaction[]): string {
  return Papa.unparse(
    transactions.map((transaction) => ({
      date: transaction.date.slice(0, 10),
      description: transaction.description,
      merchant: transaction.merchant ?? "",
      category: transaction.category,
      type: transaction.type,
      amount: (
        (transaction.type === "expense" ? -transaction.amountCents : transaction.amountCents) / 100
      ).toFixed(2),
      notes: transaction.notes ?? "",
      tags: transaction.tags.join("|"),
    })),
  );
}

export function downloadTextFile(
  filename: string,
  content: string,
  mime = "text/csv;charset=utf-8",
) {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}
