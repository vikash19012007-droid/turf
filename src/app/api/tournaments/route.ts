import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";

export async function GET() {
  const session = await getSession();
  const tournaments = await prisma.tournament.findMany({
    include: {
      registrations: {
        where: { approvalStatus: { not: "REJECTED" } },
        select: {
          id: true,
          userId: true,
          teamName: true,
          captainName: true,
          approvalStatus: true,
          paymentStatus: true,
          createdAt: true,
        },
      },
    },
    orderBy: { date: "asc" },
  });

  const formatted = tournaments.map((t) => {
    const activeCount = t.registrations.length;
    const myRegistration = session
      ? t.registrations.find((r) => r.userId === session.userId) ?? null
      : null;

    return {
      ...t,
      registeredCount: activeCount,
      slotsLeft: Math.max(0, t.maxTeams - activeCount),
      myRegistration,
    };
  });

  return NextResponse.json({ tournaments: formatted });
}
