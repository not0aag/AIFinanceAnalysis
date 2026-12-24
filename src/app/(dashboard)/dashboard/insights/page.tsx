"use client";

import { FormEvent, useMemo, useState } from "react";
import { useFinance } from "@/components/finance-provider";
import { Card, CardHint, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { calculateHealthScore } from "@/lib/analytics/health-score";
import { buildLocalInsights } from "@/lib/analytics/insights";
import { detectRecurringCharges } from "@/lib/analytics/recurring";
import { forecastSpending } from "@/lib/analytics/forecast";
import { answerLocally } from "@/lib/ai/chat";
import { formatCents } from "@/lib/money";

export default function InsightsPage() {
  const finance = useFinance();
  const health = useMemo(
    () =>
      calculateHealthScore(finance.transactions, finance.budgets, finance.goals, finance.settings),
    [finance],
  );
  const insights = useMemo(
    () =>
      buildLocalInsights(finance.transactions, finance.budgets, finance.goals, finance.settings),
    [finance],
  );
  const recurring = useMemo(
    () => detectRecurringCharges(finance.transactions),
    [finance.transactions],
  );
  const forecast = useMemo(() => forecastSpending(finance.transactions), [finance.transactions]);
  const [messages, setMessages] = useState<
    { role: "user" | "assistant"; content: string; source?: string }[]
  >([]);
  const [draft, setDraft] = useState("");
  const money = (cents: number) =>
    formatCents(cents, finance.settings.currency, finance.settings.locale);

  const ask = async (event: FormEvent) => {
    event.preventDefault();
    const message = draft.trim();
    if (!message) return;
    setDraft("");
    setMessages((current) => [...current, { role: "user", content: message }]);

    if (finance.status?.demoMode || !finance.status?.openaiConfigured) {
      const content = answerLocally(message, finance);
      setMessages((current) => [...current, { role: "assistant", content, source: "local" }]);
      return;
    }

    const response = await fetch("/api/ai/chat", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ message, history: messages }),
    });
    const data = (await response.json()) as { content?: string; source?: string };
    setMessages((current) => [
      ...current,
      {
        role: "assistant",
        content: data.content ?? "I could not answer that just now.",
        source: data.source,
      },
    ]);
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-semibold">Insights</h1>
        <p className="text-[var(--color-muted)]">
          Health score, forecasts, recurring charges, and a grounded assistant.{" "}
          {finance.status?.openaiConfigured
            ? "OpenAI is available with a local fallback."
            : "Generated locally."}
        </p>
      </div>
      <div className="grid gap-4 xl:grid-cols-[280px_1fr]">
        <Card>
          <CardTitle>Financial health</CardTitle>
          <p className="mt-4 text-5xl font-semibold">{health.score}</p>
          <p className="text-sm text-[var(--color-muted)]">{health.grade}</p>
          <ul className="mt-4 space-y-3">
            {health.breakdown.map((item) => (
              <li key={item.key}>
                <div className="flex justify-between text-sm">
                  <span>{item.label}</span>
                  <span>
                    {item.score}/{item.max}
                  </span>
                </div>
                <p className="text-xs text-[var(--color-muted)]">{item.detail}</p>
              </li>
            ))}
          </ul>
        </Card>
        <div className="space-y-4">
          <Card>
            <CardTitle>Next month forecast</CardTitle>
            <p className="mt-2 text-2xl font-semibold">{money(forecast.nextMonthCents)}</p>
            <CardHint>
              Likely range {money(forecast.lowCents)} to {money(forecast.highCents)} ·{" "}
              {forecast.confidence}% confidence
            </CardHint>
          </Card>
          <Card>
            <CardTitle>Recurring charges</CardTitle>
            <ul className="mt-3 space-y-2 text-sm">
              {recurring.map((charge) => (
                <li key={charge.id} className="flex justify-between">
                  <span>
                    {charge.merchant} · {charge.cadence}
                  </span>
                  <span>{money(charge.amountCents)}</span>
                </li>
              ))}
            </ul>
          </Card>
        </div>
      </div>
      <div className="grid gap-4 md:grid-cols-2">
        {insights.map((insight) => (
          <Card key={insight.id}>
            <div className="flex items-center justify-between gap-2">
              <CardTitle>{insight.title}</CardTitle>
              <Badge tone={insight.source === "ai" ? "accent" : "neutral"}>
                {insight.source === "ai" ? "AI" : "Generated locally"}
              </Badge>
            </div>
            <p className="mt-2 text-sm text-[var(--color-muted)]">{insight.content}</p>
          </Card>
        ))}
      </div>
      <Card>
        <CardTitle>Ask Finance AI</CardTitle>
        <div className="mt-3 flex flex-wrap gap-2">
          {[
            "What was my last transaction?",
            "How can I save more?",
            "What is my health score?",
            "Forecast next month",
          ].map((prompt) => (
            <Button key={prompt} size="sm" variant="secondary" onClick={() => setDraft(prompt)}>
              {prompt}
            </Button>
          ))}
        </div>
        <div className="mt-4 space-y-3">
          {messages.map((message, index) => (
            <div
              key={`${message.role}-${index}`}
              className="rounded-xl bg-black/5 p-3 text-sm dark:bg-white/5"
            >
              <p className="mb-1 text-xs uppercase text-[var(--color-muted)]">
                {message.role}
                {message.source ? ` · ${message.source === "ai" ? "AI" : "Generated locally"}` : ""}
              </p>
              {message.content}
            </div>
          ))}
        </div>
        <form className="mt-4 flex gap-2" onSubmit={ask}>
          <Input
            aria-label="Ask a question"
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            placeholder="Ask about spending, goals, or forecasts"
          />
          <Button type="submit" disabled={finance.loading}>
            Send
          </Button>
        </form>
      </Card>
    </div>
  );
}
