"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase/client";

const TITLES = { login: "Log in", register: "Create account", forgot: "Send reset link", reset: "Save new password" };

export function AuthForm({ mode }: { mode: keyof typeof TITLES }) {
  const [msg, setMsg] = useState(""), [busy, setBusy] = useState(false);
  useEffect(() => { if (location.search.includes("error=link")) setMsg("That email link is invalid or expired. Request a new one, and open it in this browser."); }, []);
  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!process.env.NEXT_PUBLIC_SUPABASE_URL) return setMsg("Supabase is not configured. Add the keys to .env.local and restart.");
    const f = new FormData(e.currentTarget), email = String(f.get("email")), password = String(f.get("password"));
    const auth = supabase().auth, back = `${location.origin}/auth/callback`;
    setBusy(true); setMsg("");
    const { data, error } =
      mode === "login" ? await auth.signInWithPassword({ email, password })
      : mode === "register" ? await auth.signUp({ email, password, options: { emailRedirectTo: back } })
      : mode === "forgot" ? await auth.resetPasswordForEmail(email, { redirectTo: `${back}?next=/reset-password` })
      : await auth.updateUser({ password });
    setBusy(false);
    if (error) return setMsg(error.message);
    if (mode === "forgot") return setMsg("If that email has an account, a reset link is on its way.");
    if (mode === "register" && !(data as { session?: unknown }).session) return setMsg("Check your email to confirm your account.");
    location.assign("/library");
  }
  return (
    <form onSubmit={submit} className="window mx-auto max-w-sm space-y-3 p-5">
      <h1 className="font-pixel text-2xl">{TITLES[mode]}</h1>
      {mode !== "reset" && <label className="block">Email<input name="email" type="email" required autoComplete="email" className="btn block w-full" /></label>}
      {mode !== "forgot" && <label className="block">Password<input name="password" type="password" required minLength={mode === "login" ? undefined : 8} autoComplete={mode === "login" ? "current-password" : "new-password"} className="btn block w-full" /></label>}
      <button className="btn w-full" disabled={busy}>{busy ? "Working…" : TITLES[mode]}</button>
      <p role="status">{msg}</p>
      {mode === "login" ? <p className="flex justify-between underline"><Link href="/register">Create account</Link><Link href="/forgot-password">Forgot password?</Link></p>
        : mode !== "reset" && <Link className="underline" href="/login">Back to log in</Link>}
    </form>
  );
}
