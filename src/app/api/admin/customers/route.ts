import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAdminSession } from "@/lib/auth";

export async function GET() {
  const admin = await requireAdminSession();
  if (!admin) {
    return NextResponse.json({ error: "Admin access required" }, { status: 403 });
  }

  const users = await prisma.user.findMany({
    where: { role: "CUSTOMER" },
    include: {
      bookings: {
        include: { turf: { select: { name: true } } },
        orderBy: { date: "desc" },
      },
    },
    orderBy: { createdAt: "desc" },
  });

  const customers = users.map((u) => {
    const activeBookings = u.bookings.filter((b) => b.status !== "CANCELLED");
    const totalSpent = activeBookings.reduce((s, b) => s + b.totalAmount, 0);
    return {
      id: u.id,
      name: u.name,
      email: u.email,
      phone: u.phone,
      createdAt: u.createdAt,
      bookingsCount: u.bookings.length,
      totalSpent,
      bookings: u.bookings,
    };
  });

  return NextResponse.json({ customers });
}
