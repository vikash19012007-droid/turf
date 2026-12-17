"use client";

import React, { useEffect, useState } from "react";
import * as Dialog from "@radix-ui/react-dialog";
import { Eye, Search, Users, X } from "lucide-react";
import {
  Badge,
  Button,
  Card,
  Input,
  Skeleton,
} from "@/components/ui/primitives";
import { formatCurrency, formatSlotRange } from "@/lib/utils";

interface CustomerRow {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  bookingsCount: number;
  totalSpent: number;
  bookings: {
    id: string;
    bookingCode: string;
    date: string;
    startHour: number;
    durationHours: number;
    totalAmount: number;
    status: string;
    turf: { name: string };
  }[];
}

export default function AdminCustomersPage() {
  const [customers, setCustomers] = useState<CustomerRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [selected, setSelected] = useState<CustomerRow | null>(null);

  useEffect(() => {
    fetch("/api/admin/customers", { cache: "no-store" })
      .then((r) => r.json())
      .then((d) => setCustomers(d.customers || []))
      .finally(() => setLoading(false));
  }, []);

  const filtered = customers.filter(
    (c) =>
      !search.trim() ||
      c.name.toLowerCase().includes(search.toLowerCase()) ||
      c.email.toLowerCase().includes(search.toLowerCase()) ||
      (c.phone || "").includes(search)
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <Badge variant="lime" className="mb-1.5">
            Player Directory
          </Badge>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
            Customers
          </h1>
        </div>
        <div className="relative w-full sm:w-72">
          <Search className="absolute left-3.5 top-3.5 h-4 w-4 text-[var(--text-muted)]" />
          <Input
            placeholder="Search name, email, phone..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-10"
          />
        </div>
      </div>

      {loading ? (
        <Skeleton className="h-64" />
      ) : filtered.length === 0 ? (
        <Card className="p-10 text-center space-y-2">
          <Users className="h-8 w-8 mx-auto text-[var(--text-muted)]" />
          <p className="text-sm font-semibold">No customers found</p>
        </Card>
      ) : (
        <Card className="p-4 overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-[var(--border-subtle)] text-[var(--text-muted)]">
                <th className="py-3 pr-4">Player</th>
                <th className="py-3 pr-4">Email</th>
                <th className="py-3 pr-4">Phone</th>
                <th className="py-3 pr-4">Bookings</th>
                <th className="py-3 pr-4">Total Spent</th>
                <th className="py-3">History</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((c) => (
                <tr
                  key={c.id}
                  className="border-b border-[var(--border-subtle)]/50"
                >
                  <td className="py-3 pr-4 font-bold">{c.name}</td>
                  <td className="py-3 pr-4 text-[var(--text-muted)]">
                    {c.email}
                  </td>
                  <td className="py-3 pr-4">{c.phone || "—"}</td>
                  <td className="py-3 pr-4">
                    <Badge variant="lime">{c.bookingsCount}</Badge>
                  </td>
                  <td className="py-3 pr-4 font-extrabold text-[#65A30D] dark:text-[#A3E635]">
                    {formatCurrency(c.totalSpent)}
                  </td>
                  <td className="py-3">
                    <Button
                      size="sm"
                      variant="secondary"
                      onClick={() => setSelected(c)}
                    >
                      <Eye className="h-3.5 w-3.5" /> View
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      )}

      <Dialog.Root
        open={Boolean(selected)}
        onOpenChange={(o) => !o && setSelected(null)}
      >
        <Dialog.Portal>
          <Dialog.Overlay className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm" />
          <Dialog.Content className="fixed left-1/2 top-1/2 z-50 w-[94vw] max-w-lg max-h-[85vh] overflow-y-auto -translate-x-1/2 -translate-y-1/2 rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between">
              <Dialog.Title className="text-lg font-extrabold">
                {selected?.name} — Booking History
              </Dialog.Title>
              <button
                type="button"
                onClick={() => setSelected(null)}
                className="p-1 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            {selected?.bookings.length === 0 ? (
              <p className="text-xs text-[var(--text-muted)]">No bookings yet.</p>
            ) : (
              <div className="space-y-2.5">
                {selected?.bookings.map((b) => (
                  <div
                    key={b.id}
                    className="rounded-xl border border-[var(--border-subtle)] p-3 text-xs flex justify-between items-center"
                  >
                    <div>
                      <p className="font-bold">
                        {b.bookingCode} • {b.turf.name}
                      </p>
                      <p className="text-[var(--text-muted)]">
                        {b.date} • {formatSlotRange(b.startHour, b.durationHours)}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="font-extrabold">
                        {formatCurrency(b.totalAmount)}
                      </p>
                      <Badge
                        variant={
                          b.status === "CANCELLED" ? "red" : "emerald"
                        }
                      >
                        {b.status}
                      </Badge>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>
    </div>
  );
}
