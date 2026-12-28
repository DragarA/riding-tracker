import { boardingTotal, lessonTotal, monthsEndingAt, round2, shiftMonth } from "@/lib/billing";
import {
  boardingCreateSchema,
  boardingUpdateSchema,
  clientCreateSchema,
  clientUpdateSchema,
  expenseSchema,
  lessonCreateSchema,
  lessonUpdateSchema
} from "@/lib/schemas";

export const DEMO_COOKIE_NAME = "stable_demo";
const DEMO_STORAGE_KEY = "stable-manager-demo-v2";

export interface DemoClient {
  id: string;
  name: string;
  type: "RIDER" | "BOARDER";
  defaultRate: number;
  baseBoardingRate: number;
  active: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface DemoLessonLog {
  id: string;
  clientId: string;
  hours: number;
  rateAtTime: number;
  terrainRides: number;
  totalOwed: number;
  month: number;
  year: number;
  paid: boolean;
  createdAt: string;
}

export interface DemoBoardingLog {
  id: string;
  clientId: string;
  month: number;
  year: number;
  baseRateAtTime: number;
  additionalFees: number;
  notes: string | null;
  totalOwed: number;
  paid: boolean;
  createdAt: string;
}

export interface DemoExpense {
  id: string;
  date: string;
  description: string;
  cost: number;
  createdAt: string;
}

interface DemoState {
  clients: DemoClient[];
  lessons: DemoLessonLog[];
  boarding: DemoBoardingLog[];
  expenses: DemoExpense[];
}

export function isDemoMode(): boolean {
  if (typeof document === "undefined") return false;
  return document.cookie
    .split(";")
    .some((part) => part.trim() === `${DEMO_COOKIE_NAME}=1`);
}

export function enterDemoMode(): void {
  if (typeof document === "undefined") return;
  document.cookie = `${DEMO_COOKIE_NAME}=1; path=/; SameSite=Lax`;
  window.localStorage.removeItem("shared-month-year");
}

export function exitDemoMode(): void {
  if (typeof document === "undefined") return;
  document.cookie = `${DEMO_COOKIE_NAME}=; path=/; max-age=0; SameSite=Lax`;
  window.sessionStorage.removeItem(DEMO_STORAGE_KEY);
}

export function resetDemoData(): void {
  if (typeof window === "undefined") return;
  window.sessionStorage.removeItem(DEMO_STORAGE_KEY);
}

function buildInitialDemoState(): DemoState {
  const now = new Date();
  const month = now.getMonth() + 1;
  const year = now.getFullYear();
  const prevMonth = month === 1 ? 12 : month - 1;
  const prevYear = month === 1 ? year - 1 : year;
  const isoNow = now.toISOString();

  const clients: DemoClient[] = [
    { id: "demo-c1", name: "Maya Kovač", type: "RIDER", defaultRate: 35, baseBoardingRate: 0, active: true, createdAt: isoNow, updatedAt: isoNow },
    { id: "demo-c2", name: "Luka Novak", type: "RIDER", defaultRate: 40, baseBoardingRate: 0, active: true, createdAt: isoNow, updatedAt: isoNow },
    { id: "demo-c3", name: "Eva Horvat", type: "RIDER", defaultRate: 35, baseBoardingRate: 0, active: true, createdAt: isoNow, updatedAt: isoNow },
    { id: "demo-c4", name: "Sara Vidmar", type: "RIDER", defaultRate: 45, baseBoardingRate: 0, active: true, createdAt: isoNow, updatedAt: isoNow },
    { id: "demo-c5", name: "Tomaž Zupan (Horse: Luna)", type: "BOARDER", defaultRate: 0, baseBoardingRate: 420, active: true, createdAt: isoNow, updatedAt: isoNow },
    { id: "demo-c6", name: "Nina Krajnc (Horse: Orion)", type: "BOARDER", defaultRate: 0, baseBoardingRate: 450, active: true, createdAt: isoNow, updatedAt: isoNow },
    { id: "demo-c7", name: "Miha Petek (Horse: Bella)", type: "BOARDER", defaultRate: 0, baseBoardingRate: 420, active: true, createdAt: isoNow, updatedAt: isoNow }
  ];

  const lessons: DemoLessonLog[] = [
    { id: "demo-l1", clientId: "demo-c1", hours: 6, rateAtTime: 35, terrainRides: 1, totalOwed: 260, month, year, paid: true, createdAt: isoNow },
    { id: "demo-l2", clientId: "demo-c2", hours: 4, rateAtTime: 40, terrainRides: 0, totalOwed: 160, month, year, paid: false, createdAt: isoNow },
    { id: "demo-l3", clientId: "demo-c3", hours: 5, rateAtTime: 35, terrainRides: 2, totalOwed: 275, month, year, paid: true, createdAt: isoNow },
    { id: "demo-l4", clientId: "demo-c4", hours: 3, rateAtTime: 45, terrainRides: 1, totalOwed: 185, month, year, paid: false, createdAt: isoNow },
    { id: "demo-l5", clientId: "demo-c1", hours: 5, rateAtTime: 35, terrainRides: 1, totalOwed: 225, month: prevMonth, year: prevYear, paid: true, createdAt: isoNow },
    { id: "demo-l6", clientId: "demo-c2", hours: 6, rateAtTime: 40, terrainRides: 0, totalOwed: 240, month: prevMonth, year: prevYear, paid: true, createdAt: isoNow }
  ];

  const boarding: DemoBoardingLog[] = [
    { id: "demo-b1", clientId: "demo-c5", month, year, baseRateAtTime: 420, additionalFees: 45, notes: "Farrier trim + supplements", totalOwed: 465, paid: true, createdAt: isoNow },
    { id: "demo-b2", clientId: "demo-c6", month, year, baseRateAtTime: 450, additionalFees: 0, notes: "Full paddock boarding", totalOwed: 450, paid: false, createdAt: isoNow },
    { id: "demo-b3", clientId: "demo-c5", month: prevMonth, year: prevYear, baseRateAtTime: 420, additionalFees: 0, notes: "Standard boarding", totalOwed: 420, paid: true, createdAt: isoNow },
    { id: "demo-b4", clientId: "demo-c6", month: prevMonth, year: prevYear, baseRateAtTime: 450, additionalFees: 30, notes: "Extra bedding", totalOwed: 480, paid: true, createdAt: isoNow }
  ];

  const d = (m: number, y: number, day: number) => new Date(Date.UTC(y, m - 1, day)).toISOString();
  const expenses: DemoExpense[] = [
    { id: "demo-e1", date: d(month, year, 3), description: "Hay & oat bales delivery (24 bales)", cost: 340, createdAt: isoNow },
    { id: "demo-e2", date: d(month, year, 9), description: "Veterinary checkup & vaccinations", cost: 165, createdAt: isoNow },
    { id: "demo-e3", date: d(month, year, 14), description: "Arena footing maintenance & shavings", cost: 120, createdAt: isoNow },
    { id: "demo-e4", date: d(prevMonth, prevYear, 6), description: "Monthly feed & mineral blocks", cost: 310, createdAt: isoNow }
  ];

  // Older, fully paid months give the six-month chart something to show.
  [[7, 6, 2, 295], [8, 8, 3, 380], [9, 7, 2, 520], [6, 8, 1, 410]].forEach(([maya, luka, terrain, cost], i) => {
    const past = shiftMonth({ month, year }, -2 - i);
    const base = { ...past, paid: true, createdAt: isoNow };
    lessons.push(
      { ...base, id: `demo-lh${i}a`, clientId: "demo-c1", hours: maya, rateAtTime: 35, terrainRides: terrain, totalOwed: lessonTotal(maya, 35, terrain) },
      { ...base, id: `demo-lh${i}b`, clientId: "demo-c2", hours: luka, rateAtTime: 40, terrainRides: 0, totalOwed: lessonTotal(luka, 40, 0) }
    );
    boarding.push(
      { ...base, id: `demo-bh${i}a`, clientId: "demo-c5", baseRateAtTime: 420, additionalFees: 0, notes: null, totalOwed: 420 },
      { ...base, id: `demo-bh${i}b`, clientId: "demo-c6", baseRateAtTime: 450, additionalFees: 0, notes: null, totalOwed: 450 }
    );
    expenses.push({ id: `demo-eh${i}`, date: d(past.month, past.year, 8), description: "Feed and bedding", cost, createdAt: isoNow });
  });

  return { clients, lessons, boarding, expenses };
}

function loadState(): DemoState {
  if (typeof window === "undefined") return buildInitialDemoState();
  const raw = window.sessionStorage.getItem(DEMO_STORAGE_KEY);
  if (raw) {
    try {
      return JSON.parse(raw) as DemoState;
    } catch {
      // fall through to fresh state
    }
  }
  const fresh = buildInitialDemoState();
  window.sessionStorage.setItem(DEMO_STORAGE_KEY, JSON.stringify(fresh));
  return fresh;
}

function saveState(state: DemoState): void {
  if (typeof window === "undefined") return;
  window.sessionStorage.setItem(DEMO_STORAGE_KEY, JSON.stringify(state));
}

function jsonResponse(data: unknown, status = 200): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "Content-Type": "application/json" }
  });
}

let lastId = 0;
const newId = (prefix: string) => `demo-${prefix}-${Date.now()}-${lastId++}`;

const inMonth = (iso: string, month: number, year: number) => {
  const date = new Date(iso);
  return date.getUTCMonth() + 1 === month && date.getUTCFullYear() === year;
};

/** Answers the app's own API calls from browser storage, using the same rules as the server. */
export function handleDemoApiRequest(urlString: string, init?: RequestInit): Response | null {
  const url = new URL(urlString, window.location.origin);
  const match = url.pathname.match(/^\/api\/(clients|lessons|boarding|expenses|summary)(?:\/([^/]+))?$/);
  if (!match) return null;

  const [, resource, id] = match;
  const method = (init?.method ?? "GET").toUpperCase();
  const body: unknown = typeof init?.body === "string" ? JSON.parse(init.body) : {};
  const month = Number(url.searchParams.get("month"));
  const year = Number(url.searchParams.get("year"));
  const now = new Date().toISOString();

  const state = loadState();
  const withClient = <T extends { clientId: string }>(row: T) => ({
    ...row,
    client: state.clients.find((client) => client.id === row.clientId)
  });
  const save = (data: unknown, status = 200) => {
    saveState(state);
    return jsonResponse(data, status);
  };
  const invalid = (error?: { issues: { message: string }[] }) =>
    jsonResponse({ error: error?.issues[0]?.message ?? "Check the values." }, 400);
  const missing = () => jsonResponse({ error: "This entry no longer exists. Reload the page." }, 404);

  if (method === "DELETE" && id) {
    if (resource === "lessons") state.lessons = state.lessons.filter((row) => row.id !== id);
    if (resource === "boarding") state.boarding = state.boarding.filter((row) => row.id !== id);
    if (resource === "expenses") state.expenses = state.expenses.filter((row) => row.id !== id);
    return save({ ok: true });
  }

  if (resource === "summary") {
    return jsonResponse(
      monthsEndingAt({ month, year }, 6).map((m) => ({
        ...m,
        income: round2(
          [...state.lessons, ...state.boarding]
            .filter((row) => row.month === m.month && row.year === m.year)
            .reduce((total, row) => total + row.totalOwed, 0)
        ),
        expenses: round2(
          state.expenses.filter((e) => inMonth(e.date, m.month, m.year)).reduce((total, e) => total + e.cost, 0)
        )
      }))
    );
  }

  if (resource === "clients") {
    if (method === "GET") {
      const all = url.searchParams.get("includeInactive") === "true";
      return jsonResponse(
        state.clients.filter((c) => all || c.active).sort((a, b) => a.name.localeCompare(b.name))
      );
    }
    if (method === "POST") {
      const parsed = clientCreateSchema.safeParse(body);
      if (!parsed.success) return invalid(parsed.error);
      const created = { ...parsed.data, id: newId("c"), active: true, createdAt: now, updatedAt: now };
      state.clients.push(created);
      return save(created, 201);
    }
    const parsed = clientUpdateSchema.safeParse(body);
    if (!parsed.success) return invalid(parsed.error);
    const client = state.clients.find((c) => c.id === id);
    if (!client) return missing();
    return save(Object.assign(client, parsed.data, { updatedAt: now }));
  }

  if (resource === "lessons") {
    if (method === "GET") {
      return jsonResponse(state.lessons.filter((l) => l.month === month && l.year === year).map(withClient));
    }
    if (method === "POST") {
      const parsed = lessonCreateSchema.safeParse(body);
      if (!parsed.success) return invalid(parsed.error);
      const { hours, rateAtTime, terrainRides } = parsed.data;
      const created = {
        ...parsed.data,
        id: newId("l"),
        totalOwed: lessonTotal(hours, rateAtTime, terrainRides),
        paid: false,
        createdAt: now
      };
      state.lessons.unshift(created);
      return save(withClient(created), 201);
    }
    const parsed = lessonUpdateSchema.safeParse(body);
    if (!parsed.success) return invalid(parsed.error);
    const lesson = state.lessons.find((l) => l.id === id);
    if (!lesson) return missing();
    Object.assign(lesson, parsed.data);
    lesson.totalOwed = lessonTotal(lesson.hours, lesson.rateAtTime, lesson.terrainRides);
    return save(lesson);
  }

  if (resource === "boarding") {
    if (method === "GET") {
      return jsonResponse(state.boarding.filter((b) => b.month === month && b.year === year).map(withClient));
    }
    if (method === "POST") {
      const parsed = boardingCreateSchema.safeParse(body);
      if (!parsed.success) return invalid(parsed.error);
      const { entries } = parsed.data;
      const billed = entries.some((e) =>
        state.boarding.some((b) => b.clientId === e.clientId && b.month === e.month && b.year === e.year)
      );
      if (billed) return jsonResponse({ error: "Already billed for this month." }, 409);
      const created = entries.map((entry) => ({
        ...entry,
        id: newId("b"),
        totalOwed: boardingTotal(entry.baseRateAtTime, entry.additionalFees),
        paid: false,
        createdAt: now
      }));
      state.boarding.unshift(...created);
      return save(created, 201);
    }
    const parsed = boardingUpdateSchema.safeParse(body);
    if (!parsed.success) return invalid(parsed.error);
    const bill = state.boarding.find((b) => b.id === id);
    if (!bill) return missing();
    const { notes, ...changes } = parsed.data;
    Object.assign(bill, changes, "notes" in (body as object) ? { notes } : {});
    bill.totalOwed = boardingTotal(bill.baseRateAtTime, bill.additionalFees);
    return save(bill);
  }

  if (method === "GET") {
    return jsonResponse(
      state.expenses.filter((e) => inMonth(e.date, month, year)).sort((a, b) => b.date.localeCompare(a.date))
    );
  }
  const parsed = expenseSchema.safeParse(body);
  if (!parsed.success) return invalid(parsed.error);
  const values = { ...parsed.data, date: new Date(parsed.data.date).toISOString() };
  if (method === "POST") {
    const created = { ...values, id: newId("e"), createdAt: now };
    state.expenses.unshift(created);
    return save(created, 201);
  }
  const expense = state.expenses.find((e) => e.id === id);
  if (!expense) return missing();
  return save(Object.assign(expense, values));
}
