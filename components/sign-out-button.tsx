"use client";

import { useEffect, useState } from "react";
import { signOut } from "next-auth/react";
import { Button } from "@/components/ui/button";
import { exitDemoMode, isDemoMode } from "@/lib/demo-store";

export function SignOutButton() {
  const [demo, setDemo] = useState(false);

  useEffect(() => {
    setDemo(isDemoMode());
  }, []);

  const handleClick = () => {
    if (demo) {
      exitDemoMode();
      window.location.href = "/signin";
      return;
    }
    signOut({ callbackUrl: "/signin" });
  };

  return (
    <Button
      variant="secondary"
      size="sm"
      onClick={handleClick}
      className="border-stable-hay/40 text-stable-hay hover:bg-stable-hay/10"
    >
      {demo ? "Exit Demo" : "Sign Out"}
    </Button>
  );
}
