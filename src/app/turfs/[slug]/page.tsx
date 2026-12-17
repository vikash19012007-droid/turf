import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ArrowLeft,
  CalendarPlus,
  CheckCircle2,
  Clock,
  Flame,
  Ruler,
  ShieldCheck,
} from "lucide-react";
import { prisma } from "@/lib/prisma";
import { Badge, Button, Card } from "@/components/ui/primitives";
import { formatCurrency, formatHour, safeJsonParse } from "@/lib/utils";

export const dynamic = "force-dynamic";

const dayNames = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

export default async function TurfDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const turf = await prisma.turf.findFirst({
    where: { OR: [{ slug }, { id: slug }] },
    include: { schedules: { orderBy: { dayOfWeek: "asc" } } },
  });

  if (!turf) notFound();

  const photos = safeJsonParse<string[]>(turf.photos, ["/images/turf-football.jpg"]);
  const amenities = safeJsonParse<string[]>(turf.amenities, []);

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8 pb-24 space-y-8">
      <Link
        href="/turfs"
        className="inline-flex items-center gap-2 text-sm font-semibold text-[var(--text-muted)] hover:text-[var(--text-primary)]"
      >
        <ArrowLeft className="h-4 w-4" /> Back to All Turfs
      </Link>

      {/* Photo Showcase */}
      <div className="grid gap-4 lg:grid-cols-12">
        <div className="lg:col-span-8 relative h-72 sm:h-[420px] overflow-hidden rounded-3xl border border-[var(--border-subtle)]">
          <img
            src={photos[0]}
            alt={turf.name}
            className="h-full w-full object-cover"
          />
          <div className="absolute top-4 left-4 flex gap-2">
            <span className="rounded-full bg-[#A3E635] px-3.5 py-1 text-xs font-extrabold text-[#071109]">
              {turf.sportType}
            </span>
            <span className="rounded-full bg-black/70 px-3.5 py-1 text-xs font-bold text-white backdrop-blur">
              {turf.isActive ? "Open for Booking" : "Temporarily Unavailable"}
            </span>
          </div>
        </div>
        <div className="lg:col-span-4 grid grid-cols-2 lg:grid-cols-1 gap-4">
          {(photos.length > 1 ? photos : [photos[0], "/images/hero-turf.jpg"])
            .slice(0, 2)
            .map((p, i) => (
              <div
                key={i}
                className="overflow-hidden rounded-3xl border border-[var(--border-subtle)] h-36 sm:h-[202px]"
              >
                <img
                  src={p}
                  alt={`${turf.name} view ${i + 1}`}
                  className="h-full w-full object-cover"
                />
              </div>
            ))}
        </div>
      </div>

      {/* Info + Booking CTA */}
      <div className="grid gap-8 lg:grid-cols-12">
        <div className="lg:col-span-7 space-y-6">
          <div>
            <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight">
              {turf.name}
            </h1>
            <p className="mt-2 inline-flex items-center gap-2 text-sm font-medium text-[var(--text-muted)]">
              <Ruler className="h-4 w-4 text-[#A3E635]" />
              Dimensions: {turf.size}
            </p>
            <p className="mt-4 text-sm leading-relaxed text-[var(--text-muted)]">
              {turf.description}
            </p>
          </div>

          <Card className="p-6 space-y-4">
            <h2 className="text-lg font-extrabold">Included Amenities</h2>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              {amenities.map((a) => (
                <div
                  key={a}
                  className="flex items-center gap-2 rounded-xl bg-[var(--bg-elevated)]/60 px-3 py-2.5 text-xs font-semibold"
                >
                  <CheckCircle2 className="h-4 w-4 text-[#65A30D] dark:text-[#A3E635] shrink-0" />
                  <span>{a}</span>
                </div>
              ))}
            </div>
          </Card>

          <Card className="p-6 space-y-4">
            <h2 className="text-lg font-extrabold flex items-center gap-2">
              <Clock className="h-5 w-5 text-[#A3E635]" /> Weekly Operating Hours
            </h2>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              {turf.schedules.map((s) => (
                <div
                  key={s.id}
                  className="rounded-xl border border-[var(--border-subtle)] p-3 text-xs"
                >
                  <p className="font-bold">{dayNames[s.dayOfWeek]}</p>
                  <p className="text-[var(--text-muted)] mt-0.5">
                    {formatHour(s.openHour)} – {formatHour(s.closeHour)}
                  </p>
                </div>
              ))}
            </div>
          </Card>
        </div>

        {/* Sticky Pricing Card */}
        <div className="lg:col-span-5">
          <Card className="sticky top-24 p-6 space-y-5 border-[#A3E635]/30">
            <Badge variant="lime">Instant Slot Locking</Badge>
            <div className="space-y-3">
              <div className="flex items-center justify-between rounded-2xl bg-[var(--bg-elevated)] p-4">
                <div>
                  <p className="text-xs font-semibold text-[var(--text-muted)]">
                    Standard / Off-Peak
                  </p>
                  <p className="text-2xl font-extrabold">
                    {formatCurrency(turf.pricePerHour)}
                    <span className="text-xs font-normal text-[var(--text-muted)]">
                      /hour
                    </span>
                  </p>
                </div>
                <Badge variant="emerald">Daylight</Badge>
              </div>

              <div className="flex items-center justify-between rounded-2xl border border-amber-500/30 bg-amber-500/10 p-4">
                <div>
                  <p className="text-xs font-semibold text-amber-500 flex items-center gap-1">
                    <Flame className="h-3.5 w-3.5" /> Evening & Weekend Peak
                  </p>
                  <p className="text-2xl font-extrabold">
                    {formatCurrency(turf.peakPricePerHour)}
                    <span className="text-xs font-normal text-[var(--text-muted)]">
                      /hour
                    </span>
                  </p>
                </div>
                <Badge variant="amber">Floodlights</Badge>
              </div>
            </div>

            <ul className="space-y-2 text-xs text-[var(--text-muted)]">
              <li className="flex items-center gap-2">
                <ShieldCheck className="h-4 w-4 text-[#A3E635]" />
                1-hour or 2-hour consecutive bookings
              </li>
              <li className="flex items-center gap-2">
                <ShieldCheck className="h-4 w-4 text-[#A3E635]" />
                Pre-order cold coffee, tea, energy drinks & snacks
              </li>
              <li className="flex items-center gap-2">
                <ShieldCheck className="h-4 w-4 text-[#A3E635]" />
                Pay via Razorpay Test Mode or Pay at Venue
              </li>
            </ul>

            <Link href={`/book?turfId=${turf.id}`} className="block">
              <Button size="lg" className="w-full lime-glow">
                <CalendarPlus className="h-5 w-5" />
                Check Availability & Book
              </Button>
            </Link>
          </Card>
        </div>
      </div>
    </div>
  );
}
