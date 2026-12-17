"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Home, MapPin, CalendarPlus, Trophy, ClipboardList } from "lucide-react";
import { cn } from "@/lib/utils";

const items = [
  { href: "/", label: "Home", icon: Home },
  { href: "/turfs", label: "Turfs", icon: MapPin },
  { href: "/book", label: "Book", icon: CalendarPlus, highlight: true },
  { href: "/tournaments", label: "Events", icon: Trophy },
  { href: "/my-bookings", label: "Bookings", icon: ClipboardList },
];

export function MobileBottomNav() {
  const pathname = usePathname();
  if (pathname?.startsWith("/admin")) return null;

  return (
    <nav
      aria-label="Mobile navigation"
      className="fixed bottom-0 left-0 right-0 z-50 md:hidden border-t border-[var(--border-subtle)] bg-[var(--bg-card)]/95 backdrop-blur-xl px-2 pb-safe no-print"
    >
      <div className="mx-auto flex max-w-md items-center justify-around py-1.5">
        {items.map((item) => {
          const Icon = item.icon;
          const active =
            item.href === "/"
              ? pathname === "/"
              : pathname?.startsWith(item.href);

          if (item.highlight) {
            return (
              <Link
                key={item.href}
                href={item.href}
                className="flex flex-col items-center gap-0.5 -mt-5"
              >
                <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#A3E635] text-[#071109] shadow-lg shadow-[#A3E635]/30 ring-4 ring-[var(--bg-base)]">
                  <Icon className="h-5 w-5" />
                </span>
                <span className="text-[10px] font-bold text-[#65A30D] dark:text-[#A3E635]">
                  {item.label}
                </span>
              </Link>
            );
          }

          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "flex flex-col items-center gap-0.5 rounded-xl px-3 py-1.5 transition-colors",
                active
                  ? "text-[#65A30D] dark:text-[#A3E635]"
                  : "text-[var(--text-muted)]"
              )}
            >
              <Icon className="h-5 w-5" />
              <span className="text-[10px] font-semibold">{item.label}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
