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
} from "@/components/ui/primitives";
import { formatCurrency } from "@/lib/utils";

interface AddonRow {
  id: string;
  name: string;
  category: string;
  price: number;
  image: string;
  description: string;
  inStock: boolean;
}

export default function AdminAddonsPage() {
  const [addons, setAddons] = useState<AddonRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);

  const [name, setName] = useState("");
  const [category, setCategory] = useState("Cold Drinks");
  const [price, setPrice] = useState("80");
  const [image, setImage] = useState("/images/addon-cafe-bar.jpg");
  const [description, setDescription] = useState("");

  const load = async () => {
    const res = await fetch("/api/admin/addons", { cache: "no-store" });
    if (res.ok) {
      const d = await res.json();
      setAddons(d.addons || []);
    }
    setLoading(false);
  };

  useEffect(() => {
    load();
  }, []);

  const openNew = () => {
    setEditingId(null);
    setName("");
    setCategory("Cold Drinks");
    setPrice("80");
    setImage("/images/addon-cafe-bar.jpg");
    setDescription("");
    setModalOpen(true);
  };

  const openEdit = (a: AddonRow) => {
    setEditingId(a.id);
    setName(a.name);
    setCategory(a.category);
    setPrice(String(a.price));
    setImage(a.image);
    setDescription(a.description);
    setModalOpen(true);
  };

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const fd = new FormData();
    fd.append("file", file);
    const res = await fetch("/api/admin/upload", { method: "POST", body: fd });
    const d = await res.json();
    if (res.ok) {
      setImage(d.url);
      toast.success("Image uploaded!");
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/admin/addons", {
      method: editingId ? "PATCH" : "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        id: editingId ?? undefined,
        name,
        category,
        price: Number(price),
        image,
        description: description || "Delivered to your turf at slot time.",
        inStock: true,
      }),
    });
    const d = await res.json();
    if (!res.ok) {
      toast.error(d.error || "Save failed");
      return;
    }
    toast.success(editingId ? "Add-on updated!" : "Add-on added!");
    setModalOpen(false);
    load();
  };

  const toggleStock = async (a: AddonRow) => {
    const res = await fetch("/api/admin/addons", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: a.id, inStock: !a.inStock }),
    });
    if (res.ok) {
      toast.success(`${a.name} marked ${!a.inStock ? "In Stock" : "Out of Stock"}`);
      load();
    }
  };

  const remove = async (id: string) => {
    const res = await fetch(`/api/admin/addons?id=${id}`, { method: "DELETE" });
    if (res.ok) {
      toast.success("Item deleted");
      load();
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <Badge variant="lime" className="mb-1.5">
            Courtside Cafe
          </Badge>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
            Add-ons Management
          </h1>
        </div>
        <Button onClick={openNew}>
          <Plus className="h-4 w-4" /> Add Drink / Snack
        </Button>
      </div>

      {loading ? (
        <Skeleton className="h-64" />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {addons.map((a) => (
            <Card key={a.id} className="p-4 flex flex-col justify-between gap-4">
              <div className="flex items-start gap-3">
                <img
                  src={a.image}
                  alt={a.name}
                  className="h-16 w-16 rounded-xl object-cover shrink-0"
                />
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-1">
                    <Badge variant={a.inStock ? "emerald" : "red"}>
                      {a.inStock ? "In Stock" : "Out of Stock"}
                    </Badge>
                    <span className="font-extrabold text-sm text-[#65A30D] dark:text-[#A3E635]">
                      {formatCurrency(a.price)}
                    </span>
                  </div>
                  <h3 className="font-extrabold text-sm mt-1 truncate">
                    {a.name}
                  </h3>
                  <p className="text-[11px] text-[var(--text-muted)]">
                    {a.category}
                  </p>
                </div>
              </div>

              <div className="flex items-center justify-between gap-2 pt-2 border-t border-[var(--border-subtle)]">
                <Button
                  size="sm"
                  variant={a.inStock ? "outline" : "primary"}
                  onClick={() => toggleStock(a)}
                >
                  {a.inStock ? "Mark Out of Stock" : "Mark In Stock"}
                </Button>
                <div className="flex gap-1.5">
                  <Button
                    size="sm"
                    variant="secondary"
                    onClick={() => openEdit(a)}
                  >
                    <Edit3 className="h-3.5 w-3.5" />
                  </Button>
                  <Button
                    size="sm"
                    variant="destructive"
                    onClick={() => remove(a.id)}
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </Button>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}

      <Dialog.Root open={modalOpen} onOpenChange={setModalOpen}>
        <Dialog.Portal>
          <Dialog.Overlay className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm" />
          <Dialog.Content className="fixed left-1/2 top-1/2 z-50 w-[94vw] max-w-md -translate-x-1/2 -translate-y-1/2 rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between">
              <Dialog.Title className="text-lg font-extrabold">
                {editingId ? "Edit Item" : "New Drink / Snack"}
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
              <div className="space-y-1">
                <Label>Item Name *</Label>
                <Input
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <Label>Category</Label>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    className="h-11 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/60 px-3 text-sm"
                  >
                    <option>Hot Drinks</option>
                    <option>Cold Drinks</option>
                    <option>Hydration</option>
                    <option>Snacks</option>
                  </select>
                </div>
                <div className="space-y-1">
                  <Label>Price (₹) *</Label>
                  <Input
                    type="number"
                    required
                    value={price}
                    onChange={(e) => setPrice(e.target.value)}
                  />
                </div>
              </div>
              <div className="space-y-1">
                <Label>Description</Label>
                <Input
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                />
              </div>
              <div className="space-y-1">
                <Label>Image URL or Upload</Label>
                <div className="flex gap-2">
                  <Input
                    value={image}
                    onChange={(e) => setImage(e.target.value)}
                  />
                  <label className="inline-flex h-11 shrink-0 cursor-pointer items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 text-xs font-bold">
                    <Upload className="h-3.5 w-3.5" />
                    Upload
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
                Save Add-on
              </Button>
            </form>
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>
    </div>
  );
}
