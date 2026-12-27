import { NextResponse } from "next/server";
import { db } from "@/prisma/db";
import { getSession } from "@/lib/auth";

// GET /api/chats — current user ki saari chats (soft-deleted nahi)
export async function GET() {
  // try/catch se BAHAR — cookies() ki dynamic rejection React handle kare
  const session = await getSession();

  try {
    if (!session) {
      return NextResponse.json({ error: "Not authenticated." }, { status: 401 });
    }

    const chats = await db.orm.public.Conversation
      .where({ userId: session.userId, deletedAt: null })
      .select("id", "title", "updatedAt", "createdAt")
      .orderBy((c) => c.updatedAt.desc())
      .all();

    return NextResponse.json({ chats });
  } catch (err) {
    console.error("Chats list error:", err);
    return NextResponse.json(
      { error: "Server error — please try again." },
      { status: 500 }
    );
  }
}

// POST /api/chats — nayi chat create
export async function POST(request: Request) {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: "Not authenticated." }, { status: 401 });
    }

    const body = await request.json().catch(() => null);
    const title = body?.title ? String(body.title).slice(0, 100) : "New Chat";

    const chat = await db.orm.public.Conversation.create({
      userId: session.userId,
      title,
    });

    return NextResponse.json({
      chat: { id: chat.id, title: chat.title, updatedAt: chat.updatedAt },
    });
  } catch (err) {
    console.error("Chat create error:", err);
    return NextResponse.json(
      { error: "Server error — please try again." },
      { status: 500 }
    );
  }
}
