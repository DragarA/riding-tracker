import assert from "node:assert/strict";
import { test } from "node:test";
import { boardingTotal, describeLesson, eur, lessonTotal, monthRange, monthsEndingAt, shiftMonth } from "./billing.ts";
import { boardingCreateSchema, expenseSchema, lessonCreateSchema } from "./schemas.ts";

test("totals", () => {
  assert.equal(lessonTotal(1.5, 35, 0), 52.5);
  assert.equal(lessonTotal(6, 35, 1), 260);
  assert.equal(lessonTotal(0, 35, 2), 100);
  assert.equal(boardingTotal(420, 45), 465);
  assert.equal(boardingTotal(420, -20.1), 399.9);
});

test("fractional hours are never rounded to whole hours", () => {
  assert.equal(describeLesson(1.5, 0), "1.5 hours");
  assert.equal(describeLesson(1.25, 1), "1.25 hours and 1 terrain ride");
  assert.equal(describeLesson(0, 2), "2 terrain rides");
  assert.equal(describeLesson(1, 0), "1 hour");
});

test("months wrap around the year", () => {
  assert.deepEqual(shiftMonth({ month: 1, year: 2026 }, -1), { month: 12, year: 2025 });
  assert.deepEqual(shiftMonth({ month: 12, year: 2026 }, 1), { month: 1, year: 2027 });
  assert.deepEqual(monthsEndingAt({ month: 2, year: 2026 }, 3).map((m) => m.month), [12, 1, 2]);
  assert.equal(monthRange({ month: 12, year: 2026 }).lt.toISOString(), "2027-01-01T00:00:00.000Z");
});

test("money", () => {
  assert.equal(eur(1795), "€1,795");
  assert.equal(eur(52.5), "€52.50");
  assert.equal(eur(-20), "−€20");
});

test("validation", () => {
  const lesson = { clientId: "a", month: 12, year: 2026, hours: 1, rateAtTime: 35, terrainRides: 0 };
  assert.ok(lessonCreateSchema.safeParse(lesson).success);
  assert.ok(lessonCreateSchema.safeParse({ ...lesson, hours: 0, terrainRides: 1 }).success);
  assert.ok(!lessonCreateSchema.safeParse({ ...lesson, hours: 0 }).success);
  assert.ok(!lessonCreateSchema.safeParse({ ...lesson, hours: -1 }).success);
  assert.ok(!lessonCreateSchema.safeParse({ ...lesson, month: 13 }).success);
  const bill = { clientId: "a", month: 12, year: 2026, baseRateAtTime: 420, additionalFees: 0 };
  assert.ok(boardingCreateSchema.safeParse({ entries: [bill] }).success);
  assert.ok(!boardingCreateSchema.safeParse({ entries: [bill, bill] }).success);
  assert.ok(!boardingCreateSchema.safeParse({ entries: [{ ...bill, additionalFees: -500 }] }).success);
  assert.ok(expenseSchema.safeParse({ date: "2026-12-03", description: "Hay", cost: 340 }).success);
  assert.ok(!expenseSchema.safeParse({ date: "2026-02-31", description: "Hay", cost: 340 }).success);
  assert.ok(!expenseSchema.safeParse({ date: "2026-12-03", description: " ", cost: 340 }).success);
});
