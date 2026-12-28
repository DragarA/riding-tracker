"use client";

import { Plus } from "lucide-react";
import { ArchivedClients } from "@/components/archived-clients";
import { splitName, StatusBadge, sum, WhenLoaded, Who } from "@/components/parts";
import { useStable, type MonthData } from "@/components/stable-provider";
import { describeLesson, eur } from "@/lib/billing";

function Riders({ data }: { data: MonthData }) {
  const { openDialog, monthName } = useStable();
  const all = data.clients.filter((c) => c.type === "RIDER");
  const riders = all.filter((c) => c.active);

  return (
    <div className="stack">
      <section className="card">
        {riders.length === 0 ? (
          <p className="empty">No riders yet. Add your first one to start logging lessons.</p>
        ) : (
          <table className="table">
            <thead><tr><th>Rider</th><th>{monthName}</th><th className="amount">Total</th><th>Status</th><th><span className="sr-only">Actions</span></th></tr></thead>
            <tbody>
              {riders.map((rider) => {
                const lessons = data.lessons.filter((l) => l.clientId === rider.id);
                const { person } = splitName(rider.name);
                return (
                  <tr key={rider.id}>
                    <td className="main"><Who client={rider} note={`${eur(rider.defaultRate)} per hour`} /></td>
                    <td className="details">{lessons.length ? describeLesson(sum(lessons, (l) => l.hours), sum(lessons, (l) => l.terrainRides)) : "No lessons yet"}</td>
                    <td className="amount">{lessons.length ? eur(sum(lessons, (l) => l.totalOwed)) : "–"}</td>
                    <td className="status">{lessons.length ? <StatusBadge status={lessons.every((l) => l.paid) ? "paid" : "unpaid"} /> : null}</td>
                    <td className="actions">
                      <button type="button" className="btn btn-outline" onClick={() => openDialog({ kind: "lesson", clientId: rider.id })} aria-label={`Log lesson for ${person}`}><Plus aria-hidden="true" />Log lesson</button>
                      <button type="button" className="btn btn-soft" onClick={() => openDialog({ kind: "client", type: "RIDER", client: rider })} aria-label={`Edit rider ${person}`}>Edit</button>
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

export default function RidersPage() {
  return <WhenLoaded>{(data) => <Riders data={data} />}</WhenLoaded>;
}
