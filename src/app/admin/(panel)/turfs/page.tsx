"use client";

import React, { useEffect, useState } from "react";
import * as Dialog from "@radix-ui/react-dialog";
import { toast } from "sonner";
import { Edit3, Plus, Trash2, Upload, X } from "lucide-react";
import {
  Badge,
  Button,
  Card,
  Input,
  Label,
  Skeleton,
  Textarea,
} from "@/components/ui/primitives";
import { formatCurrency, safeJsonParse } from "@/lib/utils";

interface TurfRow {
  id: string;
  name: string;
  slug: string;
  sportType: string;
  size: string;
  description: string;
  pricePerHour: number;
  peakPricePerHour: number;
  amenities: string;
  photos: string;
  isActive: boolean;
}

export default function AdminTurfsPage() {
  const [turfs, setTurfs] = useState<TurfRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);

  const [name, setName] = useState("");
  const [sportType, setSportType] = useState("Football");
  const [size, setSize] = useState("100 x 60 ft");
  const [description, setDescription] = useState("");
  const [pricePerHour, setPricePerHour] = useState("1200");
  const [peakPricePerHour, setPeakPricePerHour] = useState("1600");
  const [amenitiesText, setAmenitiesText] = useState(
    "Floodlights, Parking, Washroom, Drinking Water"
  );
  const [photoUrl, setPhotoUrl] = useState("/images/turf-football.jpg");
  const [uploading, setUploading] = useState(false);

  const loadTurfs = async () => {
    const res = await fetch("/api/admin/turfs", { cache: "no-store" });
    if (res.ok) {
      const d = await res.json();
      setTurfs(d.turfs || []);
    }
    setLoading(false);
  };

  useEffect(() => {
    loadTurfs();
  }, []);

  const openNew = () => {
    setEditingId(null);
    setName("");
    setSportType("Football");
    setSize("100 x 60 ft");
    setDescription("");
    setPricePerHour("1200");
    setPeakPricePerHour("1600");
    setAmenitiesText("Floodlights, Parking, Washroom, Drinking Water");
    setPhotoUrl("/images/turf-football.jpg");
    setModalOpen(true);
  };

  const openEdit = (t: TurfRow) => {
    setEditingId(t.id);
    setName(t.name);
    setSportType(t.sportType);
    setSize(t.size);
    setDescription(t.description);
    setPricePerHour(String(t.pricePerHour));
    setPeakPricePerHour(String(t.peakPricePerHour));
    setAmenitiesText(safeJsonParse<string[]>(t.amenities, []).join(", "));
    setPhotoUrl(
      safeJsonParse<string[]>(t.photos, ["/images/turf-football.jpg"])[0]
    );
    setModalOpen(true);
  };

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const fd = new FormData();
      fd.append("file", file);
      const res = await fetch("/api/admin/upload", { method: "POST", body: fd });
      const d = await res.json();
      if (!res.ok) {
        toast.error(d.error || "Upload failed");
        return;
      }
      setPhotoUrl(d.url);
      toast.success("Photo uploaded!");
    } finally {
      setUploading(false);
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const payload = {
      id: editingId ?? undefined,
      name,
      sportType,
      size,
      description,
      pricePerHour: Number(pricePerHour),
      peakPricePerHour: Number(peakPricePerHour),
      amenities: amenitiesText
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean),
      photos: [photoUrl],
      isActive: true,
    };

    const res = await fetch("/api/admin/turfs", {
      method: editingId ? "PATCH" : "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const d = await res.json();
    if (!res.ok) {
      toast.error(d.error || "Save failed");
      return;
    }
    toast.success(editingId ? "Turf updated!" : "New turf created!");
    setModalOpen(false);
    loadTurfs();
  };

  const toggleActive = async (t: TurfRow) => {
    const res = await fetch("/api/admin/turfs", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: t.id, isActive: !t.isActive }),
    });
    if (res.ok) {
      toast.success(`${t.name} ${!t.isActive ? "enabled" : "disabled"}`);
      loadTurfs();
    }
  };

  const handleDelete = async (t: TurfRow) => {
    const res = await fetch(`/api/admin/turfs?id=${t.id}`, { method: "DELETE" });
    if (res.ok) {
      toast.success(`Deleted ${t.name}`);
      loadTurfs();
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <Badge variant="lime" className="mb-1.5">
            Arenas & Grounds
          </Badge>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
            Turf Management
          </h1>
        </div>
        <Button onClick={openNew}>
          <Plus className="h-4 w-4" /> Add New Turf
        </Button>
      </div>

      {loading ? (
        <Skeleton className="h-64" />
      ) : (
        <div className="grid gap-5 md:grid-cols-2">
          {turfs.map((t) => {
            const photos = safeJsonParse<string[]>(t.photos, [
              "/images/turf-football.jpg",
            ]);
            return (
              <Card key={t.id} className="overflow-hidden flex flex-col">
                <div className="relative h-44">
                  <img
                    src={photos[0]}
                    alt={t.name}
                    className="h-full w-full object-cover"
                  />
                  <div className="absolute top-3 left-3 flex gap-2">
                    <Badge variant="lime">{t.sportType}</Badge>
                    <Badge variant={t.isActive ? "emerald" : "red"}>
                      {t.isActive ? "Active" : "Disabled"}
                    </Badge>
                  </div>
                </div>
                <div className="p-5 flex-1 flex flex-col justify-between gap-4">
                  <div>
                    <div className="flex justify-between gap-2">
                      <div>
                        <h3 className="font-extrabold text-lg">{t.name}</h3>
                        <p className="text-xs text-[var(--text-muted)]">
                          {t.size}
                        </p>
                      </div>
                      <div className="text-right text-xs">
                        <p className="font-extrabold text-sm text-[#65A30D] dark:text-[#A3E635]">
                          {formatCurrency(t.pricePerHour)}/hr
                        </p>
                        <p className="text-amber-500">
                          Peak {formatCurrency(t.peakPricePerHour)}/hr
                        </p>
                      </div>
                    </div>
                    <p className="mt-2 text-xs text-[var(--text-muted)] line-clamp-2">
                      {t.description}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-[var(--border-subtle)]">
                    <Button
                      size="sm"
                      variant={t.isActive ? "outline" : "primary"}
                      onClick={() => toggleActive(t)}
                    >
                      {t.isActive ? "Disable Turf" : "Enable Turf"}
                    </Button>
                    <div className="flex gap-2">
                      <Button
                        size="sm"
                        variant="secondary"
                        onClick={() => openEdit(t)}
                      >
                        <Edit3 className="h-3.5 w-3.5" /> Edit
                      </Button>
                      <Button
                        size="sm"
                        variant="destructive"
                        onClick={() => handleDelete(t)}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      )}

      <Dialog.Root open={modalOpen} onOpenChange={setModalOpen}>
        <Dialog.Portal>
          <Dialog.Overlay className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm" />
          <Dialog.Content className="fixed left-1/2 top-1/2 z-50 w-[94vw] max-w-lg max-h-[90vh] overflow-y-auto -translate-x-1/2 -translate-y-1/2 rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between">
              <Dialog.Title className="text-lg font-extrabold">
                {editingId ? "Edit Turf" : "Create New Turf"}
              </Dialog.Title>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="p-1 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleSave} className="space-y-4">
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="space-y-1">
                  <Label>Turf Name *</Label>
                  <Input
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                  />
                </div>
                <div className="space-y-1">
                  <Label>Sport Type *</Label>
                  <Input
                    required
                    value={sportType}
                    onChange={(e) => setSportType(e.target.value)}
                  />
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-3">
                <div className="space-y-1">
                  <Label>Size / Specs</Label>
                  <Input
                    required
                    value={size}
                    onChange={(e) => setSize(e.target.value)}
                  />
                </div>
                <div className="space-y-1">
                  <Label>Base Price (₹)</Label>
                  <Input
                    type="number"
                    required
                    value={pricePerHour}
                    onChange={(e) => setPricePerHour(e.target.value)}
                  />
                </div>
                <div className="space-y-1">
                  <Label>Peak Price (₹)</Label>
                  <Input
                    type="number"
                    required
                    value={peakPricePerHour}
                    onChange={(e) => setPeakPricePerHour(e.target.value)}
                  />
                </div>
              </div>

              <div className="space-y-1">
                <Label>Description</Label>
                <Textarea
                  required
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                />
              </div>

              <div className="space-y-1">
                <Label>Amenities (comma separated)</Label>
                <Input
                  value={amenitiesText}
                  onChange={(e) => setAmenitiesText(e.target.value)}
                />
              </div>

              <div className="space-y-2">
                <Label>Photo URL or Upload</Label>
                <div className="flex gap-2">
                  <Input
                    value={photoUrl}
                    onChange={(e) => setPhotoUrl(e.target.value)}
                  />
                  <label className="inline-flex h-11 shrink-0 cursor-pointer items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 text-xs font-bold">
                    <Upload className="h-3.5 w-3.5" />
                    {uploading ? "..." : "Upload"}
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleUpload}
                      className="hidden"
                    />
                  </label>
                </div>
              </div>

              <Button type="submit" className="w-full">
                Save Turf
              </Button>
            </form>
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>
    </div>
  );
}
