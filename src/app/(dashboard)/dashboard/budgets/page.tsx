"use client";

import { FormEvent, useState } from "react";
import { useFinance } from "@/components/finance-provider";
import { Button } from "@/components/ui/button";
import { Card, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { Input, Label, Select } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { EXPENSE_CATEGORIES } from "@/lib/categories";
import { budgetSpentCents } from "@/lib/finance-utils";
import { formatCents, parseAmountToCents } from "@/lib/money";
import { toast } from "sonner";

export default function BudgetsPage() {
  const finance = useFinance();
  const [open, setOpen] = useState(false);
  const money = (cents: number) =>
    formatCents(cents, finance.settings.currency, finance.settings.locale);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-semibold">Budgets</h1>
          <p className="text-[var(--color-muted)]">
            Monthly and weekly limits with 80% and 100% alerts.
          </p>
        </div>
        <Button onClick={() => setOpen(true)}>New budget</Button>
      </div>
      <div className="grid gap-4 md:grid-cols-2">
        {finance.budgets.map((budget) => {
          const spent = budgetSpentCents(budget, finance.transactions);
          const ratio = budget.amountCents ? spent / budget.amountCents : 0;
          const tone =
            ratio >= 1 ? "danger" : ratio >= budget.alertAt / 100 ? "warning" : "success";
          return (
            <Card key={budget.id}>
              <div className="flex items-start justify-between">
                <div>
                  <CardTitle>{budget.category}</CardTitle>
                  <p className="text-sm text-[var(--color-muted)]">
                    {budget.period} · {budget.rollover ? "rollover on" : "no rollover"}
                  </p>
                </div>
                <Badge tone={tone}>{Math.round(ratio * 100)}%</Badge>
              </div>
              <div className="mt-4 h-2 overflow-hidden rounded-full bg-black/10 dark:bg-white/10">
                <div
                  className="h-full bg-[var(--color-accent)]"
                  style={{ width: `${Math.min(100, ratio * 100)}%` }}
                />
              </div>
              <p className="mt-3 text-sm">
                {money(spent)} of {money(budget.amountCents)}
              </p>
              <Button
                className="mt-3"
                size="sm"
                variant="ghost"
                onClick={() => finance.deleteBudget(budget.id)}
              >
                Delete
              </Button>
            </Card>
          );
        })}
      </div>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent title="Create budget">
          <BudgetForm
            onCancel={() => setOpen(false)}
            onSubmit={async (value) => {
              await finance.addBudget(value);
              toast.success("Budget created");
              setOpen(false);
            }}
          />
        </DialogContent>
      </Dialog>
    </div>
  );
}

function BudgetForm({
  onSubmit,
  onCancel,
}: {
  onSubmit: (value: {
    category: string;
    amountCents: number;
    period: "weekly" | "monthly";
    rollover: boolean;
    alertAt: number;
    startDate: string;
  }) => Promise<void>;
  onCancel: () => void;
}) {
  const [category, setCategory] = useState("Groceries");
  const [amount, setAmount] = useState("250");
  const [period, setPeriod] = useState<"weekly" | "monthly">("monthly");
  const [rollover, setRollover] = useState(false);

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    await onSubmit({
      category,
      amountCents: parseAmountToCents(amount),
      period,
      rollover,
      alertAt: 80,
      startDate: new Date().toISOString(),
    });
  };

  return (
    <form className="space-y-3" onSubmit={handleSubmit}>
      <div>
        <Label htmlFor="budget-category">Category</Label>
        <Select id="budget-category" value={category} onChange={(e) => setCategory(e.target.value)}>
          {EXPENSE_CATEGORIES.map((item) => (
            <option key={item}>{item}</option>
          ))}
        </Select>
      </div>
      <div>
        <Label htmlFor="budget-amount">Amount</Label>
        <Input id="budget-amount" value={amount} onChange={(e) => setAmount(e.target.value)} />
      </div>
      <div>
        <Label htmlFor="budget-period">Period</Label>
        <Select
          id="budget-period"
          value={period}
          onChange={(e) => setPeriod(e.target.value as "weekly" | "monthly")}
        >
          <option value="monthly">Monthly</option>
          <option value="weekly">Weekly</option>
        </Select>
      </div>
      <label className="flex items-center gap-2 text-sm">
        <input type="checkbox" checked={rollover} onChange={(e) => setRollover(e.target.checked)} />
        Roll unused budget into the next period
      </label>
      <div className="flex justify-end gap-2">
        <Button type="button" variant="secondary" onClick={onCancel}>
          Cancel
        </Button>
        <Button type="submit">Save budget</Button>
      </div>
    </form>
  );
}
