"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

interface Summary {
  users: number;
  activeChats: number;
  deletedChats: number;
  messages: number;
  postsTotal: number;
  postsThisMonth: number;
}

interface UserRow {
  id: number;
  email: string;
  name: string | null;
  role: string;
  createdAt: string;
  chatCount: number;
  activeChats: number;
}

interface ChatRow {
  id: number;
  title: string;
  userEmail: string;
  deleted: boolean;
  updatedAt: string;
  messageCount: number;
}

function formatDate(value: string) {
  try {
    return new Date(value).toLocaleDateString("en-GB", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  } catch {
    return "—";
  }
}

export default function AdminPage() {
  const [summary, setSummary] = useState<Summary | null>(null);
  const [users, setUsers] = useState<UserRow[]>([]);
  const [recentChats, setRecentChats] = useState<ChatRow[]>([]);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      try {
        const res = await fetch("/api/admin");
        if (res.status === 401) {
          window.location.href = "/login?next=/admin";
          return;
        }
        const data = await res.json();
        if (!res.ok) {
          setError(data.error || "Access denied.");
          return;
        }
        setSummary(data.summary);
        setUsers(data.users || []);
        setRecentChats(data.recentChats || []);
      } catch {
        setError("Network error — please try again.");
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  if (loading) {
    return (
      <main className="min-h-screen flex items-center justify-center bg-gray-50">
        <p className="text-gray-500 font-medium">Loading dashboard…</p>
      </main>
    );
  }

  if (error) {
    return (
      <main className="min-h-screen flex flex-col items-center justify-center bg-gray-50 gap-4 px-4">
        <div className="text-4xl">🔒</div>
        <h1 className="text-xl font-bold text-black">Access Denied</h1>
        <p className="text-gray-600 text-center max-w-md">{error}</p>
        <Link
          href="/generate"
          className="px-5 py-2.5 rounded-xl bg-orange-500 hover:bg-orange-600 text-white font-semibold text-sm transition-colors"
        >
          Back to App
        </Link>
      </main>
    );
  }

  const cards = [
    { label: "Total Users", value: summary?.users ?? 0, icon: "👥" },
    { label: "Active Chats", value: summary?.activeChats ?? 0, icon: "💬" },
    { label: "Deleted Chats", value: summary?.deletedChats ?? 0, icon: "🗑️" },
    { label: "Total Messages", value: summary?.messages ?? 0, icon: "✉️" },
    { label: "Posts Generated", value: summary?.postsTotal ?? 0, icon: "📝" },
    {
      label: "Posts This Month",
      value: `${summary?.postsThisMonth ?? 0}/20`,
      icon: "📅",
    },
  ];

  return (
    <main className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white border-b border-gray-200 px-6 py-4 flex items-center justify-between sticky top-0 z-10">
        <div className="flex items-center gap-3">
          <span className="text-2xl">⚡</span>
          <div>
            <h1 className="text-lg font-bold text-black">Admin Dashboard</h1>
            <p className="text-xs text-gray-500 font-medium">
              NeuralChat — Content Generator
            </p>
          </div>
        </div>
        <Link
          href="/generate"
          className="px-4 py-2 rounded-xl bg-black hover:bg-gray-800 text-white text-sm font-semibold transition-colors"
        >
          ← Back to App
        </Link>
      </header>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-8">
        {/* Summary cards */}
        <section className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
          {cards.map((card) => (
            <div
              key={card.label}
              className="bg-white rounded-2xl border border-gray-200 p-4 shadow-sm"
            >
              <div className="text-2xl mb-2">{card.icon}</div>
              <div className="text-2xl font-extrabold text-black">
                {card.value}
              </div>
              <div className="text-xs font-semibold text-gray-500 mt-1">
                {card.label}
              </div>
            </div>
          ))}
        </section>

        {/* Users table */}
        <section className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden">
          <div className="px-5 py-4 border-b border-gray-100 flex items-center justify-between">
            <h2 className="font-bold text-black">👥 Users</h2>
            <span className="text-xs font-semibold text-gray-400">
              {users.length} total
            </span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-gray-50 text-left text-xs font-bold text-gray-500">
                  <th className="px-5 py-3">Email</th>
                  <th className="px-5 py-3">Name</th>
                  <th className="px-5 py-3">Role</th>
                  <th className="px-5 py-3">Chats</th>
                  <th className="px-5 py-3">Joined</th>
                </tr>
              </thead>
              <tbody>
                {users.length === 0 && (
                  <tr>
                    <td colSpan={5} className="px-5 py-6 text-center text-gray-400">
                      No users yet.
                    </td>
                  </tr>
                )}
                {users.map((u) => (
                  <tr key={u.id} className="border-t border-gray-100 hover:bg-orange-50/40">
                    <td className="px-5 py-3 font-medium text-gray-900">
                      {u.email}
                    </td>
                    <td className="px-5 py-3 text-gray-600">{u.name || "—"}</td>
                    <td className="px-5 py-3">
                      <span
                        className={`px-2 py-1 rounded-full text-[11px] font-bold ${
                          u.role === "ADMIN"
                            ? "bg-black text-white"
                            : "bg-orange-100 text-orange-700"
                        }`}
                      >
                        {u.role}
                      </span>
                    </td>
                    <td className="px-5 py-3 text-gray-600">
                      {u.activeChats}/{u.chatCount}
                    </td>
                    <td className="px-5 py-3 text-gray-500">
                      {formatDate(u.createdAt)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        {/* Recent chats (deleted bhi dikhti hain — badge ke saath) */}
        <section className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden">
          <div className="px-5 py-4 border-b border-gray-100 flex items-center justify-between">
            <h2 className="font-bold text-black">💬 Recent Chats</h2>
            <span className="text-xs font-semibold text-gray-400">
              soft-deleted chats included
            </span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-gray-50 text-left text-xs font-bold text-gray-500">
                  <th className="px-5 py-3">Chat</th>
                  <th className="px-5 py-3">User</th>
                  <th className="px-5 py-3">Messages</th>
                  <th className="px-5 py-3">Status</th>
                  <th className="px-5 py-3">Updated</th>
                </tr>
              </thead>
              <tbody>
                {recentChats.length === 0 && (
                  <tr>
                    <td colSpan={5} className="px-5 py-6 text-center text-gray-400">
                      No chats yet.
                    </td>
                  </tr>
                )}
                {recentChats.map((c) => (
                  <tr key={c.id} className="border-t border-gray-100 hover:bg-orange-50/40">
                    <td className="px-5 py-3 font-medium text-gray-900 max-w-[260px] truncate">
                      {c.title}
                    </td>
                    <td className="px-5 py-3 text-gray-600">{c.userEmail}</td>
                    <td className="px-5 py-3 text-gray-600">{c.messageCount}</td>
                    <td className="px-5 py-3">
                      {c.deleted ? (
                        <span className="px-2 py-1 rounded-full text-[11px] font-bold bg-red-100 text-red-600">
                          🗑️ Deleted by user
                        </span>
                      ) : (
                        <span className="px-2 py-1 rounded-full text-[11px] font-bold bg-green-100 text-green-700">
                          Active
                        </span>
                      )}
                    </td>
                    <td className="px-5 py-3 text-gray-500">
                      {formatDate(c.updatedAt)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </main>
  );
}
