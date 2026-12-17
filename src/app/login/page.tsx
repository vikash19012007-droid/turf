"use client";

import React, { Suspense, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { toast } from "sonner";
import { Lock, Mail, Phone, Shield } from "lucide-react";
import { useAuth } from "@/components/providers";
import { Badge, Button, Card, Input, Label } from "@/components/ui/primitives";

const passwordSchema = z.object({
  email: z.string().email("Valid email required"),
  password: z.string().min(4, "Password required"),
});

type PasswordForm = z.infer<typeof passwordSchema>;

function LoginContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const redirect = searchParams.get("redirect") || "/";
  const { refreshUser } = useAuth();

  const [mode, setMode] = useState<"password" | "otp">("password");
  const [phone, setPhone] = useState("");
  const [otpSent, setOtpSent] = useState(false);
  const [otp, setOtp] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<PasswordForm>({
    resolver: zodResolver(passwordSchema),
  });

  const onPasswordSubmit = async (values: PasswordForm) => {
    setSubmitting(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ mode: "password", ...values }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || "Login failed");
        return;
      }
      await refreshUser();
      toast.success(`Welcome back, ${data.user.name}!`);
      router.push(data.user.role === "ADMIN" && redirect === "/" ? "/admin" : redirect);
      router.refresh();
    } finally {
      setSubmitting(false);
    }
  };

  const handleOtpLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!otpSent) {
      if (phone.trim().length < 8) {
        toast.error("Enter a valid phone number");
        return;
      }
      setOtpSent(true);
      toast.info("Demo OTP sent! Use code 123456");
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ mode: "otp", phone, otp }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || "OTP verification failed");
        return;
      }
      await refreshUser();
      toast.success(`Signed in as ${data.user.name}`);
      router.push(redirect);
      router.refresh();
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto flex min-h-[78vh] max-w-md items-center px-4 py-12">
      <Card className="w-full p-6 sm:p-8 space-y-6">
        <div className="space-y-2 text-center">
          <Badge variant="lime" className="mx-auto">
            Player Sign In
          </Badge>
          <h1 className="text-2xl font-extrabold tracking-tight">
            Welcome Back to TurfZone
          </h1>
          <p className="text-xs text-[var(--text-muted)]">
            Manage bookings, reschedule slots & join tournaments
          </p>
        </div>

        {/* Mode Toggle */}
        <div className="grid grid-cols-2 gap-2 rounded-xl bg-[var(--bg-elevated)] p-1">
          <button
            type="button"
            onClick={() => setMode("password")}
            className={`rounded-lg py-2 text-xs font-bold transition-all cursor-pointer ${
              mode === "password"
                ? "bg-[#A3E635] text-[#071109] shadow"
                : "text-[var(--text-muted)]"
            }`}
          >
            Email & Password
          </button>
          <button
            type="button"
            onClick={() => setMode("otp")}
            className={`rounded-lg py-2 text-xs font-bold transition-all cursor-pointer ${
              mode === "otp"
                ? "bg-[#A3E635] text-[#071109] shadow"
                : "text-[var(--text-muted)]"
            }`}
          >
            Phone OTP
          </button>
        </div>

        {mode === "password" ? (
          <form onSubmit={handleSubmit(onPasswordSubmit)} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="email">Email Address</Label>
              <div className="relative">
                <Mail className="absolute left-3.5 top-3.5 h-4 w-4 text-[var(--text-muted)]" />
                <Input
                  id="email"
                  type="email"
                  placeholder="you@example.com"
                  className="pl-10"
                  {...register("email")}
                />
              </div>
              {errors.email && (
                <p className="text-xs text-red-500">{errors.email.message}</p>
              )}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="password">Password</Label>
              <div className="relative">
                <Lock className="absolute left-3.5 top-3.5 h-4 w-4 text-[var(--text-muted)]" />
                <Input
                  id="password"
                  type="password"
                  placeholder="••••••••"
                  className="pl-10"
                  {...register("password")}
                />
              </div>
              {errors.password && (
                <p className="text-xs text-red-500">{errors.password.message}</p>
              )}
            </div>

            <Button type="submit" className="w-full" disabled={submitting}>
              {submitting ? "Signing in..." : "Sign In"}
            </Button>
          </form>
        ) : (
          <form onSubmit={handleOtpLogin} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="phone">Phone Number</Label>
              <div className="relative">
                <Phone className="absolute left-3.5 top-3.5 h-4 w-4 text-[var(--text-muted)]" />
                <Input
                  id="phone"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="pl-10"
                  placeholder="+91 98765 43210"
                />
              </div>
            </div>

            {otpSent && (
              <div className="space-y-1.5">
                <Label htmlFor="otp">6-Digit OTP (Demo: 123456)</Label>
                <Input
                  id="otp"
                  value={otp}
                  onChange={(e) => setOtp(e.target.value)}
                  maxLength={6}
                  placeholder="123456"
                />
              </div>
            )}

            <Button type="submit" className="w-full" disabled={submitting}>
              {otpSent
                ? submitting
                  ? "Verifying..."
                  : "Verify & Sign In"
                : "Send Demo OTP"}
            </Button>
          </form>
        )}

        <div className="flex items-center justify-between pt-2 border-t border-[var(--border-subtle)] text-xs text-[var(--text-muted)]">
          <span>
            New to TurfZone?{" "}
            <Link
              href="/signup"
              className="font-bold text-[#65A30D] dark:text-[#A3E635] hover:underline"
            >
              Create account
            </Link>
          </span>
          <Link href="/admin/login" className="inline-flex items-center gap-1 hover:underline">
            <Shield className="h-3 w-3" /> Admin
          </Link>
        </div>
      </Card>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={<div className="p-12 text-center text-sm">Loading...</div>}>
      <LoginContent />
    </Suspense>
  );
}
