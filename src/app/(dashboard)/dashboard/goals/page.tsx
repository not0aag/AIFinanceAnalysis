"use client";

import { FormEvent, useState } from "react";
import { useFinance } from "@/components/finance-provider";
import { Button } from "@/components/ui/button";
import { Card, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { Input, Label, Select } from "@/components/ui/input";
import { goalProgress, projectedGoalDate } from "@/lib/finance-utils";
import { formatCents, parseAmountToCents } from "@/lib/money";
import { toast } from "sonner";

export default function GoalsPage() {
  const finance = useFinance();
  const [open, setOpen] = useState(false);
  const money = (cents: number) =>
    formatCents(cents, finance.settings.currency, finance.settings.locale);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-semibold">Goals</h1>
          <p className="text-[var(--color-muted)]">
            Track contributions, milestones, and projected completion dates.
          </p>
        </div>
        <Button onClick={() => setOpen(true)}>New goal</Button>
      </div>
      <div className="grid gap-4 md:grid-cols-2">
        {finance.goals.map((goal) => {
          const progress = goalProgress(goal);
          const eta = projectedGoalDate(goal);
          return (
            <Card key={goal.id}>
              <CardTitle>{goal.name}</CardTitle>
              <p className="text-sm text-[var(--color-muted)]">
                {goal.category} · {goal.priority} priority
              </p>
              <div className="mt-4 h-2 overflow-hidden rounded-full bg-black/10 dark:bg-white/10">
                <div
                  className="h-full bg-[var(--color-accent)]"
                  style={{ width: `${progress}%` }}
                />
              </div>
              <p className="mt-3 text-sm">
                {money(goal.currentCents)} of {money(goal.targetCents)} · {Math.round(progress)}%
              </p>
              <p className="text-xs text-[var(--color-muted)]">
                Deadline {goal.deadline.slice(0, 10)}
                {eta ? ` · projected ${eta.slice(0, 10)}` : ""}
              </p>
              <div className="mt-3 flex gap-2">
                <Button
                  size="sm"
                  onClick={async () => {
                    await finance.contributeToGoal(goal.id, 5000, "Manual contribution");
                    toast.success("Contribution added");
                  }}
                >
                  Add $50
                </Button>
                <Button size="sm" variant="ghost" onClick={() => finance.deleteGoal(goal.id)}>
                  Delete
                </Button>
              </div>
            </Card>
          );
        })}
      </div>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent title="Create goal">
          <GoalForm
            onCancel={() => setOpen(false)}
            onSubmit={async (value) => {
              await finance.addGoal(value);
              toast.success("Goal created");
              setOpen(false);
            }}
          />
        </DialogContent>
      </Dialog>
    </div>
  );
}

function GoalForm({
  onSubmit,
  onCancel,
}: {
  onSubmit: (value: {
    name: string;
    targetCents: number;
    currentCents: number;
    deadline: string;
    category: "savings" | "debt" | "investment" | "purchase" | "other";
    priority: "low" | "medium" | "high";
  }) => Promise<void>;
  onCancel: () => void;
}) {
  const [name, setName] = useState("");
  const [target, setTarget] = useState("1000");
  const [deadline, setDeadline] = useState(() => {
    const date = new Date();
    date.setMonth(date.getMonth() + 6);
    return date.toISOString().slice(0, 10);
  });
  const [category, setCategory] = useState<
    "savings" | "debt" | "investment" | "purchase" | "other"
  >("savings");

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    await onSubmit({
      name,
      targetCents: parseAmountToCents(target),
      currentCents: 0,
      deadline: new Date(deadline).toISOString(),
      category,
      priority: "medium",
    });
  };

  return (
    <form className="space-y-3" onSubmit={handleSubmit}>
      <div>
        <Label htmlFor="goal-name">Name</Label>
        <Input id="goal-name" value={name} onChange={(e) => setName(e.target.value)} required />
      </div>
      <div>
        <Label htmlFor="goal-target">Target amount</Label>
        <Input id="goal-target" value={target} onChange={(e) => setTarget(e.target.value)} />
      </div>
      <div>
        <Label htmlFor="goal-deadline">Deadline</Label>
        <Input
          id="goal-deadline"
          type="date"
          value={deadline}
          onChange={(e) => setDeadline(e.target.value)}
        />
      </div>
      <div>
        <Label htmlFor="goal-category">Category</Label>
        <Select
          id="goal-category"
          value={category}
          onChange={(e) => setCategory(e.target.value as typeof category)}
        >
          <option value="savings">Savings</option>
          <option value="debt">Debt</option>
          <option value="investment">Investment</option>
          <option value="purchase">Purchase</option>
          <option value="other">Other</option>
        </Select>
      </div>
      <div className="flex justify-end gap-2">
        <Button type="button" variant="secondary" onClick={onCancel}>
          Cancel
        </Button>
        <Button type="submit">Save goal</Button>
      </div>
    </form>
  );
}
