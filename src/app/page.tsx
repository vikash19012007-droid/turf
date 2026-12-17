import { prisma } from "@/lib/prisma";
import { HomeClient } from "@/components/home-client";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const [turfs, addons, tournaments, setting] = await Promise.all([
    prisma.turf.findMany({
      where: { isActive: true },
      orderBy: { createdAt: "asc" },
    }),
    prisma.addon.findMany({
      where: { inStock: true },
      orderBy: { price: "asc" },
      take: 6,
    }),
    prisma.tournament.findMany({
      where: { status: { in: ["UPCOMING", "ONGOING"] } },
      include: {
        registrations: {
          where: { approvalStatus: { not: "REJECTED" } },
          select: { id: true },
        },
      },
      orderBy: { date: "asc" },
      take: 3,
    }),
    prisma.setting.findUnique({ where: { id: "default" } }),
  ]);

  return (
    <HomeClient
      turfs={turfs}
      addons={addons}
      tournaments={tournaments.map((t) => ({
        ...t,
        registeredCount: t.registrations.length,
        slotsLeft: Math.max(0, t.maxTeams - t.registrations.length),
      }))}
      setting={setting}
    />
  );
}
