export const TERRAIN_RIDE_PRICE = 50;

export const MONTHS = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December"
];

export interface MonthYear {
  month: number;
  year: number;
}

export const round2 = (value: number) => Math.round((value + Number.EPSILON) * 100) / 100;

export function lessonTotal(hours: number, rate: number, terrainRides: number) {
  return round2(hours * rate + terrainRides * TERRAIN_RIDE_PRICE);
}

export function boardingTotal(baseRate: number, additionalFees: number) {
  return round2(baseRate + additionalFees);
}

export function shiftMonth({ month, year }: MonthYear, by: number): MonthYear {
  const index = year * 12 + (month - 1) + by;
  return { month: (index % 12) + 1, year: Math.floor(index / 12) };
}

/** The `count` months ending with (and including) the given one, oldest first. */
export function monthsEndingAt(end: MonthYear, count: number): MonthYear[] {
  return Array.from({ length: count }, (_, i) => shiftMonth(end, i - count + 1));
}

/** Expense dates are stored as UTC midnight, so ranges are UTC too. */
export function monthRange({ month, year }: MonthYear) {
  return {
    gte: new Date(Date.UTC(year, month - 1, 1)),
    lt: new Date(Date.UTC(year, month, 1))
  };
}

export function eur(value: number) {
  const digits = Number.isInteger(value) ? 0 : 2;
  const text = Math.abs(value).toLocaleString("en-IE", {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits
  });
  return `${value < 0 ? "−" : ""}€${text}`;
}

export function describeLesson(hours: number, terrainRides: number) {
  const parts: string[] = [];
  if (hours > 0 || terrainRides === 0) parts.push(`${round2(hours)} ${hours === 1 ? "hour" : "hours"}`);
  if (terrainRides > 0) parts.push(`${terrainRides} terrain ${terrainRides === 1 ? "ride" : "rides"}`);
  return parts.join(" and ");
}
