import { NextResponse } from "next/server";
import { ApiError, monthFrom, route } from "@/lib/api";
import { boardingTotal } from "@/lib/billing";
import { prisma } from "@/lib/prisma";
import { boardingCreateSchema } from "@/lib/schemas";

export const GET = route(async (request) => {
  const boarding = await prisma.boardingLog.findMany({
    where: monthFrom(request),
    include: { client: true },
    orderBy: { createdAt: "desc" }
  });
  return NextResponse.json(boarding);
});

export const POST = route(async (request) => {
  const { entries } = boardingCreateSchema.parse(await request.json());

  // There is no unique index on client + month yet, so a serializable
  // transaction is what stops two clicks from billing someone twice.
  const created = await prisma.$transaction(
    async (tx) => {
      const ids = [...new Set(entries.map((entry) => entry.clientId))];
      const boarders = await tx.client.count({ where: { id: { in: ids }, type: "BOARDER" } });
      if (boarders !== ids.length) throw new ApiError(400, "One of these boarders no longer exists.");

      const already = await tx.boardingLog.findMany({
        where: { OR: entries.map(({ clientId, month, year }) => ({ clientId, month, year })) },
        include: { client: true }
      });
      if (already.length > 0) {
        throw new ApiError(409, `${already[0].client.name} is already billed for this month.`);
      }

      return tx.boardingLog.createManyAndReturn({
        data: entries.map((entry) => ({
          ...entry,
          totalOwed: boardingTotal(entry.baseRateAtTime, entry.additionalFees)
        }))
      });
    },
    { isolationLevel: "Serializable" }
  );
  return NextResponse.json(created, { status: 201 });
});
