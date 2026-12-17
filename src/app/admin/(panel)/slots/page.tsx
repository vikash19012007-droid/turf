"use client";

import React, { useEffect, useState } from "react";
import { toast } from "sonner";
import { CalendarOff, Clock, Lock, Trash2 } from "lucide-react";
import {
  Badge,
  Button,
  Card,
  Input,
  Label,
  Skeleton,
} from "@/components/ui/primitives";
import { formatHour, getTodayDateStr } from "@/lib/utils";

interface TurfOption {
  id: string;
  name: string;
}

interface ScheduleRow {
  id: string;
  turfId: string;
  dayOfWeek: number;
  openHour: number;
  closeHour: number;
  allow1Hr: boolean;
  allow2Hr: boolean;
}

interface BlockedRow {
  id: string;
  turfId: string | null;
  date: string;
  startHour: number | null;
  reason: string;
  isHoliday: boolean;
  turf?: { name: string } | null;
}

const dayLabels = [
  "Sunday",
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
];

export default function AdminSlotsPage() {
  const [turfs, setTurfs] = useState<TurfOption[]>([]);
  const [selectedTurfId, setSelectedTurfId] = useState("");
  const [schedules, setSchedules] = useState<ScheduleRow[]>([]);
  const [blockedSlots, setBlockedSlots] = useState<BlockedRow[]>([]);
  const [loading, setLoading] = useState(true);

  // Block form
  const [blockDate, setBlockDate] = useState(getTodayDateStr());
  const [blockHour, setBlockHour] = useState("18");
  const [blockReason, setBlockReason] = useState("Turf Maintenance");
  const [isHoliday, setIsHoliday] = useState(false);

  const load = async () => {
    const res = await fetch("/api/admin/slots", { cache: "no-store" });
    if (res.ok) {
      const d = await res.json();
      setTurfs(d.turfs || []);
      setSchedules(d.schedules || []);
      setBlockedSlots(d.blockedSlots || []);
      if (!selectedTurfId && d.turfs?.[0]) {
        setSelectedTurfId(d.turfs[0].id);
      }
    }
    setLoading(false);
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const updateSchedule = async (s: ScheduleRow, patch: Partial<ScheduleRow>) => {
    const next = { ...s, ...patch };
    const res = await fetch("/api/admin/slots", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        id: s.id,
        openHour: next.openHour,
        closeHour: next.closeHour,
        allow1Hr: next.allow1Hr,
        allow2Hr: next.allow2Hr,
      }),
    });
    const d = await res.json();
    if (!res.ok) {
      toast.error(d.error || "Update failed");
      return;
    }
    toast.success(`Updated ${dayLabels[s.dayOfWeek]} hours`);
    load();
  };

  const handleAddBlock = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/admin/slots", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        turfId: isHoliday ? null : selectedTurfId || null,
        date: blockDate,
        startHour: isHoliday ? null : Number(blockHour),
        reason: blockReason,
        isHoliday,
      }),
    });
    const d = await res.json();
    if (!res.ok) {
      toast.error(d.error || "Block failed");
      return;
    }
    toast.success(isHoliday ? "Holiday added!" : "Slot blocked!");
    load();
  };

  const removeBlock = async (id: string) => {
    const res = await fetch(`/api/admin/slots?id=${id}`, { method: "DELETE" });
    if (res.ok) {
      toast.success("Block removed");
      load();
    }
  };

  const currentSchedules = schedules.filter((s) => s.turfId === selectedTurfId);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <Badge variant="lime" className="mb-1.5">
            Schedule & Blocks
          </Badge>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
            Timing & Slot Control
          </h1>
        </div>
        <select
          value={selectedTurfId}
          onChange={(e) => setSelectedTurfId(e.target.value)}
          className="h-11 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] px-4 text-sm font-bold"
        >
          {turfs.map((t) => (
            <option key={t.id} value={t.id}>
              {t.name}
            </option>
          ))}
        </select>
      </div>

      {loading ? (
        <Skeleton className="h-72" />
      ) : (
        <div className="grid gap-6 lg:grid-cols-12">
          {/* Weekly Operating Hours */}
          <Card className="lg:col-span-7 p-5 space-y-4">
            <h2 className="font-extrabold text-base flex items-center gap-2">
              <Clock className="h-4 w-4 text-[#A3E635]" /> Operating Hours &
              Durations
            </h2>
            <div className="space-y-2.5">
              {currentSchedules.map((s) => (
                <div
                  key={s.id}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/40 p-3 text-xs"
                >
                  <span className="font-bold w-24">{dayLabels[s.dayOfWeek]}</span>
                  <div className="flex items-center gap-2">
                    <select
                      value={s.openHour}
                      onChange={(e) =>
                        updateSchedule(s, { openHour: Number(e.target.value) })
                      }
                      className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-card)] px-2 py-1"
                    >
                      {Array.from({ length: 18 }, (_, i) => i + 5).map((h) => (
                        <option key={h} value={h}>
                          {formatHour(h)}
                        </option>
                      ))}
                    </select>
                    <span>to</span>
                    <select
                      value={s.closeHour}
                      onChange={(e) =>
                        updateSchedule(s, { closeHour: Number(e.target.value) })
                      }
                      className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-card)] px-2 py-1"
                    >
                      {Array.from({ length: 16 }, (_, i) => i + 9).map((h) => (
                        <option key={h} value={h}>
                          {formatHour(h)}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => updateSchedule(s, { allow1Hr: !s.allow1Hr })}
                      className={`rounded-lg px-2.5 py-1 font-bold cursor-pointer ${
                        s.allow1Hr
                          ? "bg-emerald-500/20 text-emerald-500"
                          : "bg-zinc-500/20 text-zinc-500"
                      }`}
                    >
                      1h {s.allow1Hr ? "ON" : "OFF"}
                    </button>
                    <button
                      type="button"
                      onClick={() => updateSchedule(s, { allow2Hr: !s.allow2Hr })}
                      className={`rounded-lg px-2.5 py-1 font-bold cursor-pointer ${
                        s.allow2Hr
                          ? "bg-[#A3E635]/20 text-[#65A30D] dark:text-[#A3E635]"
                          : "bg-zinc-500/20 text-zinc-500"
                      }`}
                    >
                      2h {s.allow2Hr ? "ON" : "OFF"}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </Card>

          {/* Block Specific Slot / Holiday */}
          <div className="lg:col-span-5 space-y-6">
            <Card className="p-5 space-y-4">
              <h2 className="font-extrabold text-base flex items-center gap-2">
                <Lock className="h-4 w-4 text-amber-500" /> Block Slot / Add
                Holiday
              </h2>
              <form onSubmit={handleAddBlock} className="space-y-3">
                <div className="grid grid-cols-2 gap-2">
                  <Button
                    type="button"
                    size="sm"
                    variant={!isHoliday ? "default" : "outline"}
                    onClick={() => setIsHoliday(false)}
                  >
                    Block Hour
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant={isHoliday ? "default" : "outline"}
                    onClick={() => setIsHoliday(true)}
                  >
                    Full-Day Holiday
                  </Button>
                </div>

                <div className="space-y-1">
                  <Label>Date</Label>
                  <Input
                    type="date"
                    value={blockDate}
                    min={getTodayDateStr()}
                    onChange={(e) => setBlockDate(e.target.value)}
                  />
                </div>

                {!isHoliday && (
                  <div className="space-y-1">
                    <Label>Hour to Block</Label>
                    <select
                      value={blockHour}
                      onChange={(e) => setBlockHour(e.target.value)}
                      className="h-11 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/60 px-3 text-sm"
                    >
                      {Array.from({ length: 17 }, (_, i) => i + 6).map((h) => (
                        <option key={h} value={h}>
                          {formatHour(h)} – {formatHour(h + 1)}
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                <div className="space-y-1">
                  <Label>Reason</Label>
                  <Input
                    required
                    value={blockReason}
                    onChange={(e) => setBlockReason(e.target.value)}
                    placeholder="Private Event / Grass Maintenance"
                  />
                </div>

                <Button type="submit" className="w-full">
                  {isHoliday ? "Mark Holiday" : "Block Selected Slot"}
                </Button>
              </form>
            </Card>

            <Card className="p-5 space-y-3">
              <h2 className="font-extrabold text-base flex items-center gap-2">
                <CalendarOff className="h-4 w-4 text-red-500" /> Active Blocks &
                Holidays
              </h2>
              {blockedSlots.length === 0 ? (
                <p className="text-xs text-[var(--text-muted)]">
                  No blocked slots or holidays.
                </p>
              ) : (
                <div className="space-y-2 max-h-60 overflow-y-auto">
                  {blockedSlots.map((b) => (
                    <div
                      key={b.id}
                      className="flex items-center justify-between gap-2 rounded-xl border border-[var(--border-subtle)] p-2.5 text-xs"
                    >
                      <div>
                        <p className="font-bold">
                          {b.date}{" "}
                          {b.isHoliday
                            ? "(All-Day Holiday)"
                            : `• ${formatHour(b.startHour ?? 0)}`}
                        </p>
                        <p className="text-[var(--text-muted)]">
                          {b.turf?.name || "All Turfs"} — {b.reason}
                        </p>
                      </div>
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => removeBlock(b.id)}
                      >
                        <Trash2 className="h-3.5 w-3.5 text-red-500" />
                      </Button>
                    </div>
                  ))}
                </div>
              )}
            </Card>
          </div>
        </div>
      )}
    </div>
  );
}
