import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import {
  verifyPassword,
  signSessionToken,
  SESSION_COOKIE_NAME,
} from "@/lib/auth";

const loginSchema = z.discriminatedUnion("mode", [
  z.object({
    mode: z.literal("password"),
    email: z.string().email(),
    password: z.string().min(4),
  }),
  z.object({
    mode: z.literal("otp"),
    phone: z.string().min(8),
    otp: z.string().length(6),
    name: z.string().optional(),
  }),
]);

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    // Support plain { email, password } without explicit mode
    const normalized = body.mode ? body : { mode: "password", ...body };
    const parsed = loginSchema.safeParse(normalized);

    if (!parsed.success) {
      return NextResponse.json(
        { error: "Please enter valid credentials." },
        { status: 400 }
      );
    }

    let user;
    if (parsed.data.mode === "password") {
      const email = parsed.data.email.trim().toLowerCase();
      user = await prisma.user.findUnique({ where: { email } });
      if (!user) {
        return NextResponse.json(
          { error: "Invalid email or password." },
          { status: 401 }
        );
      }
      const valid = await verifyPassword(parsed.data.password, user.passwordHash);
      if (!valid) {
        return NextResponse.json(
          { error: "Invalid email or password." },
          { status: 401 }
        );
      }
    } else {
      // Demo Phone OTP login (accepts test OTP 123456)
      if (parsed.data.otp !== "123456") {
        return NextResponse.json(
          { error: "Invalid OTP. Use demo code 123456." },
          { status: 401 }
        );
      }
      const phone = parsed.data.phone.trim();
      user = await prisma.user.findFirst({ where: { phone } });
      if (!user) {
        const cleanDigits = phone.replace(/\D/g, "");
        user = await prisma.user.create({
          data: {
            name: parsed.data.name?.trim() || `Player ${cleanDigits.slice(-4)}`,
            email: `player_${cleanDigits}@turfzone.local`,
            phone,
            passwordHash: "otp-login",
            role: "CUSTOMER",
          },
        });
      }
    }

    const token = await signSessionToken({
      userId: user.id,
      email: user.email,
      name: user.name,
      role: user.role === "ADMIN" ? "ADMIN" : "CUSTOMER",
    });

    const res = NextResponse.json({
      user: {
        userId: user.id,
        email: user.email,
        name: user.name,
        role: user.role,
      },
    });

    res.cookies.set(SESSION_COOKIE_NAME, token, {
      httpOnly: true,
      sameSite: "lax",
      path: "/",
      maxAge: 60 * 60 * 24 * 7,
    });

    return res;
  } catch (err) {
    console.error("Login error:", err);
    return NextResponse.json({ error: "Login failed." }, { status: 500 });
  }
}
