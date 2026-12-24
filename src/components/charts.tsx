"use client";

import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { CATEGORY_COLORS } from "@/lib/categories";
import { formatCents } from "@/lib/money";

const tooltipStyle = {
  background: "var(--color-card)",
  border: "1px solid var(--color-border)",
  borderRadius: 12,
};

export function CashflowChart({
  data,
  currency,
  locale,
}: {
  data: { month: string; incomeCents: number; expenseCents: number }[];
  currency: string;
  locale: string;
}) {
  return (
    <div className="h-72" role="img" aria-label="Income versus expenses by month">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data}>
          <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border)" />
          <XAxis dataKey="month" tick={{ fontSize: 12 }} />
          <YAxis
            tickFormatter={(value) =>
              formatCents(Number(value), currency, locale, { compact: true })
            }
            width={64}
          />
          <Tooltip
            contentStyle={tooltipStyle}
            formatter={(value) => formatCents(Number(value), currency, locale)}
          />
          <Legend />
          <Bar dataKey="incomeCents" name="Income" fill="#0f766e" radius={[6, 6, 0, 0]} />
          <Bar dataKey="expenseCents" name="Expenses" fill="#d97706" radius={[6, 6, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

export function CategoryDonut({
  data,
  currency,
  locale,
}: {
  data: { name: string; value: number }[];
  currency: string;
  locale: string;
}) {
  return (
    <div className="h-72" role="img" aria-label="Spending by category">
      <ResponsiveContainer width="100%" height="100%">
        <PieChart>
          <Pie
            data={data}
            dataKey="value"
            nameKey="name"
            innerRadius={58}
            outerRadius={90}
            paddingAngle={2}
          >
            {data.map((entry) => (
              <Cell key={entry.name} fill={CATEGORY_COLORS[entry.name] ?? "#64748b"} />
            ))}
          </Pie>
          <Tooltip
            contentStyle={tooltipStyle}
            formatter={(value) => formatCents(Number(value), currency, locale)}
          />
          <Legend />
        </PieChart>
      </ResponsiveContainer>
    </div>
  );
}

export function TrendChart({
  data,
  currency,
  locale,
}: {
  data: { month: string; amountCents: number }[];
  currency: string;
  locale: string;
}) {
  return (
    <div className="h-72" role="img" aria-label="Spending trend">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data}>
          <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border)" />
          <XAxis dataKey="month" tick={{ fontSize: 12 }} />
          <YAxis
            tickFormatter={(value) =>
              formatCents(Number(value), currency, locale, { compact: true })
            }
            width={64}
          />
          <Tooltip
            contentStyle={tooltipStyle}
            formatter={(value) => formatCents(Number(value), currency, locale)}
          />
          <Area
            type="monotone"
            dataKey="amountCents"
            name="Spend"
            stroke="#0f766e"
            fill="#99f6e4"
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}

export function ForecastChart({
  history,
  forecastCents,
  currency,
  locale,
}: {
  history: { month: string; amountCents: number }[];
  forecastCents: number;
  currency: string;
  locale: string;
}) {
  const data = [...history, { month: "Next", amountCents: forecastCents }];
  return <TrendChart data={data} currency={currency} locale={locale} />;
}
