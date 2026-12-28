import { NextResponse } from "next/server";
import { route, type IdContext } from "@/lib/api";
import { prisma } from "@/lib/prisma";
import { expenseSchema } from "@/lib/schemas";

export const DELETE = route<IdContext>(async (_request, { params }) => {
  const { id } = await params;
  await prisma.expense.delete({ where: { id } });
  return NextResponse.json({ ok: true });
});

export const PATCH = route<IdContext>(async (request, { params }) => {
  const { id } = await params;
  const { date, ...rest } = expenseSchema.parse(await request.json());
  const expense = await prisma.expense.update({ where: { id }, data: { ...rest, date: new Date(date) } });
  return NextResponse.json(expense);
});
