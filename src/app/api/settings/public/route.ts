import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET() {
  const setting = await prisma.setting.findUnique({
    where: { id: "default" },
  });
  return NextResponse.json({ setting });
}
