"use client";

import { dailySpend } from "@/lib/finance-utils";
import { formatCents } from "@/lib/money";
import type { Transaction } from "@/types/finance";

export function SpendHeatmap({
  transactions,
  currency,
  locale,
}: {
  transactions: Transaction[];
  currency: string;
  locale: string;
}) {
  const spend = dailySpend(transactions);
  const days = Array.from({ length: 35 }, (_, index) => {
    const date = new Date();
    date.setDate(date.getDate() - (34 - index));
    const key = date.toISOString().slice(0, 10);
    return {
      key,
      amount: spend[key] ?? 0,
      label: date.toLocaleDateString(locale, { month: "short", day: "numeric" }),
    };
  });
  const max = Math.max(...days.map((day) => day.amount), 1);

  return (
    <div>
      <div
        className="grid grid-cols-7 gap-1"
        role="img"
        aria-label="Daily spending over the last five weeks"
      >
        {days.map((day) => {
          const intensity = day.amount / max;
          return (
            <div
              key={day.key}
              title={`${day.label}: ${formatCents(day.amount, currency, locale)}`}
              className="aspect-square rounded-md"
              style={{
                background: `color-mix(in oklab, var(--color-accent) ${Math.round(intensity * 85)}%, var(--color-border))`,
              }}
            />
          );
        })}
      </div>
      <p className="mt-3 text-xs text-[var(--color-muted)]">
        Darker squares are higher-spend days.
      </p>
      <table className="sr-only">
        <caption>Daily spending</caption>
        <tbody>
          {days.map((day) => (
            <tr key={day.key}>
              <th>{day.label}</th>
              <td>{formatCents(day.amount, currency, locale)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
