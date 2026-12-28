import { NextResponse } from "next/server";
import { ApiError, monthFrom, route } from "@/lib/api";
import { lessonTotal } from "@/lib/billing";
import { prisma } from "@/lib/prisma";
import { lessonCreateSchema } from "@/lib/schemas";

export const GET = route(async (request) => {
  const lessons = await prisma.lessonLog.findMany({
    where: monthFrom(request),
    include: { client: true },
    orderBy: { createdAt: "desc" }
  });
  return NextResponse.json(lessons);
});

export const POST = route(async (request) => {
  const data = lessonCreateSchema.parse(await request.json());
  const rider = await prisma.client.findFirst({ where: { id: data.clientId, type: "RIDER" } });
  if (!rider) throw new ApiError(400, "Choose a rider.");

  const lesson = await prisma.lessonLog.create({
    data: { ...data, totalOwed: lessonTotal(data.hours, data.rateAtTime, data.terrainRides) },
    include: { client: true }
  });
  return NextResponse.json(lesson, { status: 201 });
});
