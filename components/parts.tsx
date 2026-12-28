"use client";

import { Check, Clock } from "lucide-react";
import type { ReactNode } from "react";
import { useStable, type Bill, type Client, type Lesson, type MonthData } from "@/components/stable-provider";
import { eur } from "@/lib/billing";

/** Horse names are kept in the client name, as in "Nina Krajnc (Horse: Orion)". */
export function splitName(name: string) {
  const match = name.match(/^(.+?)\s*\(horse:\s*(.+)\)$/i);
  return match ? { person: match[1], horse: match[2] } : { person: name, horse: null };
}

export function Who({ client, note, children }: { client: Client; note?: string; children?: ReactNode }) {
  const { person, horse } = splitName(client.name);
  const initials = person.split(/\s+/).slice(0, 2).map((word) => word[0]).join("").toUpperCase();
  const line = [note, horse && (note ? horse : `Horse: ${horse}`)].filter(Boolean).join(", ");
  return (
    <div className="who">
      <span className={`avatar ${client.type === "BOARDER" ? "avatar-boarder" : ""}`} aria-hidden="true">
        {initials}
      </span>
      <div>
        <b>{person}</b>
        {line ? <small>{line}</small> : null}
        {children}
      </div>
    </div>
  );
}

export function StatusBadge({ status }: { status: "paid" | "unpaid" | "none" }) {
  if (status === "none") return <span className="badge">Not billed</span>;
  return status === "paid" ? (
    <span className="badge badge-paid"><Check aria-hidden="true" />Paid</span>
  ) : (
    <span className="badge badge-unpaid"><Clock aria-hidden="true" />Unpaid</span>
  );
}

export function PaidButton({ entry, kind }: { entry: Lesson | Bill; kind: "lessons" | "boarding" }) {
  const { run, busy } = useStable();
  const { person } = splitName(entry.client.name);
  const path = `/api/${kind}/${entry.id}`;
  const text = `${person}: ${eur(entry.totalOwed)} marked `;

  const toggle = () =>
    run(path, "PATCH", { paid: !entry.paid }, {
      text: text + (entry.paid ? "unpaid" : "paid"),
      undo: () => void run(path, "PATCH", { paid: entry.paid }, { text: text + (entry.paid ? "paid" : "unpaid") })
    });

  return (
    <button
      type="button"
      className={`btn ${entry.paid ? "btn-soft" : "btn-outline"}`}
      disabled={busy}
      onClick={toggle}
      aria-label={`Mark ${person} ${entry.paid ? "unpaid" : "paid"}, ${eur(entry.totalOwed)}`}
    >
      {entry.paid ? "Mark unpaid" : "Mark paid"}
    </button>
  );
}

/** Shows loading and error states, and renders children once the month is ready. */
export function WhenLoaded({ children }: { children: (data: MonthData) => ReactNode }) {
  const { data, error, reload, monthName } = useStable();
  if (error) {
    return (
      <section className="card notice" role="alert">
        <h2>{monthName} could not be loaded</h2>
        <p>{error}</p>
        <button type="button" className="btn btn-primary" onClick={reload}>Try again</button>
      </section>
    );
  }
  if (!data) {
    return <section className="card notice" role="status">Loading {monthName}…</section>;
  }
  return children(data);
}

export const sum = <T,>(rows: T[], pick: (row: T) => number) => rows.reduce((total, row) => total + pick(row), 0);
