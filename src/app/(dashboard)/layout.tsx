"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  BarChart3,
  Goal,
  LayoutDashboard,
  Lightbulb,
  Menu,
  PiggyBank,
  Receipt,
  Settings,
} from "lucide-react";
import { useState } from "react";
import { FinanceProvider, useFinance } from "@/components/finance-provider";
import { CommandPalette } from "@/components/command-palette";
import { Logo } from "@/components/logo";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const NAV = [
  { href: "/dashboard", label: "Overview", icon: LayoutDashboard },
  { href: "/dashboard/transactions", label: "Transactions", icon: Receipt },
  { href: "/dashboard/budgets", label: "Budgets", icon: PiggyBank },
  { href: "/dashboard/goals", label: "Goals", icon: Goal },
  { href: "/dashboard/analytics", label: "Analytics", icon: BarChart3 },
  { href: "/dashboard/insights", label: "Insights", icon: Lightbulb },
  { href: "/dashboard/settings", label: "Settings", icon: Settings },
];

function Shell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { status, settings } = useFinance();
  const [open, setOpen] = useState(false);

  return (
    <div className="min-h-screen lg:grid lg:grid-cols-[260px_1fr]">
      <aside
        className={cn(
          "no-print fixed inset-y-0 left-0 z-40 w-72 border-r border-[var(--color-border)] bg-[var(--color-card)] p-4 lg:static lg:w-auto",
          open ? "block" : "hidden lg:block",
        )}
      >
        <Link href="/" className="mb-6 flex items-center gap-3">
          <Logo />
          <div>
            <p className="font-semibold">Finance AI</p>
            <p className="text-xs text-[var(--color-muted)]">{settings.displayName}</p>
          </div>
        </Link>
        <nav className="space-y-1" aria-label="Dashboard">
          {NAV.map((item) => {
            const Icon = item.icon;
            const active = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setOpen(false)}
                className={cn(
                  "flex items-center gap-3 rounded-xl px-3 py-2 text-sm",
                  active ? "bg-teal-500/15 font-medium" : "hover:bg-black/5 dark:hover:bg-white/5",
                )}
              >
                <Icon className="h-4 w-4" />
                {item.label}
              </Link>
            );
          })}
        </nav>
      </aside>

      <div className="flex min-h-screen flex-col">
        <header className="no-print sticky top-0 z-30 flex items-center justify-between border-b border-[var(--color-border)] bg-[var(--color-background)]/90 px-4 py-3 backdrop-blur">
          <div className="flex items-center gap-2">
            <Button
              variant="ghost"
              size="icon"
              className="lg:hidden"
              onClick={() => setOpen((value) => !value)}
              aria-label="Open navigation"
            >
              <Menu className="h-5 w-5" />
            </Button>
            <p className="hidden text-sm text-[var(--color-muted)] sm:block">Press ⌘K to jump</p>
          </div>
          <div className="flex items-center gap-2">
            {status?.demoMode ? (
              <Badge tone="accent">Demo mode</Badge>
            ) : (
              <Badge tone="success">Signed in</Badge>
            )}
            <Badge>{status?.aiSource === "ai" ? "AI" : "Generated locally"}</Badge>
          </div>
        </header>
        <main id="main" className="flex-1 px-4 py-6 pb-24 lg:px-8 lg:pb-8">
          {children}
        </main>
        <nav
          className="no-print fixed inset-x-0 bottom-0 z-30 grid grid-cols-5 border-t border-[var(--color-border)] bg-[var(--color-card)] lg:hidden"
          aria-label="Mobile"
        >
          {NAV.slice(0, 5).map((item) => {
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                className="flex flex-col items-center gap-1 py-2 text-[11px]"
              >
                <Icon className="h-4 w-4" />
                {item.label}
              </Link>
            );
          })}
        </nav>
      </div>
      <CommandPalette />
    </div>
  );
}

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  return (
    <FinanceProvider>
      <Shell>{children}</Shell>
    </FinanceProvider>
  );
}
