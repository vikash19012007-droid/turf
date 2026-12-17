"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { ArrowRight, Check, MapPin, Search, Sparkles } from "lucide-react";
import {
  Badge,
  Button,
  Card,
  Input,
  Skeleton,
} from "@/components/ui/primitives";
import { formatCurrency, safeJsonParse } from "@/lib/utils";

interface Turf {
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

const sportFilters = ["All", "Football", "Box Cricket", "Badminton"];

export default function TurfsPage() {
  const [turfs, setTurfs] = useState<Turf[]>([]);
  const [loading, setLoading] = useState(true);
  const [sport, setSport] = useState("All");
  const [search, setSearch] = useState("");

  useEffect(() => {
    fetch("/api/turfs")
      .then((r) => r.json())
      .then((d) => setTurfs(d.turfs || []))
      .finally(() => setLoading(false));
  }, []);

  const filtered = turfs.filter((t) => {
    const matchSport =
      sport === "All" || t.sportType.toLowerCase() === sport.toLowerCase();
    const matchSearch =
      !search.trim() ||
      t.name.toLowerCase().includes(search.toLowerCase()) ||
      t.sportType.toLowerCase().includes(search.toLowerCase()) ||
      t.size.toLowerCase().includes(search.toLowerCase());
    return matchSport && matchSearch;
  });

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8 pb-24 space-y-8">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-5">
        <div>
          <Badge variant="lime" className="mb-3">
            TurfZone Arenas
          </Badge>
          <h1 className="text-3xl font-extrabold tracking-tight sm:text-4xl">
            Choose Your Pitch & Book Instantly
          </h1>
          <p className="mt-2 text-sm text-[var(--text-muted)] max-w-xl">
            Explore FIFA-grade football turfs, covered box cricket arenas, and
            cushioned badminton courts with floodlights & amenities.
          </p>
        </div>

        <div className="relative w-full md:w-72">
          <Search className="absolute left-3.5 top-3.5 h-4 w-4 text-[var(--text-muted)]" />
          <Input
            placeholder="Search turf or sport..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-10"
          />
        </div>
      </div>

      {/* Sport Filter Pills */}
      <div className="flex flex-wrap gap-2">
        {sportFilters.map((f) => (
          <button
            key={f}
            type="button"
            onClick={() => setSport(f)}
            className={`rounded-full px-4 py-2 text-xs font-bold transition-all cursor-pointer ${
              sport === f
                ? "bg-[#A3E635] text-[#071109] shadow-md shadow-[#A3E635]/20"
                : "border border-[var(--border-subtle)] bg-[var(--bg-card)] text-[var(--text-muted)] hover:text-[var(--text-primary)]"
            }`}
          >
            {f}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="grid gap-6 md:grid-cols-2">
          {[1, 2, 3, 4].map((i) => (
            <Skeleton key={i} className="h-80 w-full" />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <Card className="p-12 text-center space-y-3">
          <MapPin className="h-8 w-8 text-[var(--text-muted)] mx-auto" />
          <h2 className="text-lg font-bold">No matching turfs found</h2>
          <p className="text-sm text-[var(--text-muted)]">
            Try clearing your search or switching sport filters.
          </p>
          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              setSport("All");
              setSearch("");
            }}
          >
            Reset Filters
          </Button>
        </Card>
      ) : (
        <div className="grid gap-6 md:grid-cols-2">
          {filtered.map((turf, idx) => {
            const photos = safeJsonParse<string[]>(turf.photos, [
              "/images/turf-football.jpg",
            ]);
            const amenities = safeJsonParse<string[]>(turf.amenities, []);
            return (
              <motion.div
                key={turf.id}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: idx * 0.05 }}
              >
                <Card className="overflow-hidden flex flex-col h-full hover:border-[#A3E635]/60 transition-all">
                  <div className="relative h-60 overflow-hidden">
                    <img
                      src={photos[0]}
                      alt={turf.name}
                      className="h-full w-full object-cover transition-transform duration-500 hover:scale-105"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/15 to-transparent" />
                    <div className="absolute top-4 left-4 flex gap-2">
                      <span className="rounded-full bg-[#A3E635] px-3 py-1 text-xs font-extrabold text-[#071109]">
                        {turf.sportType}
                      </span>
                    </div>
                    <div className="absolute bottom-4 left-4 right-4 flex items-end justify-between text-white">
                      <div>
                        <h2 className="text-xl font-extrabold">{turf.name}</h2>
                        <p className="text-xs text-zinc-300">{turf.size}</p>
                      </div>
                      <div className="text-right">
                        <p className="text-xl font-extrabold text-[#A3E635]">
                          {formatCurrency(turf.pricePerHour)}/hr
                        </p>
                        <p className="text-[11px] text-zinc-300">
                          Peak: {formatCurrency(turf.peakPricePerHour)}/hr
                        </p>
                      </div>
                    </div>
                  </div>

                  <div className="p-5 flex-1 flex flex-col justify-between gap-4">
                    <div className="space-y-3">
                      <p className="text-sm text-[var(--text-muted)] leading-relaxed">
                        {turf.description}
                      </p>
                      <div className="flex flex-wrap gap-2">
                        {amenities.map((a) => (
                          <span
                            key={a}
                            className="inline-flex items-center gap-1 rounded-lg bg-[var(--bg-elevated)] px-2.5 py-1 text-xs font-medium"
                          >
                            <Check className="h-3 w-3 text-[#65A30D] dark:text-[#A3E635]" />
                            {a}
                          </span>
                        ))}
                      </div>
                    </div>

                    <div className="flex items-center gap-3 pt-4 border-t border-[var(--border-subtle)]">
                      <Link href={`/book?turfId=${turf.id}`} className="flex-1">
                        <Button className="w-full">
                          <Sparkles className="h-4 w-4" />
                          Book This Turf
                        </Button>
                      </Link>
                      <Link href={`/turfs/${turf.slug}`}>
                        <Button variant="outline">
                          View Details <ArrowRight className="h-4 w-4" />
                        </Button>
                      </Link>
                    </div>
                  </div>
                </Card>
              </motion.div>
            );
          })}
        </div>
      )}
    </div>
  );
}
