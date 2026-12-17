"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { toast } from "sonner";
import {
  Calendar,
  Mail,
  Phone,
  Save,
  Trophy,
  User,
  ArrowRight,
} from "lucide-react";
import { useAuth } from "@/components/providers";
import {
  Badge,
  Button,
  Card,
  Input,
  Label,
  Skeleton,
} from "@/components/ui/primitives";
import {
  formatCurrency,
  formatReadableDate,
  formatSlotRange,
} from "@/lib/utils";

interface BookingSummary {
  id: string;
  bookingCode: string;
  date: string;
  startHour: number;
  durationHours: number;
  totalAmount: number;
  status: string;
  paymentStatus: string;
  turf: { name: string; sportType: string };
}

export default function ProfilePage() {
  const { user, loading: authLoading, refreshUser } = useAuth();
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [bookings, setBookings] = useState<BookingSummary[]>([]);
  const [loadingData, setLoadingData] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const load = async () => {
      try {
        const [meRes, bRes] = await Promise.all([
          fetch("/api/auth/me", { cache: "no-store" }),
          fetch("/api/bookings", { cache: "no-store" }),
        ]);
        if (meRes.ok) {
          const me = await meRes.json();
          if (me.user) {
            setName(me.user.name || "");
            setPhone(me.user.phone || "");
            setEmail(me.user.email || "");
          }
        }
        if (bRes.ok) {
          const bd = await bRes.json();
          setBookings(bd.bookings || []);
        }
      } finally {
        setLoadingData(false);
      }
    };
    if (!authLoading && user) {
      load();
    } else if (!authLoading) {
      setLoadingData(false);
    }
  }, [authLoading, user]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch("/api/auth/me", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, phone }),
      });
      if (!res.ok) {
        const d = await res.json();
        toast.error(d.error || "Update failed");
        return;
      }
      await refreshUser();
      toast.success("Profile updated!");
    } finally {
      setSaving(false);
    }
  };

  if (authLoading || loadingData) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-12 space-y-6">
        <Skeleton className="h-36 w-full" />
        <Skeleton className="h-64 w-full" />
      </div>
    );
  }

  if (!user) {
    return (
      <div className="mx-auto max-w-md px-4 py-20 text-center space-y-4">
        <Card className="p-8 space-y-4">
          <User className="h-10 w-10 text-[#A3E635] mx-auto" />
          <h1 className="text-2xl font-extrabold">Sign in to view your profile</h1>
          <p className="text-sm text-[var(--text-muted)]">
            Access your saved player details and match booking history.
          </p>
          <Link href="/login?redirect=/profile" className="block">
            <Button className="w-full">Go to Login</Button>
          </Link>
        </Card>
      </div>
    );
  }

  const totalSpent = bookings
    .filter((b) => b.status !== "CANCELLED")
    .reduce((sum, b) => sum + b.totalAmount, 0);

  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6 lg:px-8 space-y-8 pb-24">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <Badge variant="lime" className="mb-2">
            Player Profile
          </Badge>
          <h1 className="text-3xl font-extrabold tracking-tight">{user.name}</h1>
        </div>
        <div className="flex gap-3">
          <Link href="/book">
            <Button>Book New Slot</Button>
          </Link>
          <Link href="/tournaments">
            <Button variant="outline">
              <Trophy className="h-4 w-4" /> Tournaments
            </Button>
          </Link>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        <Card className="lg:col-span-5 p-6 space-y-5 h-fit">
          <h2 className="text-lg font-extrabold">Account Details</h2>
          <form onSubmit={handleSave} className="space-y-4">
            <div className="space-y-1.5">
              <Label>Full Name</Label>
              <div className="relative">
                <User className="absolute left-3.5 top-3.5 h-4 w-4 text-[var(--text-muted)]" />
                <Input
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="pl-10"
                />
              </div>
            </div>
            <div className="space-y-1.5">
              <Label>Email</Label>
              <div className="relative">
                <Mail className="absolute left-3.5 top-3.5 h-4 w-4 text-[var(--text-muted)]" />
                <Input value={email} disabled className="pl-10 opacity-70" />
              </div>
            </div>
            <div className="space-y-1.5">
              <Label>Phone Number</Label>
              <div className="relative">
                <Phone className="absolute left-3.5 top-3.5 h-4 w-4 text-[var(--text-muted)]" />
                <Input
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="pl-10"
                />
              </div>
            </div>
            <Button type="submit" className="w-full" disabled={saving}>
              <Save className="h-4 w-4" />
              {saving ? "Saving..." : "Save Changes"}
            </Button>
          </form>

          <div className="grid grid-cols-2 gap-3 pt-4 border-t border-[var(--border-subtle)]">
            <div className="rounded-xl bg-[var(--bg-elevated)] p-3">
              <p className="text-xs text-[var(--text-muted)]">Total Bookings</p>
              <p className="text-xl font-extrabold">{bookings.length}</p>
            </div>
            <div className="rounded-xl bg-[var(--bg-elevated)] p-3">
              <p className="text-xs text-[var(--text-muted)]">Total Spent</p>
              <p className="text-xl font-extrabold text-[#65A30D] dark:text-[#A3E635]">
                {formatCurrency(totalSpent)}
              </p>
            </div>
          </div>
        </Card>

        <Card className="lg:col-span-7 p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-extrabold">Recent Match History</h2>
            <Link
              href="/my-bookings"
              className="text-xs font-bold text-[#65A30D] dark:text-[#A3E635] inline-flex items-center gap-1 hover:underline"
            >
              Manage all <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          {bookings.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-[var(--border-subtle)] p-10 text-center space-y-3">
              <Calendar className="h-8 w-8 text-[var(--text-muted)] mx-auto" />
              <p className="text-sm font-semibold">No bookings yet</p>
              <Link href="/book">
                <Button size="sm">Book Your First Turf</Button>
              </Link>
            </div>
          ) : (
            <div className="space-y-3">
              {bookings.slice(0, 6).map((b) => (
                <Link
                  key={b.id}
                  href={`/bookings/${b.id}/confirmation`}
                  className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/40 p-4 hover:border-[#A3E635]/50 transition-colors"
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-mono font-bold text-[#65A30D] dark:text-[#A3E635]">
                        {b.bookingCode}
                      </span>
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
                    </div>
                    <p className="font-bold text-sm mt-1">{b.turf.name}</p>
                    <p className="text-xs text-[var(--text-muted)]">
                      {formatReadableDate(b.date)} •{" "}
                      {formatSlotRange(b.startHour, b.durationHours)}
                    </p>
                  </div>
                  <div className="text-left sm:text-right">
                    <p className="font-extrabold text-sm">
                      {formatCurrency(b.totalAmount)}
                    </p>
                    <p className="text-[11px] text-[var(--text-muted)]">
                      {b.paymentStatus.replaceAll("_", " ")}
                    </p>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}
