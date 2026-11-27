export const DEMO_COOKIE_NAME = "stable_demo";
const DEMO_STORAGE_KEY = "stable-manager-demo-v1";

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

function parseBody(init?: RequestInit): Record<string, unknown> {
  if (!init?.body || typeof init.body !== "string") return {};
  try {
    return JSON.parse(init.body) as Record<string, unknown>;
  } catch {
    return {};
  }
}

export function handleDemoApiRequest(urlString: string, init?: RequestInit): Response | null {
  const url = new URL(urlString, window.location.origin);
  const path = url.pathname;
  const method = (init?.method ?? "GET").toUpperCase();

  if (
    !path.startsWith("/api/clients") &&
    !path.startsWith("/api/lessons") &&
    !path.startsWith("/api/boarding") &&
    !path.startsWith("/api/expenses")
  ) {
    return null;
  }

  const state = loadState();
  const clientById = (id: string) =>
    state.clients.find((c) => c.id === id) ?? {
      id,
      name: "Unknown Client",
      type: "RIDER" as const,
      defaultRate: 0,
      baseBoardingRate: 0,
      active: true,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };

  // /api/clients
  if (path === "/api/clients") {
    if (method === "GET") {
      const includeInactive = url.searchParams.get("includeInactive") === "true";
      const list = state.clients
        .filter((c) => includeInactive || c.active)
        .sort((a, b) => a.name.localeCompare(b.name));
      return jsonResponse(list);
    }
    if (method === "POST") {
      const body = parseBody(init);
      const now = new Date().toISOString();
      const created: DemoClient = {
        id: `demo-c-${Date.now()}`,
        name: String(body.name ?? ""),
        type: body.type === "BOARDER" ? "BOARDER" : "RIDER",
        defaultRate: Number(body.defaultRate ?? 0),
        baseBoardingRate: Number(body.baseBoardingRate ?? 0),
        active: body.active !== false,
        createdAt: now,
        updatedAt: now
      };
      state.clients.push(created);
      saveState(state);
      return jsonResponse(created, 201);
    }
  }

  const clientMatch = path.match(/^\/api\/clients\/([^/]+)$/);
  if (clientMatch && method === "PATCH") {
    const id = clientMatch[1];
    const body = parseBody(init);
    const idx = state.clients.findIndex((c) => c.id === id);
    if (idx === -1) return jsonResponse({ error: "Not found" }, 404);
    const current = state.clients[idx];
    const updated: DemoClient = {
      ...current,
      name: body.name !== undefined ? String(body.name) : current.name,
      defaultRate: body.defaultRate !== undefined ? Number(body.defaultRate) : current.defaultRate,
      baseBoardingRate: body.baseBoardingRate !== undefined ? Number(body.baseBoardingRate) : current.baseBoardingRate,
      active: body.active !== undefined ? Boolean(body.active) : current.active,
      updatedAt: new Date().toISOString()
    };
    state.clients[idx] = updated;
    saveState(state);
    return jsonResponse(updated);
  }

  // /api/lessons
  if (path === "/api/lessons") {
    if (method === "GET") {
      const month = Number(url.searchParams.get("month"));
      const year = Number(url.searchParams.get("year"));
      const filtered = Number.isFinite(month) && Number.isFinite(year)
        ? state.lessons.filter((l) => l.month === month && l.year === year)
        : state.lessons;
      return jsonResponse(filtered.map((l) => ({ ...l, client: clientById(l.clientId) })));
    }
    if (method === "POST") {
      const body = parseBody(init);
      const hours = Number(body.hours ?? 0);
      const rateAtTime = Number(body.rateAtTime ?? 0);
      const terrainRides = Math.max(0, Math.trunc(Number(body.terrainRides ?? 0) || 0));
      const totalOwed = Number((hours * rateAtTime + terrainRides * 50).toFixed(2));
      const now = new Date();
      const created: DemoLessonLog = {
        id: `demo-l-${Date.now()}`,
        clientId: String(body.clientId ?? ""),
        hours,
        rateAtTime,
        terrainRides,
        totalOwed,
        month: Number(body.month) || now.getMonth() + 1,
        year: Number(body.year) || now.getFullYear(),
        paid: false,
        createdAt: now.toISOString()
      };
      state.lessons.unshift(created);
      saveState(state);
      return jsonResponse({ ...created, client: clientById(created.clientId) }, 201);
    }
  }

  const lessonMatch = path.match(/^\/api\/lessons\/([^/]+)$/);
  if (lessonMatch) {
    const id = lessonMatch[1];
    if (method === "PATCH") {
      const body = parseBody(init);
      const item = state.lessons.find((l) => l.id === id);
      if (!item) return jsonResponse({ error: "Not found" }, 404);
      if (body.paid !== undefined) item.paid = Boolean(body.paid);
      saveState(state);
      return jsonResponse({ ...item, client: clientById(item.clientId) });
    }
    if (method === "DELETE") {
      state.lessons = state.lessons.filter((l) => l.id !== id);
      saveState(state);
      return jsonResponse({ ok: true });
    }
  }

  // /api/boarding
  if (path === "/api/boarding") {
    if (method === "GET") {
      const month = Number(url.searchParams.get("month"));
      const year = Number(url.searchParams.get("year"));
      const filtered = Number.isFinite(month) && Number.isFinite(year)
        ? state.boarding.filter((b) => b.month === month && b.year === year)
        : state.boarding;
      return jsonResponse(filtered.map((b) => ({ ...b, client: clientById(b.clientId) })));
    }
    if (method === "POST") {
      const body = parseBody(init);
      const entries = Array.isArray(body.entries) ? (body.entries as Array<Record<string, unknown>>) : [];
      const now = new Date().toISOString();
      const created = entries.map((entry, index) => {
        const baseRateAtTime = Number(entry.baseRateAtTime ?? 0);
        const additionalFees = Number(entry.additionalFees ?? 0);
        const item: DemoBoardingLog = {
          id: `demo-b-${Date.now()}-${index}`,
          clientId: String(entry.clientId ?? ""),
          month: Number(entry.month),
          year: Number(entry.year),
          baseRateAtTime,
          additionalFees,
          notes: entry.notes ? String(entry.notes) : null,
          totalOwed: Number((baseRateAtTime + additionalFees).toFixed(2)),
          paid: false,
          createdAt: now
        };
        state.boarding.unshift(item);
        return { ...item, client: clientById(item.clientId) };
      });
      saveState(state);
      return jsonResponse(created, 201);
    }
  }

  const boardingMatch = path.match(/^\/api\/boarding\/([^/]+)$/);
  if (boardingMatch) {
    const id = boardingMatch[1];
    if (method === "PATCH") {
      const body = parseBody(init);
      const item = state.boarding.find((b) => b.id === id);
      if (!item) return jsonResponse({ error: "Not found" }, 404);
      if (body.paid !== undefined) item.paid = Boolean(body.paid);
      saveState(state);
      return jsonResponse({ ...item, client: clientById(item.clientId) });
    }
    if (method === "DELETE") {
      state.boarding = state.boarding.filter((b) => b.id !== id);
      saveState(state);
      return jsonResponse({ ok: true });
    }
  }

  // /api/expenses
  if (path === "/api/expenses") {
    if (method === "GET") {
      const month = Number(url.searchParams.get("month"));
      const year = Number(url.searchParams.get("year"));
      const filtered = Number.isFinite(month) && Number.isFinite(year)
        ? state.expenses.filter((e) => {
            const dt = new Date(e.date);
            return dt.getUTCMonth() + 1 === month && dt.getUTCFullYear() === year;
          })
        : state.expenses;
      return jsonResponse(
        [...filtered].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
      );
    }
    if (method === "POST") {
      const body = parseBody(init);
      const dateInput = String(body.date ?? "");
      const [day, month, year] = dateInput.split(".").map((part) => Number(part));
      const dt = day && month && year ? new Date(Date.UTC(year, month - 1, day)) : new Date();
      const created: DemoExpense = {
        id: `demo-e-${Date.now()}`,
        date: dt.toISOString(),
        description: String(body.description ?? ""),
        cost: Number(body.cost ?? 0),
        createdAt: new Date().toISOString()
      };
      state.expenses.unshift(created);
      saveState(state);
      return jsonResponse(created, 201);
    }
  }

  const expenseMatch = path.match(/^\/api\/expenses\/([^/]+)$/);
  if (expenseMatch && method === "DELETE") {
    const id = expenseMatch[1];
    state.expenses = state.expenses.filter((e) => e.id !== id);
    saveState(state);
    return jsonResponse({ ok: true });
  }

  return null;
}
