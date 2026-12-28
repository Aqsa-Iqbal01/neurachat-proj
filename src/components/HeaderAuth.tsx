"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";

type Me = {
  id: number;
  email: string;
  name: string | null;
  role: string;
};

// Home page ka header auth area:
// - Loading: skeleton (layout shift na ho)
// - Logged out: Sign in + Get Started buttons
// - Logged in: profile icon + dropdown (Start Generating, Admin, Log out)
export default function HeaderAuth() {
  const [me, setMe] = useState<Me | null>(null);
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch("/api/auth/me");
        const data = await res.json();
        if (!cancelled) setMe(data.user ?? null);
      } catch {
        if (!cancelled) setMe(null);
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  // Bahar click ho to menu band
  useEffect(() => {
    if (!open) return;
    const onClick = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", onClick);
    return () => document.removeEventListener("mousedown", onClick);
  }, [open]);

  const handleLogout = async () => {
    try {
      await fetch("/api/auth/logout", { method: "POST" });
    } finally {
      setMe(null);
      setOpen(false);
    }
  };

  if (loading) {
    return (
      <div
        className="h-10 w-44 rounded-xl bg-orange-50 animate-pulse"
        aria-hidden="true"
      />
    );
  }

  if (!me) {
    return (
      <>
        <Link
          href="/login"
          className="hidden sm:block text-sm font-medium text-gray-600 hover:text-orange-500 transition-colors"
        >
          Sign in
        </Link>
        <Link
          href="/login"
          className="px-3.5 sm:px-5 py-2 sm:py-2.5 rounded-xl font-semibold text-white bg-orange-500 hover:bg-orange-600 transition-all hover:shadow-[0_0_20px_rgba(255,107,0,0.4)] whitespace-nowrap text-sm sm:text-base"
        >
          Get Started<span className="hidden sm:inline"> 🚀</span>
        </Link>
      </>
    );
  }

  const initial = (me.name || me.email || "?").trim().charAt(0).toUpperCase();

  return (
    <div className="relative" ref={menuRef}>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="flex items-center gap-2 px-2.5 py-1.5 rounded-xl border border-orange-200 bg-white hover:border-orange-400 hover:shadow-sm transition-all"
        aria-label="Account menu"
        aria-expanded={open}
      >
        <span className="w-8 h-8 rounded-full bg-orange-500 text-white text-sm font-bold flex items-center justify-center shrink-0">
          {initial}
        </span>
        <span className="hidden sm:block text-sm font-medium text-gray-700 max-w-[140px] truncate">
          {me.name || me.email}
        </span>
        <svg
          xmlns="http://www.w3.org/2000/svg"
          className={`h-4 w-4 text-gray-400 transition-transform ${open ? "rotate-180" : ""}`}
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
          strokeWidth={2}
        >
          <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
        </svg>
      </button>

      {open && (
        <div className="absolute right-0 mt-2 w-60 max-w-[calc(100vw-2rem)] rounded-xl bg-white border border-orange-200 shadow-lg overflow-hidden z-50">
          <div className="px-4 py-3 border-b border-orange-50 bg-orange-50/50">
            <p className="text-sm font-bold text-black truncate">
              {me.name || me.email}
            </p>
            <p className="text-xs text-gray-500 truncate">{me.email}</p>
            {me.role === "ADMIN" && (
              <span className="inline-block mt-1.5 px-2 py-0.5 rounded-full bg-black text-white text-[10px] font-bold tracking-wide">
                ADMIN
              </span>
            )}
          </div>

          <Link
            href="/generate"
            onClick={() => setOpen(false)}
            className="block px-4 py-2.5 text-sm font-medium text-gray-700 hover:bg-orange-50 transition-colors"
          >
            🚀 Start Generating
          </Link>

          {me.role === "ADMIN" && (
            <Link
              href="/admin"
              onClick={() => setOpen(false)}
              className="block px-4 py-2.5 text-sm font-bold text-white bg-black hover:bg-gray-800 transition-colors"
            >
              ⚡ Admin Dashboard
            </Link>
          )}

          <button
            type="button"
            onClick={handleLogout}
            className="w-full text-left px-4 py-2.5 text-sm font-medium text-red-600 hover:bg-red-50 transition-colors border-t border-orange-50"
          >
            Log out
          </button>
        </div>
      )}
    </div>
  );
}
