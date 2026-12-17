"use client";

import React, { Suspense, useCallback, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import * as Dialog from "@radix-ui/react-dialog";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { toast } from "sonner";
import {
  Calendar,
  CheckCircle2,
  ShieldCheck,
  Trophy,
  Users,
  X,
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
import { formatCurrency, formatReadableDate } from "@/lib/utils";

interface TournamentItem {
  id: string;
  name: string;
  sport: string;
  date: string;
  time: string;
  entryFee: number;
  maxTeams: number;
  prizePool: string;
  rules: string;
  image: string;
  status: string;
  registeredCount: number;
  slotsLeft: number;
  myRegistration: {
    id: string;
    teamName: string;
    approvalStatus: string;
    paymentStatus: string;
  } | null;
}

const regSchema = z.object({
  teamName: z.string().min(2, "Team name required"),
  captainName: z.string().min(2, "Captain name required"),
  playersText: z.string().min(3, "Enter player names (comma-separated)"),
  phone: z.string().min(8, "Valid phone required"),
  email: z.string().email("Valid email required"),
});

type RegForm = z.infer<typeof regSchema>;

function TournamentsContent() {
  const searchParams = useSearchParams();
  const initialRegId = searchParams.get("register");
  const { user } = useAuth();

  const [tournaments, setTournaments] = useState<TournamentItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTourney, setActiveTourney] = useState<TournamentItem | null>(null);
  const [paymentMethod, setPaymentMethod] = useState<
    "RAZORPAY_TEST" | "PAY_AT_VENUE"
  >("RAZORPAY_TEST");
  const [rzpOpen, setRzpOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const {
    register,
    handleSubmit,
    getValues,
    setValue,
    reset,
    formState: { errors },
  } = useForm<RegForm>({
    resolver: zodResolver(regSchema),
  });

  const loadTournaments = useCallback(async () => {
    try {
      const res = await fetch("/api/tournaments", { cache: "no-store" });
      const d = await res.json();
      const list: TournamentItem[] = d.tournaments || [];
      setTournaments(list);
      if (initialRegId) {
        const match = list.find((t) => t.id === initialRegId);
        if (match && match.slotsLeft > 0) setActiveTourney(match);
      }
    } finally {
      setLoading(false);
    }
  }, [initialRegId]);

  useEffect(() => {
    loadTournaments();
  }, [loadTournaments]);

  useEffect(() => {
    if (user) {
      setValue("captainName", user.name);
      setValue("email", user.email);
    }
  }, [user, setValue]);

  const submitRegistration = async (method: "RAZORPAY_TEST" | "PAY_AT_VENUE") => {
    if (!activeTourney) return;
    const vals = getValues();
    const playersList = vals.playersText
      .split(/[,\n]+/)
      .map((s) => s.trim())
      .filter(Boolean);

    setSubmitting(true);
    try {
      const res = await fetch("/api/tournaments/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          tournamentId: activeTourney.id,
          teamName: vals.teamName,
          captainName: vals.captainName,
          playersList,
          phone: vals.phone,
          email: vals.email,
          paymentMethod: method,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || "Registration failed");
        return;
      }
      toast.success(
        `Squad "${vals.teamName}" registered! Approval status: PENDING.`
      );
      setActiveTourney(null);
      reset();
      await loadTournaments();
    } finally {
      setSubmitting(false);
    }
  };

  const onFormValid = () => {
    if (paymentMethod === "RAZORPAY_TEST") {
      setRzpOpen(true);
    } else {
      submitRegistration("PAY_AT_VENUE");
    }
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8 pb-24 space-y-8">
      <div>
        <Badge variant="amber" className="mb-3">
          Leagues & Knockouts
        </Badge>
        <h1 className="text-3xl font-extrabold tracking-tight sm:text-4xl">
          TurfZone Tournaments
        </h1>
        <p className="mt-2 text-sm text-[var(--text-muted)] max-w-2xl">
          Compete under the floodlights for cash prizes, trophies, and bragging
          rights. Register your squad online and track approval status in real
          time.
        </p>
      </div>

      {loading ? (
        <div className="grid gap-6 md:grid-cols-3">
          {[1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-96" />
          ))}
        </div>
      ) : (
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {tournaments.map((t) => {
            const fillPct = Math.min(
              100,
              Math.round((t.registeredCount / t.maxTeams) * 100)
            );
            return (
              <Card key={t.id} className="overflow-hidden flex flex-col">
                <div className="relative h-48 overflow-hidden">
                  <img
                    src={t.image}
                    alt={t.name}
                    className="h-full w-full object-cover"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/20 to-transparent" />
                  <div className="absolute top-3 left-3 flex gap-2">
                    <span className="rounded-full bg-[#A3E635] px-3 py-0.5 text-xs font-extrabold text-[#071109]">
                      {t.sport}
                    </span>
                    <span className="rounded-full bg-black/75 px-2.5 py-0.5 text-xs font-semibold text-white">
                      {t.status}
                    </span>
                  </div>
                  <div className="absolute bottom-3 left-4 right-4 text-white">
                    <p className="text-xs font-bold text-[#A3E635] flex items-center gap-1">
                      <Trophy className="h-3.5 w-3.5" /> Prize: {t.prizePool}
                    </p>
                    <h2 className="text-lg font-extrabold leading-snug mt-0.5">
                      {t.name}
                    </h2>
                  </div>
                </div>

                <div className="p-5 flex-1 flex flex-col justify-between gap-4">
                  <div className="space-y-3">
                    <div className="flex items-center justify-between text-xs">
                      <span className="inline-flex items-center gap-1.5 text-[var(--text-muted)]">
                        <Calendar className="h-3.5 w-3.5 text-[#A3E635]" />
                        {formatReadableDate(t.date)} • {t.time}
                      </span>
                      <span className="font-extrabold text-sm">
                        {formatCurrency(t.entryFee)}
                      </span>
                    </div>

                    <p className="text-xs text-[var(--text-muted)] leading-relaxed">
                      {t.rules}
                    </p>

                    <div className="space-y-1.5">
                      <div className="flex justify-between text-xs font-semibold">
                        <span className="inline-flex items-center gap-1">
                          <Users className="h-3.5 w-3.5 text-[#A3E635]" />
                          {t.registeredCount}/{t.maxTeams} Teams
                        </span>
                        <span className="text-[#65A30D] dark:text-[#A3E635]">
                          {t.slotsLeft} slots left
                        </span>
                      </div>
                      <div className="h-2 w-full rounded-full bg-[var(--bg-elevated)] overflow-hidden">
                        <div
                          className="h-full bg-[#A3E635]"
                          style={{ width: `${fillPct}%` }}
                        />
                      </div>
                    </div>
                  </div>

                  {t.myRegistration ? (
                    <div className="rounded-2xl border border-[#A3E635]/40 bg-[#A3E635]/10 p-3 text-xs space-y-1">
                      <div className="flex items-center justify-between font-bold">
                        <span className="inline-flex items-center gap-1">
                          <CheckCircle2 className="h-4 w-4 text-[#A3E635]" />
                          Registered: {t.myRegistration.teamName}
                        </span>
                        <Badge
                          variant={
                            t.myRegistration.approvalStatus === "APPROVED"
                              ? "emerald"
                              : t.myRegistration.approvalStatus === "REJECTED"
                              ? "red"
                              : "amber"
                          }
                        >
                          {t.myRegistration.approvalStatus}
                        </Badge>
                      </div>
                      <p className="text-[11px] text-[var(--text-muted)]">
                        Payment:{" "}
                        {t.myRegistration.paymentStatus.replaceAll("_", " ")}
                      </p>
                    </div>
                  ) : (
                    <Button
                      disabled={t.slotsLeft === 0}
                      onClick={() => setActiveTourney(t)}
                      className="w-full"
                    >
                      {t.slotsLeft === 0 ? "Tournament Full" : "Register Team"}
                    </Button>
                  )}
                </div>
              </Card>
            );
          })}
        </div>
      )}

      {/* Registration Modal */}
      <Dialog.Root
        open={Boolean(activeTourney)}
        onOpenChange={(o) => !o && setActiveTourney(null)}
      >
        <Dialog.Portal>
          <Dialog.Overlay className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm" />
          <Dialog.Content className="fixed left-1/2 top-1/2 z-50 w-[94vw] max-w-lg max-h-[90vh] overflow-y-auto -translate-x-1/2 -translate-y-1/2 rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-6 shadow-2xl space-y-5">
            <div className="flex items-start justify-between gap-2">
              <div>
                <Badge variant="lime" className="mb-1">
                  Team Registration
                </Badge>
                <Dialog.Title className="text-xl font-extrabold">
                  {activeTourney?.name}
                </Dialog.Title>
                <p className="text-xs text-[var(--text-muted)]">
                  Entry Fee:{" "}
                  {activeTourney ? formatCurrency(activeTourney.entryFee) : ""}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setActiveTourney(null)}
                className="rounded-lg p-1.5 hover:bg-[var(--bg-elevated)] cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleSubmit(onFormValid)} className="space-y-4">
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="space-y-1">
                  <Label>Team Name *</Label>
                  <Input
                    placeholder="Indiranagar Wolves"
                    {...register("teamName")}
                  />
                  {errors.teamName && (
                    <p className="text-xs text-red-500">
                      {errors.teamName.message}
                    </p>
                  )}
                </div>
                <div className="space-y-1">
                  <Label>Captain Name *</Label>
                  <Input
                    placeholder="Rahul Verma"
                    {...register("captainName")}
                  />
                  {errors.captainName && (
                    <p className="text-xs text-red-500">
                      {errors.captainName.message}
                    </p>
                  )}
                </div>
              </div>

              <div className="space-y-1">
                <Label>Players List (comma separated) *</Label>
                <Textarea
                  placeholder="Rahul, Arjun, Karthik, Dev, Sahil, Vikram, Rohan"
                  {...register("playersText")}
                />
                {errors.playersText && (
                  <p className="text-xs text-red-500">
                    {errors.playersText.message}
                  </p>
                )}
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div className="space-y-1">
                  <Label>Phone *</Label>
                  <Input placeholder="+91 98765 43210" {...register("phone")} />
                  {errors.phone && (
                    <p className="text-xs text-red-500">
                      {errors.phone.message}
                    </p>
                  )}
                </div>
                <div className="space-y-1">
                  <Label>Email *</Label>
                  <Input
                    type="email"
                    placeholder="captain@team.com"
                    {...register("email")}
                  />
                  {errors.email && (
                    <p className="text-xs text-red-500">
                      {errors.email.message}
                    </p>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setPaymentMethod("RAZORPAY_TEST")}
                  className={`rounded-xl border p-3 text-left text-xs font-bold cursor-pointer ${
                    paymentMethod === "RAZORPAY_TEST"
                      ? "border-[#A3E635] bg-[#A3E635]/10"
                      : "border-[var(--border-subtle)]"
                  }`}
                >
                  Razorpay (Test Mode)
                </button>
                <button
                  type="button"
                  onClick={() => setPaymentMethod("PAY_AT_VENUE")}
                  className={`rounded-xl border p-3 text-left text-xs font-bold cursor-pointer ${
                    paymentMethod === "PAY_AT_VENUE"
                      ? "border-[#A3E635] bg-[#A3E635]/10"
                      : "border-[var(--border-subtle)]"
                  }`}
                >
                  Pay at Venue
                </button>
              </div>

              <Button type="submit" className="w-full" disabled={submitting}>
                <ShieldCheck className="h-4 w-4" />
                {submitting
                  ? "Submitting..."
                  : paymentMethod === "RAZORPAY_TEST"
                  ? `Pay ${formatCurrency(activeTourney?.entryFee ?? 0)} & Register`
                  : "Confirm Team Registration"}
              </Button>
            </form>
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>

      <RazorpayTestModal
        open={rzpOpen}
        onOpenChange={setRzpOpen}
        amount={activeTourney?.entryFee ?? 0}
        title={`Tournament: ${activeTourney?.name ?? ""}`}
        customerName={getValues("captainName") || "Captain"}
        customerPhone={getValues("phone") || ""}
        onSuccess={() => submitRegistration("RAZORPAY_TEST")}
      />
    </div>
  );
}

export default function TournamentsPage() {
  return (
    <Suspense fallback={<div className="p-12 text-center text-sm">Loading tournaments...</div>}>
      <TournamentsContent />
    </Suspense>
  );
}
