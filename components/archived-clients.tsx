"use client";

import { splitName, Who } from "@/components/parts";
import { useStable, type Client } from "@/components/stable-provider";

export function ArchivedClients({ clients }: { clients: Client[] }) {
  const { run, busy } = useStable();
  if (clients.length === 0) return null;
  return (
    <details className="card archived">
      <summary>Archived ({clients.length})</summary>
      <ul>
        {clients.map((client) => (
          <li key={client.id}>
            <Who client={client} />
            <button
              type="button"
              className="btn btn-outline"
              disabled={busy}
              onClick={() => run(`/api/clients/${client.id}`, "PATCH", { active: true }, { text: `${splitName(client.name).person} restored` })}
              aria-label={`Restore ${splitName(client.name).person}`}
            >
              Restore
            </button>
          </li>
        ))}
      </ul>
    </details>
  );
}
