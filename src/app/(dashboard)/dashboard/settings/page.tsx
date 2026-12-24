"use client";

import { FormEvent, useEffect, useState } from "react";
import { useTheme } from "next-themes";
import { useFinance } from "@/components/finance-provider";
import { Button } from "@/components/ui/button";
import { Card, CardTitle } from "@/components/ui/card";
import { Input, Label, Select } from "@/components/ui/input";
import { parseAmountToCents } from "@/lib/money";
import { toast } from "sonner";
import { tryCreateClient } from "@/lib/supabase/client";
import { useRouter } from "next/navigation";

export default function SettingsPage() {
  const finance = useFinance();
  const { setTheme } = useTheme();
  const router = useRouter();
  const [name, setName] = useState(finance.settings.displayName);
  const [currency, setCurrency] = useState(finance.settings.currency);
  const [income, setIncome] = useState((finance.settings.monthlyIncomeCents / 100).toFixed(2));
  const [emergency, setEmergency] = useState(
    (finance.settings.emergencyFundCents / 100).toFixed(2),
  );

  useEffect(() => {
    setName(finance.settings.displayName);
    setCurrency(finance.settings.currency);
    setIncome((finance.settings.monthlyIncomeCents / 100).toFixed(2));
    setEmergency((finance.settings.emergencyFundCents / 100).toFixed(2));
  }, [finance.settings]);

  const onSubmit = async (event: FormEvent) => {
    event.preventDefault();
    await finance.updateSettings({
      displayName: name,
      currency,
      monthlyIncomeCents: parseAmountToCents(income),
      emergencyFundCents: parseAmountToCents(emergency),
    });
    toast.success("Settings saved");
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-semibold">Settings</h1>
        <p className="text-[var(--color-muted)]">Currency, reserves, theme, and demo controls.</p>
      </div>
      <Card>
        <CardTitle>Profile</CardTitle>
        <form className="mt-4 grid gap-3 md:grid-cols-2" onSubmit={onSubmit}>
          <div>
            <Label htmlFor="display-name">Display name</Label>
            <Input id="display-name" value={name} onChange={(e) => setName(e.target.value)} />
          </div>
          <div>
            <Label htmlFor="currency">Currency</Label>
            <Select id="currency" value={currency} onChange={(e) => setCurrency(e.target.value)}>
              <option>USD</option>
              <option>EUR</option>
              <option>GBP</option>
              <option>CAD</option>
            </Select>
          </div>
          <div>
            <Label htmlFor="income">Monthly income</Label>
            <Input id="income" value={income} onChange={(e) => setIncome(e.target.value)} />
          </div>
          <div>
            <Label htmlFor="emergency">Emergency fund</Label>
            <Input
              id="emergency"
              value={emergency}
              onChange={(e) => setEmergency(e.target.value)}
            />
          </div>
          <div className="md:col-span-2">
            <Button type="submit">Save settings</Button>
          </div>
        </form>
      </Card>
      <Card>
        <CardTitle>Appearance</CardTitle>
        <div className="mt-4 flex gap-2">
          <Button variant="secondary" onClick={() => setTheme("light")}>
            Light
          </Button>
          <Button variant="secondary" onClick={() => setTheme("dark")}>
            Dark
          </Button>
          <Button variant="secondary" onClick={() => setTheme("system")}>
            System
          </Button>
        </div>
      </Card>
      <Card>
        <CardTitle>Session</CardTitle>
        <p className="mt-2 text-sm text-[var(--color-muted)]">
          {finance.status?.demoMode
            ? "Demo mode stores data in IndexedDB on this device."
            : "You are signed in with Supabase."}
        </p>
        <div className="mt-4 flex gap-2">
          {finance.status?.demoMode ? (
            <Button
              variant="secondary"
              onClick={async () => {
                await finance.resetDemo();
                toast.success("Demo data restored");
              }}
            >
              Reset demo data
            </Button>
          ) : (
            <Button
              variant="secondary"
              onClick={async () => {
                await tryCreateClient()?.auth.signOut();
                router.push("/login");
              }}
            >
              Sign out
            </Button>
          )}
        </div>
      </Card>
    </div>
  );
}
