import { NextResponse } from "next/server";
import { db } from "@/prisma/db";
import { getSession } from "@/lib/auth";

type Params = { params: Promise<{ id: string }> };

// GET /api/chats/[id] — chat ke messages
export async function GET(_request: Request, { params }: Params) {
  // try/catch se BAHAR — cookies() ki dynamic rejection React handle kare
  const session = await getSession();

  try {
    if (!session) {
      return NextResponse.json({ error: "Not authenticated." }, { status: 401 });
    }

    const { id } = await params;
    const conversationId = Number(id);
    if (!Number.isFinite(conversationId)) {
      return NextResponse.json({ error: "Invalid chat id." }, { status: 400 });
    }

    const chat = await db.orm.public.Conversation
      .where({ id: conversationId, userId: session.userId })
      .all()
      .first();

    if (!chat) {
      return NextResponse.json({ error: "Chat not found." }, { status: 404 });
    }

    const messages = await db.orm.public.Message
      .where({ conversationId })
      .select("id", "role", "text", "image", "isPost", "createdAt")
      .orderBy((m) => m.createdAt.asc())
      .all();

    return NextResponse.json({
      chat: { id: chat.id, title: chat.title },
      messages,
    });
  } catch (err) {
    console.error("Chat get error:", err);
    return NextResponse.json(
      { error: "Server error — please try again." },
      { status: 500 }
    );
  }
}

// DELETE /api/chats/[id] — SOFT delete (deletedAt set — admin ko phir bhi dikhegi)
export async function DELETE(_request: Request, { params }: Params) {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: "Not authenticated." }, { status: 401 });
    }

    const { id } = await params;
    const conversationId = Number(id);
    if (!Number.isFinite(conversationId)) {
      return NextResponse.json({ error: "Invalid chat id." }, { status: 400 });
    }

    const updated = await db.orm.public.Conversation
      .where({ id: conversationId, userId: session.userId, deletedAt: null })
      .updateFirst({ deletedAt: new Date() });

    if (!updated) {
      return NextResponse.json({ error: "Chat not found." }, { status: 404 });
    }

    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("Chat delete error:", err);
    return NextResponse.json(
      { error: "Server error — please try again." },
      { status: 500 }
    );
  }
}
