import { NextResponse } from "next/server";
import { route, type IdContext } from "@/lib/api";
import { prisma } from "@/lib/prisma";
import { clientUpdateSchema } from "@/lib/schemas";

export const PATCH = route<IdContext>(async (request, { params }) => {
  const { id } = await params;
  const data = clientUpdateSchema.parse(await request.json());
  return NextResponse.json(await prisma.client.update({ where: { id }, data }));
});
