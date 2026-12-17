import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ slug: string }> }
) {
  const { slug } = await context.params;
  const turf = await prisma.turf.findFirst({
    where: {
      OR: [{ slug }, { id: slug }],
    },
    include: { schedules: true },
  });

  if (!turf) {
    return NextResponse.json({ error: "Turf not found" }, { status: 404 });
  }

  return NextResponse.json({ turf });
}
