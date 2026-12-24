"use client";

import { FormEvent, useState } from "react";
import { ALL_CATEGORIES } from "@/lib/categories";
import { parseAmountToCents } from "@/lib/money";
import type { Transaction } from "@/types/finance";
import { Button } from "@/components/ui/button";
import { Input, Label, Select, Textarea } from "@/components/ui/input";

export function TransactionForm({
  initial,
  onSubmit,
  onCancel,
}: {
  initial?: Transaction | null;
  onSubmit: (value: {
    amountCents: number;
    description: string;
    merchant?: string;
    category: string;
    date: string;
    type: "income" | "expense";
    notes?: string;
    tags: string[];
    recurring: boolean;
  }) => Promise<void>;
  onCancel: () => void;
}) {
  const [type, setType] = useState<"income" | "expense">(initial?.type ?? "expense");
  const [amount, setAmount] = useState(initial ? (initial.amountCents / 100).toFixed(2) : "");
  const [description, setDescription] = useState(initial?.description ?? "");
  const [merchant, setMerchant] = useState(initial?.merchant ?? "");
  const [category, setCategory] = useState(initial?.category ?? "Other");
  const [date, setDate] = useState(
    initial?.date.slice(0, 10) ?? new Date().toISOString().slice(0, 10),
  );
  const [notes, setNotes] = useState(initial?.notes ?? "");
  const [tags, setTags] = useState(initial?.tags.join(", ") ?? "");
  const [recurring, setRecurring] = useState(initial?.recurring ?? false);
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setSaving(true);
    await onSubmit({
      amountCents: Math.abs(parseAmountToCents(amount)),
      description,
      merchant: merchant || undefined,
      category,
      date: new Date(date).toISOString(),
      type,
      notes: notes || undefined,
      tags: tags
        .split(",")
        .map((tag) => tag.trim())
        .filter(Boolean),
      recurring,
    });
    setSaving(false);
  };

  return (
    <form className="space-y-3" onSubmit={handleSubmit}>
      <div className="grid gap-3 sm:grid-cols-2">
        <div>
          <Label htmlFor="tx-type">Type</Label>
          <Select
            id="tx-type"
            value={type}
            onChange={(e) => setType(e.target.value as "income" | "expense")}
          >
            <option value="expense">Expense</option>
            <option value="income">Income</option>
          </Select>
        </div>
        <div>
          <Label htmlFor="tx-amount">Amount</Label>
          <Input
            id="tx-amount"
            inputMode="decimal"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            required
          />
        </div>
      </div>
      <div>
        <Label htmlFor="tx-description">Description</Label>
        <Input
          id="tx-description"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          required
        />
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <div>
          <Label htmlFor="tx-merchant">Merchant</Label>
          <Input id="tx-merchant" value={merchant} onChange={(e) => setMerchant(e.target.value)} />
        </div>
        <div>
          <Label htmlFor="tx-category">Category</Label>
          <Select id="tx-category" value={category} onChange={(e) => setCategory(e.target.value)}>
            {ALL_CATEGORIES.map((item) => (
              <option key={item}>{item}</option>
            ))}
          </Select>
        </div>
      </div>
      <div>
        <Label htmlFor="tx-date">Date</Label>
        <Input
          id="tx-date"
          type="date"
          value={date}
          onChange={(e) => setDate(e.target.value)}
          required
        />
      </div>
      <div>
        <Label htmlFor="tx-tags">Tags</Label>
        <Input
          id="tx-tags"
          value={tags}
          onChange={(e) => setTags(e.target.value)}
          placeholder="comma,separated"
        />
      </div>
      <div>
        <Label htmlFor="tx-notes">Notes</Label>
        <Textarea id="tx-notes" value={notes} onChange={(e) => setNotes(e.target.value)} />
      </div>
      <label className="flex items-center gap-2 text-sm">
        <input
          type="checkbox"
          checked={recurring}
          onChange={(e) => setRecurring(e.target.checked)}
        />
        Recurring charge
      </label>
      <div className="flex justify-end gap-2 pt-2">
        <Button type="button" variant="secondary" onClick={onCancel}>
          Cancel
        </Button>
        <Button type="submit" disabled={saving}>
          {initial ? "Save changes" : "Add transaction"}
        </Button>
      </div>
    </form>
  );
}
