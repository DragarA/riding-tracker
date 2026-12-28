"use client";

import { signIn } from "next-auth/react";
import Link from "next/link";
import { useState, type FormEvent } from "react";
import { AuthFrame } from "@/components/auth-frame";
import { enterDemoMode, exitDemoMode } from "@/lib/demo-store";

export default function SignInPage() {
  const registrationEnabled = process.env.NEXT_PUBLIC_ALLOW_REGISTRATION === "true";
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setError(null);
    setBusy(true);
    exitDemoMode();
    const result = await signIn("credentials", { email, password, redirect: false }).catch(() => null);
    if (result && !result.error) {
      window.location.href = "/dashboard";
      return;
    }
    setBusy(false);
    setError(result?.error === "CredentialsSignin" ? "Wrong email or password." : "Sign-in is not working right now. Try again in a moment.");
  };

  return (
    <AuthFrame title="Sign in">
      <form onSubmit={handleSubmit}>
        <label className="field">Email<input type="email" autoComplete="username" value={email} onChange={(e) => setEmail(e.target.value)} required /></label>
        <label className="field">Password<input type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} required /></label>
        {error ? <p className="form-error" role="alert">{error}</p> : null}
        <button type="submit" className="btn btn-primary btn-big" disabled={busy}>{busy ? "Signing in…" : "Sign in"}</button>
      </form>
      <button type="button" className="btn btn-outline btn-big" onClick={() => { enterDemoMode(); window.location.href = "/dashboard"; }}>
        Try the demo
      </button>
      {registrationEnabled ? <Link href="/register">Create an admin account</Link> : null}
    </AuthFrame>
  );
}
