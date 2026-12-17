import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";

const registerSchema = z.object({
  tournamentId: z.string().min(1),
  teamName: z.string().min(2, "Team name is required"),
  captainName: z.string().min(2, "Captain name is required"),
  playersList: z.array(z.string().min(1)).min(1, "Enter at least 1 player"),
  phone: z.string().min(8, "Valid phone required"),
  email: z.string().email("Valid email required"),
  paymentMethod: z.enum(["RAZORPAY_TEST", "PAY_AT_VENUE"]),
});

export async function POST(req: NextRequest) {
  try {
    const session = await getSession();
    const body = await req.json();
    const parsed = registerSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid registration details" },
        { status: 400 }
      );
    }

    const data = parsed.data;
    const tournament = await prisma.tournament.findUnique({
      where: { id: data.tournamentId },
      include: {
        registrations: {
          where: { approvalStatus: { not: "REJECTED" } },
          select: { id: true },
        },
      },
    });

    if (!tournament) {
      return NextResponse.json({ error: "Tournament not found" }, { status: 404 });
    }

    if (tournament.registrations.length >= tournament.maxTeams) {
      return NextResponse.json(
        { error: "All team slots for this tournament are full." },
        { status: 409 }
      );
    }

    const registration = await prisma.$transaction(async (tx) => {
      const reg = await tx.tournamentRegistration.create({
        data: {
          tournamentId: tournament.id,
          userId: session?.userId ?? null,
          teamName: data.teamName.trim(),
          captainName: data.captainName.trim(),
          playersList: JSON.stringify(data.playersList),
          phone: data.phone.trim(),
          email: data.email.trim(),
          paymentStatus:
            data.paymentMethod === "RAZORPAY_TEST" ? "PAID" : "PAY_AT_VENUE",
          approvalStatus: "PENDING",
          payments: {
            create: {
              provider: data.paymentMethod,
              providerOrderId: `tour_${Date.now()}`,
              providerPaymentId:
                data.paymentMethod === "RAZORPAY_TEST"
                  ? `pay_tour_${Date.now()}`
                  : null,
              amount: tournament.entryFee,
              status:
                data.paymentMethod === "RAZORPAY_TEST" ? "SUCCESS" : "PENDING",
            },
          },
        },
      });

      await tx.notification.create({
        data: {
          type: "TOURNAMENT_REG",
          title: `Tournament Registration: ${data.teamName}`,
          message: `${data.teamName} (Capt: ${data.captainName}) registered for ${tournament.name}.`,
        },
      });

      return reg;
    });

    return NextResponse.json({ registration }, { status: 201 });
  } catch (err) {
    console.error("Tournament register error:", err);
    return NextResponse.json(
      { error: "Failed to register team" },
      { status: 500 }
    );
  }
}
