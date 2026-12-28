import { NextResponse } from "next/server";
import { db } from "@/prisma/db";
import { getSession } from "@/lib/auth";

// Server-side only — key browser mein NAHI jati
// (Node.js runtime default hai — cacheComponents ke saath runtime export allowed NAHI)

const MODEL = process.env.GEMINI_MODEL || "gemini-3.5-flash-lite";
const API_URL = "https://generativelanguage.googleapis.com/v1beta/models";

interface ChatMsg {
  role: "user" | "bot";
  text: string;
}

interface GenerateBody {
  messages: ChatMsg[];
  image?: string; // data:image/png;base64,....
  conversationId?: number | null; // saved chat (sidebar) — nayi ho toh null
  mode?: "chat" | "content" | "image";
  settings?: {
    platform?: string;
    style?: string;
    language?: string;
    topic?: string;
    audience?: string;
    goal?: string;
  };
}

// System prompt — NeuralChat behavior
function getSystemPrompt(hasImage: boolean): string {
  return `You are NeuralChat, an expert social media content generator.

LANGUAGE RULE:
- Always reply in English.
- Only write the generated social media post in another language if the user explicitly requests that language; all questions and clarifications must still be in English.

WORKFLOW RULE:
Check the full conversation history (and the attached image, if any) to see whether the user has provided these key details:
1. Topic / Context (an uploaded image counts as having a topic/context)
2. Platform (e.g., Instagram, Facebook, LinkedIn, Twitter/X, TikTok, etc.)
3. Target Audience (e.g., general audience, professionals, entrepreneurs, Gen Z/youth, B2B clients, parents, etc.)

- If ANY of those key details is missing (for example, the user did not mention the platform or target audience, or sent no image and no topic):
  - Start your reply with the exact marker [[ASK]] followed by a newline.
  - Adopt the tone of a polished, helpful senior social media strategist.
  - Open with one brief, courteous sentence acknowledging their request (e.g., if an image was uploaded, acknowledge it professionally).
  - Present ONLY the missing details as a clean, numbered list with concise examples in parentheses so they are effortless to answer:
    - Example format:
      I'd be happy to craft a strong post for you. To tailor it effectively, could you please share:
      1. Target Platform — (e.g., Instagram, Facebook, LinkedIn, or X)
      2. Target Audience — (e.g., working professionals, entrepreneurs, Gen Z, or B2B decision-makers)
  - End with one crisp optional note on a new line:
    Optional: Feel free to mention a preferred tone, goal, or language — otherwise, I'll default to a professional, engaging style in English.
  - Keep it concise, well-spaced, polite, and free of slang, filler, or emojis.
  - Do NOT generate the post yet.

- If the user HAS provided the key details (topic or image + platform + target audience):
  - Start your reply with the exact marker [[POST]] followed by a newline.
  - Immediately write the ready-to-publish post with NO conversational intro, NO greeting, and NO wrapping text (no "Here is your post", no "Hope you like this").
  - CRITICAL: Do NOT include structural labels, brackets, or surrounding quotes such as [HOOK], [BODY], [CTA], Hook:, Body:, CTA:, or SEO:.
  - Use this natural structure (separated by blank lines, with NO labels):
    1. A strong, attention-grabbing opening line.
    2. Value-driven body content or story based on the topic${hasImage ? " and what you clearly see in the image" : ""}.
    3. A clear, natural call to action.
    4. 5-8 SEO-optimized relevant hashtags on the final line (#hashtag1 #hashtag2 ...).
  - Match the platform style: Instagram = visual/emoji/trendy, Facebook = conversational/community, Twitter/X = short/punchy max 280 chars, LinkedIn = professional/insightful.
  - Tailor the message to the Target Audience and any requested style/tone, goal, or language.
  - If the user asks to revise, regenerate, shorten, change tone/platform/language, or adjust a previously generated post, apply the requested changes while keeping the previous details and start with [[POST]].`;
}

function buildContents(messages: ChatMsg[], image?: string) {
  const contents = messages.map((m) => ({
    role: m.role === "bot" ? "model" : "user",
    parts: [{ text: m.text }],
  }));

  // Attach image to the latest user message so the model can always inspect it
  if (image && contents.length > 0) {
    const commaIdx = image.indexOf(",");
    const header = image.slice(0, commaIdx); // data:image/png;base64
    const data = image.slice(commaIdx + 1);
    const mime = header.replace("data:", "").replace(";base64", "") || "image/png";

    for (let i = contents.length - 1; i >= 0; i--) {
      if (contents[i].role === "user") {
        contents[i].parts.push({
          inlineData: { mimeType: mime, data },
        } as never);
        break;
      }
    }
  }

  return contents;
}

export async function POST(request: Request) {
  try {
    // Login required — bina login ke generate nahi
    const session = await getSession();
    if (!session) {
      return NextResponse.json(
        { error: "Please sign in to generate content." },
        { status: 401 }
      );
    }

    const body: GenerateBody = await request.json();
    const { messages, image } = body;

    // ===== MONTHLY LIMIT — 20 posts per account (puri platform par enforce) =====
    const MONTHLY_POST_LIMIT = 20;
    const startOfMonth = new Date();
    startOfMonth.setDate(1);
    startOfMonth.setHours(0, 0, 0, 0);

    try {
      const convs = await db.orm.public.Conversation
        .where({ userId: session.userId })
        .select("id")
        .all();
      const convIds = convs.map((c) => c.id);

      let postsThisMonth = 0;
      if (convIds.length > 0) {
        const rows = await db.orm.public.Message
          .where((m) => m.conversationId.in(convIds))
          .select("isPost", "createdAt")
          .all();
        postsThisMonth = rows.filter(
          (r) => r.isPost && new Date(r.createdAt) >= startOfMonth
        ).length;
      }

      if (postsThisMonth >= MONTHLY_POST_LIMIT) {
        return NextResponse.json(
          {
            error: `You've used all ${MONTHLY_POST_LIMIT} posts for this month. Your limit resets on the 1st of next month.`,
            limitReached: true,
            postsThisMonth,
            monthlyLimit: MONTHLY_POST_LIMIT,
          },
          { status: 429 }
        );
      }
    } catch (limitErr) {
      // Limit check fail ho to generate mat roko (DB outage mein app chalti rahe)
      console.error("Monthly limit check failed:", limitErr);
    }

    // Chat save — conversation ka setup (DB fail ho toh generate phir bhi chale)
    let conversationId: number | null =
      typeof body.conversationId === "number" && Number.isFinite(body.conversationId)
        ? body.conversationId
        : null;

    try {
      if (conversationId === null) {
        const firstUserMsg = [...messages].reverse().find((m) => m.role === "user");
        const title = (firstUserMsg?.text || "New Chat").replace(/\s+/g, " ").slice(0, 60);
        const chat = await db.orm.public.Conversation.create({
          userId: session.userId,
          title,
        });
        conversationId = chat.id;
      } else {
        // Ownership check — kisi aur ki chat par na likhe
        const owns = await db.orm.public.Conversation
          .where({ id: conversationId, userId: session.userId })
          .all()
          .first();
        if (!owns) conversationId = null;
      }

      if (conversationId !== null) {
        const lastUserMsg = [...messages].reverse().find((m) => m.role === "user");
        await db.orm.public.Message.create({
          conversationId,
          role: "user",
          text: lastUserMsg?.text || "",
          image: image || null,
        });
      }
    } catch (dbErr) {
      console.error("Save user message failed:", dbErr);
    }

    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      return NextResponse.json(
        { error: "GEMINI_API_KEY is missing — please check your .env.local file." },
        { status: 500 }
      );
    }

    if (!messages || messages.length === 0) {
      return NextResponse.json({ error: "Messages are required." }, { status: 400 });
    }

    // Gemini high demand (429/503) par auto-retry — backoff ke saath
    const MAX_ATTEMPTS = 3;
    let res: Response | null = null;
    let data: {
      candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
      error?: { message?: string };
    } | null = null;

    for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt++) {
      res = await fetch(`${API_URL}/${MODEL}:generateContent`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-goog-api-key": apiKey,
        },
        body: JSON.stringify({
          systemInstruction: {
            parts: [{ text: getSystemPrompt(Boolean(image)) }],
          },
          contents: buildContents(messages, image),
          generationConfig: {
            temperature: 0.85,
            maxOutputTokens: 1024,
          },
        }),
        cache: "no-store",
      });

      data = await res.json().catch(() => null);

      if (res.ok) break;

      // High demand / rate limit — thodi der baad dobara try karo
      const busy = res.status === 429 || res.status === 503;
      if (busy && attempt < MAX_ATTEMPTS) {
        await new Promise((r) => setTimeout(r, attempt * 1500)); // 1.5s, 3s
        continue;
      }
      break;
    }

    if (!res || !res.ok) {
      const status = res?.status ?? 502;
      const busy = status === 429 || status === 503;
      const msg = busy
        ? "The AI model is experiencing high demand. Please try again in a few seconds."
        : data?.error?.message || `Gemini API error (${status})`;
      console.error("Gemini error:", msg);
      return NextResponse.json({ error: msg }, { status: busy ? 503 : status });
    }

    const parts = data?.candidates?.[0]?.content?.parts || [];
    const rawText = parts
      .map((p: { text?: string }) => p.text || "")
      .join("")
      .trim();

    if (!rawText) {
      return NextResponse.json(
        { error: "Empty response from Gemini (possibly blocked by safety filters)." },
        { status: 502 }
      );
    }

    let isPost = false;
    let text = rawText;

    if (text.startsWith("[[POST]]")) {
      isPost = true;
      text = text.slice("[[POST]]".length).trim();
    } else if (text.startsWith("[[ASK]]")) {
      isPost = false;
      text = text.slice("[[ASK]]".length).trim();
    } else {
      isPost = /(^|\s)#[A-Za-z0-9_]+/.test(text);
    }

    if (isPost) {
      text = text
        .replace(/^\s*\[(HOOK|BODY|CTA)\]:\s*/gim, "")
        .replace(/^\s*"|"\s*$/g, "")
        .trim();
    }

    // AI ka jawab save karo (chat history ke liye)
    if (conversationId !== null) {
      try {
        await db.orm.public.Message.create({
          conversationId,
          role: "assistant",
          text,
          isPost,
        });
        await db.orm.public.Conversation
          .where({ id: conversationId })
          .updateFirst({ updatedAt: new Date() });
      } catch (dbErr) {
        console.error("Save assistant message failed:", dbErr);
      }
    }

    return NextResponse.json({ text, isPost, conversationId });
  } catch (err) {
    console.error("Route error:", err);
    return NextResponse.json(
      { error: "Server error — please check the server console." },
      { status: 500 }
    );
  }
}
