import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

async function main() {
  // 1. Default Arena Settings
  await prisma.setting.upsert({
    where: { id: "default" },
    update: {},
    create: {
      id: "default",
      businessName: "TurfZone Arena",
      contactEmail: "hello@turfzone.com",
      contactPhone: "+91 98765 43210",
      address: "42 Stadium Boulevard, Indiranagar Sports District, Bengaluru 560038",
      cancellationHours: 4,
      rescheduleHours: 2,
      taxPercent: 18,
      peakStartHour: 17,
      peakEndHour: 22,
      weekendPeakEnabled: true,
      razorpayEnabled: true,
      payAtVenueEnabled: true,
    },
  });

  // 2. Admin Account
  const adminEmail = process.env.ADMIN_EMAIL || "admin@turfzone.com";
  const adminPassword = process.env.ADMIN_PASSWORD || "Admin@123";
  const adminHash = await bcrypt.hash(adminPassword, 10);

  await prisma.user.upsert({
    where: { email: adminEmail },
    update: { role: "ADMIN" },
    create: {
      name: "TurfZone Admin",
      email: adminEmail,
      passwordHash: adminHash,
      role: "ADMIN",
    },
  });

  // 3. Real-Time Turfs (7x7 Players Football Turf & 8x8 Cricket Turf)
  const turfsData = [
    {
      name: "7x7 Players Football Turf",
      slug: "7x7-players-football-turf",
      sportType: "Football",
      size: "7 x 7 Players (100 x 60 ft)",
      description:
        "FIFA-grade 50mm artificial grass pitch sized for 7v7 matches, complete with shock-absorbing infill, floodlights, dugout seating, and match gear.",
      pricePerHour: 1400,
      peakPricePerHour: 1800,
      amenities: JSON.stringify([
        "400-Lux Floodlights",
        "Free Parking",
        "Washroom & Lockers",
        "Drinking Water",
        "Bibs & Match Ball",
      ]),
      photos: JSON.stringify(["/images/turf-football.jpg", "/images/hero-turf.jpg"]),
      isActive: true,
    },
    {
      name: "8x8 Cricket Turf",
      slug: "8x8-cricket-turf",
      sportType: "Cricket",
      size: "8 x 8 Players (90 x 55 ft)",
      description:
        "All-weather enclosed 8v8 cricket turf with true-bounce pitch, high-tensile overhead netting, crease markings, stumps, bats, and stadium floodlights.",
      pricePerHour: 1200,
      peakPricePerHour: 1600,
      amenities: JSON.stringify([
        "Covered Overhead Netting",
        "Stadium Floodlights",
        "Stumps & Bats Included",
        "Free Parking",
        "Washroom",
      ]),
      photos: JSON.stringify(["/images/turf-cricket.jpg"]),
      isActive: true,
    },
  ];

  for (const t of turfsData) {
    const turf = await prisma.turf.upsert({
      where: { slug: t.slug },
      update: t,
      create: t,
    });

    for (let day = 0; day <= 6; day++) {
      await prisma.turfSchedule.upsert({
        where: { turfId_dayOfWeek: { turfId: turf.id, dayOfWeek: day } },
        update: {},
        create: {
          turfId: turf.id,
          dayOfWeek: day,
          openHour: 6,
          closeHour: 23,
          allow1Hr: true,
          allow2Hr: true,
        },
      });
    }
  }
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
