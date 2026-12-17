"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { toast } from "sonner";
import { Lock, Mail, Phone, User } from "lucide-react";
import { useAuth } from "@/components/providers";
import { Badge, Button, Card, Input, Label } from "@/components/ui/primitives";

const signupSchema = z.object({
  name: z.string().min(2, "Full name is required"),
  email: z.string().email("Valid email required"),
  phone: z.string().min(8, "Valid phone number required"),
  password: z.string().min(6, "At least 6 characters"),
});

type SignupForm = z.infer<typeof signupSchema>;

export default function SignupPage() {
  const router = useRouter();
  const { refreshUser } = useAuth();
  const [submitting, setSubmitting] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<SignupForm>({
    resolver: zodResolver(signupSchema),
  });

  const onSubmit = async (values: SignupForm) => {
    setSubmitting(true);
    try {
      const res = await fetch("/api/auth/signup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(values),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || "Could not create account");
        return;
      }
      await refreshUser();
      toast.success("Account created! Ready to book.");
      router.push("/book");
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
            Join TurfZone
          </Badge>
          <h1 className="text-2xl font-extrabold tracking-tight">
            Create Your Player Account
          </h1>
          <p className="text-xs text-[var(--text-muted)]">
            Track bookings, earn priority slots, and register squads
          </p>
        </div>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="name">Full Name</Label>
            <div className="relative">
              <User className="absolute left-3.5 top-3.5 h-4 w-4 text-[var(--text-muted)]" />
              <Input
                id="name"
                placeholder="Vikram Sharma"
                className="pl-10"
                {...register("name")}
              />
            </div>
            {errors.name && (
              <p className="text-xs text-red-500">{errors.name.message}</p>
            )}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="email">Email Address</Label>
            <div className="relative">
              <Mail className="absolute left-3.5 top-3.5 h-4 w-4 text-[var(--text-muted)]" />
              <Input
                id="email"
                type="email"
                placeholder="vikram@example.com"
                className="pl-10"
                {...register("email")}
              />
            </div>
            {errors.email && (
              <p className="text-xs text-red-500">{errors.email.message}</p>
            )}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="phone">Phone Number</Label>
            <div className="relative">
              <Phone className="absolute left-3.5 top-3.5 h-4 w-4 text-[var(--text-muted)]" />
              <Input
                id="phone"
                placeholder="+91 98765 43210"
                className="pl-10"
                {...register("phone")}
              />
            </div>
            {errors.phone && (
              <p className="text-xs text-red-500">{errors.phone.message}</p>
            )}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="password">Password</Label>
            <div className="relative">
              <Lock className="absolute left-3.5 top-3.5 h-4 w-4 text-[var(--text-muted)]" />
              <Input
                id="password"
                type="password"
                placeholder="Minimum 6 characters"
                className="pl-10"
                {...register("password")}
              />
            </div>
            {errors.password && (
              <p className="text-xs text-red-500">{errors.password.message}</p>
            )}
          </div>

          <Button type="submit" className="w-full" disabled={submitting}>
            {submitting ? "Creating account..." : "Create Account"}
          </Button>
        </form>

        <p className="text-center text-xs text-[var(--text-muted)] pt-2 border-t border-[var(--border-subtle)]">
          Already have an account?{" "}
          <Link
            href="/login"
            className="font-bold text-[#65A30D] dark:text-[#A3E635] hover:underline"
          >
            Sign in
          </Link>
        </p>
      </Card>
    </div>
  );
}
