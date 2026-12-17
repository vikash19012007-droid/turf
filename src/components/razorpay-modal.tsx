"use client";

import React, { useState } from "react";
import * as Dialog from "@radix-ui/react-dialog";
import { CheckCircle2, CreditCard, Lock, ShieldCheck, Smartphone, X } from "lucide-react";
import { Button } from "@/components/ui/primitives";
import { formatCurrency } from "@/lib/utils";

interface RazorpayModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  amount: number;
  title: string;
  customerName: string;
  customerPhone: string;
  onSuccess: (paymentId: string) => void;
}

export function RazorpayTestModal({
  open,
  onOpenChange,
  amount,
  title,
  customerName,
  customerPhone,
  onSuccess,
}: RazorpayModalProps) {
  const [tab, setTab] = useState<"upi" | "card">("upi");
  const [upiId, setUpiId] = useState("player@okaxis");
  const [processing, setProcessing] = useState(false);

  const handlePay = () => {
    setProcessing(true);
    setTimeout(() => {
      setProcessing(false);
      const fakeId = `pay_rzp_test_${Date.now().toString().slice(-8)}`;
      onSuccess(fakeId);
      onOpenChange(false);
    }, 900);
  };

  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm" />
        <Dialog.Content className="fixed left-1/2 top-1/2 z-50 w-[92vw] max-w-md -translate-x-1/2 -translate-y-1/2 rounded-3xl border border-[var(--border-subtle)] bg-[#0E1811] text-white shadow-2xl overflow-hidden">
          {/* Header */}
          <div className="bg-gradient-to-r from-[#14291A] to-[#0E1811] px-6 py-5 border-b border-white/10 flex items-center justify-between">
            <div>
              <div className="flex items-center gap-2">
                <span className="rounded-md bg-[#A3E635] px-2 py-0.5 text-[10px] font-black uppercase text-[#071109]">
                  Razorpay Test Mode
                </span>
                <span className="text-xs text-zinc-400">Simulated Gateway</span>
              </div>
              <p className="mt-1.5 text-sm font-bold text-white">{title}</p>
            </div>
            <button
              type="button"
              onClick={() => onOpenChange(false)}
              className="rounded-lg p-1.5 text-zinc-400 hover:bg-white/10 cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="p-6 space-y-5">
            <div className="flex items-center justify-between rounded-2xl bg-white/5 p-4 border border-white/10">
              <div>
                <p className="text-xs text-zinc-400">Amount Payable</p>
                <p className="text-2xl font-extrabold text-[#A3E635]">
                  {formatCurrency(amount)}
                </p>
              </div>
              <div className="text-right text-xs text-zinc-300">
                <p className="font-semibold">{customerName}</p>
                <p className="text-zinc-400">{customerPhone}</p>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2 rounded-xl bg-white/5 p-1">
              <button
                type="button"
                onClick={() => setTab("upi")}
                className={`flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-bold cursor-pointer ${
                  tab === "upi"
                    ? "bg-[#A3E635] text-[#071109]"
                    : "text-zinc-300"
                }`}
              >
                <Smartphone className="h-3.5 w-3.5" /> Test UPI
              </button>
              <button
                type="button"
                onClick={() => setTab("card")}
                className={`flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-bold cursor-pointer ${
                  tab === "card"
                    ? "bg-[#A3E635] text-[#071109]"
                    : "text-zinc-300"
                }`}
              >
                <CreditCard className="h-3.5 w-3.5" /> Test Card
              </button>
            </div>

            {tab === "upi" ? (
              <div className="space-y-2">
                <label className="text-xs font-semibold text-zinc-300">
                  Demo UPI ID
                </label>
                <input
                  value={upiId}
                  onChange={(e) => setUpiId(e.target.value)}
                  className="w-full rounded-xl border border-white/15 bg-black/30 px-3.5 py-2.5 text-sm text-white focus:outline-none focus:ring-2 focus:ring-[#A3E635]"
                />
                <p className="text-[11px] text-zinc-400">
                  Instant test approval — no real money will be charged.
                </p>
              </div>
            ) : (
              <div className="space-y-2 text-xs text-zinc-300 rounded-xl border border-white/10 bg-black/25 p-3.5">
                <div className="flex justify-between">
                  <span className="text-zinc-400">Test Card:</span>
                  <span className="font-mono">4111 •••• •••• 1111</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-zinc-400">Expiry / CVV:</span>
                  <span className="font-mono">12/28 • 123</span>
                </div>
              </div>
            )}

            <Button
              type="button"
              onClick={handlePay}
              disabled={processing}
              className="w-full h-12 text-sm font-extrabold"
            >
              {processing ? (
                "Authorizing Test Payment..."
              ) : (
                <>
                  <CheckCircle2 className="h-4 w-4" />
                  Simulate Pay {formatCurrency(amount)}
                </>
              )}
            </Button>

            <div className="flex items-center justify-center gap-2 text-[11px] text-zinc-400">
              <Lock className="h-3 w-3 text-[#A3E635]" />
              <span>256-bit Test Mode Sandbox</span>
              <ShieldCheck className="h-3 w-3 text-[#A3E635]" />
            </div>
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
