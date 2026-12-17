import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAdminSession } from "@/lib/auth";
import { addDaysDateStr, getTodayDateStr } from "@/lib/utils";

export async function GET() {
  const admin = await requireAdminSession();
  if (!admin) {
    return NextResponse.json({ error: "Admin access required" }, { status: 403 });
  }

  const today = getTodayDateStr();
  const weekStart = addDaysDateStr(today, -6);
  const monthStart = today.slice(0, 7) + "-01";

  const [
    turfs,
    allBookings,
    upcomingTournaments,
    bookingAddons,
    notifications,
  ] = await Promise.all([
    prisma.turf.findMany({ where: { isActive: true }, include: { schedules: true } }),
    prisma.booking.findMany({
      include: {
        turf: { select: { name: true, sportType: true } },
        addons: { include: { addon: { select: { name: true } } } },
      },
      orderBy: { createdAt: "desc" },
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
      take: 5,
    }),
    prisma.bookingAddon.findMany({
      include: { addon: true, booking: { select: { status: true } } },
    }),
    prisma.notification.findMany({
      orderBy: { createdAt: "desc" },
      take: 15,
    }),
  ]);

  const activeBookings = allBookings.filter((b) => b.status !== "CANCELLED");

  const todayBookings = activeBookings.filter((b) => b.date === today);
  const revenueToday = todayBookings.reduce((s, b) => s + b.totalAmount, 0);

  const weekBookings = activeBookings.filter(
    (b) => b.date >= weekStart && b.date <= today
  );
  const revenueWeek = weekBookings.reduce((s, b) => s + b.totalAmount, 0);

  const monthBookings = activeBookings.filter((b) => b.date >= monthStart);
  const revenueMonth = monthBookings.reduce((s, b) => s + b.totalAmount, 0);

  // Occupancy % today
  const totalPossibleHoursToday = Math.max(1, turfs.length * 17); // 6am-11pm = 17h
  const bookedHoursToday = todayBookings.reduce((s, b) => s + b.durationHours, 0);
  const occupancyPercent = Math.min(
    100,
    Math.round((bookedHoursToday / totalPossibleHoursToday) * 100)
  );

  // Top add-ons
  const addonStatsMap = new Map<
    string,
    { name: string; quantity: number; revenue: number }
  >();
  for (const ba of bookingAddons) {
    if (ba.booking.status === "CANCELLED") continue;
    const prev = addonStatsMap.get(ba.addonId) ?? {
      name: ba.addon.name,
      quantity: 0,
      revenue: 0,
    };
    prev.quantity += ba.quantity;
    prev.revenue += ba.quantity * ba.unitPrice;
    addonStatsMap.set(ba.addonId, prev);
  }
  const topAddons = Array.from(addonStatsMap.values())
    .sort((a, b) => b.quantity - a.quantity)
    .slice(0, 5);

  // 7-day chart series
  const chartData = [];
  for (let i = -5; i <= 1; i++) {
    const d = addDaysDateStr(today, i);
    const dayBookings = activeBookings.filter((b) => b.date === d);
    chartData.push({
      date: d.slice(5),
      bookings: dayBookings.length,
      revenue: dayBookings.reduce((s, b) => s + b.totalAmount, 0),
    });
  }

  return NextResponse.json({
    metrics: {
      todayBookingsCount: todayBookings.length,
      revenueToday,
      revenueWeek,
      revenueMonth,
      occupancyPercent,
      activeTurfsCount: turfs.length,
      unreadNotifications: notifications.filter((n) => !n.isRead).length,
    },
    topAddons,
    chartData,
    upcomingTournaments: upcomingTournaments.map((t) => ({
      ...t,
      registeredCount: t.registrations.length,
    })),
    recentBookings: allBookings.slice(0, 8),
    notifications,
  });
}
