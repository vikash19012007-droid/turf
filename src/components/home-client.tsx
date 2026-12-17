"use client";

import React, { useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import * as Accordion from "@radix-ui/react-accordion";
import {
  ArrowRight,
  Calendar,
  CheckCircle2,
  ChevronDown,
  Coffee,
  Flame,
  Lightbulb,
  MapPin,
  ShieldCheck,
  Sparkles,
  Star,
  Trophy,
  Users,
  Zap,
} from "lucide-react";
import { Badge, Button, Card } from "@/components/ui/primitives";
import { formatCurrency, formatReadableDate, safeJsonParse } from "@/lib/utils";

interface TurfItem {
  id: string;
  name: string;
  slug: string;
  sportType: string;
  size: string;
  description: string;
  pricePerHour: number;
  peakPricePerHour: number;
  amenities: string;
  photos: string;
}

interface AddonItem {
  id: string;
  name: string;
  category: string;
  price: number;
  image: string;
  description: string;
}

interface TournamentItem {
  id: string;
  name: string;
  sport: string;
  date: string;
  time: string;
  entryFee: number;
  maxTeams: number;
  prizePool: string;
  image: string;
  slotsLeft: number;
}

type SettingItem = {
  businessName: string;
  peakStartHour: number;
  peakEndHour: number;
  cancellationHours: number;
  rescheduleHours: number;
  taxPercent: number;
} | null;

const sports = [
  {
    name: "Football 7v7 & 5v5",
    tagline: "FIFA-pro 50mm monofilament turf with shock pads",
    badge: "Most Popular",
    image: "/images/turf-football.jpg",
  },
  {
    name: "Box Cricket",
    tagline: "Covered all-weather turf with 30ft high netting",
    badge: "All Weather",
    image: "/images/turf-cricket.jpg",
  },
  {
    name: "Badminton",
    tagline: "BWF cushioned PVC mats & anti-glare linear LEDs",
    badge: "Air-Cooled",
    image: "/images/turf-badminton.jpg",
  },
  {
    name: "Pickleball",
    tagline: "Pro-grip tournament courts with paddles on rent",
    badge: "Trending",
    image: "/images/hero-turf.jpg",
  },
];

const facilities = [
  {
    icon: Lightbulb,
    title: "400-Lux Stadium Floodlights",
    desc: "Shadow-free night matches with anti-glare LED masts until 11 PM.",
  },
  {
    icon: Coffee,
    title: "Courtside Cafe & Drinks",
    desc: "Pre-order cold coffee, masala chai, lemon juice & snacks to your pitch.",
  },
  {
    icon: ShieldCheck,
    title: "Zero Double-Booking Lock",
    desc: "Real-time atomic slot locking guarantees your pitch is exclusively yours.",
  },
  {
    icon: Users,
    title: "Lockers, Showers & Parking",
    desc: "Clean changing suites, free two/four-wheeler parking, and dugout seating.",
  },
];

const reviews = [
  {
    name: "Arjun Menon",
    role: "7v7 Squad Captain",
    quote:
      "Best turf surface in Indiranagar! Booking a 2-hour night slot and having chilled lemon juice & cold coffee delivered right to the dugout is a game changer.",
    rating: 5,
  },
  {
    name: "Sneha Kulkarni",
    role: "Weekend Badminton Regular",
    quote:
      "Love the instant slot grid and transparent peak-hour pricing. Rescheduling once took two clicks without having to call anyone.",
    rating: 5,
  },
  {
    name: "Rohan Deshmukh",
    role: "Corporate Cricket League",
    quote:
      "We hosted our 12-team office box cricket tournament here. Floodlights, turf bounce, and QR check-in were completely seamless.",
    rating: 5,
  },
];

const faqs = [
  {
    q: "How do 1-hour and 2-hour slot bookings work?",
    a: "Choose either 1 hour or 2 consecutive hours in Step 2 of the booking flow. For 2-hour bookings, our system only shows start times where both consecutive hours are completely free.",
  },
  {
    q: "When do peak-hour prices apply?",
    a: "Evening floodlight hours (5:00 PM – 10:00 PM) and peak weekend sessions carry peak pricing, clearly labeled with a Peak badge directly on the slot grid before you confirm.",
  },
  {
    q: "How are drinks and snacks delivered?",
    a: "Any coffee, tea, cold drinks, energy drinks, or snacks you add during Step 4 are freshly prepared and delivered directly to your turf dugout at your slot start time.",
  },
  {
    q: "What is the cancellation and reschedule policy?",
    a: "You can cancel or reschedule directly from My Bookings within the policy window (4+ hours prior for cancellations, 2+ hours prior for reschedules). Cancelled Razorpay test payments are marked refunded automatically.",
  },
  {
    q: "What footwear is allowed on the turfs?",
    a: "Turf shoes (TF), rubber studs, or flat-sole sports shoes are recommended for football & cricket. Metal spikes are strictly prohibited. Non-marking shoes are mandatory on badminton courts.",
  },
];

export function HomeClient({
  turfs,
  addons,
  tournaments,
  setting,
}: {
  turfs: TurfItem[];
  addons: AddonItem[];
  tournaments: TournamentItem[];
  setting: SettingItem;
}) {
  const [selectedGallery, setSelectedGallery] = useState(0);
  const galleryImages = [
    { src: "/images/hero-turf.jpg", label: "Floodlit 7v7 Main Pitch" },
    { src: "/images/turf-football.jpg", label: "Rooftop Urban Football Arena" },
    { src: "/images/turf-cricket.jpg", label: "Covered Box Cricket Arena" },
    { src: "/images/turf-badminton.jpg", label: "BWF Badminton Hall" },
    { src: "/images/tournament-night.jpg", label: "Night Floodlight Cup" },
    { src: "/images/addon-cafe-bar.jpg", label: "Courtside Cafe & Hydration" },
  ];

  return (
    <div className="pb-16">
      {/* HERO SECTION */}
      <section className="relative overflow-hidden border-b border-[var(--border-subtle)]">
        <div className="absolute inset-0">
          <img
            src="/images/hero-turf.jpg"
            alt="TurfZone illuminated football pitch"
            className="h-full w-full object-cover object-center opacity-45 dark:opacity-35"
          />
          <div className="absolute inset-0 bg-gradient-to-b from-[#070D09]/70 via-[#070D09]/75 to-[var(--bg-base)]" />
        </div>

        <div className="relative mx-auto max-w-7xl px-4 py-16 sm:px-6 sm:py-24 lg:px-8 lg:py-28">
          <div className="grid gap-12 lg:grid-cols-12 lg:items-center">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45 }}
              className="lg:col-span-7 space-y-6"
            >
              <div className="inline-flex items-center gap-2 rounded-full border border-[#A3E635]/40 bg-[#0E1811]/80 px-4 py-1.5 text-xs font-bold uppercase tracking-wider text-[#A3E635] backdrop-blur-md">
                <span className="h-2 w-2 rounded-full bg-[#A3E635] animate-pulse" />
                Live Slot Availability • Open 06:00 AM – 11:00 PM
              </div>

              <h1 className="text-4xl font-extrabold tracking-tight text-white sm:text-6xl lg:text-[64px] lg:leading-[1.05]">
                OWN THE PITCH.{" "}
                <span className="text-[#A3E635]">BOOK YOUR TURF</span> IN 60
                SECONDS.
              </h1>

              <p className="max-w-xl text-base sm:text-lg text-zinc-200 leading-relaxed">
                FIFA-grade 7v7 & 5v5 football turfs, covered box cricket, and BWF
                badminton courts. Pick your slot, pre-order chilled drinks &
                snacks, and walk straight onto the pitch.
              </p>

              <div className="flex flex-wrap items-center gap-3.5 pt-2">
                <Link href="/book">
                  <Button size="lg" className="lime-glow text-base font-bold">
                    Book Now
                    <ArrowRight className="h-5 w-5" />
                  </Button>
                </Link>
                <Link href="/turfs">
                  <Button
                    size="lg"
                    variant="outline"
                    className="border-white/25 bg-white/10 text-white hover:bg-white/20 backdrop-blur-md"
                  >
                    Explore Turfs
                  </Button>
                </Link>
                <Link href="/tournaments">
                  <Button
                    size="lg"
                    variant="ghost"
                    className="text-[#A3E635] hover:bg-white/10"
                  >
                    <Trophy className="h-4 w-4" />
                    Tournaments
                  </Button>
                </Link>
              </div>

              <div className="grid grid-cols-3 gap-4 pt-4 max-w-lg border-t border-white/15">
                <div>
                  <p className="text-2xl font-extrabold text-white">4+</p>
                  <p className="text-xs text-zinc-300">Pro Arenas</p>
                </div>
                <div>
                  <p className="text-2xl font-extrabold text-[#A3E635]">1h / 2h</p>
                  <p className="text-xs text-zinc-300">Flexible Slots</p>
                </div>
                <div>
                  <p className="text-2xl font-extrabold text-white">4.9★</p>
                  <p className="text-xs text-zinc-300">1,200+ Matches</p>
                </div>
              </div>
            </motion.div>

            {/* Quick Featured Card */}
            <motion.div
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.5, delay: 0.1 }}
              className="lg:col-span-5"
            >
              <div className="rounded-3xl border border-[#A3E635]/30 bg-[#0E1811]/90 p-5 text-white shadow-2xl backdrop-blur-xl">
                <div className="relative h-52 overflow-hidden rounded-2xl mb-4">
                  <img
                    src="/images/turf-football.jpg"
                    alt="Apex FIFA 7v7 Turf"
                    className="h-full w-full object-cover"
                  />
                  <div className="absolute top-3 left-3 flex gap-2">
                    <span className="rounded-full bg-[#A3E635] px-3 py-1 text-xs font-extrabold text-[#071109]">
                      Instant Lock
                    </span>
                    <span className="rounded-full bg-black/65 px-3 py-1 text-xs font-semibold text-white backdrop-blur">
                      From {formatCurrency(turfs[0]?.pricePerHour ?? 1400)}/hr
                    </span>
                  </div>
                </div>
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <h2 className="text-lg font-bold">Ready for tonight&apos;s match?</h2>
                    <p className="text-xs text-zinc-300">
                      Real-time slot grid • Razorpay Test or Pay at Venue
                    </p>
                  </div>
                  <Link href="/book">
                    <Button size="sm">Pick Slot</Button>
                  </Link>
                </div>
              </div>
            </motion.div>
          </div>
        </div>
      </section>

      {/* SPORTS OFFERED */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
          <div>
            <Badge variant="lime" className="mb-3">
              Multi-Sport Complex
            </Badge>
            <h2 className="text-3xl font-extrabold tracking-tight sm:text-4xl">
              Sports Built for Every Squad
            </h2>
          </div>
          <p className="text-sm text-[var(--text-muted)] max-w-md">
            Switch seamlessly between 7v7 football, enclosed 5v5 cages, all-weather
            box cricket, and indoor BWF badminton courts.
          </p>
        </div>

        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {sports.map((sport, i) => (
            <motion.div
              key={sport.name}
              initial={{ opacity: 0, y: 16 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: i * 0.06 }}
            >
              <Link href="/turfs" className="group block">
                <Card className="overflow-hidden hover:border-[#A3E635]/60 transition-all hover:-translate-y-1">
                  <div className="relative h-44 overflow-hidden">
                    <img
                      src={sport.image}
                      alt={sport.name}
                      className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-transparent to-transparent" />
                    <span className="absolute top-3 right-3 rounded-full bg-[#A3E635] px-2.5 py-0.5 text-[11px] font-bold text-[#071109]">
                      {sport.badge}
                    </span>
                    <h3 className="absolute bottom-3 left-4 text-lg font-extrabold text-white">
                      {sport.name}
                    </h3>
                  </div>
                  <div className="p-4">
                    <p className="text-xs text-[var(--text-muted)] leading-relaxed">
                      {sport.tagline}
                    </p>
                  </div>
                </Card>
              </Link>
            </motion.div>
          ))}
        </div>
      </section>

      {/* AVAILABLE TURFS */}
      <section className="border-y border-[var(--border-subtle)] bg-[var(--bg-elevated)]/40 py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
            <div>
              <Badge variant="emerald" className="mb-3">
                Bookable Now
              </Badge>
              <h2 className="text-3xl font-extrabold tracking-tight sm:text-4xl">
                Our Championship Turfs
              </h2>
            </div>
            <Link href="/turfs">
              <Button variant="outline" size="sm">
                View All Turfs <ArrowRight className="h-4 w-4" />
              </Button>
            </Link>
          </div>

          <div className="grid gap-6 md:grid-cols-2">
            {turfs.map((turf) => {
              const photos = safeJsonParse<string[]>(turf.photos, [
                "/images/turf-football.jpg",
              ]);
              const amenities = safeJsonParse<string[]>(turf.amenities, []);
              return (
                <Card
                  key={turf.id}
                  className="overflow-hidden flex flex-col sm:flex-row hover:border-[#A3E635]/60 transition-all"
                >
                  <div className="relative sm:w-56 h-52 sm:h-auto shrink-0 overflow-hidden">
                    <img
                      src={photos[0]}
                      alt={turf.name}
                      className="h-full w-full object-cover"
                    />
                    <span className="absolute top-3 left-3 rounded-full bg-black/70 px-2.5 py-1 text-xs font-bold text-[#A3E635] backdrop-blur">
                      {turf.sportType}
                    </span>
                  </div>
                  <div className="flex flex-1 flex-col justify-between p-5 gap-4">
                    <div>
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <h3 className="text-lg font-extrabold">{turf.name}</h3>
                          <p className="text-xs text-[var(--text-muted)]">
                            {turf.size}
                          </p>
                        </div>
                        <div className="text-right shrink-0">
                          <p className="text-lg font-extrabold text-[#65A30D] dark:text-[#A3E635]">
                            {formatCurrency(turf.pricePerHour)}
                            <span className="text-xs font-normal text-[var(--text-muted)]">
                              /hr
                            </span>
                          </p>
                          <p className="text-[11px] text-amber-500 font-semibold">
                            Peak {formatCurrency(turf.peakPricePerHour)}/hr
                          </p>
                        </div>
                      </div>
                      <p className="mt-2.5 text-xs text-[var(--text-muted)] line-clamp-2">
                        {turf.description}
                      </p>
                      <div className="mt-3 flex flex-wrap gap-1.5">
                        {amenities.slice(0, 3).map((a) => (
                          <span
                            key={a}
                            className="rounded-lg bg-[var(--bg-elevated)] px-2 py-0.5 text-[11px] font-medium text-[var(--text-muted)]"
                          >
                            {a}
                          </span>
                        ))}
                      </div>
                    </div>

                    <div className="flex items-center gap-2 pt-2 border-t border-[var(--border-subtle)]">
                      <Link href={`/book?turfId=${turf.id}`} className="flex-1">
                        <Button className="w-full" size="sm">
                          Book Slot
                        </Button>
                      </Link>
                      <Link href={`/turfs/${turf.slug}`}>
                        <Button variant="outline" size="sm">
                          Details
                        </Button>
                      </Link>
                    </div>
                  </div>
                </Card>
              );
            })}
          </div>
        </div>
      </section>

      {/* PRICING & COURTSIDE ADDONS */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="grid gap-8 lg:grid-cols-12 items-start">
          {/* Pricing Card */}
          <div className="lg:col-span-5 space-y-5">
            <Badge variant="lime">Transparent Pricing</Badge>
            <h2 className="text-3xl font-extrabold tracking-tight">
              Simple Hourly Rates. No Hidden Fees.
            </h2>
            <p className="text-sm text-[var(--text-muted)]">
              Book 1-hour quick sessions or 2-hour full matches. Peak pricing applies
              during floodlit evenings ({setting?.peakStartHour ?? 17}:00 –{" "}
              {setting?.peakEndHour ?? 22}:00) and weekend prime hours.
            </p>

            <div className="space-y-3">
              <Card className="p-4 flex items-center justify-between border-emerald-500/30">
                <div className="flex items-center gap-3">
                  <div className="h-10 w-10 rounded-xl bg-emerald-500/15 text-emerald-500 flex items-center justify-center">
                    <Zap className="h-5 w-5" />
                  </div>
                  <div>
                    <p className="font-bold text-sm">Daylight / Off-Peak Slots</p>
                    <p className="text-xs text-[var(--text-muted)]">
                      06:00 AM – 05:00 PM (Weekdays)
                    </p>
                  </div>
                </div>
                <span className="font-extrabold text-emerald-500">From ₹600/hr</span>
              </Card>

              <Card className="p-4 flex items-center justify-between border-amber-500/30">
                <div className="flex items-center gap-3">
                  <div className="h-10 w-10 rounded-xl bg-amber-500/15 text-amber-500 flex items-center justify-center">
                    <Flame className="h-5 w-5" />
                  </div>
                  <div>
                    <p className="font-bold text-sm">Floodlight & Weekend Peak</p>
                    <p className="text-xs text-[var(--text-muted)]">
                      05:00 PM – 10:00 PM & Weekends
                    </p>
                  </div>
                </div>
                <span className="font-extrabold text-amber-500">From ₹850/hr</span>
              </Card>
            </div>

            <Link href="/book" className="inline-block pt-2">
              <Button size="lg">
                Check Live Slot Prices <ArrowRight className="h-4 w-4" />
              </Button>
            </Link>
          </div>

          {/* Courtside Add-ons Showcase */}
          <div className="lg:col-span-7">
            <Card className="p-6 pitch-grid-bg">
              <div className="flex items-center justify-between gap-4 mb-5">
                <div>
                  <Badge variant="lime" className="mb-2">
                    Delivered to Your Dugout
                  </Badge>
                  <h3 className="text-xl font-extrabold">
                    Courtside Fuel, Drinks & Snacks
                  </h3>
                </div>
                <Coffee className="h-7 w-7 text-[#A3E635]" />
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                {addons.map((addon) => (
                  <div
                    key={addon.id}
                    className="flex items-center gap-3 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)]/90 p-3"
                  >
                    <img
                      src={addon.image}
                      alt={addon.name}
                      className="h-14 w-14 rounded-xl object-cover shrink-0"
                    />
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-bold truncate">{addon.name}</p>
                      <p className="text-[11px] text-[var(--text-muted)]">
                        {addon.category}
                      </p>
                    </div>
                    <span className="text-sm font-extrabold text-[#65A30D] dark:text-[#A3E635]">
                      {formatCurrency(addon.price)}
                    </span>
                  </div>
                ))}
              </div>
            </Card>
          </div>
        </div>
      </section>

      {/* FACILITIES */}
      <section className="border-y border-[var(--border-subtle)] bg-[var(--bg-card)] py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto mb-12">
            <Badge variant="emerald" className="mb-3">
              Arena Amenities
            </Badge>
            <h2 className="text-3xl font-extrabold tracking-tight sm:text-4xl">
              Everything You Need for Matchday
            </h2>
          </div>

          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {facilities.map((f) => {
              const Icon = f.icon;
              return (
                <Card key={f.title} className="p-6 space-y-3 hover:border-[#A3E635]/50">
                  <div className="h-11 w-11 rounded-xl bg-[#A3E635]/15 text-[#65A30D] dark:text-[#A3E635] flex items-center justify-center">
                    <Icon className="h-5 w-5" />
                  </div>
                  <h3 className="font-bold text-base">{f.title}</h3>
                  <p className="text-xs leading-relaxed text-[var(--text-muted)]">
                    {f.desc}
                  </p>
                </Card>
              );
            })}
          </div>
        </div>
      </section>

      {/* GALLERY */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
          <div>
            <Badge variant="lime" className="mb-2">
              Arena Gallery
            </Badge>
            <h2 className="text-3xl font-extrabold tracking-tight">
              Inside TurfZone Arena
            </h2>
          </div>
          <p className="text-xs text-[var(--text-muted)]">
            Click any thumbnail to preview in full detail
          </p>
        </div>

        <div className="grid gap-4 lg:grid-cols-12">
          <div className="lg:col-span-8 relative overflow-hidden rounded-3xl border border-[var(--border-subtle)] h-72 sm:h-96">
            <img
              src={galleryImages[selectedGallery].src}
              alt={galleryImages[selectedGallery].label}
              className="h-full w-full object-cover transition-all duration-500"
            />
            <div className="absolute bottom-4 left-4 rounded-xl bg-black/70 px-4 py-2 text-sm font-bold text-white backdrop-blur">
              {galleryImages[selectedGallery].label}
            </div>
          </div>

          <div className="lg:col-span-4 grid grid-cols-3 lg:grid-cols-2 gap-3">
            {galleryImages.map((img, idx) => (
              <button
                key={img.src}
                type="button"
                onClick={() => setSelectedGallery(idx)}
                className={`relative overflow-hidden rounded-2xl border-2 h-24 sm:h-28 cursor-pointer transition-all ${
                  selectedGallery === idx
                    ? "border-[#A3E635] scale-[0.98]"
                    : "border-transparent opacity-75 hover:opacity-100"
                }`}
              >
                <img
                  src={img.src}
                  alt={img.label}
                  className="h-full w-full object-cover"
                />
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* UPCOMING TOURNAMENTS */}
      <section className="border-y border-[var(--border-subtle)] bg-[var(--bg-elevated)]/30 py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
            <div>
              <Badge variant="amber" className="mb-3">
                Compete & Win
              </Badge>
              <h2 className="text-3xl font-extrabold tracking-tight sm:text-4xl">
                Upcoming Tournaments
              </h2>
            </div>
            <Link href="/tournaments">
              <Button variant="outline" size="sm">
                All Tournaments <ArrowRight className="h-4 w-4" />
              </Button>
            </Link>
          </div>

          <div className="grid gap-6 md:grid-cols-3">
            {tournaments.map((t) => (
              <Card key={t.id} className="overflow-hidden flex flex-col">
                <div className="relative h-44 overflow-hidden">
                  <img
                    src={t.image}
                    alt={t.name}
                    className="h-full w-full object-cover"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent" />
                  <span className="absolute top-3 left-3 rounded-full bg-[#A3E635] px-2.5 py-0.5 text-xs font-bold text-[#071109]">
                    {t.sport}
                  </span>
                  <span className="absolute bottom-3 left-4 text-sm font-bold text-[#A3E635]">
                    Prize: {t.prizePool}
                  </span>
                </div>
                <div className="p-5 flex-1 flex flex-col justify-between gap-4">
                  <div className="space-y-2">
                    <h3 className="font-extrabold text-lg">{t.name}</h3>
                    <div className="flex items-center gap-2 text-xs text-[var(--text-muted)]">
                      <Calendar className="h-3.5 w-3.5 text-[#A3E635]" />
                      {formatReadableDate(t.date)} • {t.time}
                    </div>
                    <div className="flex items-center justify-between pt-2 text-xs">
                      <span className="font-semibold">
                        Entry: {formatCurrency(t.entryFee)}
                      </span>
                      <Badge variant={t.slotsLeft > 0 ? "emerald" : "red"}>
                        {t.slotsLeft} / {t.maxTeams} slots left
                      </Badge>
                    </div>
                  </div>

                  <Link href={`/tournaments?register=${t.id}`}>
                    <Button className="w-full" size="sm">
                      Register Squad
                    </Button>
                  </Link>
                </div>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* REVIEWS */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="text-center max-w-xl mx-auto mb-10">
          <Badge variant="lime" className="mb-3">
            Player Reviews
          </Badge>
          <h2 className="text-3xl font-extrabold tracking-tight">
            Trusted by Bengaluru&apos;s Ballers
          </h2>
        </div>

        <div className="grid gap-6 md:grid-cols-3">
          {reviews.map((r) => (
            <Card key={r.name} className="p-6 flex flex-col justify-between gap-4">
              <div className="space-y-3">
                <div className="flex gap-1 text-[#A3E635]">
                  {Array.from({ length: r.rating }).map((_, i) => (
                    <Star key={i} className="h-4 w-4 fill-current" />
                  ))}
                </div>
                <p className="text-sm leading-relaxed text-[var(--text-muted)]">
                  &ldquo;{r.quote}&rdquo;
                </p>
              </div>
              <div className="flex items-center gap-3 pt-3 border-t border-[var(--border-subtle)]">
                <div className="h-9 w-9 rounded-full bg-[#A3E635]/20 text-[#65A30D] dark:text-[#A3E635] flex items-center justify-center font-bold text-sm">
                  {r.name[0]}
                </div>
                <div>
                  <p className="text-sm font-bold">{r.name}</p>
                  <p className="text-[11px] text-[var(--text-muted)]">{r.role}</p>
                </div>
              </div>
            </Card>
          ))}
        </div>
      </section>

      {/* FAQ */}
      <section className="mx-auto max-w-4xl px-4 pb-8 sm:px-6 lg:px-8">
        <div className="text-center mb-8">
          <Badge variant="emerald" className="mb-3">
            Got Questions?
          </Badge>
          <h2 className="text-3xl font-extrabold tracking-tight">
            Frequently Asked Questions
          </h2>
        </div>

        <Accordion.Root type="single" collapsible className="space-y-3">
          {faqs.map((item, idx) => (
            <Accordion.Item
              key={idx}
              value={`faq-${idx}`}
              className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] overflow-hidden"
            >
              <Accordion.Trigger className="group flex w-full items-center justify-between px-5 py-4 text-left text-sm font-bold hover:bg-[var(--bg-elevated)]/60 cursor-pointer">
                <span>{item.q}</span>
                <ChevronDown className="h-4 w-4 text-[var(--text-muted)] transition-transform duration-200 group-data-[state=open]:rotate-180" />
              </Accordion.Trigger>
              <Accordion.Content className="px-5 pb-4 text-sm text-[var(--text-muted)] leading-relaxed">
                {item.a}
              </Accordion.Content>
            </Accordion.Item>
          ))}
        </Accordion.Root>

        {/* Bottom CTA */}
        <Card className="mt-12 p-8 text-center pitch-grid-bg border-[#A3E635]/30">
          <Sparkles className="h-8 w-8 text-[#A3E635] mx-auto mb-3" />
          <h3 className="text-2xl font-extrabold">
            Lock In Tonight&apos;s Kickoff Before It&apos;s Gone
          </h3>
          <p className="mt-2 text-sm text-[var(--text-muted)] max-w-md mx-auto">
            Live availability updates in real time. Pay online via Razorpay Test Mode
            or settle at the arena desk.
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <Link href="/book">
              <Button size="lg" className="lime-glow">
                Book a Turf Now <ArrowRight className="h-4 w-4" />
              </Button>
            </Link>
            <Link href="/my-bookings">
              <Button size="lg" variant="outline">
                Check My Bookings
              </Button>
            </Link>
          </div>
        </Card>
      </section>
    </div>
  );
}
