"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
  type ReactNode
} from "react";
import { MONTHS, shiftMonth, type MonthYear } from "@/lib/billing";

export interface Client {
  id: string;
  name: string;
  type: "RIDER" | "BOARDER";
  defaultRate: number;
  baseBoardingRate: number;
  active: boolean;
}

export interface Lesson {
  id: string;
  clientId: string;
  hours: number;
  rateAtTime: number;
  terrainRides: number;
  totalOwed: number;
  paid: boolean;
  client: Client;
}

export interface Bill {
  id: string;
  clientId: string;
  baseRateAtTime: number;
  additionalFees: number;
  notes: string | null;
  totalOwed: number;
  paid: boolean;
  client: Client;
}

export interface Expense {
  id: string;
  date: string;
  description: string;
  cost: number;
}

export interface MonthSummary extends MonthYear {
  income: number;
  expenses: number;
}

export interface MonthData {
  clients: Client[];
  lessons: Lesson[];
  boarding: Bill[];
  expenses: Expense[];
  summary: MonthSummary[];
}

export type DialogState =
  | { kind: "lesson"; lesson?: Lesson; clientId?: string }
  | { kind: "bill"; bill: Bill }
  | { kind: "expense"; expense?: Expense }
  | { kind: "client"; type: Client["type"]; client?: Client };

interface Toast {
  text: string;
  isError?: boolean;
  undo?: () => void;
}

export type Method = "POST" | "PATCH" | "DELETE";

interface StableContext extends MonthYear {
  monthName: string;
  setMonth: (value: MonthYear) => void;
  moveMonth: (by: number) => void;
  /** Data for the selected month, or null while it is loading. */
  data: MonthData | null;
  error: string | null;
  reload: () => void;
  /** Saves a change, then refreshes. Returns an error message, or null when it worked. */
  save: (path: string, method: Method, body?: unknown, done?: Toast) => Promise<string | null>;
  /** Like save, but reports a failure in the toast. For actions outside a dialog. */
  run: (path: string, method: Method, body: unknown, done: Toast) => Promise<boolean>;
  busy: boolean;
  dialog: DialogState | null;
  openDialog: (dialog: DialogState) => void;
  closeDialog: () => void;
  toast: Toast | null;
}

const Context = createContext<StableContext | null>(null);

export function useStable() {
  const value = useContext(Context);
  if (!value) throw new Error("useStable must be used inside StableProvider");
  return value;
}

// The selected month is remembered in the browser and shared between tabs.
const MONTH_KEY = "shared-month-year";
const MONTH_EVENT = "stable-month";

function subscribeMonth(notify: () => void) {
  window.addEventListener("storage", notify);
  window.addEventListener(MONTH_EVENT, notify);
  return () => {
    window.removeEventListener("storage", notify);
    window.removeEventListener(MONTH_EVENT, notify);
  };
}

function parseMonth(raw: string): MonthYear {
  try {
    const { month, year } = JSON.parse(raw);
    if (Number.isInteger(month) && month >= 1 && month <= 12 && Number.isInteger(year)) return { month, year };
  } catch {
    // Nothing saved yet, or not readable: use today.
  }
  const today = new Date();
  return { month: today.getMonth() + 1, year: today.getFullYear() };
}

async function readError(response: Response) {
  const body = await response.json().catch(() => null);
  return (body as { error?: string } | null)?.error ?? "Something went wrong. Try again.";
}

const OFFLINE = "Could not reach the server. Check your connection and try again.";

async function getJson(path: string, signal: AbortSignal) {
  const response = await fetch(path, { signal });
  if (!response.ok) throw new Error(await readError(response));
  return response.json();
}

export function StableProvider({ children }: { children: ReactNode }) {
  // Pages are prerendered, so the month is only known once in the browser.
  const saved = useSyncExternalStore(
    subscribeMonth,
    () => window.localStorage.getItem(MONTH_KEY) ?? "",
    () => null
  );
  const { month, year } = useMemo(() => parseMonth(saved ?? ""), [saved]);
  const ready = saved !== null;
  const key = `${year}-${month}`;

  const [version, setVersion] = useState(0);
  const [loaded, setLoaded] = useState<{ key: string; data?: MonthData; error?: string } | null>(null);
  const [dialog, setDialog] = useState<DialogState | null>(null);
  const [toast, setToast] = useState<Toast | null>(null);
  const [busy, setBusy] = useState(false);
  const inFlight = useRef(false);

  useEffect(() => {
    if (!ready) return;
    const controller = new AbortController();
    const query = `?month=${month}&year=${year}`;
    const get = (path: string) => getJson(path, controller.signal);

    Promise.all([
      get("/api/clients?includeInactive=true"),
      get(`/api/lessons${query}`),
      get(`/api/boarding${query}`),
      get(`/api/expenses${query}`),
      get(`/api/summary${query}`)
    ])
      .then(([clients, lessons, boarding, expenses, summary]) => {
        // A slower answer for a month that is no longer selected must not win.
        if (controller.signal.aborted) return;
        setLoaded({ key, data: { clients, lessons, boarding, expenses, summary } });
      })
      .catch((error: Error) => {
        if (controller.signal.aborted) return;
        setLoaded({ key, error: error instanceof TypeError ? OFFLINE : error.message });
      });
    return () => controller.abort();
  }, [ready, key, month, year, version]);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 7000);
    return () => window.clearTimeout(timer);
  }, [toast]);

  const setMonth = useCallback((value: MonthYear) => {
    window.localStorage.setItem(MONTH_KEY, JSON.stringify(value));
    window.dispatchEvent(new Event(MONTH_EVENT));
  }, []);

  const reload = useCallback(() => {
    setLoaded(null);
    setVersion((v) => v + 1);
  }, []);

  const save = useCallback<StableContext["save"]>(async (path, method, body, done) => {
    // Ignores a second click while the first one is still being saved.
    if (inFlight.current) return "Still saving the last change.";
    inFlight.current = true;
    setBusy(true);
    try {
      const response = await fetch(path, {
        method,
        headers: { "Content-Type": "application/json" },
        body: body === undefined ? undefined : JSON.stringify(body)
      });
      if (!response.ok) return await readError(response);
      if (done) setToast(done);
      return null;
    } catch {
      return OFFLINE;
    } finally {
      inFlight.current = false;
      setBusy(false);
      setVersion((v) => v + 1);
    }
  }, []);

  const run = useCallback<StableContext["run"]>(
    async (path, method, body, done) => {
      const error = await save(path, method, body, done);
      if (error) setToast({ text: error, isError: true });
      return !error;
    },
    [save]
  );

  const current = loaded?.key === key ? loaded : null;
  const value: StableContext = {
    month,
    year,
    monthName: ready ? MONTHS[month - 1] : "",
    setMonth,
    moveMonth: (by) => setMonth(shiftMonth({ month, year }, by)),
    data: current?.data ?? null,
    error: current?.error ?? null,
    reload,
    save,
    run,
    busy,
    dialog,
    openDialog: setDialog,
    closeDialog: () => setDialog(null),
    toast
  };

  return <Context.Provider value={value}>{children}</Context.Provider>;
}
