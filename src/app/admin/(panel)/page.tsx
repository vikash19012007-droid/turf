"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  AreaChart,
  Area,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
} from "recharts";
import {
  Activity,
  Bell,
  Calendar,
  Coffee,
  IndianRupee,
  RefreshCw,
  Trophy,
  ArrowRight,
} from "lucide-react";
import { Badge, Button, Card, Skeleton } from "@/components/ui/primitives";
import {
  formatCurrency,
  formatReadableDate,
  formatSlotRange,
} from "@/lib/utils";

interface DashboardData {
  metrics: {
    todayBookingsCount: number;
    revenueToday: number;
    revenueWeek: number;
    revenueMonth: number;
    occupancyPercent: number;
    activeTurfsCount: number;
    unreadNotifications: number;
  };
  topAddons: { name: string; quantity: number; revenue: number }[];
  chartData: { date: string; bookings: number; revenue: number }[];
  upcomingTournaments: {
    id: string;
    name: string;
    sport: string;
    date: string;
    maxTeams: number;
    registeredCount: number;
  }[];
  recentBookings: {
    id: string;
    bookingCode: string;
    customerName: string;
    date: string;
    startHour: number;
    durationHours: number;
    totalAmount: number;
    status: string;
    paymentStatus: string;
    turf: { name: string };
  }[];
  notifications: {
    id: string;
    title: string;
    message: string;
    isRead: boolean;
    createdAt: string;
  }[];
}

export default function AdminDashboardPage() {
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async (manual = false) => {
    if (manual) setRefreshing(true);
    try {
      const res = await fetch("/api/admin/dashboard", { cache: "no-store" });
      if (res.ok) {
        setData(await res.json());
      }
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    load();
    const timer = setInterval(() => load(), 15000);
    return () => clearInterval(timer);
  }, [load]);

  if (loading || !data) {
    return (
      <div className="space-y-6">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[1, 2, 3, 4].map((i) => (
            <Skeleton key={i} className="h-28" />
          ))}
        </div>
        <Skeleton className="h-80" />
      </div>
    );
  }

  const { metrics } = data;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <Badge variant="lime" className="mb-1.5">
            Live Operations • Auto-refreshing
          </Badge>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
            Arena Dashboard
          </h1>
        </div>
        <div className="flex gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => load(true)}
            disabled={refreshing}
          >
            <RefreshCw
              className={`h-4 w-4 ${refreshing ? "animate-spin" : ""}`}
            />
            Refresh
          </Button>
          <Link href="/admin/bookings">
            <Button size="sm">Manage Bookings</Button>
          </Link>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card className="p-5 space-y-2">
          <div className="flex items-center justify-between text-xs font-semibold text-[var(--text-muted)]">
            <span>Today&apos;s Bookings</span>
            <Calendar className="h-4 w-4 text-[#A3E635]" />
          </div>
          <p className="text-3xl font-extrabold">{metrics.todayBookingsCount}</p>
          <p className="text-xs text-emerald-500 font-semibold">
            {metrics.activeTurfsCount} active arenas
          </p>
        </Card>

        <Card className="p-5 space-y-2">
          <div className="flex items-center justify-between text-xs font-semibold text-[var(--text-muted)]">
            <span>Revenue (Today / Week)</span>
            <IndianRupee className="h-4 w-4 text-[#A3E635]" />
          </div>
          <p className="text-3xl font-extrabold text-[#65A30D] dark:text-[#A3E635]">
            {formatCurrency(metrics.revenueToday)}
          </p>
          <p className="text-xs text-[var(--text-muted)]">
            7-day: {formatCurrency(metrics.revenueWeek)}
          </p>
        </Card>

        <Card className="p-5 space-y-2">
          <div className="flex items-center justify-between text-xs font-semibold text-[var(--text-muted)]">
            <span>Monthly Revenue</span>
            <IndianRupee className="h-4 w-4 text-emerald-500" />
          </div>
          <p className="text-3xl font-extrabold">
            {formatCurrency(metrics.revenueMonth)}
          </p>
          <p className="text-xs text-[var(--text-muted)]">Current month gross</p>
        </Card>

        <Card className="p-5 space-y-2">
          <div className="flex items-center justify-between text-xs font-semibold text-[var(--text-muted)]">
            <span>Today Occupancy</span>
            <Activity className="h-4 w-4 text-amber-500" />
          </div>
          <p className="text-3xl font-extrabold">{metrics.occupancyPercent}%</p>
          <div className="h-1.5 w-full rounded-full bg-[var(--bg-elevated)] overflow-hidden">
            <div
              className="h-full bg-[#A3E635]"
              style={{ width: `${metrics.occupancyPercent}%` }}
            />
          </div>
        </Card>
      </div>

      {/* Charts */}
      <div className="grid gap-6 lg:grid-cols-12">
        <Card className="lg:col-span-8 p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-extrabold text-base">7-Day Revenue Trend</h2>
            <Badge variant="emerald">INR</Badge>
          </div>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={data.chartData}>
                <defs>
                  <linearGradient id="revGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#A3E635" stopOpacity={0.45} />
                    <stop offset="95%" stopColor="#A3E635" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" opacity={0.15} />
                <XAxis dataKey="date" tick={{ fontSize: 12 }} />
                <YAxis tick={{ fontSize: 12 }} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: "#0E1811",
                    borderColor: "rgba(163,230,53,0.3)",
                    borderRadius: "12px",
                    color: "#fff",
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="revenue"
                  stroke="#A3E635"
                  strokeWidth={2.5}
                  fill="url(#revGrad)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card className="lg:col-span-4 p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-extrabold text-base">Bookings per Day</h2>
            <Badge variant="lime">Slots</Badge>
          </div>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data.chartData}>
                <CartesianGrid strokeDasharray="3 3" opacity={0.15} />
                <XAxis dataKey="date" tick={{ fontSize: 11 }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: "#0E1811",
                    borderColor: "rgba(163,230,53,0.3)",
                    borderRadius: "12px",
                    color: "#fff",
                  }}
                />
                <Bar dataKey="bookings" fill="#22C55E" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>
      </div>

      {/* Bottom Grid: Top Add-ons, Upcoming Tournaments, Notifications */}
      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-extrabold text-base flex items-center gap-2">
              <Coffee className="h-4 w-4 text-[#A3E635]" /> Top Add-ons
            </h2>
            <Link
              href="/admin/addons"
              className="text-xs font-bold text-[#65A30D] dark:text-[#A3E635]"
            >
              Manage
            </Link>
          </div>
          {data.topAddons.length === 0 ? (
            <p className="text-xs text-[var(--text-muted)]">No add-on sales yet.</p>
          ) : (
            <div className="space-y-2.5">
              {data.topAddons.map((a) => (
                <div
                  key={a.name}
                  className="flex items-center justify-between rounded-xl bg-[var(--bg-elevated)]/60 px-3 py-2.5 text-xs"
                >
                  <div>
                    <p className="font-bold">{a.name}</p>
                    <p className="text-[var(--text-muted)]">{a.quantity} sold</p>
                  </div>
                  <span className="font-extrabold text-[#65A30D] dark:text-[#A3E635]">
                    {formatCurrency(a.revenue)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </Card>

        <Card className="p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-extrabold text-base flex items-center gap-2">
              <Trophy className="h-4 w-4 text-amber-500" /> Upcoming Tournaments
            </h2>
            <Link
              href="/admin/tournaments"
              className="text-xs font-bold text-[#65A30D] dark:text-[#A3E635]"
            >
              Manage
            </Link>
          </div>
          <div className="space-y-2.5">
            {data.upcomingTournaments.map((t) => (
              <div
                key={t.id}
                className="rounded-xl bg-[var(--bg-elevated)]/60 p-3 text-xs space-y-1"
              >
                <div className="flex justify-between font-bold">
                  <span className="truncate">{t.name}</span>
                  <Badge variant="lime">
                    {t.registeredCount}/{t.maxTeams}
                  </Badge>
                </div>
                <p className="text-[var(--text-muted)]">
                  {t.sport} • {formatReadableDate(t.date)}
                </p>
              </div>
            ))}
          </div>
        </Card>

        <Card className="p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-extrabold text-base flex items-center gap-2">
              <Bell className="h-4 w-4 text-[#A3E635]" /> Activity & Dispatch Log
            </h2>
            <Badge variant="lime">{metrics.unreadNotifications} new</Badge>
          </div>
          <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
            {data.notifications.slice(0, 6).map((n) => (
              <div
                key={n.id}
                className="rounded-xl border border-[var(--border-subtle)] p-2.5 text-xs space-y-0.5"
              >
                <p className="font-bold">{n.title}</p>
                <p className="text-[11px] text-[var(--text-muted)] line-clamp-2">
                  {n.message}
                </p>
              </div>
            ))}
          </div>
        </Card>
      </div>

      {/* Recent Bookings */}
      <Card className="p-5 space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="font-extrabold text-base">Recent Bookings</h2>
          <Link
            href="/admin/bookings"
            className="inline-flex items-center gap-1 text-xs font-bold text-[#65A30D] dark:text-[#A3E635]"
          >
            View all <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-[var(--border-subtle)] text-[var(--text-muted)]">
                <th className="py-2.5 pr-4">Code</th>
                <th className="py-2.5 pr-4">Customer</th>
                <th className="py-2.5 pr-4">Turf</th>
                <th className="py-2.5 pr-4">Slot</th>
                <th className="py-2.5 pr-4">Amount</th>
                <th className="py-2.5">Status</th>
              </tr>
            </thead>
            <tbody>
              {data.recentBookings.map((b) => (
                <tr
                  key={b.id}
                  className="border-b border-[var(--border-subtle)]/50"
                >
                  <td className="py-3 pr-4 font-mono font-bold text-[#65A30D] dark:text-[#A3E635]">
                    {b.bookingCode}
                  </td>
                  <td className="py-3 pr-4 font-semibold">{b.customerName}</td>
                  <td className="py-3 pr-4">{b.turf.name}</td>
                  <td className="py-3 pr-4">
                    {b.date} • {formatSlotRange(b.startHour, b.durationHours)}
                  </td>
                  <td className="py-3 pr-4 font-bold">
                    {formatCurrency(b.totalAmount)}
                  </td>
                  <td className="py-3">
                    <Badge
                      variant={
                        b.status === "CONFIRMED"
                          ? "emerald"
                          : b.status === "CANCELLED"
                          ? "red"
                          : "lime"
                      }
                    >
                      {b.status}
                    </Badge>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}
