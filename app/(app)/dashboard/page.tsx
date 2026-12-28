"use client";

import Link from "next/link";
import { useState } from "react";
import { PaidButton, splitName, StatusBadge, sum, WhenLoaded, Who } from "@/components/parts";
import { useStable, type MonthData, type MonthSummary } from "@/components/stable-provider";
import { describeLesson, eur, MONTHS } from "@/lib/billing";

type Filter = "all" | "unpaid" | "paid";
const FILTERS: [Filter, string][] = [["all", "All"], ["unpaid", "Unpaid"], ["paid", "Paid"]];

function Activity({ data }: { data: MonthData }) {
  const { openDialog } = useStable();
  const [filter, setFilter] = useState<Filter>("all");

  const rows = [
    ...data.lessons.map((lesson) => ({
      entry: lesson,
      kind: "lessons" as const,
      type: "Lessons",
      details: describeLesson(lesson.hours, lesson.terrainRides),
      edit: () => openDialog({ kind: "lesson", lesson })
    })),
    ...data.boarding.map((bill) => ({
      entry: bill,
      kind: "boarding" as const,
      type: "Boarding",
      details: [bill.notes || "Boarding", bill.additionalFees ? `(${eur(bill.additionalFees)} extra)` : ""].join(" "),
      edit: () => openDialog({ kind: "bill", bill })
    }))
  ].sort((a, b) => Number(a.entry.paid) - Number(b.entry.paid) || a.entry.client.name.localeCompare(b.entry.client.name));

  const matching = (f: Filter) => rows.filter(({ entry }) => f === "all" || entry.paid === (f === "paid"));
  const shown = matching(filter);

  return (
    <section className="card">
      <div className="card-head">
        <h2>Lessons and boarding</h2>
        <div className="segments" role="group" aria-label="Show">
          {FILTERS.map(([key, label]) => (
            <button key={key} type="button" aria-pressed={filter === key} onClick={() => setFilter(key)}>
              {label} <span>{matching(key).length}</span>
            </button>
          ))}
        </div>
      </div>
      {shown.length === 0 ? (
        <p className="empty">
          {rows.length === 0 ? "Nothing here yet. Log a lesson to get started." : filter === "unpaid" ? "Everyone has paid this month." : "No payments yet this month."}
        </p>
      ) : (
        <table className="table">
          <thead><tr><th>Client</th><th>Details</th><th className="amount">Amount</th><th>Status</th><th><span className="sr-only">Actions</span></th></tr></thead>
          <tbody>
            {shown.map(({ entry, kind, type, details, edit }) => (
              <tr key={entry.id}>
                <td className="main"><Who client={entry.client} note={type} /></td>
                <td className="details">{details}</td>
                <td className="amount">{eur(entry.totalOwed)}</td>
                <td className="status"><StatusBadge status={entry.paid ? "paid" : "unpaid"} /></td>
                <td className="actions">
                  <PaidButton entry={entry} kind={kind} />
                  <button type="button" className="btn btn-soft" onClick={edit} aria-label={`Edit ${type.toLowerCase()}, ${splitName(entry.client.name).person}`}>Edit</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </section>
  );
}

function Chart({ summary }: { summary: MonthSummary[] }) {
  const { month, setMonth } = useStable();
  const top = Math.max(1, ...summary.flatMap((m) => [m.income, m.expenses]));
  return (
    <section className="card">
      <div className="card-head">
        <h2>Income and expenses</h2>
        <div className="legend"><span><i className="bar-income" />Income</span><span><i className="bar-expenses" />Expenses</span></div>
      </div>
      <div className="chart">
        {summary.map((m) => (
          <button
            key={`${m.year}-${m.month}`}
            type="button"
            aria-pressed={m.month === month}
            aria-label={`${MONTHS[m.month - 1]} ${m.year}: income ${eur(m.income)}, expenses ${eur(m.expenses)}`}
            onClick={() => setMonth({ month: m.month, year: m.year })}
          >
            <span className="chart-value">{eur(Math.round(m.income))}</span>
            <span className="chart-bars">
              <i className="bar-income" style={{ height: `${(m.income / top) * 100}%` }} />
              <i className="bar-expenses" style={{ height: `${(m.expenses / top) * 100}%` }} />
            </span>
            <span className="chart-label">{MONTHS[m.month - 1].slice(0, 3)}</span>
          </button>
        ))}
      </div>
    </section>
  );
}

function Dashboard({ data }: { data: MonthData }) {
  const entries = [...data.lessons, ...data.boarding];
  const income = sum(entries, (e) => e.totalOwed);
  const received = sum(entries.filter((e) => e.paid), (e) => e.totalOwed);
  const expenses = sum(data.expenses, (e) => e.cost);
  const hours = sum(data.lessons, (l) => l.hours);
  const billed = new Set(data.boarding.map((b) => b.clientId));
  const unbilled = data.clients.filter((c) => c.type === "BOARDER" && c.active && !billed.has(c.id));

  return (
    <>
      <section className="card figures" aria-label="This month">
        <div className={income - received > 0 ? "figure-unpaid" : ""}><span>Unpaid</span><b>{eur(income - received)}</b></div>
        <div><span>Income</span><b>{eur(income)}</b></div>
        <div><span>Expenses</span><b>{eur(expenses)}</b></div>
        <div><span>Profit</span><b>{eur(income - expenses)}</b></div>
      </section>
      <div className="columns">
        <Activity data={data} />
        <div className="stack">
          <section className="card">
            <h2>Payments</h2>
            <div className="progress"><i style={{ width: `${income ? (received / income) * 100 : 0}%` }} /></div>
            <div className="progress-text">
              <span><b>{eur(received)}</b>received</span>
              <span><b>{eur(income - received)}</b>unpaid</span>
            </div>
            <p className="muted progress-note">{describeLesson(hours, sum(data.lessons, (l) => l.terrainRides))} this month.</p>
            {unbilled.length > 0 ? (
              <div className="hint">
                <span>{unbilled.length <= 3 ? unbilled.map((c) => splitName(c.name).person).join(", ") : `${unbilled.length} boarders`} not billed for boarding yet.</span>
                <Link href="/boarders" className="btn btn-outline">Go to boarders</Link>
              </div>
            ) : null}
          </section>
          <Chart summary={data.summary} />
        </div>
      </div>
    </>
  );
}

export default function DashboardPage() {
  return <WhenLoaded>{(data) => <Dashboard data={data} />}</WhenLoaded>;
}
