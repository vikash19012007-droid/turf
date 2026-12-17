-- ============================================================================
-- TurfZone PostgreSQL / Supabase SQL Schema
-- Matches prisma/schema.prisma models, constraints, and query indexes
-- Paste into Supabase Dashboard -> SQL Editor and run once.
-- ============================================================================

CREATE TABLE IF NOT EXISTS "User" (
  "id" TEXT PRIMARY KEY,
  "name" TEXT NOT NULL,
  "email" TEXT NOT NULL UNIQUE,
  "phone" TEXT,
  "passwordHash" TEXT NOT NULL,
  "role" TEXT NOT NULL DEFAULT 'CUSTOMER',
  "createdAt" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS "Turf" (
  "id" TEXT PRIMARY KEY,
  "name" TEXT NOT NULL,
  "slug" TEXT NOT NULL UNIQUE,
  "sportType" TEXT NOT NULL,
  "size" TEXT NOT NULL,
  "description" TEXT NOT NULL,
  "pricePerHour" INTEGER NOT NULL,
  "peakPricePerHour" INTEGER NOT NULL,
  "amenities" TEXT NOT NULL DEFAULT '[]',
  "photos" TEXT NOT NULL DEFAULT '[]',
  "isActive" BOOLEAN NOT NULL DEFAULT TRUE,
  "createdAt" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS "Turf_isActive_sportType_idx" ON "Turf" ("isActive", "sportType");

CREATE TABLE IF NOT EXISTS "TurfSchedule" (
  "id" TEXT PRIMARY KEY,
  "turfId" TEXT NOT NULL REFERENCES "Turf"("id") ON DELETE CASCADE,
  "dayOfWeek" INTEGER NOT NULL,
  "openHour" INTEGER NOT NULL DEFAULT 6,
  "closeHour" INTEGER NOT NULL DEFAULT 23,
  "allow1Hr" BOOLEAN NOT NULL DEFAULT TRUE,
  "allow2Hr" BOOLEAN NOT NULL DEFAULT TRUE,
  CONSTRAINT "TurfSchedule_turfId_dayOfWeek_key" UNIQUE ("turfId", "dayOfWeek")
);

CREATE TABLE IF NOT EXISTS "BlockedSlot" (
  "id" TEXT PRIMARY KEY,
  "turfId" TEXT REFERENCES "Turf"("id") ON DELETE CASCADE,
  "date" TEXT NOT NULL,
  "startHour" INTEGER,
  "reason" TEXT NOT NULL,
  "isHoliday" BOOLEAN NOT NULL DEFAULT FALSE,
  "createdAt" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS "BlockedSlot_date_turfId_idx" ON "BlockedSlot" ("date", "turfId");

CREATE TABLE IF NOT EXISTS "Booking" (
  "id" TEXT PRIMARY KEY,
  "bookingCode" TEXT NOT NULL UNIQUE,
  "userId" TEXT REFERENCES "User"("id") ON DELETE SET NULL,
  "turfId" TEXT NOT NULL REFERENCES "Turf"("id") ON DELETE CASCADE,
  "date" TEXT NOT NULL,
  "startHour" INTEGER NOT NULL,
  "durationHours" INTEGER NOT NULL,
  "customerName" TEXT NOT NULL,
  "customerPhone" TEXT NOT NULL,
  "customerEmail" TEXT,
  "notes" TEXT,
  "baseAmount" INTEGER NOT NULL,
  "addonsAmount" INTEGER NOT NULL DEFAULT 0,
  "taxAmount" INTEGER NOT NULL,
  "totalAmount" INTEGER NOT NULL,
  "status" TEXT NOT NULL DEFAULT 'CONFIRMED',
  "paymentStatus" TEXT NOT NULL DEFAULT 'PENDING',
  "paymentMethod" TEXT NOT NULL DEFAULT 'PAY_AT_VENUE',
  "isWalkIn" BOOLEAN NOT NULL DEFAULT FALSE,
  "createdAt" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS "Booking_userId_idx" ON "Booking" ("userId");
CREATE INDEX IF NOT EXISTS "Booking_turfId_date_idx" ON "Booking" ("turfId", "date");
CREATE INDEX IF NOT EXISTS "Booking_date_status_idx" ON "Booking" ("date", "status");

CREATE TABLE IF NOT EXISTS "BookedSlot" (
  "id" TEXT PRIMARY KEY,
  "bookingId" TEXT NOT NULL REFERENCES "Booking"("id") ON DELETE CASCADE,
  "turfId" TEXT NOT NULL REFERENCES "Turf"("id") ON DELETE CASCADE,
  "date" TEXT NOT NULL,
  "hour" INTEGER NOT NULL,
  CONSTRAINT "BookedSlot_turfId_date_hour_key" UNIQUE ("turfId", "date", "hour")
);

CREATE INDEX IF NOT EXISTS "BookedSlot_bookingId_idx" ON "BookedSlot" ("bookingId");

CREATE TABLE IF NOT EXISTS "Addon" (
  "id" TEXT PRIMARY KEY,
  "name" TEXT NOT NULL,
  "category" TEXT NOT NULL,
  "price" INTEGER NOT NULL,
  "image" TEXT NOT NULL,
  "description" TEXT NOT NULL,
  "inStock" BOOLEAN NOT NULL DEFAULT TRUE,
  "createdAt" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS "Addon_inStock_category_idx" ON "Addon" ("inStock", "category");

CREATE TABLE IF NOT EXISTS "BookingAddon" (
  "id" TEXT PRIMARY KEY,
  "bookingId" TEXT NOT NULL REFERENCES "Booking"("id") ON DELETE CASCADE,
  "addonId" TEXT NOT NULL REFERENCES "Addon"("id") ON DELETE CASCADE,
  "quantity" INTEGER NOT NULL,
  "unitPrice" INTEGER NOT NULL
);

CREATE INDEX IF NOT EXISTS "BookingAddon_bookingId_idx" ON "BookingAddon" ("bookingId");
CREATE INDEX IF NOT EXISTS "BookingAddon_addonId_idx" ON "BookingAddon" ("addonId");

CREATE TABLE IF NOT EXISTS "Tournament" (
  "id" TEXT PRIMARY KEY,
  "name" TEXT NOT NULL,
  "sport" TEXT NOT NULL,
  "date" TEXT NOT NULL,
  "time" TEXT NOT NULL,
  "entryFee" INTEGER NOT NULL,
  "maxTeams" INTEGER NOT NULL,
  "prizePool" TEXT NOT NULL,
  "rules" TEXT NOT NULL,
  "image" TEXT NOT NULL,
  "status" TEXT NOT NULL DEFAULT 'UPCOMING',
  "createdAt" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS "Tournament_status_date_idx" ON "Tournament" ("status", "date");

CREATE TABLE IF NOT EXISTS "TournamentRegistration" (
  "id" TEXT PRIMARY KEY,
  "tournamentId" TEXT NOT NULL REFERENCES "Tournament"("id") ON DELETE CASCADE,
  "userId" TEXT REFERENCES "User"("id") ON DELETE SET NULL,
  "teamName" TEXT NOT NULL,
  "captainName" TEXT NOT NULL,
  "playersList" TEXT NOT NULL DEFAULT '[]',
  "phone" TEXT NOT NULL,
  "email" TEXT NOT NULL,
  "paymentStatus" TEXT NOT NULL DEFAULT 'PAID',
  "approvalStatus" TEXT NOT NULL DEFAULT 'PENDING',
  "createdAt" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS "TournamentRegistration_tournamentId_idx" ON "TournamentRegistration" ("tournamentId");
CREATE INDEX IF NOT EXISTS "TournamentRegistration_userId_idx" ON "TournamentRegistration" ("userId");

CREATE TABLE IF NOT EXISTS "Payment" (
  "id" TEXT PRIMARY KEY,
  "bookingId" TEXT REFERENCES "Booking"("id") ON DELETE CASCADE,
  "tournamentRegId" TEXT REFERENCES "TournamentRegistration"("id") ON DELETE CASCADE,
  "provider" TEXT NOT NULL,
  "providerOrderId" TEXT,
  "providerPaymentId" TEXT,
  "amount" INTEGER NOT NULL,
  "status" TEXT NOT NULL,
  "createdAt" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS "Payment_bookingId_idx" ON "Payment" ("bookingId");
CREATE INDEX IF NOT EXISTS "Payment_tournamentRegId_idx" ON "Payment" ("tournamentRegId");

CREATE TABLE IF NOT EXISTS "Setting" (
  "id" TEXT PRIMARY KEY DEFAULT 'default',
  "businessName" TEXT NOT NULL DEFAULT 'TurfZone Arena',
  "contactEmail" TEXT NOT NULL DEFAULT 'hello@turfzone.com',
  "contactPhone" TEXT NOT NULL DEFAULT '+91 98765 43210',
  "address" TEXT NOT NULL DEFAULT '42 Stadium Boulevard, Indiranagar Sports District, Bengaluru 560038',
  "cancellationHours" INTEGER NOT NULL DEFAULT 4,
  "rescheduleHours" INTEGER NOT NULL DEFAULT 2,
  "taxPercent" INTEGER NOT NULL DEFAULT 18,
  "peakStartHour" INTEGER NOT NULL DEFAULT 17,
  "peakEndHour" INTEGER NOT NULL DEFAULT 22,
  "weekendPeakEnabled" BOOLEAN NOT NULL DEFAULT TRUE,
  "razorpayEnabled" BOOLEAN NOT NULL DEFAULT TRUE,
  "payAtVenueEnabled" BOOLEAN NOT NULL DEFAULT TRUE
);

CREATE TABLE IF NOT EXISTS "Notification" (
  "id" TEXT PRIMARY KEY,
  "type" TEXT NOT NULL,
  "title" TEXT NOT NULL,
  "message" TEXT NOT NULL,
  "isRead" BOOLEAN NOT NULL DEFAULT FALSE,
  "createdAt" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS "Notification_isRead_createdAt_idx" ON "Notification" ("isRead", "createdAt" DESC);
