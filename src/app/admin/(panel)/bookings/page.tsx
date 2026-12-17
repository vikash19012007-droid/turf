"use client";

import React, { useCallback, useEffect, useState } from "react";
import * as Dialog from "@radix-ui/react-dialog";
import { toast } from "sonner";
import {
  CalendarClock,
  CheckCircle2,
  Eye,
  Plus,
  Search,
  Wallet,
  X,
  XCircle,
} from "lucide-react";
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

interface BookingRow {
  id: string;
  bookingCode: string;
  turfId: string;
  date: string;
  startHour: number;
  durationHours: number;
  customerName: string;
  customerPhone: string;
  customerEmail: string | null;
  notes: string | null;
  baseAmount: number;
  addonsAmount: number;
  taxAmount: number;
  totalAmount: number;
  status: string;
  paymentStatus: string;
  paymentMethod: string;
  isWalkIn: boolean;
  turf: { id: string; name: string; sportType: string };
  addons: { id: string; quantity: number; unitPrice: number; addon: { name: string } }[];
}

interface TurfOption {
  id: string;
  name: string;
}

export default function AdminBookingsPage() {
  const [bookings, setBookings] = useState<BookingRow[]>([]);
  const [turfs, setTurfs] = useState<TurfOption[]>([]);
  const [loading, setLoading] = useState(true);

  const [search, setSearch] = useState("");
  const [filterDate, setFilterDate] = useState("");
  const [filterTurf, setFilterTurf] = useState("");
  const [filterStatus, setFilterStatus] = useState("ALL");

  const [detailBooking, setDetailBooking] = useState<BookingRow | null>(null);
  const [walkInOpen, setWalkInOpen] = useState(false);

  // Walk-in state
  const [wiTurfId, setWiTurfId] = useState("");
  const [wiDate, setWiDate] = useState(getTodayDateStr());
  const [wiDuration, setWiDuration] = useState<1 | 2>(1);
  const [wiSlots, setWiSlots] = useState<{ hour: number; status: string; price: number }[]>([]);
  const [wiHour, setWiHour] = useState<number | null>(null);
  const [wiName, setWiName] = useState("");
  const [wiPhone, setWiPhone] = useState("");
  const [wiPayStatus, setWiPayStatus] = useState<"PAID" | "PAY_AT_VENUE">("PAID");
  const [savingWalkIn, setSavingWalkIn] = useState(false);

  // Reschedule state
  const [reschedTarget, setReschedTarget] = useState<BookingRow | null>(null);
  const [reschedDate, setReschedDate] = useState(getTodayDateStr());
  const [reschedSlots, setReschedSlots] = useState<{ hour: number; status: string }[]>([]);
  const [reschedHour, setReschedHour] = useState<number | null>(null);

  const loadBookings = useCallback(async () => {
    const params = new URLSearchParams();
    if (search.trim()) params.set("search", search.trim());
    if (filterDate) params.set("date", filterDate);
    if (filterTurf) params.set("turfId", filterTurf);
    if (filterStatus !== "ALL") params.set("status", filterStatus);

    const res = await fetch(`/api/admin/bookings?${params.toString()}`, {
      cache: "no-store",
    });
    if (res.ok) {
      const d = await res.json();
      setBookings(d.bookings || []);
    }
    setLoading(false);
  }, [search, filterDate, filterTurf, filterStatus]);

  useEffect(() => {
    fetch("/api/admin/turfs")
      .then((r) => r.json())
      .then((d) => {
        const list = d.turfs || [];
        setTurfs(list);
        if (list[0]) setWiTurfId(list[0].id);
      });
  }, []);

  useEffect(() => {
    loadBookings();
  }, [loadBookings]);

  useEffect(() => {
    if (!walkInOpen || !wiTurfId || !wiDate) return;
    setWiHour(null);
    fetch(`/api/slots?turfId=${wiTurfId}&date=${wiDate}&duration=${wiDuration}`)
      .then((r) => r.json())
      .then((d) => setWiSlots(d.slots || []));
  }, [walkInOpen, wiTurfId, wiDate, wiDuration]);

  useEffect(() => {
    if (!reschedTarget) return;
    setReschedHour(null);
    fetch(
      `/api/slots?turfId=${reschedTarget.turfId}&date=${reschedDate}&duration=${reschedTarget.durationHours}`
    )
      .then((r) => r.json())
      .then((d) => setReschedSlots(d.slots || []));
  }, [reschedTarget, reschedDate]);

  const handleAction = async (
    id: string,
    action: "confirm" | "cancel" | "complete" | "mark_paid"
  ) => {
    const res = await fetch("/api/admin/bookings", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, action }),
    });
    const d = await res.json();
    if (!res.ok) {
      toast.error(d.error || "Action failed");
      return;
    }
    toast.success(`Booking updated (${action.replace("_", " ")})`);
    await loadBookings();
  };

  const handleReschedule = async () => {
    if (!reschedTarget || reschedHour === null) return;
    const res = await fetch("/api/admin/bookings", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        id: reschedTarget.id,
        action: "reschedule",
        date: reschedDate,
        startHour: reschedHour,
      }),
    });
    const d = await res.json();
    if (!res.ok) {
      toast.error(d.error || "Reschedule failed");
      return;
    }
    toast.success("Booking rescheduled!");
    setReschedTarget(null);
    await loadBookings();
  };

  const submitWalkIn = async (e: React.FormEvent) => {
    e.preventDefault();
    if (wiHour === null) {
      toast.error("Select an available slot");
      return;
    }
    setSavingWalkIn(true);
    try {
      const res = await fetch("/api/admin/bookings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          turfId: wiTurfId,
          date: wiDate,
          startHour: wiHour,
          durationHours: wiDuration,
          customerName: wiName,
          customerPhone: wiPhone,
          paymentMethod: wiPayStatus === "PAID" ? "CASH" : "PAY_AT_VENUE",
          paymentStatus: wiPayStatus,
        }),
      });
      const d = await res.json();
      if (!res.ok) {
        toast.error(d.error || "Could not create walk-in booking");
        return;
      }
      toast.success(`Walk-in ${d.booking.bookingCode} created!`);
      setWalkInOpen(false);
      setWiName("");
      setWiPhone("");
      await loadBookings();
    } finally {
      setSavingWalkIn(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <Badge variant="lime" className="mb-1.5">
            Reservations
          </Badge>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
            Bookings Management
          </h1>
        </div>
        <Button onClick={() => setWalkInOpen(true)}>
          <Plus className="h-4 w-4" /> Manual Walk-in Booking
        </Button>
      </div>

      {/* Filters */}
      <Card className="p-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <div className="relative">
          <Search className="absolute left-3 top-3.5 h-4 w-4 text-[var(--text-muted)]" />
          <Input
            placeholder="Code, name, phone..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9"
          />
        </div>
        <Input
          type="date"
          value={filterDate}
          onChange={(e) => setFilterDate(e.target.value)}
        />
        <select
          value={filterTurf}
          onChange={(e) => setFilterTurf(e.target.value)}
          className="h-11 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/60 px-3 text-sm"
        >
          <option value="">All Turfs</option>
          {turfs.map((t) => (
            <option key={t.id} value={t.id}>
              {t.name}
            </option>
          ))}
        </select>
        <div className="flex gap-2">
          <select
            value={filterStatus}
            onChange={(e) => setFilterStatus(e.target.value)}
            className="h-11 flex-1 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/60 px-3 text-sm"
          >
            <option value="ALL">All Statuses</option>
            <option value="CONFIRMED">CONFIRMED</option>
            <option value="PENDING">PENDING</option>
            <option value="COMPLETED">COMPLETED</option>
            <option value="CANCELLED">CANCELLED</option>
          </select>
          {(filterDate || filterTurf || filterStatus !== "ALL" || search) && (
            <Button
              variant="ghost"
              size="sm"
              onClick={() => {
                setSearch("");
                setFilterDate("");
                setFilterTurf("");
                setFilterStatus("ALL");
              }}
            >
              Reset
            </Button>
          )}
        </div>
      </Card>

      {/* Bookings Table */}
      <Card className="p-4 overflow-x-auto">
        {loading ? (
          <Skeleton className="h-64" />
        ) : bookings.length === 0 ? (
          <p className="py-12 text-center text-sm text-[var(--text-muted)]">
            No bookings match your filters.
          </p>
        ) : (
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-[var(--border-subtle)] text-[var(--text-muted)]">
                <th className="py-3 pr-3">Code</th>
                <th className="py-3 pr-3">Customer</th>
                <th className="py-3 pr-3">Turf</th>
                <th className="py-3 pr-3">Schedule</th>
                <th className="py-3 pr-3">Total</th>
                <th className="py-3 pr-3">Payment</th>
                <th className="py-3 pr-3">Status</th>
                <th className="py-3">Actions</th>
              </tr>
            </thead>
            <tbody>
              {bookings.map((b) => (
                <tr
                  key={b.id}
                  className="border-b border-[var(--border-subtle)]/50"
                >
                  <td className="py-3 pr-3 font-mono font-bold text-[#65A30D] dark:text-[#A3E635]">
                    {b.bookingCode}
                    {b.isWalkIn && (
                      <span className="ml-1 text-[10px] text-amber-500">
                        (Walk-in)
                      </span>
                    )}
                  </td>
                  <td className="py-3 pr-3">
                    <p className="font-bold">{b.customerName}</p>
                    <p className="text-[var(--text-muted)]">{b.customerPhone}</p>
                  </td>
                  <td className="py-3 pr-3 font-medium">{b.turf.name}</td>
                  <td className="py-3 pr-3">
                    <p className="font-semibold">{b.date}</p>
                    <p className="text-[var(--text-muted)]">
                      {formatSlotRange(b.startHour, b.durationHours)}
                    </p>
                  </td>
                  <td className="py-3 pr-3 font-bold">
                    {formatCurrency(b.totalAmount)}
                  </td>
                  <td className="py-3 pr-3">
                    <Badge
                      variant={
                        b.paymentStatus === "PAID"
                          ? "emerald"
                          : b.paymentStatus === "REFUNDED"
                          ? "muted"
                          : "amber"
                      }
                    >
                      {b.paymentStatus.replaceAll("_", " ")}
                    </Badge>
                  </td>
                  <td className="py-3 pr-3">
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
                  <td className="py-3">
                    <div className="flex flex-wrap gap-1.5">
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => setDetailBooking(b)}
                        title="View details"
                      >
                        <Eye className="h-3.5 w-3.5" />
                      </Button>
                      {b.paymentStatus !== "PAID" && b.status !== "CANCELLED" && (
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => handleAction(b.id, "mark_paid")}
                          title="Mark as Paid"
                        >
                          <Wallet className="h-3.5 w-3.5 text-emerald-500" />
                        </Button>
                      )}
                      {b.status === "PENDING" && (
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => handleAction(b.id, "confirm")}
                          title="Confirm"
                        >
                          <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500" />
                        </Button>
                      )}
                      {b.status !== "CANCELLED" && b.status !== "COMPLETED" && (
                        <>
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => {
                              setReschedTarget(b);
                              setReschedDate(b.date);
                            }}
                            title="Reschedule"
                          >
                            <CalendarClock className="h-3.5 w-3.5" />
                          </Button>
                          <Button
                            size="sm"
                            variant="destructive"
                            onClick={() => handleAction(b.id, "cancel")}
                            title="Cancel"
                          >
                            <XCircle className="h-3.5 w-3.5" />
                          </Button>
                        </>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </Card>

      {/* Details Modal */}
      <Dialog.Root
        open={Boolean(detailBooking)}
        onOpenChange={(o) => !o && setDetailBooking(null)}
      >
        <Dialog.Portal>
          <Dialog.Overlay className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm" />
          <Dialog.Content className="fixed left-1/2 top-1/2 z-50 w-[92vw] max-w-md -translate-x-1/2 -translate-y-1/2 rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between">
              <Dialog.Title className="text-lg font-extrabold">
                Booking {detailBooking?.bookingCode}
              </Dialog.Title>
              <button
                type="button"
                onClick={() => setDetailBooking(null)}
                className="p-1 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            {detailBooking && (
              <div className="space-y-3 text-xs">
                <p>
                  <strong>Customer:</strong> {detailBooking.customerName} (
                  {detailBooking.customerPhone})
                </p>
                <p>
                  <strong>Turf:</strong> {detailBooking.turf.name}
                </p>
                <p>
                  <strong>When:</strong> {formatReadableDate(detailBooking.date)}{" "}
                  •{" "}
                  {formatSlotRange(
                    detailBooking.startHour,
                    detailBooking.durationHours
                  )}
                </p>
                {detailBooking.notes && (
                  <p>
                    <strong>Notes:</strong> {detailBooking.notes}
                  </p>
                )}
                {detailBooking.addons.length > 0 && (
                  <div className="rounded-xl bg-[var(--bg-elevated)] p-3 space-y-1">
                    <p className="font-bold">Add-ons:</p>
                    {detailBooking.addons.map((a) => (
                      <div key={a.id} className="flex justify-between">
                        <span>
                          {a.addon.name} × {a.quantity}
                        </span>
                        <span>{formatCurrency(a.unitPrice * a.quantity)}</span>
                      </div>
                    ))}
                  </div>
                )}
                <div className="border-t border-[var(--border-subtle)] pt-2 flex justify-between font-extrabold text-sm">
                  <span>Total</span>
                  <span>{formatCurrency(detailBooking.totalAmount)}</span>
                </div>
              </div>
            )}
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>

      {/* Walk-In Modal */}
      <Dialog.Root open={walkInOpen} onOpenChange={setWalkInOpen}>
        <Dialog.Portal>
          <Dialog.Overlay className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm" />
          <Dialog.Content className="fixed left-1/2 top-1/2 z-50 w-[94vw] max-w-lg max-h-[90vh] overflow-y-auto -translate-x-1/2 -translate-y-1/2 rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between">
              <Dialog.Title className="text-lg font-extrabold">
                Manual Walk-in Booking
              </Dialog.Title>
              <button
                type="button"
                onClick={() => setWalkInOpen(false)}
                className="p-1 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <form onSubmit={submitWalkIn} className="space-y-4">
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="space-y-1">
                  <Label>Turf</Label>
                  <select
                    value={wiTurfId}
                    onChange={(e) => setWiTurfId(e.target.value)}
                    className="h-11 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/60 px-3 text-sm"
                  >
                    {turfs.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="space-y-1">
                  <Label>Date</Label>
                  <Input
                    type="date"
                    value={wiDate}
                    min={getTodayDateStr()}
                    onChange={(e) => setWiDate(e.target.value)}
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <Button
                  type="button"
                  variant={wiDuration === 1 ? "default" : "outline"}
                  size="sm"
                  onClick={() => setWiDuration(1)}
                >
                  1 Hour
                </Button>
                <Button
                  type="button"
                  variant={wiDuration === 2 ? "default" : "outline"}
                  size="sm"
                  onClick={() => setWiDuration(2)}
                >
                  2 Hours
                </Button>
              </div>

              <div className="space-y-1">
                <Label>Select Free Slot</Label>
                <div className="grid grid-cols-3 gap-2 max-h-40 overflow-y-auto">
                  {wiSlots.map((s) => {
                    const ok = s.status === "AVAILABLE";
                    return (
                      <button
                        key={s.hour}
                        type="button"
                        disabled={!ok}
                        onClick={() => setWiHour(s.hour)}
                        className={`rounded-xl border px-2 py-2 text-xs font-bold ${
                          wiHour === s.hour
                            ? "border-[#A3E635] bg-[#A3E635] text-[#071109]"
                            : ok
                            ? "border-emerald-500/40 bg-emerald-500/10 cursor-pointer"
                            : "opacity-35 cursor-not-allowed"
                        }`}
                      >
                        {formatHour(s.hour)}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div className="space-y-1">
                  <Label>Customer Name *</Label>
                  <Input
                    required
                    value={wiName}
                    onChange={(e) => setWiName(e.target.value)}
                    placeholder="Walk-in Player"
                  />
                </div>
                <div className="space-y-1">
                  <Label>Phone *</Label>
                  <Input
                    required
                    value={wiPhone}
                    onChange={(e) => setWiPhone(e.target.value)}
                    placeholder="+91 98765 00000"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <Button
                  type="button"
                  size="sm"
                  variant={wiPayStatus === "PAID" ? "default" : "outline"}
                  onClick={() => setWiPayStatus("PAID")}
                >
                  Paid Cash / UPI
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant={wiPayStatus === "PAY_AT_VENUE" ? "default" : "outline"}
                  onClick={() => setWiPayStatus("PAY_AT_VENUE")}
                >
                  Pay After Match
                </Button>
              </div>

              <Button type="submit" className="w-full" disabled={savingWalkIn}>
                {savingWalkIn ? "Booking..." : "Confirm Walk-in Booking"}
              </Button>
            </form>
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>

      {/* Admin Reschedule Modal */}
      <Dialog.Root
        open={Boolean(reschedTarget)}
        onOpenChange={(o) => !o && setReschedTarget(null)}
      >
        <Dialog.Portal>
          <Dialog.Overlay className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm" />
          <Dialog.Content className="fixed left-1/2 top-1/2 z-50 w-[92vw] max-w-md -translate-x-1/2 -translate-y-1/2 rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-6 shadow-2xl space-y-4">
            <Dialog.Title className="text-lg font-extrabold">
              Reschedule {reschedTarget?.bookingCode}
            </Dialog.Title>
            <Input
              type="date"
              value={reschedDate}
              min={getTodayDateStr()}
              onChange={(e) => setReschedDate(e.target.value)}
            />
            <div className="grid grid-cols-3 gap-2 max-h-48 overflow-y-auto">
              {reschedSlots.map((s) => {
                const ok = s.status === "AVAILABLE";
                return (
                  <button
                    key={s.hour}
                    type="button"
                    disabled={!ok}
                    onClick={() => setReschedHour(s.hour)}
                    className={`rounded-xl border px-2 py-2 text-xs font-bold ${
                      reschedHour === s.hour
                        ? "border-[#A3E635] bg-[#A3E635] text-[#071109]"
                        : ok
                        ? "border-emerald-500/40 bg-emerald-500/10 cursor-pointer"
                        : "opacity-35 cursor-not-allowed"
                    }`}
                  >
                    {formatHour(s.hour)}
                  </button>
                );
              })}
            </div>
            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={() => setReschedTarget(null)}>
                Cancel
              </Button>
              <Button disabled={reschedHour === null} onClick={handleReschedule}>
                Save New Slot
              </Button>
            </div>
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>
    </div>
  );
}
