"use client";

import { useState } from "react";
import { ArchivedClients } from "@/components/archived-clients";
import { PaidButton, splitName, StatusBadge, sum, WhenLoaded, Who } from "@/components/parts";
import { useStable, type Bill, type Client, type MonthData } from "@/components/stable-provider";
import { boardingTotal, eur } from "@/lib/billing";

interface Draft {
  notes: string;
  fees: string;
}

const EMPTY: Draft = { notes: "", fees: "" };
const feeOf = (draft: Draft) => Number(draft.fees.replace(",", ".") || 0);

function Boarders({ data }: { data: MonthData }) {
  const { openDialog, run, busy, month, year, monthName } = useStable();
  const [drafts, setDrafts] = useState<Record<string, Draft>>({});

  const all = data.clients.filter((c) => c.type === "BOARDER");
  const billsOf = (id: string) => data.boarding.filter((b) => b.clientId === id);
  // Archived boarders stay visible in months where they were billed.
  const boarders = all.filter((c) => c.active || billsOf(c.id).length > 0);
  const unbilled = boarders.filter((c) => billsOf(c.id).length === 0);
  // Older versions could bill the same month twice; show every bill so it can be fixed.
  const repeated = boarders.filter((c) => billsOf(c.id).length > 1);
  const rows = boarders.flatMap((client): { client: Client; existing?: Bill }[] => {
    const bills = billsOf(client.id);
    return bills.length > 0 ? bills.map((existing) => ({ client, existing })) : [{ client }];
  });
  const draftOf = (id: string) => drafts[id] ?? EMPTY;
  const totalOf = (c: Client) => boardingTotal(c.baseBoardingRate, feeOf(draftOf(c.id)));
  const edit = (id: string, change: Partial<Draft>) =>
    setDrafts((current) => ({ ...current, [id]: { ...EMPTY, ...current[id], ...change } }));

  const bill = async (clients: Client[]) => {
    const entries = clients.map((c) => ({
      clientId: c.id,
      month,
      year,
      baseRateAtTime: c.baseBoardingRate,
      additionalFees: feeOf(draftOf(c.id)),
      notes: draftOf(c.id).notes
    }));
    const text = clients.length === 1 ? `${splitName(clients[0].name).person} billed ${eur(totalOf(clients[0]))}` : `${clients.length} boarders billed`;
    const ok = await run("/api/boarding", "POST", { entries }, { text });
    if (ok) setDrafts((current) => Object.fromEntries(Object.entries(current).filter(([id]) => !clients.some((c) => c.id === id))));
  };

  return (
    <div className="stack">
      <section className="card">
        {repeated.length > 0 ? (
          <p className="warning">
            Billed more than once for {monthName}: {repeated.map((c) => splitName(c.name).person).join(", ")}. If that is a mistake, use Edit bill to delete the extra one.
          </p>
        ) : null}
        {unbilled.length > 0 ? (
          <div className="card-head">
            <h2>{unbilled.length} not billed for {monthName}</h2>
            {unbilled.length > 1 ? (
              <button type="button" className="btn btn-primary" disabled={busy} onClick={() => bill(unbilled)}>
                Bill all {unbilled.length}, {eur(sum(unbilled, totalOf))}
              </button>
            ) : null}
          </div>
        ) : null}
        {boarders.length === 0 ? (
          <p className="empty">No boarders yet. Add your first one to start billing.</p>
        ) : (
          <table className="table">
            <thead><tr><th>Boarder</th><th>Extras</th><th className="amount">Total</th><th>Status</th><th><span className="sr-only">Actions</span></th></tr></thead>
            <tbody>
              {rows.map(({ client, existing }) => {
                const { person } = splitName(client.name);
                const draft = draftOf(client.id);
                return (
                  <tr key={existing?.id ?? client.id}>
                    <td className="main">
                      <Who client={client}>
                        <button type="button" className="text-btn" onClick={() => openDialog({ kind: "client", type: "BOARDER", client })} aria-label={`Edit boarder ${person}`}>
                          {eur(client.baseBoardingRate)} per month, edit
                        </button>
                      </Who>
                    </td>
                    <td className="details">
                      {existing ? (
                        <>{existing.notes || (existing.additionalFees ? "Extras" : "None")}{existing.additionalFees ? ` (${eur(existing.additionalFees)})` : ""}</>
                      ) : (
                        <div className="extras">
                          <input value={draft.notes} onChange={(e) => edit(client.id, { notes: e.target.value })} placeholder="e.g. Farrier" aria-label={`What the extra is for, ${person}`} />
                          <input inputMode="decimal" value={draft.fees} onChange={(e) => edit(client.id, { fees: e.target.value })} placeholder="€0" aria-label={`Extra amount in euros, ${person}`} />
                        </div>
                      )}
                    </td>
                    <td className="amount">{existing ? eur(existing.totalOwed) : Number.isFinite(totalOf(client)) ? eur(totalOf(client)) : "–"}</td>
                    <td className="status"><StatusBadge status={existing ? (existing.paid ? "paid" : "unpaid") : "none"} /></td>
                    <td className="actions">
                      {existing ? (
                        <>
                          <PaidButton entry={existing} kind="boarding" />
                          <button type="button" className="btn btn-soft" onClick={() => openDialog({ kind: "bill", bill: existing })} aria-label={`Edit bill, ${person}`}>Edit bill</button>
                        </>
                      ) : (
                        <button type="button" className="btn btn-primary" disabled={busy} onClick={() => bill([client])} aria-label={`Create bill for ${person}`}>Create bill</button>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </section>
      <ArchivedClients clients={all.filter((c) => !c.active)} />
    </div>
  );
}

export default function BoardersPage() {
  const { month, year } = useStable();
  // The key clears unsaved extras when the month changes.
  return <WhenLoaded>{(data) => <Boarders key={`${year}-${month}`} data={data} />}</WhenLoaded>;
}
