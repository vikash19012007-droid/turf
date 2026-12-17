import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET(req: NextRequest) {
  const onlyInStock = req.nextUrl.searchParams.get("inStock") === "true";
  const addons = await prisma.addon.findMany({
    where: onlyInStock ? { inStock: true } : undefined,
    orderBy: [{ category: "asc" }, { price: "asc" }],
  });
  return NextResponse.json({ addons });
}
