"use client";

import { useMemo, useState } from "react";
import { guessMapping, parseCsvText, previewMappedRows, previewToTransactions } from "@/lib/csv";
import { formatCents } from "@/lib/money";
import type { Transaction } from "@/types/finance";
import { Button } from "@/components/ui/button";
import { Label, Select } from "@/components/ui/input";
import { DEMO_CHECKING_ID, DEMO_USER_ID } from "@/lib/data/seed";

export function CsvImport({
  existing,
  onImport,
  onClose,
}: {
  existing: Transaction[];
  onImport: (transactions: Transaction[]) => Promise<void>;
  onClose: () => void;
}) {
  const [headers, setHeaders] = useState<string[]>([]);
  const [rows, setRows] = useState<Record<string, string>[]>([]);
  const [mapping, setMapping] = useState({
    date: "",
    description: "",
    amount: "",
    category: "",
    type: "",
    merchant: "",
    notes: "",
  });
  const [error, setError] = useState("");

  const preview = useMemo(() => {
    if (!rows.length || !mapping.date || !mapping.description || !mapping.amount) return [];
    try {
      return previewMappedRows(rows, mapping, existing);
    } catch {
      return [];
    }
  }, [rows, mapping, existing]);

  const onFile = async (file: File) => {
    const text = await file.text();
    const parsed = parseCsvText(text);
    if (!parsed.headers.length) {
      setError("Could not read any columns from that file.");
      return;
    }
    setHeaders(parsed.headers);
    setRows(parsed.rows);
    const guessed = guessMapping(parsed.headers);
    setMapping({
      date: guessed.date,
      description: guessed.description,
      amount: guessed.amount,
      category: guessed.category ?? "",
      type: guessed.type ?? "",
      merchant: guessed.merchant ?? "",
      notes: guessed.notes ?? "",
    });
    setError("");
  };

  return (
    <div className="space-y-4">
      <label
        className="flex cursor-pointer flex-col items-center rounded-2xl border border-dashed border-[var(--color-border)] p-6 text-sm"
        onDragOver={(event) => event.preventDefault()}
        onDrop={(event) => {
          event.preventDefault();
          const file = event.dataTransfer.files[0];
          if (file) void onFile(file);
        }}
      >
        Drop a CSV here or choose a file
        <input
          className="mt-3"
          type="file"
          accept=".csv,text/csv"
          onChange={(event) => {
            const file = event.target.files?.[0];
            if (file) void onFile(file);
          }}
        />
      </label>
      {error ? <p className="text-sm text-[var(--color-danger)]">{error}</p> : null}
      {headers.length > 0 ? (
        <div className="grid gap-3 sm:grid-cols-2">
          {(
            ["date", "description", "amount", "category", "type", "merchant", "notes"] as const
          ).map((field) => (
            <div key={field}>
              <Label htmlFor={`map-${field}`}>{field}</Label>
              <Select
                id={`map-${field}`}
                value={mapping[field]}
                onChange={(event) =>
                  setMapping((current) => ({ ...current, [field]: event.target.value }))
                }
              >
                <option value="">Not mapped</option>
                {headers.map((header) => (
                  <option key={header}>{header}</option>
                ))}
              </Select>
            </div>
          ))}
        </div>
      ) : null}
      {preview.length > 0 ? (
        <div className="max-h-56 overflow-auto rounded-xl border border-[var(--color-border)]">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-[var(--color-border)]">
                <th className="p-2">Date</th>
                <th className="p-2">Description</th>
                <th className="p-2">Amount</th>
                <th className="p-2">Status</th>
              </tr>
            </thead>
            <tbody>
              {preview.slice(0, 12).map((row, index) => (
                <tr
                  key={`${row.description}-${index}`}
                  className="border-b border-[var(--color-border)]"
                >
                  <td className="p-2">{row.date.slice(0, 10)}</td>
                  <td className="p-2">{row.description}</td>
                  <td className="p-2">{formatCents(row.amountCents)}</td>
                  <td className="p-2">{row.duplicate ? "Duplicate" : "Ready"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : null}
      <div className="flex justify-end gap-2">
        <Button variant="secondary" onClick={onClose}>
          Cancel
        </Button>
        <Button
          disabled={preview.filter((row) => !row.duplicate).length === 0}
          onClick={async () => {
            await onImport(previewToTransactions(preview, DEMO_USER_ID, DEMO_CHECKING_ID));
            onClose();
          }}
        >
          Import {preview.filter((row) => !row.duplicate).length} rows
        </Button>
      </div>
    </div>
  );
}
