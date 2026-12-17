"use client";

import React, { useEffect, useState } from "react";
import * as Dialog from "@radix-ui/react-dialog";
import { toast } from "sonner";
import {
  Check,
  Download,
  Edit3,
  Plus,
  Trash2,
  Users,
  X,
} from "lucide-react";
import {
  Badge,
  Button,
  Card,
  Input,
  Label,
  Skeleton,
  Textarea,
} from "@/components/ui/primitives";
import { formatCurrency, getTodayDateStr, safeJsonParse } from "@/lib/utils";

interface RegistrationRow {
  id: string;
  teamName: string;
  captainName: string;
  playersList: string;
  phone: string;
  email: string;
  paymentStatus: string;
  approvalStatus: string;
}

interface TournamentRow {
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
  status: "UPCOMING" | "ONGOING" | "COMPLETED";
  registrations: RegistrationRow[];
}

export default function AdminTournamentsPage() {
  const [tournaments, setTournaments] = useState<TournamentRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [teamsTourney, setTeamsTourney] = useState<TournamentRow | null>(null);

  const [name, setName] = useState("");
  const [sport, setSport] = useState("Football");
  const [date, setDate] = useState(getTodayDateStr());
  const [time, setTime] = useState("06:00 PM");
  const [entryFee, setEntryFee] = useState("2500");
  const [maxTeams, setMaxTeams] = useState("16");
  const [prizePool, setPrizePool] = useState("₹30,000 + Trophy");
  const [rules, setRules] = useState("7v7 knockout rules, non-metal studs.");
  const [status, setStatus] = useState<"UPCOMING" | "ONGOING" | "COMPLETED">(
    "UPCOMING"
  );

  const load = async () => {
    const res = await fetch("/api/admin/tournaments", { cache: "no-store" });
    if (res.ok) {
      const d = await res.json();
      const list = d.tournaments || [];
      setTournaments(list);
      if (teamsTourney) {
        const updated = list.find((t: TournamentRow) => t.id === teamsTourney.id);
        setTeamsTourney(updated || null);
      }
    }
    setLoading(false);
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const openNew = () => {
    setEditingId(null);
    setName("");
    setSport("Football");
    setDate(getTodayDateStr());
    setTime("06:00 PM");
    setEntryFee("2500");
    setMaxTeams("16");
    setPrizePool("₹30,000 + Trophy");
    setRules("7v7 knockout rules, turf studs only.");
    setStatus("UPCOMING");
    setModalOpen(true);
  };

  const openEdit = (t: TournamentRow) => {
    setEditingId(t.id);
    setName(t.name);
    setSport(t.sport);
    setDate(t.date);
    setTime(t.time);
    setEntryFee(String(t.entryFee));
    setMaxTeams(String(t.maxTeams));
    setPrizePool(t.prizePool);
    setRules(t.rules);
    setStatus(t.status);
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/admin/tournaments", {
      method: editingId ? "PATCH" : "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        id: editingId ?? undefined,
        name,
        sport,
        date,
        time,
        entryFee: Number(entryFee),
        maxTeams: Number(maxTeams),
        prizePool,
        rules,
        status,
        image: "/images/tournament-night.jpg",
      }),
    });
    const d = await res.json();
    if (!res.ok) {
      toast.error(d.error || "Save failed");
      return;
    }
    toast.success(editingId ? "Tournament updated!" : "Tournament created!");
    setModalOpen(false);
    load();
  };

  const updateRegStatus = async (
    registrationId: string,
    approvalStatus: "APPROVED" | "REJECTED"
  ) => {
    const res = await fetch("/api/admin/tournaments", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ registrationId, approvalStatus }),
    });
    if (res.ok) {
      toast.success(`Team ${approvalStatus.toLowerCase()}`);
      load();
    }
  };

  const exportCsv = (t: TournamentRow) => {
    const header = [
      "Team Name",
      "Captain",
      "Phone",
      "Email",
      "Players",
      "Payment",
      "Approval",
    ];
    const rows = t.registrations.map((r) => [
      r.teamName,
      r.captainName,
      r.phone,
      r.email,
      safeJsonParse<string[]>(r.playersList, []).join(" | "),
      r.paymentStatus,
      r.approvalStatus,
    ]);
    const csv = [header, ...rows]
      .map((line) =>
        line.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(",")
      )
      .join("\n");

    const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${t.name.replace(/\s+/g, "-")}-teams.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const deleteTourney = async (id: string) => {
    const res = await fetch(`/api/admin/tournaments?id=${id}`, {
      method: "DELETE",
    });
    if (res.ok) {
      toast.success("Tournament deleted");
      load();
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <Badge variant="amber" className="mb-1.5">
            Events & Leagues
          </Badge>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
            Tournament Management
          </h1>
        </div>
        <Button onClick={openNew}>
          <Plus className="h-4 w-4" /> Create Tournament
        </Button>
      </div>

      {loading ? (
        <Skeleton className="h-64" />
      ) : (
        <div className="space-y-4">
          {tournaments.map((t) => (
            <Card
              key={t.id}
              className="p-5 flex flex-col md:flex-row md:items-center justify-between gap-4"
            >
              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge variant="lime">{t.sport}</Badge>
                  <Badge variant="emerald">{t.status}</Badge>
                  <span className="text-xs font-bold text-amber-500">
                    Prize: {t.prizePool}
                  </span>
                </div>
                <h3 className="text-lg font-extrabold">{t.name}</h3>
                <p className="text-xs text-[var(--text-muted)]">
                  {t.date} • {t.time} • Entry: {formatCurrency(t.entryFee)} •{" "}
                  <strong>
                    {t.registrations.length}/{t.maxTeams} teams registered
                  </strong>
                </p>
              </div>

              <div className="flex flex-wrap gap-2">
                <Button
                  size="sm"
                  variant="secondary"
                  onClick={() => setTeamsTourney(t)}
                >
                  <Users className="h-3.5 w-3.5" /> Teams ({t.registrations.length})
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => exportCsv(t)}
                >
                  <Download className="h-3.5 w-3.5" /> Export CSV
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => openEdit(t)}
                >
                  <Edit3 className="h-3.5 w-3.5" />
                </Button>
                <Button
                  size="sm"
                  variant="destructive"
                  onClick={() => deleteTourney(t.id)}
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </Button>
              </div>
            </Card>
          ))}
        </div>
      )}

      {/* Registered Teams Modal */}
      <Dialog.Root
        open={Boolean(teamsTourney)}
        onOpenChange={(o) => !o && setTeamsTourney(null)}
      >
        <Dialog.Portal>
          <Dialog.Overlay className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm" />
          <Dialog.Content className="fixed left-1/2 top-1/2 z-50 w-[94vw] max-w-2xl max-h-[85vh] overflow-y-auto -translate-x-1/2 -translate-y-1/2 rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between">
              <Dialog.Title className="text-lg font-extrabold">
                Registered Teams — {teamsTourney?.name}
              </Dialog.Title>
              <button
                type="button"
                onClick={() => setTeamsTourney(null)}
                className="p-1 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {teamsTourney?.registrations.length === 0 ? (
              <p className="text-sm text-[var(--text-muted)] py-6 text-center">
                No teams registered yet.
              </p>
            ) : (
              <div className="space-y-3">
                {teamsTourney?.registrations.map((r) => (
                  <div
                    key={r.id}
                    className="rounded-2xl border border-[var(--border-subtle)] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs"
                  >
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <span className="font-extrabold text-sm">
                          {r.teamName}
                        </span>
                        <Badge
                          variant={
                            r.approvalStatus === "APPROVED"
                              ? "emerald"
                              : r.approvalStatus === "REJECTED"
                              ? "red"
                              : "amber"
                          }
                        >
                          {r.approvalStatus}
                        </Badge>
                      </div>
                      <p className="text-[var(--text-muted)]">
                        Captain: {r.captainName} • {r.phone} • {r.email}
                      </p>
                      <p className="text-[11px] text-[var(--text-muted)]">
                        Players:{" "}
                        {safeJsonParse<string[]>(r.playersList, []).join(", ")}
                      </p>
                    </div>

                    <div className="flex gap-2 shrink-0">
                      <Button
                        size="sm"
                        variant="primary"
                        onClick={() => updateRegStatus(r.id, "APPROVED")}
                      >
                        <Check className="h-3.5 w-3.5" /> Approve
                      </Button>
                      <Button
                        size="sm"
                        variant="destructive"
                        onClick={() => updateRegStatus(r.id, "REJECTED")}
                      >
                        Reject
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>

      {/* Create/Edit Tournament Modal */}
      <Dialog.Root open={modalOpen} onOpenChange={setModalOpen}>
        <Dialog.Portal>
          <Dialog.Overlay className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm" />
          <Dialog.Content className="fixed left-1/2 top-1/2 z-50 w-[94vw] max-w-lg max-h-[90vh] overflow-y-auto -translate-x-1/2 -translate-y-1/2 rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between">
              <Dialog.Title className="text-lg font-extrabold">
                {editingId ? "Edit Tournament" : "Create Tournament"}
              </Dialog.Title>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="p-1 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <form onSubmit={handleSave} className="space-y-3">
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="space-y-1">
                  <Label>Tournament Name *</Label>
                  <Input
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                  />
                </div>
                <div className="space-y-1">
                  <Label>Sport *</Label>
                  <Input
                    required
                    value={sport}
                    onChange={(e) => setSport(e.target.value)}
                  />
                </div>
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="space-y-1">
                  <Label>Date *</Label>
                  <Input
                    type="date"
                    required
                    value={date}
                    onChange={(e) => setDate(e.target.value)}
                  />
                </div>
                <div className="space-y-1">
                  <Label>Start Time *</Label>
                  <Input
                    required
                    value={time}
                    onChange={(e) => setTime(e.target.value)}
                  />
                </div>
              </div>
              <div className="grid gap-3 sm:grid-cols-3">
                <div className="space-y-1">
                  <Label>Entry Fee (₹)</Label>
                  <Input
                    type="number"
                    required
                    value={entryFee}
                    onChange={(e) => setEntryFee(e.target.value)}
                  />
                </div>
                <div className="space-y-1">
                  <Label>Max Teams</Label>
                  <Input
                    type="number"
                    required
                    value={maxTeams}
                    onChange={(e) => setMaxTeams(e.target.value)}
                  />
                </div>
                <div className="space-y-1">
                  <Label>Status</Label>
                  <select
                    value={status}
                    onChange={(e) =>
                      setStatus(
                        e.target.value as "UPCOMING" | "ONGOING" | "COMPLETED"
                      )
                    }
                    className="h-11 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/60 px-3 text-sm"
                  >
                    <option value="UPCOMING">UPCOMING</option>
                    <option value="ONGOING">ONGOING</option>
                    <option value="COMPLETED">COMPLETED</option>
                  </select>
                </div>
              </div>
              <div className="space-y-1">
                <Label>Prize Pool *</Label>
                <Input
                  required
                  value={prizePool}
                  onChange={(e) => setPrizePool(e.target.value)}
                />
              </div>
              <div className="space-y-1">
                <Label>Rules</Label>
                <Textarea
                  required
                  value={rules}
                  onChange={(e) => setRules(e.target.value)}
                />
              </div>
              <Button type="submit" className="w-full">
                Save Tournament
              </Button>
            </form>
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>
    </div>
  );
}
