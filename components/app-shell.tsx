"use client";

import { ChevronLeft, ChevronRight, House, LayoutDashboard, Plus, Receipt, Users } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { DemoBanner } from "@/components/demo-banner";
import { Dialogs } from "@/components/dialogs";
import { SignOutButton } from "@/components/sign-out-button";
import { StableProvider, useStable } from "@/components/stable-provider";
import meadow from "@/public/meadow.jpg";

const PAGES = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/riders", label: "Riders", icon: Users },
  { href: "/boarders", label: "Boarders", icon: House },
  { href: "/expenses", label: "Expenses", icon: Receipt }
];

function MonthPicker() {
  const { monthName, year, moveMonth } = useStable();
  return (
    <div className="picker">
      <button type="button" onClick={() => moveMonth(-1)} aria-label="Previous month"><ChevronLeft aria-hidden="true" /></button>
      <span aria-live="polite">{monthName ? `${monthName} ${year}` : ""}</span>
      <button type="button" onClick={() => moveMonth(1)} aria-label="Next month"><ChevronRight aria-hidden="true" /></button>
    </div>
  );
}

function PageActions({ path }: { path: string }) {
  const { openDialog, data } = useStable();
  const action = (label: string, onClick: () => void, main = true) => (
    <button type="button" className={`btn ${main ? "btn-hero" : "btn-hero-outline"}`} onClick={onClick} disabled={!data}>
      <Plus aria-hidden="true" />{label}
    </button>
  );
  const lesson = action("Log lesson", () => openDialog({ kind: "lesson" }));

  if (path === "/riders") {
    return <>{lesson}{action("Add rider", () => openDialog({ kind: "client", type: "RIDER" }), false)}</>;
  }
  if (path === "/boarders") return action("Add boarder", () => openDialog({ kind: "client", type: "BOARDER" }));
  if (path === "/expenses") return action("Add expense", () => openDialog({ kind: "expense" }));
  return <>{lesson}{action("Add expense", () => openDialog({ kind: "expense" }), false)}</>;
}

function Toast() {
  const { toast, busy } = useStable();
  return (
    <div className="toast" role="status" aria-live="polite">
      {toast ? (
        <div className={toast.isError ? "toast-error" : ""}>
          <span>{toast.text}</span>
          {toast.undo ? <button type="button" onClick={toast.undo} disabled={busy}>Undo</button> : null}
        </div>
      ) : null}
    </div>
  );
}

function Shell({ children }: { children: ReactNode }) {
  const path = usePathname();
  const { monthName, data } = useStable();
  const isDashboard = path === "/dashboard";
  const page = PAGES.find((p) => p.href === path);
  const unpaid = data ? [...data.lessons, ...data.boarding].filter((entry) => !entry.paid).length : null;

  return (
    <>
      <header className="hero">
        <Image src={meadow} alt="" fill priority sizes="100vw" className="hero-photo" />
        <div className="wrap">
          <div className="topbar">
            <Link href="/dashboard" className="logo">Stable Manager</Link>
            <nav className="nav" aria-label="Main">
              {PAGES.map(({ href, label, icon: Icon }) => (
                <Link key={href} href={href} aria-current={path === href ? "page" : undefined}>
                  <Icon aria-hidden="true" />{label}
                </Link>
              ))}
            </nav>
            <SignOutButton />
          </div>
          <div className={isDashboard ? "hero-text hero-text-tall" : "hero-text"}>
            <h1>{isDashboard ? (monthName ? `${monthName} at the stable` : "Your stable") : page?.label}</h1>
            {isDashboard ? (
              <p>
                {unpaid === null ? " " : unpaid === 0 ? "Nothing is waiting for payment." : `${unpaid} ${unpaid === 1 ? "bill is" : "bills are"} still unpaid.`}
              </p>
            ) : null}
            <div className="hero-actions"><MonthPicker /><PageActions path={path} /></div>
          </div>
        </div>
      </header>
      <DemoBanner />
      <main className="wrap content">{children}</main>
      <Dialogs />
      <Toast />
    </>
  );
}

export function AppShell({ children }: { children: ReactNode }) {
  return <StableProvider><Shell>{children}</Shell></StableProvider>;
}
