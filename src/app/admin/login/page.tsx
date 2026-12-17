"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { ArrowLeft, Lock, Mail, ShieldCheck } from "lucide-react";
import { useAuth } from "@/components/providers";
import { Badge, Button, Card, Input, Label } from "@/components/ui/primitives";

export default function AdminLoginPage() {
  const router = useRouter();
  const { refreshUser } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ mode: "password", email, password }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || "Invalid credentials");
        return;
      }
      if (data.user?.role !== "ADMIN") {
        toast.error("This account does not have Admin permissions.");
        return;
      }
      await refreshUser();
      toast.success("Admin authenticated!");
      router.push("/admin");
      router.refresh();
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center px-4 py-12 pitch-grid-bg">
      <Card className="w-full max-w-md p-7 space-y-6 border-[#A3E635]/30">
        <div className="space-y-2 text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[#A3E635] text-[#071109]">
            <ShieldCheck className="h-6 w-6" />
          </div>
          <Badge variant="lime" className="mx-auto">
            Restricted Access
          </Badge>
          <h1 className="text-2xl font-extrabold tracking-tight">
            TurfZone Admin Portal
          </h1>
          <p className="text-xs text-[var(--text-muted)]">
            Sign in with an administrator account to manage turfs, slots & revenue.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="admin-email">Admin Email</Label>
            <div className="relative">
              <Mail className="absolute left-3.5 top-3.5 h-4 w-4 text-[var(--text-muted)]" />
              <Input
                id="admin-email"
                type="email"
                placeholder="admin@turfzone.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="pl-10"
                required
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="admin-pass">Password</Label>
            <div className="relative">
              <Lock className="absolute left-3.5 top-3.5 h-4 w-4 text-[var(--text-muted)]" />
              <Input
                id="admin-pass"
                type="password"
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="pl-10"
                required
              />
            </div>
          </div>

          <Button type="submit" className="w-full" disabled={loading}>
            {loading ? "Authenticating..." : "Sign In to Admin"}
          </Button>
        </form>

        <Link
          href="/"
          className="flex items-center justify-center gap-1.5 text-xs font-semibold text-[var(--text-muted)] hover:text-[var(--text-primary)]"
        >
          <ArrowLeft className="h-3.5 w-3.5" /> Return to TurfZone Home
        </Link>
      </Card>
    </div>
  );
}
