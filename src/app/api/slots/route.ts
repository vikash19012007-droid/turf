import { NextRequest, NextResponse } from "next/server";
import { getTurfDayAvailability } from "@/lib/booking-helpers";
import { prisma } from "@/lib/prisma";

export async function GET(req: NextRequest) {
  try {
    const turfId = req.nextUrl.searchParams.get("turfId");
    const date = req.nextUrl.searchParams.get("date");
    const durationParam = req.nextUrl.searchParams.get("duration");
    const duration: 1 | 2 = durationParam === "2" ? 2 : 1;

    if (!turfId || !date || !/^\d{4}-\d{2}-\d{2}$/.test(date)) {
      return NextResponse.json(
        { error: "Valid turfId and date (YYYY-MM-DD) are required" },
        { status: 400 }
      );
    }

    const [availability, setting] = await Promise.all([
      getTurfDayAvailability(turfId, date, duration),
      prisma.setting.findUnique({ where: { id: "default" } }),
    ]);

    return NextResponse.json({
      ...availability,
      setting,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to fetch slots";
    return NextResponse.json({ error: message }, { status: 404 });
  }
}
