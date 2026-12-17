import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { getHoursUntilSlot } from "@/lib/utils";
import { getTurfDayAvailability } from "@/lib/booking-helpers";

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const booking = await prisma.booking.findFirst({
    where: { OR: [{ id }, { bookingCode: id }] },
    include: {
      turf: true,
      addons: { include: { addon: true } },
      payments: true,
    },
  });

  if (!booking) {
    return NextResponse.json({ error: "Booking not found" }, { status: 404 });
  }

  return NextResponse.json({ booking });
}

const patchBookingSchema = z.discriminatedUnion("action", [
  z.object({ action: z.literal("cancel") }),
  z.object({
    action: z.literal("reschedule"),
    date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
    startHour: z.number().int().min(0).max(23),
  }),
]);

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { id } = await context.params;
    const booking = await prisma.booking.findUnique({
      where: { id },
      include: { turf: true },
    });

    if (!booking) {
      return NextResponse.json({ error: "Booking not found" }, { status: 404 });
    }

    if (booking.userId !== session.userId && session.role !== "ADMIN") {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    if (booking.status === "CANCELLED" || booking.status === "COMPLETED") {
      return NextResponse.json(
        { error: `Cannot modify a ${booking.status.toLowerCase()} booking.` },
        { status: 400 }
      );
    }

    const body = await req.json();
    const parsed = patchBookingSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid request" }, { status: 400 });
    }

    const setting = (await prisma.setting.findUnique({
      where: { id: "default" },
    })) ?? { cancellationHours: 4, rescheduleHours: 2 };

    const hoursLeft = getHoursUntilSlot(booking.date, booking.startHour);

    if (parsed.data.action === "cancel") {
      if (session.role !== "ADMIN" && hoursLeft < setting.cancellationHours) {
        return NextResponse.json(
          {
            error: `Cancellations are allowed at least ${setting.cancellationHours} hours before kickoff.`,
          },
          { status: 400 }
        );
      }

      const updated = await prisma.$transaction(async (tx) => {
        await tx.bookedSlot.deleteMany({ where: { bookingId: booking.id } });
        const b = await tx.booking.update({
          where: { id: booking.id },
          data: {
            status: "CANCELLED",
            paymentStatus:
              booking.paymentStatus === "PAID" ? "REFUNDED" : booking.paymentStatus,
          },
          include: { turf: true, addons: { include: { addon: true } } },
        });
        await tx.notification.create({
          data: {
            type: "BOOKING_CANCELLED",
            title: `Booking ${booking.bookingCode} Cancelled`,
            message: `${booking.customerName} cancelled ${booking.turf.name} (${booking.date}). Slot released.`,
          },
        });
        return b;
      });

      return NextResponse.json({ booking: updated });
    }

    // Reschedule
    if (session.role !== "ADMIN" && hoursLeft < setting.rescheduleHours) {
      return NextResponse.json(
        {
          error: `Rescheduling is allowed at least ${setting.rescheduleHours} hours before kickoff.`,
        },
        { status: 400 }
      );
    }

    const duration: 1 | 2 = booking.durationHours === 2 ? 2 : 1;
    const newDate = parsed.data.date;
    const newHour = parsed.data.startHour;

    // Temporarily verify availability excluding this booking's own slots if same date
    const availability = await getTurfDayAvailability(
      booking.turfId,
      newDate,
      duration
    );
    const chosen = availability.slots.find((s) => s.hour === newHour);
    if (!chosen || chosen.status !== "AVAILABLE") {
      return NextResponse.json(
        { error: chosen?.reason || "New slot is not available." },
        { status: 409 }
      );
    }

    const hoursToLock = duration === 2 ? [newHour, newHour + 1] : [newHour];
    const updated = await prisma.$transaction(async (tx) => {
      await tx.bookedSlot.deleteMany({ where: { bookingId: booking.id } });
      await tx.bookedSlot.createMany({
        data: hoursToLock.map((h) => ({
          bookingId: booking.id,
          turfId: booking.turfId,
          date: newDate,
          hour: h,
        })),
      });

      return tx.booking.update({
        where: { id: booking.id },
        data: {
          date: newDate,
          startHour: newHour,
        },
        include: { turf: true, addons: { include: { addon: true } } },
      });
    });

    return NextResponse.json({ booking: updated });
  } catch (err) {
    console.error("Patch booking error:", err);
    return NextResponse.json(
      { error: "Unable to update booking." },
      { status: 500 }
    );
  }
}
