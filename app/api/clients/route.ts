import { NextResponse } from "next/server";
import { route } from "@/lib/api";
import { prisma } from "@/lib/prisma";
import { clientCreateSchema } from "@/lib/schemas";

export const GET = route(async (request) => {
  const includeInactive = new URL(request.url).searchParams.get("includeInactive") === "true";
  const clients = await prisma.client.findMany({
    where: includeInactive ? undefined : { active: true },
    orderBy: { name: "asc" }
  });
  return NextResponse.json(clients);
});

export const POST = route(async (request) => {
  const data = clientCreateSchema.parse(await request.json());
  return NextResponse.json(await prisma.client.create({ data }), { status: 201 });
});
