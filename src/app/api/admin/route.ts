import { NextResponse } from "next/server";
import { db } from "@/prisma/db";
import { getSession } from "@/lib/auth";

// GET /api/admin — admin dashboard data (server-verified role check)
export async function GET() {
  // try/catch se BAHAR — cookies() ki dynamic rejection React handle kare
  const session = await getSession();

  try {
    if (!session) {
      return NextResponse.json({ error: "Not authenticated." }, { status: 401 });
    }

    // Role DB se dobara verify — sirf JWT ka bharosa nahi
    const me = await db.orm.public.User
      .where({ id: session.userId })
      .select("id", "email", "role")
      .all()
      .first();

    if (!me || me.role !== "ADMIN") {
      return NextResponse.json(
        { error: "Access denied — administrator only." },
        { status: 403 }
      );
    }

    // Saara data ek saath (portfolio scale — chhota data)
    const [users, conversations, messages] = await Promise.all([
      db.orm.public.User
        .select("id", "email", "name", "role", "createdAt")
        .orderBy((u) => u.createdAt.desc())
        .all(),
      db.orm.public.Conversation
        .select("id", "userId", "title", "deletedAt", "updatedAt", "createdAt")
        .orderBy((c) => c.updatedAt.desc())
        .all(),
      db.orm.public.Message
        .select("conversationId", "isPost", "createdAt")
        .all(),
    ]);

    // Counts (JS mein — scale chhota hai)
    const msgCountByConv = new Map<number, number>();
    let postsTotal = 0;
    const startOfMonth = new Date();
    startOfMonth.setDate(1);
    startOfMonth.setHours(0, 0, 0, 0);
    let postsThisMonth = 0;

    for (const m of messages) {
      msgCountByConv.set(
        m.conversationId,
        (msgCountByConv.get(m.conversationId) || 0) + 1
      );
      if (m.isPost) {
        postsTotal++;
        if (new Date(m.createdAt) >= startOfMonth) postsThisMonth++;
      }
    }

    const chatCountByUser = new Map<number, { total: number; active: number }>();
    for (const c of conversations) {
      const entry = chatCountByUser.get(c.userId) || { total: 0, active: 0 };
      entry.total++;
      if (!c.deletedAt) entry.active++;
      chatCountByUser.set(c.userId, entry);
    }

    const userEmailById = new Map(users.map((u) => [u.id, u.email]));

    const summary = {
      users: users.length,
      activeChats: conversations.filter((c) => !c.deletedAt).length,
      deletedChats: conversations.filter((c) => c.deletedAt).length,
      messages: messages.length,
      postsTotal,
      postsThisMonth,
    };

    const usersList = users.map((u) => ({
      id: u.id,
      email: u.email,
      name: u.name,
      role: u.role,
      createdAt: u.createdAt,
      chatCount: chatCountByUser.get(u.id)?.total || 0,
      activeChats: chatCountByUser.get(u.id)?.active || 0,
    }));

    const recentChats = conversations.slice(0, 30).map((c) => ({
      id: c.id,
      title: c.title,
      userEmail: userEmailById.get(c.userId) || `User #${c.userId}`,
      deleted: Boolean(c.deletedAt),
      updatedAt: c.updatedAt,
      messageCount: msgCountByConv.get(c.id) || 0,
    }));

    return NextResponse.json({ summary, users: usersList, recentChats });
  } catch (err) {
    console.error("Admin API error:", err);
    return NextResponse.json(
      { error: "Server error — please try again." },
      { status: 500 }
    );
  }
}
