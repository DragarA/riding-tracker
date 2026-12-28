import { NextResponse } from "next/server";
import { monthFrom, route } from "@/lib/api";
import { monthRange } from "@/lib/billing";
import { prisma } from "@/lib/prisma";
import { expenseSchema } from "@/lib/schemas";

export const GET = route(async (request) => {
  const expenses = await prisma.expense.findMany({
    where: { date: monthRange(monthFrom(request)) },
    orderBy: { date: "desc" }
  });
  return NextResponse.json(expenses);
});

export const POST = route(async (request) => {
  const { date, ...rest } = expenseSchema.parse(await request.json());
  const expense = await prisma.expense.create({ data: { ...rest, date: new Date(date) } });
  return NextResponse.json(expense, { status: 201 });
});
