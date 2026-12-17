"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import * as Dialog from "@radix-ui/react-dialog";
import { toast } from "sonner";
import {
  Calendar,
  CalendarClock,
  ClipboardList,
  QrCode,
  RefreshCw,
  Search,
  X,
  XCircle,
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
  formatHour,
  formatReadableDate,
  formatSlotRange,
  getTodayDateStr,
} from "@/lib/utils";

interface BookingItem {
  id: string;
  bookingCode: string;
  turfId: string;
  date: string;
  startHour: number;
  durationHours: number;
  customerName: string;
  totalAmount: number;
  status: string;
  paymentStatus: string;
  turf: { id: string; name: string; sportType: string };
  addons: { id: string; quantity: number; addon: { name: string } }[];
}

interface SlotOption {
  hour: number;
  status: string;
  price: number;
}

export default function MyBookingsPage() {
  const { user, loading: authLoading } = useAuth();
  const [bookings, setBookings] = useState<BookingItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<"upcoming" | "past">("upcoming");
  const [lookupCode, setLookupCode] = useState("");
  const [rules, setRules] = useState({ cancellationHours: 4, rescheduleHours: 2 });

  // Reschedule modal state
  const [rescheduleTarget, setRescheduleTarget] = useState<BookingItem | null>(
    null
  );
  const [newDate, setNewDate] = useState(getTodayDateStr());
  const [newSlots, setNewSlots] = useState<SlotOption[]>([]);
  const [newHour, setNewHour] = useState<number | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  const loadBookings = useCallback(async () => {
    setLoading(true);
    try {
      const [sRes, bRes] = await Promise.all([
        fetch("/api/settings/public"),
        user ? fetch("/api/bookings", { cache: "no-store" }) : Promise.resolve(null),
      ]);
      if (sRes.ok) {
        const sd = await sRes.json();
        if (sd.setting) {
          setRules({
            cancellationHours: sd.setting.cancellationHours,
            rescheduleHours: sd.setting.rescheduleHours,
          });
        }
      }
      if (bRes && bRes.ok) {
        const bd = await bRes.json();
        setBookings(bd.bookings || []);
      }
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    if (!authLoading) loadBookings();
  }, [authLoading, loadBookings]);

  useEffect(() => {
    if (!rescheduleTarget) return;
    setNewHour(null);
    fetch(
      `/api/slots?turfId=${rescheduleTarget.turfId}&date=${newDate}&duration=${rescheduleTarget.durationHours}`
    )
      .then((r) => r.json())
      .then((d) => setNewSlots(d.slots || []));
  }, [rescheduleTarget, newDate]);

  const handleLookup = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!lookupCode.trim()) return;
    const res = await fetch(
      `/api/bookings?code=${encodeURIComponent(lookupCode.trim())}`
    );
    const data = await res.json();
    if (!res.ok) {
      toast.error(data.error || "Booking not found");
      return;
    }
    setBookings(data.bookings || []);
  };

  const handleCancel = async (booking: BookingItem) => {
    setBusyId(booking.id);
    try {
      const res = await fetch(`/api/bookings/${booking.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "cancel" }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || "Cancellation failed");
        return;
      }
      toast.success(`Booking ${booking.bookingCode} cancelled & slot released.`);
      await loadBookings();
    } finally {
      setBusyId(null);
    }
  };

  const handleReschedule = async () => {
    if (!rescheduleTarget || newHour === null) return;
    setBusyId(rescheduleTarget.id);
    try {
      const res = await fetch(`/api/bookings/${rescheduleTarget.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "reschedule",
          date: newDate,
          startHour: newHour,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || "Reschedule failed");
        return;
      }
      toast.success("Booking rescheduled successfully!");
      setRescheduleTarget(null);
      await loadBookings();
    } finally {
      setBusyId(null);
    }
  };

  const today = getTodayDateStr();
  const upcoming = bookings.filter(
    (b) => b.status === "CONFIRMED" && b.date >= today
  );
  const past = bookings.filter(
    (b) => b.status !== "CONFIRMED" || b.date < today
  );
  const displayed = tab === "upcoming" ? upcoming : past;

  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6 lg:px-8 pb-24 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <Badge variant="lime" className="mb-2">
            Reservations
          </Badge>
          <h1 className="text-3xl font-extrabold tracking-tight">
            My Turf Bookings
          </h1>
          <p className="text-xs text-[var(--text-muted)] mt-1">
            Policy: Cancel {rules.cancellationHours}h+ before kickoff • Reschedule{" "}
            {rules.rescheduleHours}h+ before kickoff
          </p>
        </div>

        <form onSubmit={handleLookup} className="flex gap-2">
          <div className="relative">
            <Search className="absolute left-3 top-3.5 h-4 w-4 text-[var(--text-muted)]" />
            <Input
              placeholder="Lookup code (TZ-...)"
              value={lookupCode}
              onChange={(e) => setLookupCode(e.target.value)}
              className="pl-9 w-48"
            />
          </div>
          <Button type="submit" variant="secondary">
            Find
          </Button>
        </form>
      </div>

      {/* Tabs */}
      <div className="flex items-center justify-between border-b border-[var(--border-subtle)] pb-3">
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => setTab("upcoming")}
            className={`rounded-xl px-4 py-2 text-xs font-bold cursor-pointer ${
              tab === "upcoming"
                ? "bg-[#A3E635] text-[#071109]"
                : "bg-[var(--bg-elevated)] text-[var(--text-muted)]"
            }`}
          >
            Upcoming ({upcoming.length})
          </button>
          <button
            type="button"
            onClick={() => setTab("past")}
            className={`rounded-xl px-4 py-2 text-xs font-bold cursor-pointer ${
              tab === "past"
                ? "bg-[#A3E635] text-[#071109]"
                : "bg-[var(--bg-elevated)] text-[var(--text-muted)]"
            }`}
          >
            Past & Cancelled ({past.length})
          </button>
        </div>

        <Link href="/book">
          <Button size="sm">New Booking</Button>
        </Link>
      </div>

      {loading ? (
        <div className="space-y-4">
          <Skeleton className="h-36 w-full" />
          <Skeleton className="h-36 w-full" />
        </div>
      ) : !user && bookings.length === 0 ? (
        <Card className="p-10 text-center space-y-4">
          <ClipboardList className="h-10 w-10 text-[#A3E635] mx-auto" />
          <h2 className="text-xl font-extrabold">
            Sign in or lookup your booking code
          </h2>
          <p className="text-sm text-[var(--text-muted)] max-w-md mx-auto">
            Log in to see all your upcoming and past turf sessions, or search by
            your Booking ID (e.g. TZ-801401) above.
          </p>
          <div className="flex justify-center gap-3">
            <Link href="/login?redirect=/my-bookings">
              <Button>Sign In</Button>
            </Link>
            <Link href="/book">
              <Button variant="outline">Book a Slot</Button>
            </Link>
          </div>
        </Card>
      ) : displayed.length === 0 ? (
        <Card className="p-10 text-center space-y-3">
          <Calendar className="h-9 w-9 text-[var(--text-muted)] mx-auto" />
          <p className="font-bold">No {tab} bookings found</p>
          <Link href="/book">
            <Button size="sm">Book a Turf Now</Button>
          </Link>
        </Card>
      ) : (
        <div className="space-y-4">
          {displayed.map((b) => (
            <Card key={b.id} className="p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono text-xs font-extrabold text-[#65A30D] dark:text-[#A3E635]">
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
                  <Badge
                    variant={b.paymentStatus === "PAID" ? "lime" : "amber"}
                  >
                    {b.paymentStatus.replaceAll("_", " ")}
                  </Badge>
                </div>

                <h3 className="text-lg font-extrabold">{b.turf.name}</h3>
                <p className="text-xs text-[var(--text-muted)]">
                  {formatReadableDate(b.date)} •{" "}
                  {formatSlotRange(b.startHour, b.durationHours)} ({b.durationHours}
                  h)
                </p>

                {b.addons.length > 0 && (
                  <p className="text-xs text-[var(--text-muted)]">
                    Add-ons:{" "}
                    {b.addons
                      .map((a) => `${a.addon.name} ×${a.quantity}`)
                      .join(", ")}
                  </p>
                )}
              </div>

              <div className="flex flex-col sm:flex-row sm:items-center gap-3">
                <div className="text-left md:text-right mr-2">
                  <p className="text-xs text-[var(--text-muted)]">Total</p>
                  <p className="text-lg font-extrabold">
                    {formatCurrency(b.totalAmount)}
                  </p>
                </div>

                <div className="flex flex-wrap gap-2">
                  <Link href={`/bookings/${b.id}/confirmation`}>
                    <Button variant="secondary" size="sm">
                      <QrCode className="h-3.5 w-3.5" /> QR Pass
                    </Button>
                  </Link>

                  <Link href={`/book?turfId=${b.turfId}`}>
                    <Button variant="outline" size="sm">
                      <RefreshCw className="h-3.5 w-3.5" /> Rebook
                    </Button>
                  </Link>

                  {b.status === "CONFIRMED" && user && (
                    <>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => {
                          setRescheduleTarget(b);
                          setNewDate(b.date >= today ? b.date : today);
                        }}
                      >
                        <CalendarClock className="h-3.5 w-3.5" /> Reschedule
                      </Button>
                      <Button
                        variant="destructive"
                        size="sm"
                        disabled={busyId === b.id}
                        onClick={() => handleCancel(b)}
                      >
                        <XCircle className="h-3.5 w-3.5" />
                        {busyId === b.id ? "..." : "Cancel"}
                      </Button>
                    </>
                  )}
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}

      {/* Reschedule Dialog */}
      <Dialog.Root
        open={Boolean(rescheduleTarget)}
        onOpenChange={(o) => !o && setRescheduleTarget(null)}
      >
        <Dialog.Portal>
          <Dialog.Overlay className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm" />
          <Dialog.Content className="fixed left-1/2 top-1/2 z-50 w-[94vw] max-w-lg -translate-x-1/2 -translate-y-1/2 rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-6 shadow-2xl space-y-5">
            <div className="flex items-center justify-between">
              <Dialog.Title className="text-lg font-extrabold">
                Reschedule {rescheduleTarget?.bookingCode}
              </Dialog.Title>
              <button
                type="button"
                onClick={() => setRescheduleTarget(null)}
                className="rounded-lg p-1 hover:bg-[var(--bg-elevated)] cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="space-y-2">
              <Label>New Date</Label>
              <Input
                type="date"
                min={today}
                value={newDate}
                onChange={(e) => setNewDate(e.target.value)}
              />
            </div>

            <div className="space-y-2">
              <Label>
                Available {rescheduleTarget?.durationHours}-Hour Slots
              </Label>
              <div className="grid grid-cols-3 gap-2 max-h-56 overflow-y-auto pr-1">
                {newSlots.map((s) => {
                  const ok = s.status === "AVAILABLE";
                  const sel = newHour === s.hour;
                  return (
                    <button
                      key={s.hour}
                      type="button"
                      disabled={!ok}
                      onClick={() => setNewHour(s.hour)}
                      className={`rounded-xl border px-2 py-2.5 text-xs font-bold transition-all ${
                        sel
                          ? "border-[#A3E635] bg-[#A3E635] text-[#071109]"
                          : ok
                          ? "border-emerald-500/40 bg-emerald-500/10 cursor-pointer"
                          : "opacity-40 cursor-not-allowed"
                      }`}
                    >
                      {formatHour(s.hour)}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <Button
                variant="outline"
                onClick={() => setRescheduleTarget(null)}
              >
                Close
              </Button>
              <Button
                disabled={newHour === null || busyId !== null}
                onClick={handleReschedule}
              >
                Confirm Reschedule
              </Button>
            </div>
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>
    </div>
  );
}
