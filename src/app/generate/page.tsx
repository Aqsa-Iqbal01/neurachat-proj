"use client";

import { useState, useRef, useEffect, useCallback } from "react";
import Link from "next/link";

interface Message {
  id: number;
  role: "user" | "bot";
  text: string;
  imagePreview?: string;
  isGeneratedPost?: boolean;
}

interface ChatItem {
  id: number;
  title: string;
  updatedAt: string;
}

interface Me {
  id: number;
  email: string;
  name: string | null;
  role: string;
}

const INITIAL_MESSAGE: Message = {
  id: 1,
  role: "bot",
  text: "Hi! I'm your AI Content Assistant.\n\nWrite your post details below or upload an image. Include your platform, target audience, tone, goal, or language — if anything important is missing, I'll ask you before writing the post.",
};

// ===== Copy Button Component =====
function CopyButton({ text }: { text: string }) {
  const [copied, setCopied] = useState(false);

  const handleCopy = () => {
    const cleanText = text
      .replace(/^\s*\[(HOOK|BODY|CTA)\]:\s*/gim, "")
      .replace(/^\s*"|"\s*$/g, "")
      .trim();

    navigator.clipboard.writeText(cleanText);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="mt-3 pt-2 border-t border-gray-200 flex items-center justify-end">
      <button
        onClick={handleCopy}
        className={`px-3 py-1.5 rounded-lg shadow-sm transition-all text-xs font-semibold flex items-center gap-1.5 ${
          copied
            ? "bg-green-600 text-white"
            : "bg-orange-500 hover:bg-orange-600 text-white"
        }`}
      >
        {copied ? (
          <>
            <svg
              xmlns="http://www.w3.org/2000/svg"
              className="h-3.5 w-3.5"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2.5}
                d="M5 13l4 4L19 7"
              />
            </svg>
            Copied!
          </>
        ) : (
          <>
            <svg
              xmlns="http://www.w3.org/2000/svg"
              className="h-3.5 w-3.5"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M8 5H6a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2v-1M8 5a2 2 0 002 2h2a2 2 0 002-2M8 5a2 2 0 012-2h2a2 2 0 012 2m0 0h2a2 2 0 012 2v3m2 4H10m0 0l3-3m-3 3l3 3"
              />
            </svg>
            Copy Post
          </>
        )}
      </button>
    </div>
  );
}

export default function GeneratePage() {
  const [messages, setMessages] = useState<Message[]>([INITIAL_MESSAGE]);
  const [input, setInput] = useState("");
  const [isTyping, setIsTyping] = useState(false);
  const [pendingImage, setPendingImage] = useState<{
    dataUrl: string;
    name: string;
  } | null>(null);
  const [activeImage, setActiveImage] = useState<string | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Sidebar + auth + stats
  const [chats, setChats] = useState<ChatItem[]>([]);
  const [conversationId, setConversationId] = useState<number | null>(null);
  const [me, setMe] = useState<Me | null>(null);
  const [postsThisMonth, setPostsThisMonth] = useState(0);
  const [allUsersPosts, setAllUsersPosts] = useState<number | null>(null); // ADMIN: saare users ki posts
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [loadingChat, setLoadingChat] = useState(false);

  const loadStats = useCallback(async () => {
    try {
      const res = await fetch("/api/stats");
      if (res.ok) {
        const data = await res.json();
        setPostsThisMonth(data.postsThisMonth ?? 0);
        setAllUsersPosts(data.allUsersPostsThisMonth ?? null);
      }
    } catch {
      /* ignore */
    }
  }, []);

  // Init: user + chats + stats
  useEffect(() => {
    (async () => {
      try {
        const meRes = await fetch("/api/auth/me");
        const meData = await meRes.json();
        if (!meData.user) {
          window.location.href = "/login?next=/generate";
          return;
        }
        setMe(meData.user);

        const chatsRes = await fetch("/api/chats");
        if (chatsRes.ok) {
          const chatsData = await chatsRes.json();
          setChats(chatsData.chats || []);
        }

        loadStats();
      } catch {
        /* ignore */
      }
    })();
  }, [loadStats]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, isTyping]);

  // Call /api/generate (Gemini + DB save)
  const askAI = async (
    history: Message[],
    image?: string | null
  ): Promise<{ text: string; isPost: boolean; newConversationId: number | null }> => {
    try {
      const res = await fetch("/api/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          messages: history.map((m) => ({ role: m.role, text: m.text })),
          image: image || undefined,
          conversationId,
        }),
      });
      const data = await res.json();
      if (!res.ok || data.error) {
        if (res.status === 401) {
          window.location.href = "/login?next=/generate";
          return {
            text: "🔐 Session expired — please sign in again.",
            isPost: false,
            newConversationId: null,
          };
        }
        if (res.status === 429 && data.limitReached) {
          // Monthly limit reached — friendly message (error prefix nahi)
          return {
            text: `🛑 Monthly Limit Reached\n\n${data.error || "You've used all 20 posts for this month. Your limit resets on the 1st of next month."}`,
            isPost: false,
            newConversationId: null,
          };
        }
        if (res.status === 429 || res.status === 503) {
          // Gemini high demand (server par auto-retry ke baad bhi fail hua)
          return {
            text: `⏳ AI is busy right now\n\n${data.error || "The AI model is experiencing high demand. Please try again in a few seconds."}`,
            isPost: false,
            newConversationId: null,
          };
        }
        return {
          text: `⚠️ AI error: ${data.error || "Something went wrong."}\n\nPlease try again.`,
          isPost: false,
          newConversationId: null,
        };
      }
      return {
        text: data.text as string,
        isPost: Boolean(data.isPost),
        newConversationId:
          typeof data.conversationId === "number" ? data.conversationId : null,
      };
    } catch {
      return {
        text: "⚠️ Network error — please make sure the server is running and try again.",
        isPost: false,
        newConversationId: null,
      };
    }
  };

  // Send text and/or uploaded image
  const handleSend = async () => {
    if (isTyping) return;
    const trimmed = input.trim();
    if (!trimmed && !pendingImage) return;

    const imageForTurn = pendingImage?.dataUrl ?? activeImage;
    const userMessageText =
      trimmed || `Uploaded image: ${pendingImage?.name || "image"}. Please help me create a post for it.`;

    const userMsg: Message = {
      id: Date.now(),
      role: "user",
      text: userMessageText,
      imagePreview: pendingImage?.dataUrl,
    };

    const newHistory = [...messages, userMsg];
    setMessages(newHistory);
    setInput("");
    if (pendingImage) {
      setActiveImage(pendingImage.dataUrl);
      setPendingImage(null);
    }
    setIsTyping(true);

    const wasNewChat = conversationId === null;
    const { text, isPost, newConversationId } = await askAI(
      newHistory,
      imageForTurn
    );

    if (newConversationId !== null) {
      setConversationId(newConversationId);
      if (wasNewChat) {
        const title = userMessageText.replace(/\s+/g, " ").slice(0, 60);
        setChats((prev) => [
          { id: newConversationId, title, updatedAt: new Date().toISOString() },
          ...prev,
        ]);
      }
    }

    if (isPost) setPostsThisMonth((n) => n + 1);

    const botMsg: Message = {
      id: Date.now() + 1,
      role: "bot",
      text,
      isGeneratedPost: isPost,
    };

    setMessages((prev) => [...prev, botMsg]);
    setIsTyping(false);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  // Attach image so user can add details or press Send right away
  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onloadend = () => {
      const dataUrl = reader.result as string;
      setPendingImage({ dataUrl, name: file.name });
    };
    reader.readAsDataURL(file);
    e.target.value = "";
  };

  // New chat — fresh conversation
  const handleNewChat = () => {
    setMessages([{ ...INITIAL_MESSAGE, id: Date.now() }]);
    setInput("");
    setPendingImage(null);
    setActiveImage(null);
    setIsTyping(false);
    setConversationId(null);
    setSidebarOpen(false);
  };

  // Sidebar se saved chat load karo
  const handleSelectChat = async (chat: ChatItem) => {
    if (isTyping || loadingChat) return;
    setLoadingChat(true);
    setSidebarOpen(false);
    try {
      const res = await fetch(`/api/chats/${chat.id}`);
      if (!res.ok) throw new Error();
      const data = await res.json();

      const loaded: Message[] = [
        { ...INITIAL_MESSAGE, id: Date.now() },
        ...data.messages.map(
          (m: {
            id: number;
            role: string;
            text: string | null;
            image: string | null;
            isPost: boolean;
          }) => ({
            id: m.id,
            role: m.role === "user" ? ("user" as const) : ("bot" as const),
            text: m.text || "",
            imagePreview: m.image || undefined,
            isGeneratedPost: m.isPost,
          })
        ),
      ];

      setMessages(loaded);
      setConversationId(chat.id);
      setPendingImage(null);
      setActiveImage(null);
    } catch {
      /* ignore */
    } finally {
      setLoadingChat(false);
    }
  };

  // SOFT delete — sirf sidebar se hatati hai (DB mein deletedAt set hota hai)
  const handleDeleteChat = async (e: React.MouseEvent, chat: ChatItem) => {
    e.stopPropagation();
    if (!confirm(`Delete chat "${chat.title}"?`)) return;
    try {
      const res = await fetch(`/api/chats/${chat.id}`, { method: "DELETE" });
      if (!res.ok) throw new Error();
      setChats((prev) => prev.filter((c) => c.id !== chat.id));
      if (conversationId === chat.id) handleNewChat();
    } catch {
      alert("Could not delete the chat. Please try again.");
    }
  };

  const handleLogout = async () => {
    try {
      await fetch("/api/auth/logout", { method: "POST" });
    } finally {
      window.location.href = "/login";
    }
  };

  const canSend = !isTyping && (input.trim().length > 0 || pendingImage !== null);
  const monthlyLimit = 20;

  return (
    <main className="flex flex-1 relative overflow-hidden bg-white">
      {/* ===== Sidebar ===== */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 bg-black/30 z-30 md:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}
      <aside
        className={`fixed inset-y-0 left-0 z-40 w-72 bg-gray-50 border-r border-gray-200 flex flex-col transform transition-transform duration-200 md:relative md:translate-x-0 ${
          sidebarOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        {/* Sidebar header */}
        <div className="p-4 border-b border-gray-200">
          <button
            onClick={handleNewChat}
            className="w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-orange-500 hover:bg-orange-600 text-white font-semibold text-sm transition-all"
          >
            <span className="text-lg leading-none">＋</span> New Chat
          </button>
        </div>

        {/* Chat list */}
        <div className="flex-1 overflow-y-auto p-3 space-y-1">
          {chats.length === 0 && (
            <p className="text-xs text-gray-500 text-center px-2 py-6 leading-relaxed">
              Your saved chats will appear here.
            </p>
          )}
          {chats.map((chat) => (
            <div
              key={chat.id}
              onClick={() => handleSelectChat(chat)}
              className={`group flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl cursor-pointer text-sm transition-all ${
                conversationId === chat.id
                  ? "bg-white border border-orange-300 shadow-sm"
                  : "hover:bg-white border border-transparent hover:border-gray-200"
              }`}
            >
              <span className="truncate font-medium text-gray-800">
                💬 {chat.title}
              </span>
              <button
                onClick={(e) => handleDeleteChat(e, chat)}
                title="Delete chat"
                aria-label="Delete chat"
                className="opacity-100 md:opacity-0 md:group-hover:opacity-100 p-1 rounded-md text-gray-400 hover:text-red-600 hover:bg-red-50 transition-all shrink-0"
              >
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  className="h-3.5 w-3.5"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                  strokeWidth={2}
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"
                  />
                </svg>
              </button>
            </div>
          ))}
        </div>

        {/* Sidebar footer — usage + user + logout */}
        <div className="p-4 border-t border-gray-200 space-y-3">
          {/* Monthly usage — 20 posts/month (generate API mein enforced, 429)
              ADMIN ko saare users ka monthly total dikhta hai, apna X/20 chhote mein */}
          {me?.role === "ADMIN" && allUsersPosts !== null ? (
            <div className="px-3 py-2.5 rounded-xl bg-white border border-gray-200">
              <div className="flex items-center justify-between text-xs font-semibold">
                <span className="text-gray-600">Posts this month (all users)</span>
                <span className="text-orange-600">{allUsersPosts}</span>
              </div>
              <p className="text-[11px] text-gray-500 mt-1.5">
                Your posts: {postsThisMonth}/{monthlyLimit}
              </p>
            </div>
          ) : (
            <div className="px-3 py-2.5 rounded-xl bg-white border border-gray-200">
              <div className="flex items-center justify-between text-xs font-semibold mb-1.5">
                <span className="text-gray-600">Posts this month</span>
                <span className="text-orange-600">
                  {postsThisMonth}/{monthlyLimit}
                </span>
              </div>
              <div className="h-1.5 bg-gray-100 rounded-full overflow-hidden">
                <div
                  className="h-full bg-orange-500 rounded-full transition-all"
                  style={{
                    width: `${Math.min(
                      100,
                      (postsThisMonth / monthlyLimit) * 100
                    )}%`,
                  }}
                />
              </div>
            </div>
          )}

          {/* User info */}
          <div className="flex items-center justify-between gap-2">
            <div className="min-w-0">
              <p className="text-xs font-bold text-gray-800 truncate">
                {me?.name || me?.email || "…"}
              </p>
              <p className="text-[11px] text-gray-500 truncate">
                {me?.role === "ADMIN" ? "Administrator" : "Free plan"}
              </p>
            </div>
            <button
              onClick={handleLogout}
              title="Log out"
              aria-label="Log out"
              className="p-2 rounded-lg text-gray-500 hover:text-red-600 hover:bg-red-50 transition-all shrink-0"
            >
              <svg
                xmlns="http://www.w3.org/2000/svg"
                className="h-4 w-4"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                strokeWidth={2}
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1"
                />
              </svg>
            </button>
          </div>

          {/* Admin link — sirf ADMIN ko dikhta hai */}
          {me?.role === "ADMIN" && (
            <Link
              href="/admin"
              className="block text-center text-xs font-bold text-white bg-black hover:bg-gray-800 rounded-lg py-2 transition-colors"
            >
              ⚡ Admin Dashboard
            </Link>
          )}
        </div>
      </aside>

      {/* ===== Chat column ===== */}
      <div className="flex-1 flex flex-col min-w-0 relative overflow-hidden">
        {/* Orange background orbs */}
        <div className="absolute top-10 right-10 w-64 h-64 rounded-full bg-orange-100/40 blur-3xl animate-float pointer-events-none" />
        <div
          className="absolute bottom-10 left-10 w-80 h-80 rounded-full bg-orange-50/50 blur-3xl animate-float pointer-events-none"
          style={{ animationDelay: "3s" }}
        />

        {/* ===== Header ===== */}
        <header className="relative z-10 flex items-center justify-between px-4 sm:px-6 py-4 bg-white border-b border-orange-100">
          <div className="flex items-center gap-3">
            {/* Mobile sidebar toggle */}
            <button
              onClick={() => setSidebarOpen((v) => !v)}
              className="md:hidden p-2 rounded-lg hover:bg-orange-50 transition-all"
              title="Open chats"
              aria-label="Open chats"
            >
              <svg
                xmlns="http://www.w3.org/2000/svg"
                className="h-5 w-5 text-orange-500"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                strokeWidth={2}
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M4 6h16M4 12h16M4 18h16"
                />
              </svg>
            </button>
            <Link href="/" className="flex items-center gap-3">
              <span className="text-2xl sm:text-3xl">🤖</span>
              <div>
                <h1 className="text-lg sm:text-xl font-bold text-black">
                  Neural<span className="text-orange-500">Chat</span>
                </h1>
                <p className="text-xs sm:text-sm text-gray-600 font-medium">
                  AI Content Generator
                </p>
              </div>
            </Link>
          </div>

          {/* Mobile posts counter — admin: saare users ka total */}
          <span className="md:hidden text-xs font-bold text-orange-600 bg-orange-50 border border-orange-200 px-2.5 py-1.5 rounded-lg">
            {me?.role === "ADMIN" && allUsersPosts !== null
              ? `${allUsersPosts} posts (all users)`
              : `${postsThisMonth}/${monthlyLimit} posts`}
          </span>
        </header>

        {/* ===== Chat Messages ===== */}
        <div className="relative z-10 flex-1 overflow-y-auto px-4 py-6 sm:px-6">
          <div className="max-w-3xl mx-auto space-y-4">
            {messages.map((msg) => (
              <div
                key={msg.id}
                className={`flex ${msg.role === "user" ? "justify-end" : "justify-start"}`}
              >
                <div
                  className={`max-w-[85%] sm:max-w-[75%] rounded-2xl px-5 py-4 text-base leading-relaxed whitespace-pre-wrap font-medium ${
                    msg.role === "user"
                      ? "bg-orange-500 text-white rounded-br-md"
                      : "bg-gray-100 text-black border border-gray-200 rounded-bl-md"
                  }`}
                >
                  <div className="flex items-start gap-2">
                    {msg.role === "bot" && (
                      <span className="text-xl mt-0.5 shrink-0">🤖</span>
                    )}
                    <div className="flex-1 relative min-h-[24px]">
                      {msg.imagePreview && (
                        <img
                          src={msg.imagePreview}
                          alt="Uploaded image"
                          className="mb-3 max-h-60 w-auto rounded-xl object-cover border border-white/30"
                        />
                      )}
                      <div>{msg.text}</div>

                      {/* Copy Button — only on generated posts */}
                      {msg.role === "bot" && msg.isGeneratedPost && (
                        <CopyButton text={msg.text} />
                      )}
                    </div>
                  </div>
                </div>
              </div>
            ))}

            {/* Typing indicator */}
            {isTyping && (
              <div className="flex justify-start">
                <div className="bg-gray-100 border border-gray-200 rounded-2xl rounded-bl-md px-5 py-4 flex items-center gap-3">
                  <span className="text-xl">🤖</span>
                  <div className="flex gap-1.5">
                    <span className="w-2.5 h-2.5 rounded-full bg-orange-500 typing-dot" />
                    <span className="w-2.5 h-2.5 rounded-full bg-orange-300 typing-dot" />
                    <span className="w-2.5 h-2.5 rounded-full bg-orange-500 typing-dot" />
                  </div>
                </div>
              </div>
            )}

            <div ref={messagesEndRef} />
          </div>
        </div>

        {/* ===== Input Area ===== */}
        <div className="relative z-10 px-4 py-4 sm:px-6 bg-white border-t border-orange-100">
          <div className="max-w-3xl mx-auto space-y-2">
            {/* Hidden file input */}
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              onChange={handleImageUpload}
              className="hidden"
            />

            {/* Attached image preview */}
            {pendingImage && (
              <div className="flex items-center gap-3 px-3 py-2 bg-orange-50 border border-orange-200 rounded-xl w-fit max-w-full">
                <img
                  src={pendingImage.dataUrl}
                  alt={pendingImage.name}
                  className="h-12 w-12 rounded-lg object-cover border border-orange-200 shrink-0"
                />
                <span className="text-sm font-medium text-gray-800 truncate max-w-[200px]">
                  {pendingImage.name}
                </span>
                <button
                  onClick={() => setPendingImage(null)}
                  className="ml-1 px-2 py-0.5 text-xs font-bold rounded-full text-gray-600 hover:text-black hover:bg-orange-100 transition-colors"
                  title="Remove image"
                  aria-label="Remove image"
                >
                  ×
                </button>
              </div>
            )}

            <div className="flex items-end gap-2 sm:gap-3 bg-white rounded-2xl p-3 sm:p-4 border-2 border-orange-300 shadow-lg shadow-orange-100 transition-all">
              {/* Image upload icon */}
              <button
                onClick={() => fileInputRef.current?.click()}
                disabled={isTyping}
                className="p-2 rounded-lg hover:bg-orange-50 transition-all shrink-0 group disabled:opacity-50"
                title="Upload Image"
                aria-label="Upload Image"
              >
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  className="h-6 w-6 text-orange-500 group-hover:text-orange-600 transition-colors"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                  strokeWidth={2}
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z"
                  />
                </svg>
              </button>

              <textarea
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder={
                  pendingImage
                    ? "Add details for this image (platform, target audience, tone...) or press Send"
                    : "Write your post details (topic, platform, target audience, tone, language)..."
                }
                rows={1}
                className="flex-1 min-w-0 bg-transparent resize-none outline-none text-base max-h-32 font-medium text-black placeholder-gray-500"
              />

              <button
                onClick={handleSend}
                disabled={!canSend}
                className={`px-4 sm:px-6 py-3 rounded-xl font-semibold transition-all shrink-0 text-sm sm:text-base ${
                  canSend
                    ? "text-white bg-orange-500 hover:bg-orange-600 hover:shadow-[0_0_20px_rgba(255,107,0,0.4)]"
                    : "text-gray-400 bg-gray-100 cursor-not-allowed"
                }`}
              >
                Send ➤
              </button>
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}
