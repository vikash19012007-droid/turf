import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireAdminSession } from "@/lib/auth";

export async function GET() {
  const admin = await requireAdminSession();
  if (!admin) {
    return NextResponse.json({ error: "Admin access required" }, { status: 403 });
  }
  const addons = await prisma.addon.findMany({
    orderBy: [{ category: "asc" }, { price: "asc" }],
  });
  return NextResponse.json({ addons });
}

const addonSchema = z.object({
  name: z.string().min(2),
  category: z.string().min(2),
  price: z.coerce.number().int().min(5),
  image: z.string().default("/images/addon-cafe-bar.jpg"),
  description: z.string().default("Freshly prepared courtside refreshment."),
  inStock: z.boolean().default(true),
});

export async function POST(req: NextRequest) {
  const admin = await requireAdminSession();
  if (!admin) {
    return NextResponse.json({ error: "Admin access required" }, { status: 403 });
  }

  const body = await req.json();
  const parsed = addonSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid add-on" },
      { status: 400 }
    );
  }

  const addon = await prisma.addon.create({
    data: {
      ...parsed.data,
      image: parsed.data.image || "/images/addon-cafe-bar.jpg",
    },
  });

  return NextResponse.json({ addon }, { status: 201 });
}

export async function PATCH(req: NextRequest) {
  const admin = await requireAdminSession();
  if (!admin) {
    return NextResponse.json({ error: "Admin access required" }, { status: 403 });
  }

  const body = await req.json();
  if (!body.id) {
    return NextResponse.json({ error: "Id required" }, { status: 400 });
  }

  if (typeof body.inStock === "boolean" && Object.keys(body).length === 2) {
    const addon = await prisma.addon.update({
      where: { id: body.id },
      data: { inStock: body.inStock },
    });
    return NextResponse.json({ addon });
  }

  const parsed = addonSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid add-on data" }, { status: 400 });
  }

  const addon = await prisma.addon.update({
    where: { id: body.id },
    data: parsed.data,
  });

  return NextResponse.json({ addon });
}

export async function DELETE(req: NextRequest) {
  const admin = await requireAdminSession();
  if (!admin) {
    return NextResponse.json({ error: "Admin access required" }, { status: 403 });
  }
  const id = req.nextUrl.searchParams.get("id");
  if (!id) {
    return NextResponse.json({ error: "Id required" }, { status: 400 });
  }
  await prisma.addon.delete({ where: { id } });
  return NextResponse.json({ ok: true });
}
