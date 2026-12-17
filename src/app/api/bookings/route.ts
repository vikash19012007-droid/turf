import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { getTurfDayAvailability } from "@/lib/booking-helpers";
import { generateBookingCode } from "@/lib/utils";

const createBookingSchema = z.object({
  turfId: z.string().min(1),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  startHour: z.number().int().min(0).max(23),
  durationHours: z.union([z.literal(1), z.literal(2)]),
  customerName: z.string().min(2, "Full name is required"),
  customerPhone: z.string().min(8, "Valid phone number is required"),
  customerEmail: z.string().email().optional().or(z.literal("")),
  notes: z.string().max(400).optional(),
  addons: z
    .array(
      z.object({
        addonId: z.string(),
        quantity: z.number().int().min(1).max(20),
      })
    )
    .default([]),
  paymentMethod: z.enum(["RAZORPAY_TEST", "PAY_AT_VENUE"]),
  razorpayPaymentId: z.string().optional(),
});

export async function GET(req: NextRequest) {
  const session = await getSession();
  const code = req.nextUrl.searchParams.get("code");

  if (code) {
    const booking = await prisma.booking.findUnique({
      where: { bookingCode: code.trim().toUpperCase() },
      include: {
        turf: true,
        addons: { include: { addon: true } },
        payments: true,
      },
    });
    if (!booking) {
      return NextResponse.json({ error: "Booking not found" }, { status: 404 });
    }
    return NextResponse.json({ bookings: [booking] });
  }

  if (!session) {
    return NextResponse.json({ error: "Please log in to view your bookings." }, { status: 401 });
  }

  const bookings = await prisma.booking.findMany({
    where: { userId: session.userId },
    include: {
      turf: true,
      addons: { include: { addon: true } },
      payments: true,
    },
    orderBy: [{ date: "desc" }, { startHour: "desc" }],
  });

  return NextResponse.json({ bookings });
}

export async function POST(req: NextRequest) {
  try {
    const session = await getSession();
    const body = await req.json();
    const parsed = createBookingSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid booking payload" },
        { status: 400 }
      );
    }

    const data = parsed.data;
    const availability = await getTurfDayAvailability(
      data.turfId,
      data.date,
      data.durationHours
    );

    if (!availability.turf.isActive) {
      return NextResponse.json(
        { error: "This turf is currently inactive for bookings." },
        { status: 400 }
      );
    }

    if (
      (data.durationHours === 1 && !availability.schedule.allow1Hr) ||
      (data.durationHours === 2 && !availability.schedule.allow2Hr)
    ) {
      return NextResponse.json(
        { error: `${data.durationHours}-hour duration is disabled for this day.` },
        { status: 400 }
      );
    }

    const chosenSlot = availability.slots.find((s) => s.hour === data.startHour);
    if (!chosenSlot || chosenSlot.status !== "AVAILABLE") {
      return NextResponse.json(
        {
          error:
            chosenSlot?.reason ||
            "Selected time slot is unavailable. Please refresh and choose another slot.",
        },
        { status: 409 }
      );
    }

    // Validate add-ons from DB
    const addonIds = data.addons.map((a) => a.addonId);
    const dbAddons = addonIds.length
      ? await prisma.addon.findMany({
          where: { id: { in: addonIds }, inStock: true },
        })
      : [];
    const addonMap = new Map(dbAddons.map((a) => [a.id, a]));

    const validAddonLines: { addonId: string; quantity: number; unitPrice: number }[] = [];
    let addonsAmount = 0;
    for (const item of data.addons) {
      const dbAddon = addonMap.get(item.addonId);
      if (!dbAddon) {
        return NextResponse.json(
          { error: "One or more selected add-ons are out of stock." },
          { status: 400 }
        );
      }
      addonsAmount += dbAddon.price * item.quantity;
      validAddonLines.push({
        addonId: dbAddon.id,
        quantity: item.quantity,
        unitPrice: dbAddon.price,
      });
    }

    const baseAmount = chosenSlot.price;
    const subtotal = baseAmount + addonsAmount;
    const taxAmount = Math.round((subtotal * availability.taxPercent) / 100);
    const totalAmount = subtotal + taxAmount;

    const paymentStatus =
      data.paymentMethod === "RAZORPAY_TEST" ? "PAID" : "PAY_AT_VENUE";
    const bookingCode = generateBookingCode();
    const hoursToLock =
      data.durationHours === 2
        ? [data.startHour, data.startHour + 1]
        : [data.startHour];

    const booking = await prisma.$transaction(async (tx) => {
      const created = await tx.booking.create({
        data: {
          bookingCode,
          userId: session?.userId ?? null,
          turfId: data.turfId,
          date: data.date,
          startHour: data.startHour,
          durationHours: data.durationHours,
          customerName: data.customerName.trim(),
          customerPhone: data.customerPhone.trim(),
          customerEmail: data.customerEmail?.trim() || session?.email || null,
          notes: data.notes?.trim() || null,
          baseAmount,
          addonsAmount,
          taxAmount,
          totalAmount,
          status: "CONFIRMED",
          paymentStatus,
          paymentMethod: data.paymentMethod,
          addons: {
            create: validAddonLines,
          },
          bookedSlots: {
            create: hoursToLock.map((h) => ({
              turfId: data.turfId,
              date: data.date,
              hour: h,
            })),
          },
          payments: {
            create: {
              provider: data.paymentMethod,
              providerOrderId: `order_${bookingCode}`,
              providerPaymentId:
                data.paymentMethod === "RAZORPAY_TEST"
                  ? data.razorpayPaymentId || `pay_test_${Date.now()}`
                  : null,
              amount: totalAmount,
              status: data.paymentMethod === "RAZORPAY_TEST" ? "SUCCESS" : "PENDING",
            },
          },
        },
        include: {
          turf: true,
          addons: { include: { addon: true } },
          payments: true,
        },
      });

      await tx.notification.create({
        data: {
          type: "NEW_BOOKING",
          title: `New Booking ${bookingCode}`,
          message: `${data.customerName.trim()} booked ${availability.turf.name} on ${data.date} (${data.durationHours}h). Mock Email & WhatsApp confirmation dispatched to ${data.customerPhone.trim()}.`,
        },
      });

      return created;
    });

    return NextResponse.json(
      {
        booking,
        mockDispatch: {
          whatsappSent: true,
          emailSent: Boolean(booking.customerEmail),
          message: `WhatsApp & Email confirmation sent to ${booking.customerPhone}`,
        },
      },
      { status: 201 }
    );
  } catch (err: unknown) {
    // Prisma unique constraint error P2002 -> double booking prevented!
    if (
      typeof err === "object" &&
      err !== null &&
      "code" in err &&
      (err as { code?: string }).code === "P2002"
    ) {
      return NextResponse.json(
        {
          error:
            "This time slot was just reserved by another player. Please select a different slot.",
        },
        { status: 409 }
      );
    }
    console.error("Create booking error:", err);
    return NextResponse.json(
      { error: "Unable to complete booking. Please try again." },
      { status: 500 }
    );
  }
}
