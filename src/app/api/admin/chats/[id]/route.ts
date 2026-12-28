import { NextResponse } from "next/server";
import { db } from "@/prisma/db";
import { getSession } from "@/lib/auth";

type Params = { params: Promise<{ id: string }> };

// GET /api/admin/chats/[id] — ADMIN: kisi bhi user ki chat ke messages padhe
// (soft-deleted chats bhi — admin ko sab dikhta hai)
export async function GET(_request: Request, { params }: Params) {
  // getSession() try/catch ke BAHAR — cookies() ki dynamic rejection React handle kare
  const session = await getSession();

  try {
    if (!session) {
      return NextResponse.json({ error: "Not authenticated." }, { status: 401 });
    }

    // Role DB se dobara verify — sirf JWT ka bharosa nahi
    const me = await db.orm.public.User
      .where({ id: session.userId })
      .select("id", "role")
      .all()
      .first();

    if (!me || me.role !== "ADMIN") {
      return NextResponse.json(
        { error: "Access denied — administrator only." },
        { status: 403 }
      );
    }

    const { id } = await params;
    const conversationId = Number(id);
    if (!Number.isFinite(conversationId)) {
      return NextResponse.json({ error: "Invalid chat id." }, { status: 400 });
    }

    const chat = await db.orm.public.Conversation
      .where({ id: conversationId })
      .select("id", "userId", "title", "deletedAt", "createdAt", "updatedAt")
      .all()
      .first();

    if (!chat) {
      return NextResponse.json({ error: "Chat not found." }, { status: 404 });
    }

    const owner = await db.orm.public.User
      .where({ id: chat.userId })
      .select("id", "email", "name")
      .all()
      .first();

    const messages = await db.orm.public.Message
      .where({ conversationId })
      .select("id", "role", "text", "image", "isPost", "createdAt")
      .orderBy((m) => m.createdAt.asc())
      .all();

    return NextResponse.json({
      chat: {
        id: chat.id,
        title: chat.title,
        deleted: Boolean(chat.deletedAt),
        createdAt: chat.createdAt,
        updatedAt: chat.updatedAt,
      },
      owner: owner
        ? { id: owner.id, email: owner.email, name: owner.name }
        : null,
      messages,
    });
  } catch (err) {
    console.error("Admin chat read error:", err);
    return NextResponse.json(
      { error: "Server error — please try again." },
      { status: 500 }
    );
  }
}
