import { z } from "zod";

const month = z.number().int().min(1).max(12);
const year = z.number().int().min(2000).max(2100);
const money = z.number("Enter an amount.").min(0, "The amount cannot be negative.").max(1_000_000);
const id = z.string().min(1, "Choose a client.").max(64);
const name = z.string().trim().min(1, "Enter a name.").max(120);
const notes = z.string().trim().max(500).nullish().transform((value) => value || null);

export const monthQuerySchema = z.object({
  month: z.coerce.number().pipe(month),
  year: z.coerce.number().pipe(year)
});

const lessonFields = {
  hours: z.number("Enter the hours.").min(0, "Hours cannot be negative.").max(1000),
  rateAtTime: money,
  terrainRides: z.number("Enter the terrain rides.").int().min(0).max(1000)
};

export const lessonCreateSchema = z
  .object({ clientId: id, month, year, ...lessonFields })
  .refine((v) => v.hours > 0 || v.terrainRides > 0, "Add some hours or a terrain ride.");

export const lessonUpdateSchema = z
  .object({ ...lessonFields, paid: z.boolean() })
  .partial();

// Extras may be negative so a discount can be entered.
const fees = z.number("Enter the extras amount.").min(-1_000_000).max(1_000_000);

export const boardingCreateSchema = z.object({
  entries: z
    .array(
      z
        .object({ clientId: id, month, year, baseRateAtTime: money, additionalFees: fees, notes })
        .refine((v) => v.baseRateAtTime + v.additionalFees >= 0, "The total cannot be below €0.")
    )
    .min(1, "There is nobody to bill.")
    .max(200)
    .refine(
      (list) => new Set(list.map((e) => `${e.clientId}|${e.month}|${e.year}`)).size === list.length,
      "The same boarder is listed twice."
    )
});

export const boardingUpdateSchema = z
  .object({ baseRateAtTime: money, additionalFees: fees, notes, paid: z.boolean() })
  .partial();

export const clientCreateSchema = z.object({
  name,
  type: z.enum(["RIDER", "BOARDER"]),
  defaultRate: money.default(0),
  baseBoardingRate: money.default(0)
});

export const clientUpdateSchema = z
  .object({ name, defaultRate: money, baseBoardingRate: money, active: z.boolean() })
  .partial();

export const expenseSchema = z.object({
  date: z.iso.date("Enter a valid date."),
  description: z.string().trim().min(1, "Enter a description.").max(300),
  cost: money
});
