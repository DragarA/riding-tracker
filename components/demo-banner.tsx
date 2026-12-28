"use client";

import { useSyncExternalStore } from "react";
import { exitDemoMode, isDemoMode, resetDemoData } from "@/lib/demo-store";

const never = () => () => {};
export const useDemoMode = () => useSyncExternalStore(never, isDemoMode, () => false);

export function DemoBanner() {
  if (!useDemoMode()) return null;

  const leave = (action: () => void, to: string) => () => {
    action();
    window.location.href = to;
  };

  return (
    <div className="demo-banner">
      <p>This is a demo with sample data. Changes stay in this browser tab.</p>
      <button type="button" className="text-btn" onClick={leave(resetDemoData, "/dashboard")}>Reset sample data</button>
      <button type="button" className="text-btn" onClick={leave(exitDemoMode, "/signin")}>Exit demo</button>
    </div>
  );
}
