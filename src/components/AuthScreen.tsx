"use client";

import { useState, type FormEvent } from "react";
import { getSupabase } from "@/lib/supabase";
import { Button, cx } from "./ui";

export default function AuthScreen() {
  const [mode, setMode] = useState<"sign-in" | "sign-up">("sign-in");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ text: string; tone: "error" | "info" } | null>(null);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const sb = getSupabase();
    if (!sb) return;
    setBusy(true);
    setMessage(null);
    const { data, error } =
      mode === "sign-in"
        ? await sb.auth.signInWithPassword({ email, password })
        : await sb.auth.signUp({ email, password, options: { emailRedirectTo: window.location.origin } });
    setBusy(false);
    if (error) return setMessage({ text: error.message, tone: "error" });
    if (mode === "sign-up" && !data.session) {
      setMessage({ text: "Check your email to confirm your account, then sign in.", tone: "info" });
      setMode("sign-in");
    }
  };

  const input =
    "w-full rounded-2xl border border-line bg-surface px-4 py-3.5 text-[15px] outline-none placeholder:text-faint focus:border-accent";

  return (
    <main className="pt-safe pb-safe mx-auto flex w-full max-w-md flex-1 flex-col justify-center px-5">
      <div className="animate-rise">
        <div className="mb-10">
          <div className="mb-4 inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-accent text-2xl text-accent-ink">✦</div>
          <h1 className="text-3xl font-semibold tracking-tight">Don&apos;t Scroll</h1>
          <p className="mt-2 text-muted">One good thing to do instead.</p>
        </div>

        <form onSubmit={submit} className="space-y-3">
          <input className={input} type="email" required autoComplete="email" placeholder="Email" value={email} onChange={(e) => setEmail(e.target.value)} />
          <input
            className={input}
            type="password"
            required
            minLength={6}
            autoComplete={mode === "sign-in" ? "current-password" : "new-password"}
            placeholder="Password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
          {message && (
            <p className={cx("text-sm", message.tone === "error" ? "text-warn" : "text-good")}>{message.text}</p>
          )}
          <Button type="submit" className="w-full" disabled={busy}>
            {busy ? "…" : mode === "sign-in" ? "Sign in" : "Create account"}
          </Button>
        </form>

        <button
          className="mt-5 w-full text-center text-sm text-muted hover:text-ink"
          onClick={() => {
            setMode(mode === "sign-in" ? "sign-up" : "sign-in");
            setMessage(null);
          }}
        >
          {mode === "sign-in" ? "New here? Create an account" : "Have an account? Sign in"}
        </button>
      </div>
    </main>
  );
}
