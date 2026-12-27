import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { db } from "@/prisma/db";
import { createSession } from "@/lib/auth";

// POST /api/auth/login — email + password se login
export async function POST(request: Request) {
  try {
    const body = await request.json().catch(() => null);
    const email = String(body?.email || "").trim().toLowerCase();
    const password = String(body?.password || "");

    if (!email || !password) {
      return NextResponse.json(
        { error: "Email and password are required." },
        { status: 400 }
      );
    }

    const user = await db.orm.public.User.where({ email }).all().first();
    if (!user) {
      return NextResponse.json(
        { error: "Invalid email or password." },
        { status: 401 }
      );
    }

    const valid = await bcrypt.compare(password, user.password);
    if (!valid) {
      return NextResponse.json(
        { error: "Invalid email or password." },
        { status: 401 }
      );
    }

    await createSession({ userId: user.id, email: user.email, role: user.role });
    return NextResponse.json({ ok: true, role: user.role });
  } catch (err) {
    console.error("Login error:", err);
    return NextResponse.json(
      { error: "Server error — please try again." },
      { status: 500 }
    );
  }
}
