import { NextResponse } from "next/server";
import { db } from "@/prisma/db";
import { getSession } from "@/lib/auth";

// GET /api/stats — current user ka monthly usage (20 posts/month — ab generate route mein ENFORCED)
export async function GET() {
  // try/catch se BAHAR — cookies() ki dynamic rejection React handle kare
  const session = await getSession();

  try {
    if (!session) {
      return NextResponse.json({ error: "Not authenticated." }, { status: 401 });
    }

    const conversations = await db.orm.public.Conversation
      .where({ userId: session.userId })
      .select("id")
      .all();

    const convIds = conversations.map((c) => c.id);

    const startOfMonth = new Date();
    startOfMonth.setDate(1);
    startOfMonth.setHours(0, 0, 0, 0);

    let postsThisMonth = 0;
    if (convIds.length > 0) {
      const rows = await db.orm.public.Message
        .where((m) => m.conversationId.in(convIds))
        .select("conversationId", "isPost", "createdAt")
        .all();

      postsThisMonth = rows.filter(
        (r) => r.isPost && new Date(r.createdAt) >= startOfMonth
      ).length;
    }

    // ADMIN ke liye: saare users ki total posts this month (sidebar mein dikhane ke liye)
    let allUsersPostsThisMonth: number | null = null;
    if (session.role === "ADMIN") {
      const allConv = await db.orm.public.Conversation
        .select("id")
        .all();
      const allIds = allConv.map((c) => c.id);
      if (allIds.length > 0) {
        const allRows = await db.orm.public.Message
          .where((m) => m.conversationId.in(allIds))
          .select("isPost", "createdAt")
          .all();
        allUsersPostsThisMonth = allRows.filter(
          (r) => r.isPost && new Date(r.createdAt) >= startOfMonth
        ).length;
      } else {
        allUsersPostsThisMonth = 0;
      }
    }

    return NextResponse.json({
      postsThisMonth,
      allUsersPostsThisMonth, // sirf ADMIN ke liye (warna null)
      monthlyLimit: 20, // generate route mein enforce hota hai (429)
      chats: convIds.length,
    });
  } catch (err) {
    console.error("Stats error:", err);
    return NextResponse.json(
      { error: "Server error — please try again." },
      { status: 500 }
    );
  }
}
