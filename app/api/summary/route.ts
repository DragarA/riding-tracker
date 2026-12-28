import { NextResponse } from "next/server";
import { monthFrom, route } from "@/lib/api";
import { monthRange, monthsEndingAt, round2 } from "@/lib/billing";
import { prisma } from "@/lib/prisma";

/** Income and expenses for the six months ending with the requested one. */
export const GET = route(async (request) => {
  const months = monthsEndingAt(monthFrom(request), 6);
  const inMonths = { where: { OR: months }, _sum: { totalOwed: true as const } };

  const [lessons, boarding, expenses] = await Promise.all([
    prisma.lessonLog.groupBy({ by: ["year", "month"], ...inMonths }),
    prisma.boardingLog.groupBy({ by: ["year", "month"], ...inMonths }),
    prisma.expense.findMany({
      where: { date: { gte: monthRange(months[0]).gte, lt: monthRange(months[5]).lt } },
      select: { date: true, cost: true }
    })
  ]);

  return NextResponse.json(
    months.map(({ month, year }) => ({
      month,
      year,
      income: round2(
        [...lessons, ...boarding]
          .filter((row) => row.month === month && row.year === year)
          .reduce((total, row) => total + (row._sum.totalOwed ?? 0), 0)
      ),
      expenses: round2(
        expenses
          .filter(({ date }) => date.getUTCMonth() + 1 === month && date.getUTCFullYear() === year)
          .reduce((total, row) => total + row.cost, 0)
      )
    }))
  );
});
