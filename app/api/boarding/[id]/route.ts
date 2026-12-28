import { NextResponse } from "next/server";
import { ApiError, route, type IdContext } from "@/lib/api";
import { boardingTotal } from "@/lib/billing";
import { prisma } from "@/lib/prisma";
import { boardingUpdateSchema } from "@/lib/schemas";

export const DELETE = route<IdContext>(async (_request, { params }) => {
  const { id } = await params;
  await prisma.boardingLog.delete({ where: { id } });
  return NextResponse.json({ ok: true });
});

export const PATCH = route<IdContext>(async (request, { params }) => {
  const { id } = await params;
  const body = await request.json();
  const { paid, notes, ...amounts } = boardingUpdateSchema.parse(body);
  // The schema turns a missing note into null; only write it when it was sent.
  const note = "notes" in body ? { notes } : {};

  const bill = await prisma.$transaction(async (tx) => {
    // Changing only the paid status must never touch a stored total.
    if (Object.keys(amounts).length === 0) {
      return tx.boardingLog.update({ where: { id }, data: { paid, ...note } });
    }
    const next = { ...(await tx.boardingLog.findUniqueOrThrow({ where: { id } })), ...amounts };
    const totalOwed = boardingTotal(next.baseRateAtTime, next.additionalFees);
    if (totalOwed < 0) throw new ApiError(400, "The total cannot be below €0.");
    return tx.boardingLog.update({ where: { id }, data: { ...amounts, ...note, paid, totalOwed } });
  });
  return NextResponse.json(bill);
});
