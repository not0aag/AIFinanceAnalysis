"use client";

import { Suspense, useMemo, useState } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import { useFinance } from "@/components/finance-provider";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { Input, Select } from "@/components/ui/input";
import { TransactionForm } from "@/components/transaction-form";
import { CsvImport } from "@/components/csv-import";
import { ALL_CATEGORIES } from "@/lib/categories";
import { downloadTextFile, transactionsToCsv } from "@/lib/csv";
import { filterTransactions } from "@/lib/finance-utils";
import { formatCents } from "@/lib/money";
import type { Transaction } from "@/types/finance";
import { toast } from "sonner";

export default function TransactionsPage() {
  return (
    <Suspense fallback={<p className="text-sm text-[var(--color-muted)]">Loading transactions…</p>}>
      <TransactionsView />
    </Suspense>
  );
}

function TransactionsView() {
  const finance = useFinance();
  const params = useSearchParams();
  const router = useRouter();
  const [editing, setEditing] = useState<Transaction | null>(null);
  const [creating, setCreating] = useState(false);
  const [importing, setImporting] = useState(false);

  const search = params.get("q") ?? "";
  const type = (params.get("type") as "all" | "income" | "expense") ?? "all";
  const category = params.get("category") ?? "all";

  const setParam = (key: string, value: string) => {
    const next = new URLSearchParams(params.toString());
    if (!value || value === "all") next.delete(key);
    else next.set(key, value);
    router.replace(`/dashboard/transactions?${next.toString()}`);
  };

  const rows = useMemo(
    () =>
      filterTransactions(finance.transactions, { search, type, category }).sort((a, b) =>
        b.date.localeCompare(a.date),
      ),
    [finance.transactions, search, type, category],
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-3xl font-semibold">Transactions</h1>
          <p className="text-[var(--color-muted)]">Search, edit, import, and export your ledger.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="secondary" onClick={() => setImporting(true)} disabled={finance.loading}>
            Import CSV
          </Button>
          <Button
            variant="secondary"
            onClick={() =>
              downloadTextFile(
                "finance-ai-transactions.csv",
                transactionsToCsv(finance.transactions),
              )
            }
          >
            Export CSV
          </Button>
          <Button onClick={() => setCreating(true)} disabled={finance.loading}>
            Add transaction
          </Button>
        </div>
      </div>
      <Card className="grid gap-3 md:grid-cols-3">
        <Input
          aria-label="Search transactions"
          placeholder="Search"
          value={search}
          onChange={(e) => setParam("q", e.target.value)}
        />
        <Select
          aria-label="Filter by type"
          value={type}
          onChange={(e) => setParam("type", e.target.value)}
        >
          <option value="all">All types</option>
          <option value="income">Income</option>
          <option value="expense">Expense</option>
        </Select>
        <Select
          aria-label="Filter by category"
          value={category}
          onChange={(e) => setParam("category", e.target.value)}
        >
          <option value="all">All categories</option>
          {ALL_CATEGORIES.map((item) => (
            <option key={item}>{item}</option>
          ))}
        </Select>
      </Card>
      <Card className="overflow-x-auto p-0">
        <table className="w-full text-left text-sm">
          <thead>
            <tr className="border-b border-[var(--color-border)]">
              <th className="p-3">Date</th>
              <th className="p-3">Description</th>
              <th className="hidden p-3 sm:table-cell">Category</th>
              <th className="p-3">Amount</th>
              <th className="p-3">Actions</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((item) => (
              <tr key={item.id} className="border-b border-[var(--color-border)]">
                <td className="p-3 whitespace-nowrap">{item.date.slice(0, 10)}</td>
                <td className="p-3">{item.description}</td>
                <td className="hidden p-3 sm:table-cell">{item.category}</td>
                <td className="p-3 whitespace-nowrap">
                  {item.type === "income" ? "+" : "-"}
                  {formatCents(
                    item.amountCents,
                    finance.settings.currency,
                    finance.settings.locale,
                  )}
                </td>
                <td className="p-3">
                  <div className="flex gap-2">
                    <Button size="sm" variant="secondary" onClick={() => setEditing(item)}>
                      Edit
                    </Button>
                    <Button
                      size="sm"
                      variant="ghost"
                      className="hidden sm:inline-flex"
                      onClick={async () => {
                        await finance.deleteTransaction(item.id);
                        toast.success("Transaction deleted");
                      }}
                    >
                      Delete
                    </Button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </Card>

      <Dialog open={creating} onOpenChange={setCreating}>
        <DialogContent title="Add transaction">
          <TransactionForm
            onCancel={() => setCreating(false)}
            onSubmit={async (value) => {
              await finance.addTransaction(value);
              toast.success("Transaction added");
              setCreating(false);
            }}
          />
        </DialogContent>
      </Dialog>
      <Dialog open={Boolean(editing)} onOpenChange={(open) => !open && setEditing(null)}>
        <DialogContent title="Edit transaction">
          <TransactionForm
            initial={editing}
            onCancel={() => setEditing(null)}
            onSubmit={async (value) => {
              if (!editing) return;
              await finance.updateTransaction(editing.id, value);
              toast.success("Transaction updated");
              setEditing(null);
            }}
          />
        </DialogContent>
      </Dialog>
      <Dialog open={importing} onOpenChange={setImporting}>
        <DialogContent title="Import CSV" className="w-[min(92vw,720px)]">
          <CsvImport
            existing={finance.transactions}
            onClose={() => setImporting(false)}
            onImport={async (transactions) => {
              if (finance.status && !finance.status.demoMode) {
                toast.message("Use the import preview, then refresh after server import.");
              }
              await finance.importTransactions(transactions);
              toast.success(`Imported ${transactions.length} transactions`);
            }}
          />
        </DialogContent>
      </Dialog>
    </div>
  );
}
