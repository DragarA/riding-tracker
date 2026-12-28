"use client";

import { Minus, Plus, X } from "lucide-react";
import { useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import { splitName } from "@/components/parts";
import { useStable, type Bill, type Client, type Expense, type Lesson, type Method } from "@/components/stable-provider";
import { boardingTotal, eur, lessonTotal, TERRAIN_RIDE_PRICE } from "@/lib/billing";

// Accepts a decimal comma; an empty field counts as 0.
const toNumber = (text: string) => Number(text.trim().replace(",", ".") || 0);

function Stepper({ label, value, onChange, by, min = 0 }: {
  label: string; value: string; onChange: (value: string) => void; by: number; min?: number;
}) {
  const move = (direction: number) => onChange(String(Math.max(min, (toNumber(value) || 0) + direction * by)));
  return (
    <div className="stepper">
      <label>
        <span>{label}</span>
        <input inputMode="decimal" value={value} onChange={(e) => onChange(e.target.value)} onFocus={(e) => e.target.select()} />
      </label>
      <button type="button" onClick={() => move(-1)} aria-label={`Less: ${label}`}><Minus aria-hidden="true" /></button>
      <button type="button" onClick={() => move(1)} aria-label={`More: ${label}`}><Plus aria-hidden="true" /></button>
    </div>
  );
}

interface Removal {
  label: string;
  question: string;
  path: string;
  method: Method;
  body?: unknown;
  done: string;
}

function DialogForm({ title, submit, onSubmit, removal, children }: {
  title: string;
  submit: string;
  onSubmit: () => Promise<string | null>;
  removal?: Removal;
  children: ReactNode;
}) {
  const { closeDialog, save, busy } = useStable();
  const ref = useRef<HTMLDialogElement>(null);
  const [error, setError] = useState<string | null>(null);
  const [asking, setAsking] = useState(false);

  useEffect(() => {
    const element = ref.current;
    if (!element?.open) element?.showModal();
    return () => element?.close();
  }, []);

  const finish = async (action: Promise<string | null>) => {
    const problem = await action;
    if (problem) setError(problem);
    else closeDialog();
  };

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    setError(null);
    void finish(onSubmit());
  };

  return (
    <dialog
      ref={ref}
      className="dialog"
      aria-label={title}
      onCancel={(e) => { e.preventDefault(); closeDialog(); }}
      onMouseDown={(e) => { if (e.target === ref.current) closeDialog(); }}
    >
      <form onSubmit={handleSubmit} noValidate>
        <div className="card-head">
          <h2>{title}</h2>
          <button type="button" className="icon-btn" onClick={closeDialog} aria-label="Close"><X aria-hidden="true" /></button>
        </div>
        {children}
        {error ? <p className="form-error" role="alert">{error}</p> : null}
        {asking && removal ? (
          <div className="confirm" role="alert">
            <p>{removal.question}</p>
            <div>
              <button type="button" className="btn btn-outline" onClick={() => setAsking(false)}>Keep</button>
              <button
                type="button"
                className="btn btn-danger"
                disabled={busy}
                onClick={() => finish(save(removal.path, removal.method, removal.body, { text: removal.done }))}
              >
                {removal.label}
              </button>
            </div>
          </div>
        ) : (
          <div className="dialog-actions">
            <button type="submit" className="btn btn-primary btn-big" disabled={busy}>{busy ? "Saving…" : submit}</button>
            {removal ? (
              <button type="button" className="btn btn-soft" onClick={() => setAsking(true)}>{removal.label}</button>
            ) : null}
          </div>
        )}
      </form>
    </dialog>
  );
}

function LessonDialog({ lesson, clientId }: { lesson?: Lesson; clientId?: string }) {
  const { data, month, year, monthName, save } = useStable();
  const riders = data?.clients.filter((c) => c.type === "RIDER" && c.active) ?? [];
  const first = riders.find((c) => c.id === clientId);
  const [rider, setRider] = useState(first?.id ?? "");
  const [hours, setHours] = useState(String(lesson?.hours ?? 1));
  const [terrain, setTerrain] = useState(String(lesson?.terrainRides ?? 0));
  const [rate, setRate] = useState(String(lesson?.rateAtTime ?? first?.defaultRate ?? 0));
  const total = lessonTotal(toNumber(hours), toNumber(rate), toNumber(terrain));
  const values = { hours: toNumber(hours), rateAtTime: toNumber(rate), terrainRides: toNumber(terrain) };
  const person = splitName(lesson?.client.name ?? riders.find((c) => c.id === rider)?.name ?? "").person;

  return (
    <DialogForm
      title={lesson ? `Edit lesson, ${person}` : "Log lesson"}
      submit={lesson ? "Save changes" : "Save lesson"}
      onSubmit={() =>
        lesson
          ? save(`/api/lessons/${lesson.id}`, "PATCH", values, { text: `Lesson updated: ${person}, ${eur(total)}` })
          : save("/api/lessons", "POST", { clientId: rider, month, year, ...values }, { text: `Lesson saved: ${person}, ${eur(total)}` })
      }
      removal={lesson && {
        label: "Delete lesson",
        question: `Delete this ${eur(lesson.totalOwed)} lesson entry for ${person}? This cannot be undone.`,
        path: `/api/lessons/${lesson.id}`,
        method: "DELETE",
        done: "Lesson deleted"
      }}
    >
      {lesson ? null : (
        <label className="field">
          Rider
          <select
            value={rider}
            onChange={(e) => {
              setRider(e.target.value);
              setRate(String(riders.find((c) => c.id === e.target.value)?.defaultRate ?? 0));
            }}
          >
            <option value="">Choose a rider</option>
            {riders.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
        </label>
      )}
      <Stepper label="Hours" value={hours} onChange={setHours} by={0.5} />
      <Stepper label={`Terrain rides (${eur(TERRAIN_RIDE_PRICE)} each)`} value={terrain} onChange={setTerrain} by={1} />
      <Stepper label="Rate per hour (€)" value={rate} onChange={setRate} by={5} />
      <div className="total"><span>Total for {monthName}</span><output>{Number.isFinite(total) ? eur(total) : "–"}</output></div>
    </DialogForm>
  );
}

function BillDialog({ bill }: { bill: Bill }) {
  const { save } = useStable();
  const [base, setBase] = useState(String(bill.baseRateAtTime));
  const [fees, setFees] = useState(String(bill.additionalFees));
  const [notes, setNotes] = useState(bill.notes ?? "");
  const total = boardingTotal(toNumber(base), toNumber(fees));
  const { person } = splitName(bill.client.name);

  return (
    <DialogForm
      title={`Edit bill, ${person}`}
      submit="Save changes"
      onSubmit={() =>
        save(`/api/boarding/${bill.id}`, "PATCH", { baseRateAtTime: toNumber(base), additionalFees: toNumber(fees), notes }, { text: `Bill updated: ${person}, ${eur(total)}` })
      }
      removal={{
        label: "Delete bill",
        question: `Delete this ${eur(bill.totalOwed)} boarding bill for ${person}? This cannot be undone.`,
        path: `/api/boarding/${bill.id}`,
        method: "DELETE",
        done: "Bill deleted"
      }}
    >
      <label className="field">Boarding (€)<input inputMode="decimal" value={base} onChange={(e) => setBase(e.target.value)} /></label>
      <label className="field">Extras (€)<input inputMode="decimal" value={fees} onChange={(e) => setFees(e.target.value)} /></label>
      <label className="field">Note<input value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="e.g. Farrier" /></label>
      <div className="total"><span>Total</span><output>{Number.isFinite(total) ? eur(total) : "–"}</output></div>
    </DialogForm>
  );
}

function defaultDate(month: number, year: number) {
  const today = new Date();
  const isThisMonth = today.getMonth() + 1 === month && today.getFullYear() === year;
  const day = isThisMonth ? today.getDate() : 1;
  return `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
}

function ExpenseDialog({ expense }: { expense?: Expense }) {
  const { month, year, save } = useStable();
  const [description, setDescription] = useState(expense?.description ?? "");
  const [cost, setCost] = useState(expense ? String(expense.cost) : "");
  const [date, setDate] = useState(expense?.date.slice(0, 10) ?? defaultDate(month, year));

  const submit = async () => {
    if (!cost.trim()) return "Enter an amount.";
    const body = { description, cost: toNumber(cost), date };
    return expense
      ? save(`/api/expenses/${expense.id}`, "PATCH", body, { text: "Expense updated" })
      : save("/api/expenses", "POST", body, { text: `Expense saved: ${eur(body.cost)}` });
  };

  return (
    <DialogForm
      title={expense ? "Edit expense" : "Add expense"}
      submit={expense ? "Save changes" : "Save expense"}
      onSubmit={submit}
      removal={expense && {
        label: "Delete expense",
        question: `Delete “${expense.description}”? This cannot be undone.`,
        path: `/api/expenses/${expense.id}`,
        method: "DELETE",
        done: "Expense deleted"
      }}
    >
      <label className="field">Description<input value={description} onChange={(e) => setDescription(e.target.value)} placeholder="e.g. Hay delivery" /></label>
      <label className="field">Amount (€)<input inputMode="decimal" value={cost} onChange={(e) => setCost(e.target.value)} placeholder="0" /></label>
      <label className="field">Date<input type="date" value={date} onChange={(e) => setDate(e.target.value)} /></label>
    </DialogForm>
  );
}

function ClientDialog({ type, client }: { type: Client["type"]; client?: Client }) {
  const { save } = useStable();
  const isRider = type === "RIDER";
  const noun = isRider ? "rider" : "boarder";
  const [name, setName] = useState(client?.name ?? "");
  const [rate, setRate] = useState(client ? String(isRider ? client.defaultRate : client.baseBoardingRate) : "");

  const submit = async () => {
    if (!rate.trim()) return "Enter a rate.";
    const body = { name, [isRider ? "defaultRate" : "baseBoardingRate"]: toNumber(rate) };
    return client
      ? save(`/api/clients/${client.id}`, "PATCH", body, { text: `${splitName(name).person} updated` })
      : save("/api/clients", "POST", { ...body, type }, { text: `${splitName(name).person} added` });
  };

  return (
    <DialogForm
      title={client ? `Edit ${noun}` : `Add ${noun}`}
      submit={client ? "Save changes" : `Add ${noun}`}
      onSubmit={submit}
      removal={client && {
        label: `Archive ${noun}`,
        question: `Archive ${splitName(client.name).person}? Past entries stay, and you can restore them at any time.`,
        path: `/api/clients/${client.id}`,
        method: "PATCH",
        body: { active: false },
        done: `${splitName(client.name).person} archived`
      }}
    >
      <label className="field">Name<input value={name} onChange={(e) => setName(e.target.value)} placeholder={isRider ? "" : "e.g. Nina Krajnc (Horse: Orion)"} /></label>
      <label className="field">
        {isRider ? "Rate per hour (€)" : "Boarding per month (€)"}
        <input inputMode="decimal" value={rate} onChange={(e) => setRate(e.target.value)} placeholder="0" />
      </label>
      {client ? <p className="muted">A new rate applies to new entries. Existing ones keep theirs.</p> : null}
    </DialogForm>
  );
}

export function Dialogs() {
  const { dialog } = useStable();
  if (!dialog) return null;
  switch (dialog.kind) {
    case "lesson": return <LessonDialog lesson={dialog.lesson} clientId={dialog.clientId} />;
    case "bill": return <BillDialog bill={dialog.bill} />;
    case "expense": return <ExpenseDialog expense={dialog.expense} />;
    case "client": return <ClientDialog type={dialog.type} client={dialog.client} />;
  }
}
