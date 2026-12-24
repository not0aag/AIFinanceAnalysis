"use client";

import { FormEvent, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Logo } from "@/components/logo";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input, Label } from "@/components/ui/input";
import { tryCreateClient } from "@/lib/supabase/client";
import type { AppStatus } from "@/types/finance";

export default function LoginPage() {
  const router = useRouter();
  const [status, setStatus] = useState<AppStatus | null>(null);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [mode, setMode] = useState<"signin" | "signup">("signin");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    void fetch("/api/health")
      .then((res) => res.json())
      .then((data: AppStatus) => setStatus(data));
  }, []);

  const onSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setError("");
    const supabase = tryCreateClient();
    if (!supabase) {
      router.push("/dashboard");
      return;
    }
    setLoading(true);
    const action =
      mode === "signup"
        ? supabase.auth.signUp({ email, password })
        : supabase.auth.signInWithPassword({ email, password });
    const { error: authError } = await action;
    setLoading(false);
    if (authError) {
      setError(authError.message);
      return;
    }
    router.push("/dashboard");
  };

  return (
    <main id="main" className="mx-auto flex min-h-screen max-w-md flex-col justify-center px-4">
      <Link href="/" className="mb-6 flex items-center gap-3">
        <Logo />
        <span className="font-semibold">Finance AI</span>
      </Link>
      <Card>
        <h1 className="text-2xl font-semibold">
          {mode === "signup" ? "Create an account" : "Sign in"}
        </h1>
        <p className="mt-2 text-sm text-[var(--color-muted)]">
          {status?.demoMode
            ? "Authentication is not configured, so the app is running in demo mode."
            : "Use your email and password to open your private ledger."}
        </p>
        {status?.demoMode ? (
          <Link href="/dashboard" className="mt-6 block">
            <Button className="w-full">Continue in demo mode</Button>
          </Link>
        ) : (
          <form className="mt-6 space-y-4" onSubmit={onSubmit}>
            <div>
              <Label htmlFor="email">Email</Label>
              <Input
                id="email"
                type="email"
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </div>
            <div>
              <Label htmlFor="password">Password</Label>
              <Input
                id="password"
                type="password"
                autoComplete={mode === "signup" ? "new-password" : "current-password"}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
            </div>
            {error ? <p className="text-sm text-[var(--color-danger)]">{error}</p> : null}
            <Button className="w-full" disabled={loading} type="submit">
              {loading ? "Please wait…" : mode === "signup" ? "Create account" : "Sign in"}
            </Button>
            <button
              type="button"
              className="text-sm text-[var(--color-muted)]"
              onClick={() => setMode(mode === "signup" ? "signin" : "signup")}
            >
              {mode === "signup" ? "Already have an account? Sign in" : "Need an account? Sign up"}
            </button>
          </form>
        )}
      </Card>
    </main>
  );
}
