import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { db } from "@/prisma/db";

// POST /api/auth/register — naya account banata hai
// NOTE: Session yahan NAHI banta — user login page par sign in karega
export async function POST(request: Request) {
  try {
    const body = await request.json().catch(() => null);
    const email = String(body?.email || "").trim().toLowerCase();
    const password = String(body?.password || "");
    const name = body?.name ? String(body.name).trim() : null;

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return NextResponse.json(
        { error: "Please enter a valid email address." },
        { status: 400 }
      );
    }
    if (password.length < 8) {
      return NextResponse.json(
        { error: "Password must be at least 8 characters long." },
        { status: 400 }
      );
    }

    const existing = await db.orm.public.User.where({ email }).all().first();
    if (existing) {
      return NextResponse.json(
        { error: "An account with this email already exists. Please sign in instead." },
        { status: 409 }
      );
    }

    // ADMIN_EMAIL wala email = admin role
    const adminEmail = (process.env.ADMIN_EMAIL || "").trim().toLowerCase();
    const role = adminEmail && email === adminEmail ? "ADMIN" : "USER";

    const passwordHash = await bcrypt.hash(password, 10);
    const user = await db.orm.public.User.create({
      email,
      password: passwordHash,
      name,
      role,
    });

    // Auto-login NAHI — user ko login page par sign in karna hoga
    return NextResponse.json({ ok: true, role: user.role });
  } catch (err) {
    console.error("Register error:", err);
    return NextResponse.json(
      { error: "Server error — please try again." },
      { status: 500 }
    );
  }
}
