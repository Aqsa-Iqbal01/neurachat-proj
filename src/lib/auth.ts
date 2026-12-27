import { SignJWT, jwtVerify } from "jose";
import { cookies } from "next/headers";

const COOKIE_NAME = "session";

function secret(): Uint8Array {
  const s = process.env.AUTH_SECRET;
  if (!s) throw new Error("AUTH_SECRET is missing — add it to .env.local");
  return new TextEncoder().encode(s);
}

export type SessionPayload = {
  userId: number;
  email: string;
  role: string;
};

// Login ke baad session cookie set karta hai (30 din)
export async function createSession(payload: SessionPayload) {
  const token = await new SignJWT({ ...payload })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("30d")
    .sign(secret());

  const store = await cookies();
  store.set(COOKIE_NAME, token, {
    httpOnly: true, // JS se cookie na padhi jaye (XSS protection)
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    maxAge: 60 * 60 * 24 * 30, // 30 din
    path: "/",
  });
}

// Current logged-in user ya null
export async function getSession(): Promise<SessionPayload | null> {
  // NOTE: `cookies()` request-time API hai — ise kabhi try/catch ke andar mat
  // bulao, warna React ki dynamic-rendering rejection swallow ho jati hai.
  const store = await cookies();
  const token = store.get(COOKIE_NAME)?.value;
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, secret());
    if (typeof payload.userId !== "number" || typeof payload.email !== "string") return null;
    return {
      userId: payload.userId,
      email: payload.email,
      role: typeof payload.role === "string" ? payload.role : "USER",
    };
  } catch {
    return null;
  }
}

// Logout — cookie delete
export async function destroySession() {
  const store = await cookies();
  store.delete(COOKIE_NAME);
}
