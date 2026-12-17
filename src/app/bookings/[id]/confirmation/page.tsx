"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import QRCode from "qrcode";
import {
  CalendarPlus,
  CheckCircle2,
  Download,
  Mail,
  MessageSquare,
  Printer,
  ArrowRight,
} from "lucide-react";
import { Badge, Button, Card, Skeleton } from "@/components/ui/primitives";
import {
  formatCurrency,
  formatReadableDate,
  formatSlotRange,
} from "@/lib/utils";

interface BookingDetail {
  id: string;
  bookingCode: string;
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
  turf: { name: string; sportType: string; size: string };
  addons: {
    id: string;
    quantity: number;
    unitPrice: number;
    addon: { name: string };
  }[];
}

export default function BookingConfirmationPage() {
  const params = useParams<{ id: string }>();
  const [booking, setBooking] = useState<BookingDetail | null>(null);
  const [qrUrl, setQrUrl] = useState<string>("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!params?.id) return;
    fetch(`/api/bookings/${params.id}`, { cache: "no-store" })
      .then((r) => r.json())
      .then(async (d) => {
        if (d.booking) {
          setBooking(d.booking);
          const payload = JSON.stringify({
            code: d.booking.bookingCode,
            turf: d.booking.turf.name,
            date: d.booking.date,
            slot: formatSlotRange(
              d.booking.startHour,
              d.booking.durationHours
            ),
          });
          const dataUri = await QRCode.toDataURL(payload, {
            width: 220,
            margin: 2,
            color: { dark: "#071109", light: "#ffffff" },
          });
          setQrUrl(dataUri);
        }
      })
      .finally(() => setLoading(false));
  }, [params?.id]);

  const handleDownloadICS = () => {
    if (!booking) return;
    const [y, m, d] = booking.date.split("-");
    const padH = (h: number) => String(h).padStart(2, "0") + "0000";
    const start = `${y}${m}${d}T${padH(booking.startHour)}`;
    const end = `${y}${m}${d}T${padH(booking.startHour + booking.durationHours)}`;
    const ics = [
      "BEGIN:VCALENDAR",
      "VERSION:2.0",
      "PRODID:-//TurfZone//Booking//EN",
      "BEGIN:VEVENT",
      `UID:${booking.bookingCode}@turfzone.com`,
      `DTSTART:${start}`,
      `DTEND:${end}`,
      `SUMMARY:TurfZone Match - ${booking.turf.name}`,
      `DESCRIPTION:Booking ID ${booking.bookingCode} for ${booking.customerName}`,
      "LOCATION:TurfZone Arena, 42 Stadium Boulevard, Bengaluru",
      "END:VEVENT",
      "END:VCALENDAR",
    ].join("\r\n");

    const blob = new Blob([ics], { type: "text/calendar;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `TurfZone-${booking.bookingCode}.ics`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleDownloadReceipt = () => {
    if (!booking) return;
    const lines = [
      "TURFZONE ARENA - OFFICIAL BOOKING RECEIPT",
      "=========================================",
      `Booking ID:     ${booking.bookingCode}`,
      `Status:         ${booking.status}`,
      `Payment:        ${booking.paymentStatus} (${booking.paymentMethod})`,
      `Turf:           ${booking.turf.name} (${booking.turf.sportType})`,
      `Date:           ${formatReadableDate(booking.date)}`,
      `Time Slot:      ${formatSlotRange(booking.startHour, booking.durationHours)}`,
      `Player:         ${booking.customerName} (${booking.customerPhone})`,
      "-----------------------------------------",
      `Turf Charge:    ${formatCurrency(booking.baseAmount)}`,
      ...booking.addons.map(
        (a) =>
          `Add-on (${a.addon.name} x${a.quantity}): ${formatCurrency(
            a.unitPrice * a.quantity
          )}`
      ),
      `GST / Tax:      ${formatCurrency(booking.taxAmount)}`,
      `TOTAL PAID/DUE: ${formatCurrency(booking.totalAmount)}`,
      "=========================================",
      "Show your QR code at TurfZone reception upon arrival.",
    ].join("\n");

    const blob = new Blob([lines], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `Receipt-${booking.bookingCode}.txt`;
    a.click();
    URL.revokeObjectURL(url);
  };

  if (loading) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-12 space-y-4">
        <Skeleton className="h-44 w-full" />
        <Skeleton className="h-80 w-full" />
      </div>
    );
  }

  if (!booking) {
    return (
      <div className="mx-auto max-w-md px-4 py-20 text-center space-y-4">
        <Card className="p-8 space-y-3">
          <h1 className="text-xl font-extrabold">Booking Not Found</h1>
          <Link href="/book">
            <Button>Book a Turf</Button>
          </Link>
        </Card>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6 pb-24 space-y-6">
      <Card className="p-6 sm:p-8 border-[#A3E635]/40 space-y-6">
        {/* Top Success */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[var(--border-subtle)] pb-6">
          <div className="flex items-start gap-3.5">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[#A3E635] text-[#071109]">
              <CheckCircle2 className="h-7 w-7" />
            </div>
            <div>
              <Badge variant="lime" className="mb-1">
                Booking Confirmed
              </Badge>
              <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
                {booking.bookingCode}
              </h1>
              <p className="text-xs text-[var(--text-muted)]">
                Present this QR pass at the arena entrance
              </p>
            </div>
          </div>

          {qrUrl && (
            <div className="rounded-2xl bg-white p-2.5 shadow-md self-start">
              <img src={qrUrl} alt="Booking QR Code" className="h-28 w-28" />
            </div>
          )}
        </div>

        {/* Mock WhatsApp & Email Dispatch */}
        <div className="grid gap-3 sm:grid-cols-2 no-print">
          <div className="flex items-center gap-2.5 rounded-xl bg-emerald-500/10 border border-emerald-500/30 px-3.5 py-2.5 text-xs font-semibold text-emerald-500">
            <MessageSquare className="h-4 w-4 shrink-0" />
            WhatsApp Pass Sent to {booking.customerPhone}
          </div>
          <div className="flex items-center gap-2.5 rounded-xl bg-[#A3E635]/10 border border-[#A3E635]/30 px-3.5 py-2.5 text-xs font-semibold text-[#65A30D] dark:text-[#A3E635]">
            <Mail className="h-4 w-4 shrink-0" />
            {booking.customerEmail
              ? `Receipt emailed to ${booking.customerEmail}`
              : "Digital Receipt Ready"}
          </div>
        </div>

        {/* Details Grid */}
        <div className="grid gap-4 sm:grid-cols-2 rounded-2xl bg-[var(--bg-elevated)]/50 p-5 text-sm">
          <div>
            <p className="text-xs text-[var(--text-muted)]">Turf Arena</p>
            <p className="font-bold">{booking.turf.name}</p>
            <p className="text-xs text-[var(--text-muted)]">
              {booking.turf.sportType} • {booking.turf.size}
            </p>
          </div>
          <div>
            <p className="text-xs text-[var(--text-muted)]">Match Date & Time</p>
            <p className="font-bold">{formatReadableDate(booking.date)}</p>
            <p className="text-xs font-semibold text-[#65A30D] dark:text-[#A3E635]">
              {formatSlotRange(booking.startHour, booking.durationHours)} (
              {booking.durationHours}h)
            </p>
          </div>
          <div>
            <p className="text-xs text-[var(--text-muted)]">Player Name</p>
            <p className="font-bold">{booking.customerName}</p>
            <p className="text-xs text-[var(--text-muted)]">
              {booking.customerPhone}
            </p>
          </div>
          <div>
            <p className="text-xs text-[var(--text-muted)]">Payment Status</p>
            <div className="flex items-center gap-2 mt-0.5">
              <Badge
                variant={
                  booking.paymentStatus === "PAID" ? "emerald" : "amber"
                }
              >
                {booking.paymentStatus.replaceAll("_", " ")}
              </Badge>
              <span className="text-xs text-[var(--text-muted)]">
                ({booking.paymentMethod.replaceAll("_", " ")})
              </span>
            </div>
          </div>
        </div>

        {/* Cost Breakdown */}
        <div className="space-y-2 text-sm border-t border-[var(--border-subtle)] pt-4">
          <div className="flex justify-between">
            <span className="text-[var(--text-muted)]">Turf Slot Fee</span>
            <span className="font-semibold">
              {formatCurrency(booking.baseAmount)}
            </span>
          </div>
          {booking.addons.map((a) => (
            <div key={a.id} className="flex justify-between text-xs">
              <span className="text-[var(--text-muted)]">
                Add-on: {a.addon.name} × {a.quantity} (Delivered to turf)
              </span>
              <span className="font-semibold">
                {formatCurrency(a.unitPrice * a.quantity)}
              </span>
            </div>
          ))}
          <div className="flex justify-between">
            <span className="text-[var(--text-muted)]">Taxes (GST)</span>
            <span className="font-semibold">
              {formatCurrency(booking.taxAmount)}
            </span>
          </div>
          <div className="flex justify-between text-lg font-extrabold border-t border-[var(--border-subtle)] pt-3">
            <span>Total</span>
            <span className="text-[#65A30D] dark:text-[#A3E635]">
              {formatCurrency(booking.totalAmount)}
            </span>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex flex-wrap gap-3 pt-2 no-print">
          <Button onClick={handleDownloadICS} variant="secondary">
            <CalendarPlus className="h-4 w-4" /> Add to Calendar
          </Button>
          <Button onClick={handleDownloadReceipt} variant="secondary">
            <Download className="h-4 w-4" /> Download Receipt
          </Button>
          <Button onClick={() => window.print()} variant="outline">
            <Printer className="h-4 w-4" /> Print Pass
          </Button>
          <Link href="/my-bookings" className="ml-auto">
            <Button>
              My Bookings <ArrowRight className="h-4 w-4" />
            </Button>
          </Link>
        </div>
      </Card>
    </div>
  );
}
