"use client";

import React, { useEffect, useState } from "react";
import { toast } from "sonner";
import { Save } from "lucide-react";
import {
  Badge,
  Button,
  Card,
  Input,
  Label,
  Skeleton,
} from "@/components/ui/primitives";

export default function AdminSettingsPage() {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [businessName, setBusinessName] = useState("TurfZone Arena");
  const [contactEmail, setContactEmail] = useState("hello@turfzone.com");
  const [contactPhone, setContactPhone] = useState("+91 98765 43210");
  const [address, setAddress] = useState("");
  const [cancellationHours, setCancellationHours] = useState("4");
  const [rescheduleHours, setRescheduleHours] = useState("2");
  const [taxPercent, setTaxPercent] = useState("18");
  const [peakStartHour, setPeakStartHour] = useState("17");
  const [peakEndHour, setPeakEndHour] = useState("22");
  const [weekendPeakEnabled, setWeekendPeakEnabled] = useState(true);
  const [razorpayEnabled, setRazorpayEnabled] = useState(true);
  const [payAtVenueEnabled, setPayAtVenueEnabled] = useState(true);

  useEffect(() => {
    fetch("/api/admin/settings", { cache: "no-store" })
      .then((r) => r.json())
      .then((d) => {
        if (d.setting) {
          const s = d.setting;
          setBusinessName(s.businessName);
          setContactEmail(s.contactEmail);
          setContactPhone(s.contactPhone);
          setAddress(s.address);
          setCancellationHours(String(s.cancellationHours));
          setRescheduleHours(String(s.rescheduleHours));
          setTaxPercent(String(s.taxPercent));
          setPeakStartHour(String(s.peakStartHour));
          setPeakEndHour(String(s.peakEndHour));
          setWeekendPeakEnabled(Boolean(s.weekendPeakEnabled));
          setRazorpayEnabled(Boolean(s.razorpayEnabled));
          setPayAtVenueEnabled(Boolean(s.payAtVenueEnabled));
        }
      })
      .finally(() => setLoading(false));
  }, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch("/api/admin/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          businessName,
          contactEmail,
          contactPhone,
          address,
          cancellationHours: Number(cancellationHours),
          rescheduleHours: Number(rescheduleHours),
          taxPercent: Number(taxPercent),
          peakStartHour: Number(peakStartHour),
          peakEndHour: Number(peakEndHour),
          weekendPeakEnabled,
          razorpayEnabled,
          payAtVenueEnabled,
        }),
      });
      const d = await res.json();
      if (!res.ok) {
        toast.error(d.error || "Save failed");
        return;
      }
      toast.success("Arena settings saved!");
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <Skeleton className="h-96" />;

  return (
    <div className="space-y-6 max-w-3xl">
      <div>
        <Badge variant="lime" className="mb-1.5">
          Configuration
        </Badge>
        <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
          Arena Settings
        </h1>
      </div>

      <Card className="p-6">
        <form onSubmit={handleSave} className="space-y-5">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1">
              <Label>Business Name</Label>
              <Input
                value={businessName}
                onChange={(e) => setBusinessName(e.target.value)}
                required
              />
            </div>
            <div className="space-y-1">
              <Label>Contact Email</Label>
              <Input
                type="email"
                value={contactEmail}
                onChange={(e) => setContactEmail(e.target.value)}
                required
              />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1">
              <Label>Contact Phone</Label>
              <Input
                value={contactPhone}
                onChange={(e) => setContactPhone(e.target.value)}
                required
              />
            </div>
            <div className="space-y-1">
              <Label>Tax / GST (%)</Label>
              <Input
                type="number"
                value={taxPercent}
                onChange={(e) => setTaxPercent(e.target.value)}
                required
              />
            </div>
          </div>

          <div className="space-y-1">
            <Label>Arena Address</Label>
            <Input
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              required
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-4">
            <div className="space-y-1">
              <Label>Cancel Window (hrs)</Label>
              <Input
                type="number"
                value={cancellationHours}
                onChange={(e) => setCancellationHours(e.target.value)}
              />
            </div>
            <div className="space-y-1">
              <Label>Reschedule (hrs)</Label>
              <Input
                type="number"
                value={rescheduleHours}
                onChange={(e) => setRescheduleHours(e.target.value)}
              />
            </div>
            <div className="space-y-1">
              <Label>Peak Start (24h)</Label>
              <Input
                type="number"
                value={peakStartHour}
                onChange={(e) => setPeakStartHour(e.target.value)}
              />
            </div>
            <div className="space-y-1">
              <Label>Peak End (24h)</Label>
              <Input
                type="number"
                value={peakEndHour}
                onChange={(e) => setPeakEndHour(e.target.value)}
              />
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-3 pt-2">
            <label className="flex items-center gap-2.5 rounded-xl border border-[var(--border-subtle)] p-3 text-xs font-bold cursor-pointer">
              <input
                type="checkbox"
                checked={weekendPeakEnabled}
                onChange={(e) => setWeekendPeakEnabled(e.target.checked)}
                className="accent-[#A3E635]"
              />
              Weekend Peak Pricing
            </label>
            <label className="flex items-center gap-2.5 rounded-xl border border-[var(--border-subtle)] p-3 text-xs font-bold cursor-pointer">
              <input
                type="checkbox"
                checked={razorpayEnabled}
                onChange={(e) => setRazorpayEnabled(e.target.checked)}
                className="accent-[#A3E635]"
              />
              Razorpay Test Mode
            </label>
            <label className="flex items-center gap-2.5 rounded-xl border border-[var(--border-subtle)] p-3 text-xs font-bold cursor-pointer">
              <input
                type="checkbox"
                checked={payAtVenueEnabled}
                onChange={(e) => setPayAtVenueEnabled(e.target.checked)}
                className="accent-[#A3E635]"
              />
              Pay at Venue Option
            </label>
          </div>

          <Button type="submit" disabled={saving}>
            <Save className="h-4 w-4" />
            {saving ? "Saving..." : "Save Configuration"}
          </Button>
        </form>
      </Card>
    </div>
  );
}
