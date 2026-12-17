import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireAdminSession } from "@/lib/auth";
import { getTurfDayAvailability } from "@/lib/booking-helpers";
import { generateBookingCode } from "@/lib/utils";

export async function GET(req: NextRequest) {
  const admin = await requireAdminSession();
  if (!admin) {
    return NextResponse.json({ error: "Admin access required" }, { status: 403 });
  }

  const search = req.nextUrl.searchParams.get("search")?.trim() || "";
  const date = req.nextUrl.searchParams.get("date") || "";
  const turfId = req.nextUrl.searchParams.get("turfId") || "";
  const status = req.nextUrl.searchParams.get("status") || "";

  const bookings = await prisma.booking.findMany({
    where: {
      ...(date ? { date } : {}),
      ...(turfId ? { turfId } : {}),
      ...(status && status !== "ALL" ? { status } : {}),
      ...(search
        ? {
            OR: [
              { bookingCode: { contains: search } },
              { customerName: { contains: search } },
              { customerPhone: { contains: search } },
            ],
          }
        : {}),
    },
    include: {
      turf: true,
      addons: { include: { addon: true } },
      payments: true,
    },
    orderBy: [{ date: "desc" }, { startHour: "desc" }, { createdAt: "desc" }],
  });

  return NextResponse.json({ bookings });
}

const walkInSchema = z.object({
  turfId: z.string().min(1),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  startHour: z.number().int().min(0).max(23),
  durationHours: z.union([z.literal(1), z.literal(2)]),
  customerName: z.string().min(2),
  customerPhone: z.string().min(8),
  customerEmail: z.string().optional(),
  notes: z.string().optional(),
  paymentMethod: z.enum(["CASH", "RAZORPAY_TEST", "PAY_AT_VENUE"]).default("CASH"),
  paymentStatus: z.enum(["PAID", "PAY_AT_VENUE"]).default("PAID"),
});

export async function POST(req: NextRequest) {
  const admin = await requireAdminSession();
  if (!admin) {
    return NextResponse.json({ error: "Admin access required" }, { status: 403 });
  }

  try {
    const body = await req.json();
    const parsed = walkInSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid walk-in booking" },
        { status: 400 }
      );
    }
    const data = parsed.data;
    const availability = await getTurfDayAvailability(
      data.turfId,
      data.date,
      data.durationHours
    );
    const slot = availability.slots.find((s) => s.hour === data.startHour);
    if (!slot || slot.status !== "AVAILABLE") {
      return NextResponse.json(
        { error: slot?.reason || "Selected slot is not available" },
        { status: 409 }
      );
    }

    const baseAmount = slot.price;
    const taxAmount = Math.round((baseAmount * availability.taxPercent) / 100);
    const totalAmount = baseAmount + taxAmount;
    const bookingCode = generateBookingCode();
    const hours =
      data.durationHours === 2
        ? [data.startHour, data.startHour + 1]
        : [data.startHour];

    const booking = await prisma.$transaction(async (tx) => {
      return tx.booking.create({
        data: {
          bookingCode,
          turfId: data.turfId,
          date: data.date,
          startHour: data.startHour,
          durationHours: data.durationHours,
          customerName: data.customerName.trim(),
          customerPhone: data.customerPhone.trim(),
          customerEmail: data.customerEmail?.trim() || null,
          notes: data.notes?.trim() || "Walk-in booking",
          baseAmount,
          addonsAmount: 0,
          taxAmount,
          totalAmount,
          status: "CONFIRMED",
          paymentStatus: data.paymentStatus,
          paymentMethod: data.paymentMethod,
          isWalkIn: true,
          bookedSlots: {
            create: hours.map((h) => ({
              turfId: data.turfId,
              date: data.date,
              hour: h,
            })),
          },
          payments: {
            create: {
              provider: data.paymentMethod,
              amount: totalAmount,
              status: data.paymentStatus === "PAID" ? "SUCCESS" : "PENDING",
            },
          },
        },
        include: { turf: true },
      });
    });

    return NextResponse.json({ booking }, { status: 201 });
  } catch (err) {
    console.error("Admin walk-in error:", err);
    return NextResponse.json(
      { error: "Failed to create walk-in booking" },
      { status: 500 }
    );
  }
}

const adminActionSchema = z.object({
  id: z.string().min(1),
  action: z.enum(["confirm", "cancel", "complete", "mark_paid", "reschedule"]),
  date: z.string().optional(),
  startHour: z.number().int().optional(),
});

export async function PATCH(req: NextRequest) {
  const admin = await requireAdminSession();
  if (!admin) {
    return NextResponse.json({ error: "Admin access required" }, { status: 403 });
  }

  try {
    const body = await req.json();
    const parsed = adminActionSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid action" }, { status: 400 });
    }

    const { id, action, date, startHour } = parsed.data;
    const booking = await prisma.booking.findUnique({ where: { id } });
    if (!booking) {
      return NextResponse.json({ error: "Booking not found" }, { status: 404 });
    }

    if (action === "cancel") {
      const updated = await prisma.$transaction(async (tx) => {
        await tx.bookedSlot.deleteMany({ where: { bookingId: id } });
        return tx.booking.update({
          where: { id },
          data: {
            status: "CANCELLED",
            paymentStatus:
              booking.paymentStatus === "PAID" ? "REFUNDED" : booking.paymentStatus,
          },
          include: { turf: true },
        });
      });
      return NextResponse.json({ booking: updated });
    }

    if (action === "confirm") {
      const updated = await prisma.booking.update({
        where: { id },
        data: { status: "CONFIRMED" },
        include: { turf: true },
      });
      return NextResponse.json({ booking: updated });
    }

    if (action === "complete") {
      const updated = await prisma.booking.update({
        where: { id },
        data: { status: "COMPLETED" },
        include: { turf: true },
      });
      return NextResponse.json({ booking: updated });
    }

    if (action === "mark_paid") {
      const updated = await prisma.$transaction(async (tx) => {
        await tx.payment.updateMany({
          where: { bookingId: id },
          data: { status: "SUCCESS" },
        });
        return tx.booking.update({
          where: { id },
          data: { paymentStatus: "PAID" },
          include: { turf: true },
        });
      });
      return NextResponse.json({ booking: updated });
    }

    // Reschedule
    if (!date || startHour === undefined) {
      return NextResponse.json(
        { error: "Date and startHour required for reschedule" },
        { status: 400 }
      );
    }

    const duration: 1 | 2 = booking.durationHours === 2 ? 2 : 1;
    const availability = await getTurfDayAvailability(booking.turfId, date, duration);
    const chosen = availability.slots.find((s) => s.hour === startHour);
    if (!chosen || chosen.status !== "AVAILABLE") {
      return NextResponse.json(
        { error: chosen?.reason || "Selected slot unavailable" },
        { status: 409 }
      );
    }

    const hoursToLock = duration === 2 ? [startHour, startHour + 1] : [startHour];
    const updated = await prisma.$transaction(async (tx) => {
      await tx.bookedSlot.deleteMany({ where: { bookingId: id } });
      await tx.bookedSlot.createMany({
        data: hoursToLock.map((h) => ({
          bookingId: id,
          turfId: booking.turfId,
          date,
          hour: h,
        })),
      });
      return tx.booking.update({
        where: { id },
        data: { date, startHour, status: "CONFIRMED" },
        include: { turf: true },
      });
    });

    return NextResponse.json({ booking: updated });
  } catch (err) {
    console.error("Admin patch booking error:", err);
    return NextResponse.json({ error: "Update failed" }, { status: 500 });
  }
}
