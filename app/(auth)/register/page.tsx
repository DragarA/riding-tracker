"use client";

import { signIn } from "next-auth/react";
import Link from "next/link";
import { useState, type FormEvent } from "react";
import { AuthFrame } from "@/components/auth-frame";

export default function RegisterPage() {
  const registrationEnabled = process.env.NEXT_PUBLIC_ALLOW_REGISTRATION === "true";
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setError(null);
    setBusy(true);
    const response = await fetch("/api/register", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name, email, password })
    }).catch(() => null);

    if (!response?.ok) {
      setBusy(false);
      setError("The account could not be created. Try a different email.");
      return;
    }
    await signIn("credentials", { email, password, redirect: true, callbackUrl: "/dashboard" });
  };

  return (
    <AuthFrame title="Create an admin account">
      {registrationEnabled ? (
        <form onSubmit={handleSubmit}>
          <label className="field">Name<input autoComplete="name" value={name} onChange={(e) => setName(e.target.value)} /></label>
          <label className="field">Email<input type="email" autoComplete="username" value={email} onChange={(e) => setEmail(e.target.value)} required /></label>
          <label className="field">Password<input type="password" autoComplete="new-password" value={password} onChange={(e) => setPassword(e.target.value)} required /></label>
          {error ? <p className="form-error" role="alert">{error}</p> : null}
          <button type="submit" className="btn btn-primary btn-big" disabled={busy}>{busy ? "Creating…" : "Create account"}</button>
        </form>
      ) : (
        <p>Registration is turned off. Ask your admin for access.</p>
      )}
      <Link href="/signin">Back to sign in</Link>
    </AuthFrame>
  );
}
