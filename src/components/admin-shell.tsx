"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useTheme } from "next-themes";
import {
  Bell,
  CalendarClock,
  ClipboardList,
  Coffee,
  ExternalLink,
  LayoutDashboard,
  LogOut,
  MapPin,
  Menu,
  Moon,
  Settings,
  Sun,
  Trophy,
  Users,
  X,
  Zap,
} from "lucide-react";
import { useAuth } from "@/components/providers";
import { Button } from "@/components/ui/primitives";
import { cn } from "@/lib/utils";

const adminNav = [
  { href: "/admin", label: "Dashboard", icon: LayoutDashboard },
  { href: "/admin/bookings", label: "Bookings", icon: ClipboardList },
  { href: "/admin/turfs", label: "Turfs", icon: MapPin },
  { href: "/admin/slots", label: "Timing & Slots", icon: CalendarClock },
  { href: "/admin/addons", label: "Add-ons", icon: Coffee },
  { href: "/admin/tournaments", label: "Tournaments", icon: Trophy },
  { href: "/admin/customers", label: "Customers", icon: Users },
  { href: "/admin/settings", label: "Settings", icon: Settings },
];

export function AdminShell({
  children,
  adminName,
}: {
  children: React.ReactNode;
  adminName: string;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const { theme, setTheme } = useTheme();
  const { logout } = useAuth();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
    const poll = () => {
      fetch("/api/admin/dashboard", { cache: "no-store" })
        .then((r) => (r.ok ? r.json() : null))
        .then((d) => {
          if (d?.metrics) setUnreadCount(d.metrics.unreadNotifications || 0);
        })
        .catch(() => {});
    };
    poll();
    const timer = setInterval(poll, 15000);
    return () => clearInterval(timer);
  }, []);

  const clearNotifications = async () => {
    await fetch("/api/admin/notifications", { method: "PATCH" });
    setUnreadCount(0);
  };

  const handleSignOut = async () => {
    await logout();
    router.push("/admin/login");
    router.refresh();
  };

  return (
    <div className="min-h-screen flex bg-[var(--bg-base)]">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex w-64 shrink-0 flex-col border-r border-[var(--border-subtle)] bg-[var(--bg-card)] p-4 justify-between">
        <div className="space-y-6">
          <Link href="/admin" className="flex items-center gap-2.5 px-2 pt-1">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#A3E635] text-[#071109]">
              <Zap className="h-5 w-5 fill-current" />
            </div>
            <div>
              <p className="font-extrabold text-base leading-none">
                Turf<span className="text-[#65A30D] dark:text-[#A3E635]">Zone</span>
              </p>
              <p className="text-[10px] font-bold uppercase tracking-widest text-[var(--text-muted)]">
                Admin Console
              </p>
            </div>
          </Link>

          <nav className="space-y-1">
            {adminNav.map((item) => {
              const Icon = item.icon;
              const active =
                item.href === "/admin"
                  ? pathname === "/admin"
                  : pathname?.startsWith(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={cn(
                    "flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-semibold transition-all",
                    active
                      ? "bg-[#A3E635] text-[#071109] shadow-md shadow-[#A3E635]/15"
                      : "text-[var(--text-muted)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]"
                  )}
                >
                  <Icon className="h-4 w-4" />
                  {item.label}
                </Link>
              );
            })}
          </nav>
        </div>

        <div className="space-y-2 border-t border-[var(--border-subtle)] pt-4">
          <Link
            href="/"
            className="flex items-center justify-between rounded-xl px-3.5 py-2 text-xs font-semibold text-[var(--text-muted)] hover:bg-[var(--bg-elevated)]"
          >
            Customer Site <ExternalLink className="h-3.5 w-3.5" />
          </Link>
          <button
            type="button"
            onClick={handleSignOut}
            className="flex w-full items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-semibold text-red-500 hover:bg-red-500/10 cursor-pointer"
          >
            <LogOut className="h-3.5 w-3.5" /> Sign Out ({adminName})
          </button>
        </div>
      </aside>

      {/* Mobile Drawer */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-black/70"
            onClick={() => setSidebarOpen(false)}
          />
          <aside className="relative z-10 w-64 bg-[var(--bg-card)] p-4 flex flex-col justify-between h-full">
            <div className="space-y-5">
              <div className="flex items-center justify-between">
                <span className="font-extrabold text-lg">TurfZone Admin</span>
                <button
                  type="button"
                  onClick={() => setSidebarOpen(false)}
                  className="p-1"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
              <nav className="space-y-1">
                {adminNav.map((item) => {
                  const Icon = item.icon;
                  const active =
                    item.href === "/admin"
                      ? pathname === "/admin"
                      : pathname?.startsWith(item.href);
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      onClick={() => setSidebarOpen(false)}
                      className={cn(
                        "flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-semibold",
                        active
                          ? "bg-[#A3E635] text-[#071109]"
                          : "text-[var(--text-muted)]"
                      )}
                    >
                      <Icon className="h-4 w-4" />
                      {item.label}
                    </Link>
                  );
                })}
              </nav>
            </div>
            <Button variant="destructive" size="sm" onClick={handleSignOut}>
              Sign Out
            </Button>
          </aside>
        </div>
      )}

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="sticky top-0 z-40 flex h-16 items-center justify-between border-b border-[var(--border-subtle)] bg-[var(--bg-base)]/85 px-4 sm:px-6 backdrop-blur-xl">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden rounded-xl border border-[var(--border-subtle)] p-2"
              aria-label="Open admin menu"
            >
              <Menu className="h-5 w-5" />
            </button>
            <span className="text-sm font-bold text-[var(--text-muted)] hidden sm:inline">
              Operations & Revenue Control
            </span>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={clearNotifications}
              title="Mark notifications read"
              className="relative flex h-10 w-10 items-center justify-center rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] hover:bg-[var(--bg-elevated)] cursor-pointer"
            >
              <Bell className="h-4 w-4" />
              {unreadCount > 0 && (
                <span className="absolute -top-1 -right-1 flex h-5 min-w-[20px] items-center justify-center rounded-full bg-[#A3E635] px-1 text-[10px] font-black text-[#071109]">
                  {unreadCount}
                </span>
              )}
            </button>

            {mounted && (
              <button
                type="button"
                onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
                aria-label="Toggle theme"
                className="flex h-10 w-10 items-center justify-center rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] cursor-pointer"
              >
                {theme === "dark" ? (
                  <Sun className="h-4 w-4 text-[#A3E635]" />
                ) : (
                  <Moon className="h-4 w-4 text-emerald-700" />
                )}
              </button>
            )}
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">
          {children}
        </main>
      </div>
    </div>
  );
}
