import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireAdminSession } from "@/lib/auth";

export async function GET() {
  const admin = await requireAdminSession();
  if (!admin) {
    return NextResponse.json({ error: "Admin access required" }, { status: 403 });
  }

  const tournaments = await prisma.tournament.findMany({
    include: {
      registrations: {
        orderBy: { createdAt: "desc" },
      },
    },
    orderBy: { date: "asc" },
  });

  return NextResponse.json({ tournaments });
}

const tournamentSchema = z.object({
  name: z.string().min(3),
  sport: z.string().min(2),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  time: z.string().min(2),
  entryFee: z.coerce.number().int().min(0),
  maxTeams: z.coerce.number().int().min(2),
  prizePool: z.string().min(2),
  rules: z.string().min(5),
  image: z.string().default("/images/tournament-night.jpg"),
  status: z.enum(["UPCOMING", "ONGOING", "COMPLETED"]).default("UPCOMING"),
});

export async function POST(req: NextRequest) {
  const admin = await requireAdminSession();
  if (!admin) {
    return NextResponse.json({ error: "Admin access required" }, { status: 403 });
  }

  const body = await req.json();
  const parsed = tournamentSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid tournament" },
      { status: 400 }
    );
  }

  const tournament = await prisma.tournament.create({
    data: {
      ...parsed.data,
      image: parsed.data.image || "/images/tournament-night.jpg",
    },
    include: { registrations: true },
  });

  return NextResponse.json({ tournament }, { status: 201 });
}

export async function PATCH(req: NextRequest) {
  const admin = await requireAdminSession();
  if (!admin) {
    return NextResponse.json({ error: "Admin access required" }, { status: 403 });
  }

  const body = await req.json();

  // Registration approve/reject
  if (body.registrationId && body.approvalStatus) {
    const reg = await prisma.tournamentRegistration.update({
      where: { id: body.registrationId },
      data: {
        approvalStatus: body.approvalStatus,
      },
    });
    return NextResponse.json({ registration: reg });
  }

  if (!body.id) {
    return NextResponse.json({ error: "Tournament id required" }, { status: 400 });
  }

  const parsed = tournamentSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid tournament data" }, { status: 400 });
  }

  const tournament = await prisma.tournament.update({
    where: { id: body.id },
    data: parsed.data,
    include: { registrations: true },
  });

  return NextResponse.json({ tournament });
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
  await prisma.tournament.delete({ where: { id } });
  return NextResponse.json({ ok: true });
}
