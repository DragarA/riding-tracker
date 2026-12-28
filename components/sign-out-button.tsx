"use client";

import { signOut } from "next-auth/react";
import { useDemoMode } from "@/components/demo-banner";

export function SignOutButton() {
  // The demo has its own "Exit demo" link and nobody to sign out.
  if (useDemoMode()) return null;
  return (
    <button type="button" className="btn btn-hero-outline" onClick={() => signOut({ callbackUrl: "/signin" })}>
      Sign out
    </button>
  );
}
