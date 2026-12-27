import { NextResponse } from "next/server";
import { db } from "@/prisma/db";
import { getSession } from "@/lib/auth";

// GET /api/auth/me — current logged-in user (nahi toh null)
export async function GET() {
  // getSession() try/catch ke BAHAR — React ki dynamic rejection handle ho sake
  const session = await getSession();

  try {
    if (!session) return NextResponse.json({ user: null });

    const user = await db.orm.public.User
      .where({ id: session.userId })
      .select("id", "email", "name", "role")
      .all()
      .first();

    if (!user) return NextResponse.json({ user: null });
    return NextResponse.json({ user });
  } catch (err) {
    console.error("Me error:", err);
    return NextResponse.json({ user: null });
  }
}
