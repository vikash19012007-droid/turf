import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireAdminSession } from "@/lib/auth";

export async function GET(req: NextRequest) {
  const admin = await requireAdminSession();
  if (!admin) {
    return NextResponse.json({ error: "Admin access required" }, { status: 403 });
  }

  const turfId = req.nextUrl.searchParams.get("turfId");

  const [turfs, schedules, blockedSlots] = await Promise.all([
    prisma.turf.findMany({ orderBy: { createdAt: "asc" } }),
    prisma.turfSchedule.findMany({
      where: turfId ? { turfId } : undefined,
      orderBy: [{ turfId: "asc" }, { dayOfWeek: "asc" }],
    }),
    prisma.blockedSlot.findMany({
      include: { turf: { select: { name: true } } },
      orderBy: { date: "asc" },
    }),
  ]);

  return NextResponse.json({ turfs, schedules, blockedSlots });
}

const blockSchema = z.object({
  turfId: z.string().nullable().optional(),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  startHour: z.number().int().min(0).max(23).nullable().optional(),
  reason: z.string().min(2),
  isHoliday: z.boolean().default(false),
});

export async function POST(req: NextRequest) {
  const admin = await requireAdminSession();
  if (!admin) {
    return NextResponse.json({ error: "Admin access required" }, { status: 403 });
  }

  const body = await req.json();
  const parsed = blockSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid block payload" },
      { status: 400 }
    );
  }

  const d = parsed.data;
  const blocked = await prisma.blockedSlot.create({
    data: {
      turfId: d.isHoliday ? d.turfId || null : d.turfId || null,
      date: d.date,
      startHour: d.isHoliday ? null : d.startHour ?? 18,
      reason: d.reason.trim(),
      isHoliday: d.isHoliday,
    },
    include: { turf: { select: { name: true } } },
  });

  return NextResponse.json({ blocked }, { status: 201 });
}

const scheduleUpdateSchema = z.object({
  id: z.string(),
  openHour: z.coerce.number().int().min(0).max(22),
  closeHour: z.coerce.number().int().min(1).max(24),
  allow1Hr: z.boolean(),
  allow2Hr: z.boolean(),
});

export async function PATCH(req: NextRequest) {
  const admin = await requireAdminSession();
  if (!admin) {
    return NextResponse.json({ error: "Admin access required" }, { status: 403 });
  }

  const body = await req.json();
  const parsed = scheduleUpdateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid schedule data" }, { status: 400 });
  }

  if (parsed.data.openHour >= parsed.data.closeHour) {
    return NextResponse.json(
      { error: "Closing hour must be after opening hour" },
      { status: 400 }
    );
  }

  const updated = await prisma.turfSchedule.update({
    where: { id: parsed.data.id },
    data: {
      openHour: parsed.data.openHour,
      closeHour: parsed.data.closeHour,
      allow1Hr: parsed.data.allow1Hr,
      allow2Hr: parsed.data.allow2Hr,
    },
  });

  return NextResponse.json({ schedule: updated });
}

export async function DELETE(req: NextRequest) {
  const admin = await requireAdminSession();
  if (!admin) {
    return NextResponse.json({ error: "Admin access required" }, { status: 403 });
  }
  const id = req.nextUrl.searchParams.get("id");
  if (!id) {
    return NextResponse.json({ error: "Id required" }, { status: 400 });
  }
  await prisma.blockedSlot.delete({ where: { id } });
  return NextResponse.json({ ok: true });
}
