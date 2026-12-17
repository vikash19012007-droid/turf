import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireAdminSession } from "@/lib/auth";

export async function GET() {
  const admin = await requireAdminSession();
  if (!admin) {
    return NextResponse.json({ error: "Admin access required" }, { status: 403 });
  }
  const setting = await prisma.setting.findUnique({ where: { id: "default" } });
  return NextResponse.json({ setting });
}

const settingsSchema = z.object({
  businessName: z.string().min(2),
  contactEmail: z.string().email(),
  contactPhone: z.string().min(8),
  address: z.string().min(5),
  cancellationHours: z.coerce.number().int().min(0).max(72),
  rescheduleHours: z.coerce.number().int().min(0).max(72),
  taxPercent: z.coerce.number().int().min(0).max(30),
  peakStartHour: z.coerce.number().int().min(0).max(23),
  peakEndHour: z.coerce.number().int().min(1).max(24),
  weekendPeakEnabled: z.boolean(),
  razorpayEnabled: z.boolean(),
  payAtVenueEnabled: z.boolean(),
});

export async function PATCH(req: NextRequest) {
  const admin = await requireAdminSession();
  if (!admin) {
    return NextResponse.json({ error: "Admin access required" }, { status: 403 });
  }
  const body = await req.json();
  const parsed = settingsSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid settings" },
      { status: 400 }
    );
  }

  const setting = await prisma.setting.upsert({
    where: { id: "default" },
    update: parsed.data,
    create: { id: "default", ...parsed.data },
  });

  return NextResponse.json({ setting });
}
