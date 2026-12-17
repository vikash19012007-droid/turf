"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { MapPin, Phone, Mail, Clock, Zap, ExternalLink } from "lucide-react";

export function Footer() {
  const pathname = usePathname();
  if (pathname?.startsWith("/admin")) return null;

  return (
    <footer className="border-t border-[var(--border-subtle)] bg-[var(--bg-card)] pb-24 md:pb-12 pt-14 no-print">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid gap-10 md:grid-cols-2 lg:grid-cols-4">
          {/* Brand */}
          <div className="space-y-4">
            <Link href="/" className="flex items-center gap-2.5">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#A3E635] text-[#071109]">
                <Zap className="h-5 w-5 fill-current" />
              </div>
              <span className="text-xl font-extrabold tracking-tight">
                Turf<span className="text-[#65A30D] dark:text-[#A3E635]">Zone</span>
              </span>
            </Link>
            <p className="text-sm leading-relaxed text-[var(--text-muted)]">
              FIFA-grade artificial turfs, covered box cricket, BWF badminton courts,
              floodlit tournaments, and courtside refreshments — bookable in under 60
              seconds.
            </p>
            <div className="flex items-center gap-2 text-xs font-semibold text-[#65A30D] dark:text-[#A3E635]">
              <Clock className="h-4 w-4" />
              Open Daily: 06:00 AM – 11:00 PM
            </div>
          </div>

          {/* Quick Links */}
          <div className="space-y-3">
            <h3 className="text-sm font-bold uppercase tracking-wider">Explore</h3>
            <ul className="space-y-2 text-sm text-[var(--text-muted)]">
              <li>
                <Link href="/turfs" className="hover:text-[#A3E635] transition-colors">
                  All Turfs & Courts
                </Link>
              </li>
              <li>
                <Link href="/book" className="hover:text-[#A3E635] transition-colors">
                  Book a Time Slot
                </Link>
              </li>
              <li>
                <Link href="/tournaments" className="hover:text-[#A3E635] transition-colors">
                  Upcoming Tournaments
                </Link>
              </li>
              <li>
                <Link href="/my-bookings" className="hover:text-[#A3E635] transition-colors">
                  Manage My Bookings
                </Link>
              </li>
              <li>
                <Link href="/admin/login" className="hover:text-[#A3E635] transition-colors">
                  Admin Portal
                </Link>
              </li>
            </ul>
          </div>

          {/* Contact */}
          <div className="space-y-3">
            <h3 className="text-sm font-bold uppercase tracking-wider">Contact Arena</h3>
            <ul className="space-y-3 text-sm text-[var(--text-muted)]">
              <li className="flex items-start gap-2.5">
                <MapPin className="h-4 w-4 mt-0.5 shrink-0 text-[#65A30D] dark:text-[#A3E635]" />
                <span>42 Stadium Boulevard, Indiranagar Sports District, Bengaluru 560038</span>
              </li>
              <li className="flex items-center gap-2.5">
                <Phone className="h-4 w-4 shrink-0 text-[#65A30D] dark:text-[#A3E635]" />
                <span>+91 98765 43210</span>
              </li>
              <li className="flex items-center gap-2.5">
                <Mail className="h-4 w-4 shrink-0 text-[#65A30D] dark:text-[#A3E635]" />
                <span>hello@turfzone.com</span>
              </li>
            </ul>
          </div>

          {/* Venue Map Card */}
          <div className="space-y-3">
            <h3 className="text-sm font-bold uppercase tracking-wider">Location Map</h3>
            <div className="relative overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-4">
              <div className="h-32 w-full rounded-xl pitch-grid-bg relative flex items-center justify-center border border-[var(--border-subtle)]">
                <div className="flex flex-col items-center gap-1.5">
                  <span className="flex h-9 w-9 items-center justify-center rounded-full bg-[#A3E635] text-[#071109] shadow-lg lime-glow">
                    <MapPin className="h-5 w-5" />
                  </span>
                  <span className="rounded-full bg-[var(--bg-card)]/90 px-2.5 py-0.5 text-[11px] font-bold shadow">
                    TurfZone Arena • Indiranagar
                  </span>
                </div>
              </div>
              <a
                href="https://maps.google.com/?q=Indiranagar+Bengaluru"
                target="_blank"
                rel="noreferrer"
                className="mt-3 inline-flex items-center gap-1.5 text-xs font-semibold text-[#65A30D] dark:text-[#A3E635] hover:underline"
              >
                Open in Google Maps <ExternalLink className="h-3.5 w-3.5" />
              </a>
            </div>
          </div>
        </div>

        <div className="mt-10 border-t border-[var(--border-subtle)] pt-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[var(--text-muted)]">
          <p>© {new Date().getFullYear()} TurfZone Sports Arena. All rights reserved.</p>
          <p>Instant Booking • Zero Double-Booking Lock • Test Razorpay & Pay at Venue</p>
        </div>
      </div>
    </footer>
  );
}
