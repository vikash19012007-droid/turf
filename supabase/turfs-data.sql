-- ============================================================================
-- TurfZone Production Turf Data (Supabase / PostgreSQL)
-- Run AFTER supabase/schema.sql in Supabase Dashboard -> SQL Editor
-- Adds: Default Settings + 7x7 Players Football Turf + 8x8 Cricket Turf + Schedules
-- ============================================================================

INSERT INTO "Setting" (
  "id", "businessName", "contactEmail", "contactPhone", "address",
  "cancellationHours", "rescheduleHours", "taxPercent",
  "peakStartHour", "peakEndHour", "weekendPeakEnabled",
  "razorpayEnabled", "payAtVenueEnabled"
) VALUES (
  'default',
  'TurfZone Arena',
  'hello@turfzone.com',
  '+91 98765 43210',
  '42 Stadium Boulevard, Indiranagar Sports District, Bengaluru 560038',
  4, 2, 18, 17, 22, TRUE, TRUE, TRUE
) ON CONFLICT ("id") DO NOTHING;

INSERT INTO "Turf" (
  "id", "name", "slug", "sportType", "size", "description",
  "pricePerHour", "peakPricePerHour", "amenities", "photos", "isActive"
) VALUES
  (
    'turf_7x7_football',
    '7x7 Players Football Turf',
    '7x7-players-football-turf',
    'Football',
    '7 x 7 Players (100 x 60 ft)',
    'FIFA-grade 50mm artificial grass pitch sized for 7v7 matches, complete with shock-absorbing infill, floodlights, dugout seating, and match gear.',
    1400,
    1800,
    '["400-Lux Floodlights","Free Parking","Washroom & Lockers","Drinking Water","Bibs & Match Ball"]',
    '["/images/turf-football.jpg","/images/hero-turf.jpg"]',
    TRUE
  ),
  (
    'turf_8x8_cricket',
    '8x8 Cricket Turf',
    '8x8-cricket-turf',
    'Cricket',
    '8 x 8 Players (90 x 55 ft)',
    'All-weather enclosed 8v8 cricket turf with true-bounce pitch, high-tensile overhead netting, crease markings, stumps, bats, and stadium floodlights.',
    1200,
    1600,
    '["Covered Overhead Netting","Stadium Floodlights","Stumps & Bats Included","Free Parking","Washroom"]',
    '["/images/turf-cricket.jpg"]',
    TRUE
  )
ON CONFLICT ("slug") DO UPDATE SET
  "name" = EXCLUDED."name",
  "sportType" = EXCLUDED."sportType",
  "size" = EXCLUDED."size",
  "description" = EXCLUDED."description",
  "pricePerHour" = EXCLUDED."pricePerHour",
  "peakPricePerHour" = EXCLUDED."peakPricePerHour",
  "amenities" = EXCLUDED."amenities",
  "photos" = EXCLUDED."photos",
  "isActive" = EXCLUDED."isActive";

INSERT INTO "TurfSchedule" ("id", "turfId", "dayOfWeek", "openHour", "closeHour", "allow1Hr", "allow2Hr")
SELECT
  t."id" || '_day_' || d::text,
  t."id",
  d,
  6,
  23,
  TRUE,
  TRUE
FROM "Turf" t
CROSS JOIN generate_series(0, 6) AS d
WHERE t."slug" IN ('7x7-players-football-turf', '8x8-cricket-turf')
ON CONFLICT ("turfId", "dayOfWeek") DO NOTHING;
