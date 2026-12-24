"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Command } from "cmdk";

const ACTIONS = [
  { href: "/dashboard", label: "Overview" },
  { href: "/dashboard/transactions", label: "Transactions" },
  { href: "/dashboard/budgets", label: "Budgets" },
  { href: "/dashboard/goals", label: "Goals" },
  { href: "/dashboard/analytics", label: "Analytics" },
  { href: "/dashboard/insights", label: "Insights" },
  { href: "/dashboard/settings", label: "Settings" },
];

export function CommandPalette() {
  const [open, setOpen] = useState(false);
  const router = useRouter();

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setOpen((value) => !value);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 bg-black/40 p-4" onClick={() => setOpen(false)}>
      <Command
        className="mx-auto mt-24 max-w-lg overflow-hidden rounded-2xl border border-[var(--color-border)] bg-[var(--color-card)] shadow-xl"
        onClick={(event) => event.stopPropagation()}
      >
        <Command.Input
          autoFocus
          placeholder="Jump to a page..."
          className="h-12 w-full border-b border-[var(--color-border)] bg-transparent px-4 text-sm outline-none"
        />
        <Command.List className="max-h-72 overflow-y-auto p-2">
          <Command.Empty className="px-3 py-6 text-sm text-[var(--color-muted)]">
            No matches
          </Command.Empty>
          {ACTIONS.map((action) => (
            <Command.Item
              key={action.href}
              value={action.label}
              className="cursor-pointer rounded-xl px-3 py-2 text-sm aria-selected:bg-teal-500/15"
              onSelect={() => {
                router.push(action.href);
                setOpen(false);
              }}
            >
              {action.label}
            </Command.Item>
          ))}
        </Command.List>
      </Command>
    </div>
  );
}
