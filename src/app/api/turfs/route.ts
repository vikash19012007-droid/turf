import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET(req: NextRequest) {
  const sport = req.nextUrl.searchParams.get("sport");
  const includeInactive = req.nextUrl.searchParams.get("all") === "true";

  const turfs = await prisma.turf.findMany({
    where: {
      ...(includeInactive ? {} : { isActive: true }),
      ...(sport && sport !== "All" ? { sportType: sport } : {}),
    },
    include: { schedules: true },
    orderBy: { createdAt: "asc" },
  });

  return NextResponse.json({ turfs });
}
