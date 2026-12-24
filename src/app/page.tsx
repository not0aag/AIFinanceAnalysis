import Link from "next/link";
import { Logo } from "@/components/logo";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";

const FEATURES = [
  {
    title: "Works with zero keys",
    body: "Open the demo and explore nine months of realistic cash flow, budgets, and goals immediately.",
  },
  {
    title: "Local financial intelligence",
    body: "Health scores, forecasts, anomaly detection, and recurring-charge discovery run without an API key.",
  },
  {
    title: "CSV in, CSV out",
    body: "Import bank exports with column mapping, preview, and duplicate detection, then export a clean ledger.",
  },
  {
    title: "Ready for real accounts",
    body: "Add Supabase and Postgres later for authenticated, per-user storage with integer-cent accounting.",
  },
];

export default function LandingPage() {
  return (
    <div className="mx-auto min-h-screen max-w-6xl px-4 py-8">
      <header className="flex items-center justify-between">
        <Link href="/" className="flex items-center gap-3">
          <Logo />
          <span className="text-lg font-semibold">Finance AI</span>
        </Link>
        <div className="flex gap-2">
          <Link href="/login">
            <Button variant="secondary">Sign in</Button>
          </Link>
          <Link href="/dashboard">
            <Button>Try the demo</Button>
          </Link>
        </div>
      </header>

      <main id="main" className="py-16">
        <p className="mb-4 text-sm font-medium text-teal-700 dark:text-teal-300">
          Personal finance, clearly explained
        </p>
        <h1 className="max-w-3xl text-4xl font-semibold tracking-tight sm:text-6xl">
          See where money goes, what comes next, and what to change.
        </h1>
        <p className="mt-5 max-w-2xl text-lg text-[var(--color-muted)]">
          Finance AI is a showcase dashboard for cash flow, budgets, goals, and AI-assisted
          insights. Demo mode is fully functional with no database, no Supabase project, and no
          OpenAI key.
        </p>
        <div className="mt-8 flex flex-wrap gap-3">
          <Link href="/dashboard">
            <Button size="lg">Try the demo</Button>
          </Link>
          <Link href="/login">
            <Button size="lg" variant="secondary">
              Use your account
            </Button>
          </Link>
        </div>

        <div className="mt-16 grid gap-4 md:grid-cols-2">
          {FEATURES.map((feature) => (
            <Card key={feature.title}>
              <h2 className="text-lg font-semibold">{feature.title}</h2>
              <p className="mt-2 text-sm text-[var(--color-muted)]">{feature.body}</p>
            </Card>
          ))}
        </div>
      </main>
      <footer className="border-t border-[var(--color-border)] py-6 text-sm text-[var(--color-muted)]">
        Made with care by Alen. Demo data stays in your browser.
      </footer>
    </div>
  );
}
