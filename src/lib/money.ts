export function dollarsToCents(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.round(value * 100);
}

export function centsToDollars(cents: number): number {
  return Math.round(cents) / 100;
}

export function parseAmountToCents(value: string | number): number {
  if (typeof value === "number") {
    return dollarsToCents(value);
  }

  const cleaned = value.replace(/[^0-9.-]/g, "");
  if (!cleaned || cleaned === "-" || cleaned === "." || cleaned === "-.") {
    return 0;
  }

  const parsed = Number.parseFloat(cleaned);
  if (!Number.isFinite(parsed)) return 0;
  return dollarsToCents(parsed);
}

export function formatCents(
  cents: number,
  currency = "USD",
  locale = "en-US",
  options?: { signed?: boolean; compact?: boolean },
): string {
  const dollars = centsToDollars(cents);
  const formatted = new Intl.NumberFormat(locale, {
    style: "currency",
    currency,
    notation: options?.compact ? "compact" : "standard",
    maximumFractionDigits: options?.compact ? 1 : 2,
    minimumFractionDigits: options?.compact ? 0 : 2,
  }).format(Math.abs(dollars));

  if (options?.signed) {
    if (cents > 0) return `+${formatted}`;
    if (cents < 0) return `-${formatted}`;
  }

  return cents < 0 ? `-${formatted}` : formatted;
}

export function formatPercent(value: number, digits = 1): string {
  return `${value.toFixed(digits)}%`;
}

export function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

export function sumCents(values: number[]): number {
  return values.reduce((total, value) => total + value, 0);
}

export function percentChange(current: number, previous: number): number {
  if (previous === 0) return current === 0 ? 0 : 100;
  return ((current - previous) / Math.abs(previous)) * 100;
}
