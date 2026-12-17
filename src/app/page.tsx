import { prisma } from "@/lib/prisma";
import { HomeClient } from "@/components/home-client";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  let turfs: Awaited<ReturnType<typeof prisma.turf.findMany>> = [];
  let addons: Awaited<ReturnType<typeof prisma.addon.findMany>> = [];
  let tournaments: {
    id: string;
    name: string;
    sport: string;
    date: string;
    time: string;
    entryFee: number;
    maxTeams: number;
    prizePool: string;
    image: string;
    registeredCount: number;
    slotsLeft: number;
  }[] = [];
  let setting: Awaited<ReturnType<typeof prisma.setting.findUnique>> = null;

  try {
    const [dbTurfs, dbAddons, dbTournaments, dbSetting] = await Promise.all([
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

    turfs = dbTurfs;
    addons = dbAddons;
    tournaments = dbTournaments.map((t) => ({
      ...t,
      registeredCount: t.registrations.length,
      slotsLeft: Math.max(0, t.maxTeams - t.registrations.length),
    }));
    setting = dbSetting;
  } catch (err) {
    console.error("HomePage database query failed:", err);
  }

  return (
    <HomeClient
      turfs={turfs}
      addons={addons}
      tournaments={tournaments}
      setting={setting}
    />
  );
}
