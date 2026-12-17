"use client";

import React, { Suspense, useEffect, useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { toast } from "sonner";
import {
  ArrowLeft,
  ArrowRight,
  Calendar,
  Check,
  Clock,
  Coffee,
  CreditCard,
  Flame,
  Minus,
  Plus,
  ShieldCheck,
  Sparkles,
  Store,
  Timer,
} from "lucide-react";
import { useAuth } from "@/components/providers";
import { RazorpayTestModal } from "@/components/razorpay-modal";
import {
  Badge,
  Button,
  Card,
  Input,
  Label,
  Skeleton,
  Textarea,
} from "@/components/ui/primitives";
import {
  addDaysDateStr,
  formatCurrency,
  formatHour,
  formatReadableDate,
  formatSlotRange,
  getTodayDateStr,
  safeJsonParse,
} from "@/lib/utils";

interface Turf {
  id: string;
  name: string;
  slug: string;
  sportType: string;
  size: string;
  pricePerHour: number;
  peakPricePerHour: number;
  photos: string;
}

interface SlotItem {
  hour: number;
  label: string;
  status: "AVAILABLE" | "BOOKED" | "BLOCKED" | "PAST" | "UNAVAILABLE_2HR";
  price: number;
  isPeak: boolean;
  reason?: string;
}

interface Addon {
  id: string;
  name: string;
  category: string;
  price: number;
  image: string;
  description: string;
  inStock: boolean;
}

const detailsSchema = z.object({
  customerName: z.string().min(2, "Full name is required"),
  customerPhone: z.string().min(8, "Valid phone number is required"),
  customerEmail: z
    .string()
    .email("Enter a valid email")
    .optional()
    .or(z.literal("")),
  notes: z.string().max(400).optional(),
});

type DetailsForm = z.infer<typeof detailsSchema>;

const STEPS = [
  "Turf & Date",
  "Duration",
  "Time Slot",
  "Drinks & Snacks",
  "Summary",
  "Payment",
];

function BookingWizardContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const preselectedTurfId = searchParams.get("turfId");
  const { user } = useAuth();

  const [step, setStep] = useState(1);
  const [turfs, setTurfs] = useState<Turf[]>([]);
  const [addons, setAddons] = useState<Addon[]>([]);
  const [loadingInit, setLoadingInit] = useState(true);

  const [selectedTurfId, setSelectedTurfId] = useState("");
  const [selectedDate, setSelectedDate] = useState(getTodayDateStr());
  const [duration, setDuration] = useState<1 | 2>(1);
  const [slots, setSlots] = useState<SlotItem[]>([]);
  const [slotsLoading, setSlotsLoading] = useState(false);
  const [holidayReason, setHolidayReason] = useState<string | null>(null);
  const [allow1Hr, setAllow1Hr] = useState(true);
  const [allow2Hr, setAllow2Hr] = useState(true);
  const [taxPercent, setTaxPercent] = useState(18);
  const [razorpayEnabled, setRazorpayEnabled] = useState(true);
  const [payAtVenueEnabled, setPayAtVenueEnabled] = useState(true);

  const [selectedHour, setSelectedHour] = useState<number | null>(null);
  const [addonQty, setAddonQty] = useState<Record<string, number>>({});
  const [addonCategory, setAddonCategory] = useState("All");
  const [paymentMethod, setPaymentMethod] = useState<
    "RAZORPAY_TEST" | "PAY_AT_VENUE"
  >("RAZORPAY_TEST");
  const [rzpOpen, setRzpOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const {
    register,
    handleSubmit,
    setValue,
    getValues,
    formState: { errors },
  } = useForm<DetailsForm>({
    resolver: zodResolver(detailsSchema),
    defaultValues: {
      customerName: "",
      customerPhone: "",
      customerEmail: "",
      notes: "",
    },
  });

  // Prefill from logged-in profile
  useEffect(() => {
    if (user) {
      fetch("/api/auth/me")
        .then((r) => r.json())
        .then((d) => {
          if (d.user) {
            if (d.user.name) setValue("customerName", d.user.name);
            if (d.user.phone) setValue("customerPhone", d.user.phone);
            if (d.user.email) setValue("customerEmail", d.user.email);
          }
        })
        .catch(() => {});
    }
  }, [user, setValue]);

  // Initial load: turfs + addons
  useEffect(() => {
    Promise.all([
      fetch("/api/turfs").then((r) => r.json()),
      fetch("/api/addons?inStock=true").then((r) => r.json()),
    ])
      .then(([tData, aData]) => {
        const loadedTurfs: Turf[] = tData.turfs || [];
        setTurfs(loadedTurfs);
        setAddons(aData.addons || []);
        if (preselectedTurfId && loadedTurfs.some((t) => t.id === preselectedTurfId)) {
          setSelectedTurfId(preselectedTurfId);
        } else if (loadedTurfs[0]) {
          setSelectedTurfId(loadedTurfs[0].id);
        }
      })
      .finally(() => setLoadingInit(false));
  }, [preselectedTurfId]);

  // Load slots whenever turf/date/duration changes
  useEffect(() => {
    if (!selectedTurfId || !selectedDate) return;
    setSlotsLoading(true);
    setSelectedHour(null);
    fetch(
      `/api/slots?turfId=${encodeURIComponent(
        selectedTurfId
      )}&date=${encodeURIComponent(selectedDate)}&duration=${duration}`,
      { cache: "no-store" }
    )
      .then((r) => r.json())
      .then((d) => {
        setSlots(d.slots || []);
        setHolidayReason(d.holidayReason || null);
        if (d.schedule) {
          setAllow1Hr(d.schedule.allow1Hr);
          setAllow2Hr(d.schedule.allow2Hr);
        }
        if (typeof d.taxPercent === "number") setTaxPercent(d.taxPercent);
        if (d.setting) {
          setRazorpayEnabled(d.setting.razorpayEnabled);
          setPayAtVenueEnabled(d.setting.payAtVenueEnabled);
          if (!d.setting.razorpayEnabled && d.setting.payAtVenueEnabled) {
            setPaymentMethod("PAY_AT_VENUE");
          }
        }
      })
      .finally(() => setSlotsLoading(false));
  }, [selectedTurfId, selectedDate, duration]);

  const selectedTurf = useMemo(
    () => turfs.find((t) => t.id === selectedTurfId) ?? null,
    [turfs, selectedTurfId]
  );

  const selectedSlot = useMemo(
    () => slots.find((s) => s.hour === selectedHour) ?? null,
    [slots, selectedHour]
  );

  const chosenAddonsList = useMemo(
    () =>
      addons
        .filter((a) => (addonQty[a.id] ?? 0) > 0)
        .map((a) => ({
          ...a,
          quantity: addonQty[a.id] ?? 0,
        })),
    [addons, addonQty]
  );

  const baseAmount = selectedSlot?.price ?? 0;
  const addonsAmount = chosenAddonsList.reduce(
    (sum, a) => sum + a.price * a.quantity,
    0
  );
  const subtotal = baseAmount + addonsAmount;
  const taxAmount = Math.round((subtotal * taxPercent) / 100);
  const totalAmount = subtotal + taxAmount;

  const dateChoices = useMemo(() => {
    const today = getTodayDateStr();
    return Array.from({ length: 7 }, (_, i) => addDaysDateStr(today, i));
  }, []);

  const addonCategories = useMemo(() => {
    const cats = new Set(addons.map((a) => a.category));
    return ["All", ...Array.from(cats)];
  }, [addons]);

  const filteredAddons = addons.filter(
    (a) => addonCategory === "All" || a.category === addonCategory
  );

  const adjustQty = (id: string, delta: number) => {
    setAddonQty((prev) => {
      const next = Math.max(0, Math.min(20, (prev[id] ?? 0) + delta));
      return { ...prev, [id]: next };
    });
  };

  const finalizeBooking = async (
    method: "RAZORPAY_TEST" | "PAY_AT_VENUE",
    razorpayPaymentId?: string
  ) => {
    if (!selectedTurf || selectedHour === null) return;
    const vals = getValues();
    setSubmitting(true);
    try {
      const res = await fetch("/api/bookings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          turfId: selectedTurf.id,
          date: selectedDate,
          startHour: selectedHour,
          durationHours: duration,
          customerName: vals.customerName,
          customerPhone: vals.customerPhone,
          customerEmail: vals.customerEmail,
          notes: vals.notes,
          addons: chosenAddonsList.map((a) => ({
            addonId: a.id,
            quantity: a.quantity,
          })),
          paymentMethod: method,
          razorpayPaymentId,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || "Booking failed");
        if (res.status === 409) {
          setStep(3);
        }
        return;
      }

      toast.success(
        `Confirmed ${data.booking.bookingCode}! WhatsApp & Email dispatch logged.`
      );
      router.push(`/bookings/${data.booking.id}/confirmation`);
    } finally {
      setSubmitting(false);
    }
  };

  if (loadingInit) {
    return (
      <div className="mx-auto max-w-6xl px-4 py-12 space-y-6">
        <Skeleton className="h-14 w-full" />
        <div className="grid gap-6 lg:grid-cols-12">
          <Skeleton className="lg:col-span-8 h-96" />
          <Skeleton className="lg:col-span-4 h-72" />
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 pb-28 space-y-8">
      {/* Header + Progress Bar */}
      <div className="space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <Badge variant="lime" className="mb-2">
              Step {step} of {STEPS.length}
            </Badge>
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
              Book Your Turf Slot
            </h1>
          </div>
          <p className="text-xs text-[var(--text-muted)]">
            Instant atomic slot lock • No double-booking
          </p>
        </div>

        {/* 6-step progress bar */}
        <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-4">
          <div className="h-2 w-full overflow-hidden rounded-full bg-[var(--bg-elevated)] mb-4">
            <motion.div
              className="h-full bg-[#A3E635]"
              initial={false}
              animate={{ width: `${(step / STEPS.length) * 100}%` }}
              transition={{ duration: 0.3 }}
            />
          </div>
          <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
            {STEPS.map((label, idx) => {
              const stepNum = idx + 1;
              const done = step > stepNum;
              const active = step === stepNum;
              return (
                <button
                  key={label}
                  type="button"
                  disabled={stepNum > step}
                  onClick={() => {
                    if (stepNum < step) setStep(stepNum);
                  }}
                  className={`flex items-center gap-2 rounded-xl px-2.5 py-2 text-left text-xs font-bold transition-all ${
                    active
                      ? "bg-[#A3E635]/20 text-[#65A30D] dark:text-[#A3E635] border border-[#A3E635]/40"
                      : done
                      ? "text-emerald-500 cursor-pointer hover:bg-[var(--bg-elevated)]"
                      : "text-[var(--text-muted)] opacity-60 cursor-not-allowed"
                  }`}
                >
                  <span
                    className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[11px] font-extrabold ${
                      active
                        ? "bg-[#A3E635] text-[#071109]"
                        : done
                        ? "bg-emerald-500 text-white"
                        : "bg-[var(--bg-elevated)]"
                    }`}
                  >
                    {done ? <Check className="h-3 w-3" /> : stepNum}
                  </span>
                  <span className="truncate">{label}</span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Main Content + Sticky Live Summary */}
      <div className="grid gap-8 lg:grid-cols-12 items-start">
        <div className="lg:col-span-8">
          <AnimatePresence mode="wait">
            {/* STEP 1: TURF & DATE */}
            {step === 1 && (
              <motion.div
                key="step1"
                initial={{ opacity: 0, x: 14 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -14 }}
                className="space-y-6"
              >
                <Card className="p-6 space-y-5">
                  <h2 className="text-xl font-extrabold">
                    1. Choose Your Turf Arena
                  </h2>
                  <div className="grid gap-4 sm:grid-cols-2">
                    {turfs.map((turf) => {
                      const photos = safeJsonParse<string[]>(turf.photos, [
                        "/images/turf-football.jpg",
                      ]);
                      const active = selectedTurfId === turf.id;
                      return (
                        <button
                          key={turf.id}
                          type="button"
                          onClick={() => setSelectedTurfId(turf.id)}
                          className={`group text-left rounded-2xl border-2 overflow-hidden transition-all cursor-pointer ${
                            active
                              ? "border-[#A3E635] bg-[#A3E635]/5 shadow-lg shadow-[#A3E635]/10"
                              : "border-[var(--border-subtle)] bg-[var(--bg-elevated)]/30 hover:border-[#A3E635]/50"
                          }`}
                        >
                          <div className="relative h-36 overflow-hidden">
                            <img
                              src={photos[0]}
                              alt={turf.name}
                              className="h-full w-full object-cover"
                            />
                            <span className="absolute top-2.5 left-2.5 rounded-full bg-black/75 px-2.5 py-0.5 text-[11px] font-bold text-[#A3E635]">
                              {turf.sportType}
                            </span>
                            {active && (
                              <span className="absolute top-2.5 right-2.5 flex h-6 w-6 items-center justify-center rounded-full bg-[#A3E635] text-[#071109]">
                                <Check className="h-4 w-4" />
                              </span>
                            )}
                          </div>
                          <div className="p-4">
                            <p className="font-extrabold text-sm">{turf.name}</p>
                            <p className="text-xs text-[var(--text-muted)]">
                              {turf.size}
                            </p>
                            <div className="mt-2 flex items-center justify-between text-xs">
                              <span className="font-bold text-[#65A30D] dark:text-[#A3E635]">
                                {formatCurrency(turf.pricePerHour)}/hr
                              </span>
                              <span className="text-amber-500 font-semibold">
                                Peak {formatCurrency(turf.peakPricePerHour)}/hr
                              </span>
                            </div>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </Card>

                <Card className="p-6 space-y-4">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <h2 className="text-xl font-extrabold flex items-center gap-2">
                      <Calendar className="h-5 w-5 text-[#A3E635]" /> Select Match
                      Date
                    </h2>
                    <Input
                      type="date"
                      min={getTodayDateStr()}
                      value={selectedDate}
                      onChange={(e) => {
                        if (e.target.value) setSelectedDate(e.target.value);
                      }}
                      className="w-full sm:w-48"
                    />
                  </div>

                  <div className="grid grid-cols-3 sm:grid-cols-7 gap-2">
                    {dateChoices.map((dStr, i) => {
                      const [y, m, d] = dStr.split("-").map(Number);
                      const dt = new Date(y, m - 1, d);
                      const isSel = selectedDate === dStr;
                      return (
                        <button
                          key={dStr}
                          type="button"
                          onClick={() => setSelectedDate(dStr)}
                          className={`rounded-2xl border p-3 text-center transition-all cursor-pointer ${
                            isSel
                              ? "border-[#A3E635] bg-[#A3E635] text-[#071109] shadow-md"
                              : "border-[var(--border-subtle)] bg-[var(--bg-elevated)]/40 hover:border-[#A3E635]/50"
                          }`}
                        >
                          <p className="text-[10px] font-bold uppercase opacity-75">
                            {i === 0
                              ? "Today"
                              : dt.toLocaleDateString("en-US", { weekday: "short" })}
                          </p>
                          <p className="text-lg font-extrabold">{d}</p>
                          <p className="text-[10px] font-semibold opacity-75">
                            {dt.toLocaleDateString("en-US", { month: "short" })}
                          </p>
                        </button>
                      );
                    })}
                  </div>

                  <div className="flex justify-end pt-2">
                    <Button
                      size="lg"
                      disabled={!selectedTurfId || !selectedDate}
                      onClick={() => setStep(2)}
                    >
                      Continue to Duration <ArrowRight className="h-4 w-4" />
                    </Button>
                  </div>
                </Card>
              </motion.div>
            )}

            {/* STEP 2: DURATION */}
            {step === 2 && (
              <motion.div
                key="step2"
                initial={{ opacity: 0, x: 14 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -14 }}
              >
                <Card className="p-6 space-y-6">
                  <div>
                    <h2 className="text-xl font-extrabold flex items-center gap-2">
                      <Timer className="h-5 w-5 text-[#A3E635]" /> 2. Choose Session
                      Duration
                    </h2>
                    <p className="mt-1 text-xs text-[var(--text-muted)]">
                      Pick 1 hour for fast sprints or 2 consecutive hours for full
                      tournaments & squad games.
                    </p>
                  </div>

                  <div className="grid gap-4 sm:grid-cols-2">
                    <button
                      type="button"
                      disabled={!allow1Hr}
                      onClick={() => setDuration(1)}
                      className={`rounded-2xl border-2 p-6 text-left transition-all cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed ${
                        duration === 1
                          ? "border-[#A3E635] bg-[#A3E635]/10"
                          : "border-[var(--border-subtle)] hover:border-[#A3E635]/50"
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-2xl font-extrabold">1 Hour</span>
                        <Badge variant="emerald">60 Mins</Badge>
                      </div>
                      <p className="mt-2 text-xs text-[var(--text-muted)]">
                        Ideal for 5v5 warmups, quick doubles, or evening practice.
                      </p>
                      {selectedTurf && (
                        <p className="mt-4 text-sm font-bold text-[#65A30D] dark:text-[#A3E635]">
                          From {formatCurrency(selectedTurf.pricePerHour)}
                        </p>
                      )}
                    </button>

                    <button
                      type="button"
                      disabled={!allow2Hr}
                      onClick={() => setDuration(2)}
                      className={`rounded-2xl border-2 p-6 text-left transition-all cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed ${
                        duration === 2
                          ? "border-[#A3E635] bg-[#A3E635]/10"
                          : "border-[var(--border-subtle)] hover:border-[#A3E635]/50"
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-2xl font-extrabold">2 Hours</span>
                        <Badge variant="lime">120 Mins • Popular</Badge>
                      </div>
                      <p className="mt-2 text-xs text-[var(--text-muted)]">
                        Requires two consecutive free hours. Best for full 7v7 or
                        cricket matches.
                      </p>
                      {selectedTurf && (
                        <p className="mt-4 text-sm font-bold text-[#65A30D] dark:text-[#A3E635]">
                          From {formatCurrency(selectedTurf.pricePerHour * 2)}
                        </p>
                      )}
                    </button>
                  </div>

                  <div className="flex items-center justify-between pt-4 border-t border-[var(--border-subtle)]">
                    <Button variant="outline" onClick={() => setStep(1)}>
                      <ArrowLeft className="h-4 w-4" /> Back
                    </Button>
                    <Button size="lg" onClick={() => setStep(3)}>
                      View Available Slots <ArrowRight className="h-4 w-4" />
                    </Button>
                  </div>
                </Card>
              </motion.div>
            )}

            {/* STEP 3: TIME SLOT GRID */}
            {step === 3 && (
              <motion.div
                key="step3"
                initial={{ opacity: 0, x: 14 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -14 }}
              >
                <Card className="p-6 space-y-6">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div>
                      <h2 className="text-xl font-extrabold flex items-center gap-2">
                        <Clock className="h-5 w-5 text-[#A3E635]" /> 3. Pick a{" "}
                        {duration}-Hour Slot
                      </h2>
                      <p className="text-xs text-[var(--text-muted)]">
                        {selectedTurf?.name} • {formatReadableDate(selectedDate)}
                      </p>
                    </div>
                    <div className="flex flex-wrap gap-3 text-[11px] font-semibold">
                      <span className="inline-flex items-center gap-1.5">
                        <span className="h-3 w-3 rounded bg-emerald-500/40 border border-emerald-500" />
                        Available
                      </span>
                      <span className="inline-flex items-center gap-1.5">
                        <span className="h-3 w-3 rounded bg-[#A3E635]" />
                        Selected
                      </span>
                      <span className="inline-flex items-center gap-1.5">
                        <span className="h-3 w-3 rounded bg-zinc-500/30 border border-zinc-500/40" />
                        Booked / Disabled
                      </span>
                    </div>
                  </div>

                  {holidayReason && (
                    <div className="rounded-2xl border border-amber-500/40 bg-amber-500/10 p-4 text-sm font-semibold text-amber-400">
                      Notice: {holidayReason}
                    </div>
                  )}

                  {slotsLoading ? (
                    <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
                      {Array.from({ length: 12 }).map((_, i) => (
                        <Skeleton key={i} className="h-24 w-full" />
                      ))}
                    </div>
                  ) : (
                    <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
                      {slots.map((slot) => {
                        const isAvail = slot.status === "AVAILABLE";
                        const isSel = selectedHour === slot.hour;
                        return (
                          <motion.button
                            key={slot.hour}
                            type="button"
                            whileTap={isAvail ? { scale: 0.96 } : undefined}
                            disabled={!isAvail}
                            onClick={() => setSelectedHour(slot.hour)}
                            className={`relative rounded-2xl border p-3.5 text-left transition-all ${
                              isSel
                                ? "border-[#A3E635] bg-[#A3E635] text-[#071109] shadow-lg lime-glow cursor-pointer"
                                : isAvail
                                ? "border-emerald-500/40 bg-emerald-500/10 hover:bg-emerald-500/20 hover:border-emerald-400 cursor-pointer"
                                : "border-zinc-500/20 bg-zinc-500/10 text-zinc-500 opacity-55 cursor-not-allowed"
                            }`}
                          >
                            <div className="flex items-center justify-between gap-1">
                              <span className="text-xs font-extrabold">
                                {formatHour(slot.hour)}
                              </span>
                              {slot.isPeak && (
                                <span
                                  className={`inline-flex items-center gap-0.5 rounded-full px-1.5 py-0.5 text-[10px] font-bold ${
                                    isSel
                                      ? "bg-[#071109]/15 text-[#071109]"
                                      : "bg-amber-500/20 text-amber-500"
                                  }`}
                                >
                                  <Flame className="h-2.5 w-2.5" /> Peak
                                </span>
                              )}
                            </div>

                            <p className="text-[11px] opacity-80 mt-0.5">
                              to {formatHour(slot.hour + duration)}
                            </p>

                            <p className="mt-2 text-sm font-extrabold">
                              {isAvail
                                ? formatCurrency(slot.price)
                                : slot.status === "BOOKED"
                                ? "Booked"
                                : slot.status === "BLOCKED"
                                ? "Blocked"
                                : slot.status === "UNAVAILABLE_2HR"
                                ? "1h Only"
                                : "Passed"}
                            </p>
                          </motion.button>
                        );
                      })}
                    </div>
                  )}

                  <div className="flex items-center justify-between pt-4 border-t border-[var(--border-subtle)]">
                    <Button variant="outline" onClick={() => setStep(2)}>
                      <ArrowLeft className="h-4 w-4" /> Back
                    </Button>
                    <Button
                      size="lg"
                      disabled={selectedHour === null}
                      onClick={() => setStep(4)}
                    >
                      Continue to Drinks & Snacks{" "}
                      <ArrowRight className="h-4 w-4" />
                    </Button>
                  </div>
                </Card>
              </motion.div>
            )}

            {/* STEP 4: ADD-ONS (DRINKS & SNACKS) */}
            {step === 4 && (
              <motion.div
                key="step4"
                initial={{ opacity: 0, x: 14 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -14 }}
              >
                <Card className="p-6 space-y-6">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div>
                      <Badge variant="lime" className="mb-1.5">
                        Optional Refreshments
                      </Badge>
                      <h2 className="text-xl font-extrabold flex items-center gap-2">
                        <Coffee className="h-5 w-5 text-[#A3E635]" /> 4. Add
                        Drinks & Snacks
                      </h2>
                      <p className="text-xs text-[var(--text-muted)]">
                        Delivered chilled or piping hot directly to your turf at{" "}
                        {selectedHour !== null ? formatHour(selectedHour) : "slot time"}.
                      </p>
                    </div>
                    <Button variant="ghost" size="sm" onClick={() => setStep(5)}>
                      Skip Add-ons →
                    </Button>
                  </div>

                  {/* Category Tabs */}
                  <div className="flex flex-wrap gap-2">
                    {addonCategories.map((cat) => (
                      <button
                        key={cat}
                        type="button"
                        onClick={() => setAddonCategory(cat)}
                        className={`rounded-full px-3.5 py-1.5 text-xs font-bold cursor-pointer transition-all ${
                          addonCategory === cat
                            ? "bg-[#A3E635] text-[#071109]"
                            : "bg-[var(--bg-elevated)] text-[var(--text-muted)]"
                        }`}
                      >
                        {cat}
                      </button>
                    ))}
                  </div>

                  <div className="grid gap-4 sm:grid-cols-2">
                    {filteredAddons.map((addon) => {
                      const qty = addonQty[addon.id] ?? 0;
                      return (
                        <div
                          key={addon.id}
                          className={`flex items-center gap-3.5 rounded-2xl border p-3.5 transition-all ${
                            qty > 0
                              ? "border-[#A3E635] bg-[#A3E635]/5"
                              : "border-[var(--border-subtle)] bg-[var(--bg-elevated)]/30"
                          }`}
                        >
                          <img
                            src={addon.image}
                            alt={addon.name}
                            className="h-16 w-16 rounded-xl object-cover shrink-0"
                          />
                          <div className="flex-1 min-w-0">
                            <p className="text-sm font-bold truncate">
                              {addon.name}
                            </p>
                            <p className="text-[11px] text-[var(--text-muted)] line-clamp-1">
                              {addon.description}
                            </p>
                            <p className="mt-1 text-sm font-extrabold text-[#65A30D] dark:text-[#A3E635]">
                              {formatCurrency(addon.price)}
                            </p>
                          </div>

                          <div className="flex items-center gap-2 shrink-0">
                            <button
                              type="button"
                              aria-label={`Decrease ${addon.name}`}
                              onClick={() => adjustQty(addon.id, -1)}
                              className="flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-card)] hover:bg-[var(--bg-elevated)] cursor-pointer"
                            >
                              <Minus className="h-3.5 w-3.5" />
                            </button>
                            <span className="w-5 text-center text-sm font-extrabold">
                              {qty}
                            </span>
                            <button
                              type="button"
                              aria-label={`Increase ${addon.name}`}
                              onClick={() => adjustQty(addon.id, 1)}
                              className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#A3E635] text-[#071109] hover:bg-[#bef264] cursor-pointer"
                            >
                              <Plus className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  <div className="flex items-center justify-between pt-4 border-t border-[var(--border-subtle)]">
                    <Button variant="outline" onClick={() => setStep(3)}>
                      <ArrowLeft className="h-4 w-4" /> Back
                    </Button>
                    <Button size="lg" onClick={() => setStep(5)}>
                      Review Summary <ArrowRight className="h-4 w-4" />
                    </Button>
                  </div>
                </Card>
              </motion.div>
            )}

            {/* STEP 5: SUMMARY & PLAYER DETAILS */}
            {step === 5 && (
              <motion.div
                key="step5"
                initial={{ opacity: 0, x: 14 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -14 }}
              >
                <Card className="p-6 space-y-6">
                  <h2 className="text-xl font-extrabold">
                    5. Booking Summary & Player Details
                  </h2>

                  <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/40 p-4 space-y-2 text-sm">
                    <div className="flex justify-between">
                      <span className="text-[var(--text-muted)]">Turf</span>
                      <span className="font-bold">{selectedTurf?.name}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-[var(--text-muted)]">Date & Time</span>
                      <span className="font-bold">
                        {formatReadableDate(selectedDate)} •{" "}
                        {selectedHour !== null &&
                          formatSlotRange(selectedHour, duration)}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-[var(--text-muted)]">
                        Turf Charge ({duration}h)
                      </span>
                      <span className="font-bold">{formatCurrency(baseAmount)}</span>
                    </div>
                    {chosenAddonsList.length > 0 && (
                      <div className="pt-2 border-t border-[var(--border-subtle)] space-y-1">
                        <p className="text-xs font-bold uppercase text-[var(--text-muted)]">
                          Courtside Add-ons
                        </p>
                        {chosenAddonsList.map((a) => (
                          <div key={a.id} className="flex justify-between text-xs">
                            <span>
                              {a.name} × {a.quantity}
                            </span>
                            <span className="font-semibold">
                              {formatCurrency(a.price * a.quantity)}
                            </span>
                          </div>
                        ))}
                      </div>
                    )}
                    <div className="flex justify-between pt-2 border-t border-[var(--border-subtle)]">
                      <span className="text-[var(--text-muted)]">
                        GST / Tax ({taxPercent}%)
                      </span>
                      <span className="font-bold">{formatCurrency(taxAmount)}</span>
                    </div>
                    <div className="flex justify-between text-base font-extrabold pt-1">
                      <span>Total Payable</span>
                      <span className="text-[#65A30D] dark:text-[#A3E635]">
                        {formatCurrency(totalAmount)}
                      </span>
                    </div>
                  </div>

                  <form
                    onSubmit={handleSubmit(() => setStep(6))}
                    className="space-y-4"
                  >
                    <div className="grid gap-4 sm:grid-cols-2">
                      <div className="space-y-1.5">
                        <Label htmlFor="customerName">Player / Captain Name *</Label>
                        <Input
                          id="customerName"
                          placeholder="Rahul Verma"
                          {...register("customerName")}
                        />
                        {errors.customerName && (
                          <p className="text-xs text-red-500">
                            {errors.customerName.message}
                          </p>
                        )}
                      </div>
                      <div className="space-y-1.5">
                        <Label htmlFor="customerPhone">Phone / WhatsApp *</Label>
                        <Input
                          id="customerPhone"
                          placeholder="+91 98765 43210"
                          {...register("customerPhone")}
                        />
                        {errors.customerPhone && (
                          <p className="text-xs text-red-500">
                            {errors.customerPhone.message}
                          </p>
                        )}
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <Label htmlFor="customerEmail">
                        Email (for confirmation receipt)
                      </Label>
                      <Input
                        id="customerEmail"
                        type="email"
                        placeholder="you@example.com"
                        {...register("customerEmail")}
                      />
                      {errors.customerEmail && (
                        <p className="text-xs text-red-500">
                          {errors.customerEmail.message}
                        </p>
                      )}
                    </div>

                    <div className="space-y-1.5">
                      <Label htmlFor="notes">Notes / Special Requests</Label>
                      <Textarea
                        id="notes"
                        placeholder="Need bibs, football, or deliver cold coffee 15 mins into match..."
                        {...register("notes")}
                      />
                    </div>

                    <div className="flex items-center justify-between pt-4 border-t border-[var(--border-subtle)]">
                      <Button
                        type="button"
                        variant="outline"
                        onClick={() => setStep(4)}
                      >
                        <ArrowLeft className="h-4 w-4" /> Back
                      </Button>
                      <Button type="submit" size="lg">
                        Proceed to Payment <ArrowRight className="h-4 w-4" />
                      </Button>
                    </div>
                  </form>
                </Card>
              </motion.div>
            )}

            {/* STEP 6: PAYMENT */}
            {step === 6 && (
              <motion.div
                key="step6"
                initial={{ opacity: 0, x: 14 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -14 }}
              >
                <Card className="p-6 space-y-6">
                  <div>
                    <h2 className="text-xl font-extrabold">
                      6. Choose Payment Method
                    </h2>
                    <p className="text-xs text-[var(--text-muted)] mt-1">
                      Complete your reservation with Razorpay Test Mode or pay on
                      arrival at the turf reception.
                    </p>
                  </div>

                  <div className="grid gap-4 sm:grid-cols-2">
                    {razorpayEnabled && (
                      <button
                        type="button"
                        onClick={() => setPaymentMethod("RAZORPAY_TEST")}
                        className={`rounded-2xl border-2 p-5 text-left transition-all cursor-pointer ${
                          paymentMethod === "RAZORPAY_TEST"
                            ? "border-[#A3E635] bg-[#A3E635]/10"
                            : "border-[var(--border-subtle)]"
                        }`}
                      >
                        <div className="flex items-center justify-between">
                          <CreditCard className="h-6 w-6 text-[#A3E635]" />
                          <Badge variant="lime">Instant Confirm</Badge>
                        </div>
                        <p className="mt-3 font-extrabold text-base">
                          Razorpay (Test Mode)
                        </p>
                        <p className="mt-1 text-xs text-[var(--text-muted)]">
                          Simulated UPI / Card checkout with instant digital receipt.
                        </p>
                      </button>
                    )}

                    {payAtVenueEnabled && (
                      <button
                        type="button"
                        onClick={() => setPaymentMethod("PAY_AT_VENUE")}
                        className={`rounded-2xl border-2 p-5 text-left transition-all cursor-pointer ${
                          paymentMethod === "PAY_AT_VENUE"
                            ? "border-[#A3E635] bg-[#A3E635]/10"
                            : "border-[var(--border-subtle)]"
                        }`}
                      >
                        <div className="flex items-center justify-between">
                          <Store className="h-6 w-6 text-emerald-500" />
                          <Badge variant="emerald">Zero Upfront</Badge>
                        </div>
                        <p className="mt-3 font-extrabold text-base">
                          Pay at Venue
                        </p>
                        <p className="mt-1 text-xs text-[var(--text-muted)]">
                          Lock your slot now and pay via Cash or UPI at the arena desk.
                        </p>
                      </button>
                    )}
                  </div>

                  <div className="rounded-2xl bg-[var(--bg-elevated)]/60 p-4 flex items-center justify-between">
                    <span className="text-sm font-semibold">Final Amount</span>
                    <span className="text-2xl font-extrabold text-[#65A30D] dark:text-[#A3E635]">
                      {formatCurrency(totalAmount)}
                    </span>
                  </div>

                  <div className="flex items-center justify-between pt-4 border-t border-[var(--border-subtle)]">
                    <Button variant="outline" onClick={() => setStep(5)}>
                      <ArrowLeft className="h-4 w-4" /> Back
                    </Button>
                    {paymentMethod === "RAZORPAY_TEST" ? (
                      <Button
                        size="lg"
                        className="lime-glow"
                        disabled={submitting}
                        onClick={() => setRzpOpen(true)}
                      >
                        <Sparkles className="h-4 w-4" />
                        Pay {formatCurrency(totalAmount)} (Test Mode)
                      </Button>
                    ) : (
                      <Button
                        size="lg"
                        className="lime-glow"
                        disabled={submitting}
                        onClick={() => finalizeBooking("PAY_AT_VENUE")}
                      >
                        {submitting
                          ? "Locking Slot..."
                          : "Confirm & Pay at Venue"}
                      </Button>
                    )}
                  </div>
                </Card>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Sticky Sidebar Summary */}
        <div className="lg:col-span-4">
          <Card className="sticky top-24 p-5 space-y-4">
            <div className="flex items-center justify-between border-b border-[var(--border-subtle)] pb-3">
              <h3 className="font-extrabold text-base">Live Booking Pass</h3>
              <ShieldCheck className="h-5 w-5 text-[#A3E635]" />
            </div>

            {selectedTurf ? (
              <div className="space-y-3 text-sm">
                <div>
                  <p className="text-xs text-[var(--text-muted)]">Arena</p>
                  <p className="font-bold">{selectedTurf.name}</p>
                  <p className="text-xs text-[#65A30D] dark:text-[#A3E635]">
                    {selectedTurf.sportType} • {selectedTurf.size}
                  </p>
                </div>

                <div className="grid grid-cols-2 gap-2 rounded-xl bg-[var(--bg-elevated)]/60 p-3 text-xs">
                  <div>
                    <p className="text-[var(--text-muted)]">Date</p>
                    <p className="font-bold">{formatReadableDate(selectedDate)}</p>
                  </div>
                  <div>
                    <p className="text-[var(--text-muted)]">Duration</p>
                    <p className="font-bold">{duration} Hour(s)</p>
                  </div>
                </div>

                {selectedHour !== null && (
                  <div className="rounded-xl border border-[#A3E635]/30 bg-[#A3E635]/10 p-3 text-xs">
                    <p className="text-[var(--text-muted)]">Selected Slot</p>
                    <p className="font-extrabold text-sm">
                      {formatSlotRange(selectedHour, duration)}
                    </p>
                  </div>
                )}

                {chosenAddonsList.length > 0 && (
                  <div className="space-y-1.5 border-t border-[var(--border-subtle)] pt-3 text-xs">
                    <p className="font-bold text-[var(--text-muted)]">
                      Refreshments ({chosenAddonsList.reduce((s, a) => s + a.quantity, 0)})
                    </p>
                    {chosenAddonsList.map((a) => (
                      <div key={a.id} className="flex justify-between">
                        <span>
                          {a.name} × {a.quantity}
                        </span>
                        <span className="font-semibold">
                          {formatCurrency(a.price * a.quantity)}
                        </span>
                      </div>
                    ))}
                  </div>
                )}

                <div className="border-t border-[var(--border-subtle)] pt-3 space-y-1.5 text-xs">
                  <div className="flex justify-between text-[var(--text-muted)]">
                    <span>Turf Fee</span>
                    <span>{formatCurrency(baseAmount)}</span>
                  </div>
                  <div className="flex justify-between text-[var(--text-muted)]">
                    <span>Add-ons</span>
                    <span>{formatCurrency(addonsAmount)}</span>
                  </div>
                  <div className="flex justify-between text-[var(--text-muted)]">
                    <span>GST ({taxPercent}%)</span>
                    <span>{formatCurrency(taxAmount)}</span>
                  </div>
                  <div className="flex justify-between text-base font-extrabold pt-2 border-t border-[var(--border-subtle)]">
                    <span>Total</span>
                    <span className="text-[#65A30D] dark:text-[#A3E635]">
                      {formatCurrency(totalAmount)}
                    </span>
                  </div>
                </div>
              </div>
            ) : (
              <p className="text-xs text-[var(--text-muted)]">
                Select a turf to begin.
              </p>
            )}
          </Card>
        </div>
      </div>

      <RazorpayTestModal
        open={rzpOpen}
        onOpenChange={setRzpOpen}
        amount={totalAmount}
        title={`${selectedTurf?.name || "TurfZone"} (${duration}h)`}
        customerName={getValues("customerName") || "Player"}
        customerPhone={getValues("customerPhone") || ""}
        onSuccess={(paymentId) => finalizeBooking("RAZORPAY_TEST", paymentId)}
      />
    </div>
  );
}

export default function BookPage() {
  return (
    <Suspense fallback={<div className="p-12 text-center text-sm">Loading booking wizard...</div>}>
      <BookingWizardContent />
    </Suspense>
  );
}
