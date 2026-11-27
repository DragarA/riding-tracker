"use client";

import { useEffect, useState } from "react";
import { exitDemoMode, isDemoMode, resetDemoData } from "@/lib/demo-store";

export function DemoBanner() {
  const [demo, setDemo] = useState(false);

  useEffect(() => {
    setDemo(isDemoMode());
  }, []);

  if (!demo) return null;

  return (
    <div className="border-b border-stable-saddle/25 bg-stable-hay/25 text-stable-ink">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2 px-4 py-2 text-xs">
        <p>
          <span className="font-semibold uppercase tracking-wider text-stable-saddle">Demo Mode</span>
          {" — "}
          Exploring with sample ranch data stored locally in your browser. Production data is never accessed.
        </p>
        <div className="flex items-center gap-3">
          <button
            type="button"
            className="font-semibold text-stable-saddle underline hover:opacity-80"
            onClick={() => {
              resetDemoData();
              window.location.reload();
            }}
          >
            Reset Sample Data
          </button>
          <button
            type="button"
            className="font-semibold text-stable-ink underline hover:opacity-80"
            onClick={() => {
              exitDemoMode();
              window.location.href = "/signin";
            }}
          >
            Exit Demo
          </button>
        </div>
      </div>
    </div>
  );
}
