import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireAdminSession } from "@/lib/auth";

export async function GET() {
  const admin = await requireAdminSession();
  if (!admin) {
    return NextResponse.json({ error: "Admin access required" }, { status: 403 });
  }
  const turfs = await prisma.turf.findMany({
    include: { schedules: true },
    orderBy: { createdAt: "asc" },
  });
  return NextResponse.json({ turfs });
}

const turfSchema = z.object({
  id: z.string().optional(),
  name: z.string().min(2),
  sportType: z.string().min(2),
  size: z.string().min(2),
  description: z.string().min(5),
  pricePerHour: z.coerce.number().int().min(100),
  peakPricePerHour: z.coerce.number().int().min(100),
  amenities: z.array(z.string()).default([]),
  photos: z.array(z.string()).default([]),
  isActive: z.boolean().default(true),
});

export async function POST(req: NextRequest) {
  const admin = await requireAdminSession();
  if (!admin) {
    return NextResponse.json({ error: "Admin access required" }, { status: 403 });
  }
  const body = await req.json();
  const parsed = turfSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid turf data" },
      { status: 400 }
    );
  }

  const d = parsed.data;
  const baseSlug = d.name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
  const slug = `${baseSlug}-${Date.now().toString().slice(-4)}`;

  const turf = await prisma.turf.create({
    data: {
      name: d.name.trim(),
      slug,
      sportType: d.sportType.trim(),
      size: d.size.trim(),
      description: d.description.trim(),
      pricePerHour: d.pricePerHour,
      peakPricePerHour: d.peakPricePerHour,
      amenities: JSON.stringify(d.amenities),
      photos: JSON.stringify(
        d.photos.length ? d.photos : ["/images/turf-football.jpg"]
      ),
      isActive: d.isActive,
      schedules: {
        create: Array.from({ length: 7 }, (_, day) => ({
          dayOfWeek: day,
          openHour: 6,
          closeHour: 23,
          allow1Hr: true,
          allow2Hr: true,
        })),
      },
    },
    include: { schedules: true },
  });

  return NextResponse.json({ turf }, { status: 201 });
}

export async function PATCH(req: NextRequest) {
  const admin = await requireAdminSession();
  if (!admin) {
    return NextResponse.json({ error: "Admin access required" }, { status: 403 });
  }
  const body = await req.json();
  if (!body.id) {
    return NextResponse.json({ error: "Turf id required" }, { status: 400 });
  }

  // Allow quick toggle of isActive
  if (typeof body.isActive === "boolean" && Object.keys(body).length === 2) {
    const turf = await prisma.turf.update({
      where: { id: body.id },
      data: { isActive: body.isActive },
    });
    return NextResponse.json({ turf });
  }

  const parsed = turfSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid turf data" },
      { status: 400 }
    );
  }

  const d = parsed.data;
  const turf = await prisma.turf.update({
    where: { id: body.id },
    data: {
      name: d.name.trim(),
      sportType: d.sportType.trim(),
      size: d.size.trim(),
      description: d.description.trim(),
      pricePerHour: d.pricePerHour,
      peakPricePerHour: d.peakPricePerHour,
      amenities: JSON.stringify(d.amenities),
      photos: JSON.stringify(d.photos),
      isActive: d.isActive,
    },
    include: { schedules: true },
  });

  return NextResponse.json({ turf });
}

export async function DELETE(req: NextRequest) {
  const admin = await requireAdminSession();
  if (!admin) {
    return NextResponse.json({ error: "Admin access required" }, { status: 403 });
  }
  const id = req.nextUrl.searchParams.get("id");
  if (!id) {
    return NextResponse.json({ error: "Turf id required" }, { status: 400 });
  }
  await prisma.turf.delete({ where: { id } });
  return NextResponse.json({ ok: true });
}
