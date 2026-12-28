import { NextResponse } from "next/server";
import { ApiError, route, type IdContext } from "@/lib/api";
import { lessonTotal } from "@/lib/billing";
import { prisma } from "@/lib/prisma";
import { lessonUpdateSchema } from "@/lib/schemas";

export const DELETE = route<IdContext>(async (_request, { params }) => {
  const { id } = await params;
  await prisma.lessonLog.delete({ where: { id } });
  return NextResponse.json({ ok: true });
});

export const PATCH = route<IdContext>(async (request, { params }) => {
  const { id } = await params;
  const { paid, ...changes } = lessonUpdateSchema.parse(await request.json());

  const lesson = await prisma.$transaction(async (tx) => {
    // Changing only the paid status must never touch a stored total.
    if (Object.keys(changes).length === 0) {
      return tx.lessonLog.update({ where: { id }, data: { paid } });
    }
    const current = await tx.lessonLog.findUniqueOrThrow({ where: { id } });
    const next = { ...current, ...changes };
    if (next.hours === 0 && next.terrainRides === 0) {
      throw new ApiError(400, "Add some hours or a terrain ride.");
    }
    return tx.lessonLog.update({
      where: { id },
      data: { ...changes, paid, totalOwed: lessonTotal(next.hours, next.rateAtTime, next.terrainRides) }
    });
  });
  return NextResponse.json(lesson);
});
