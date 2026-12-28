# NeuralChat — AI Content Generator

Full-stack AI social media content generator built with **Next.js 16**, **Gemini AI**, and **Neon Postgres**.

Upload an image, chat with AI, and generate perfect social media captions, hashtags & SEO keywords in 10+ languages and 10 styles.

## Features

- 🔐 Email / password auth (JWT httpOnly cookies)
- 💬 Chat history sidebar with soft delete (admin can still see deleted chats)
- 🤖 Gemini-powered content generation (asks for platform & audience first)
- 🛡️ Role-gated admin dashboard (`/admin`)
- 📊 Monthly post counter — **20 posts/month enforced** (429 after limit)
- 👁️ Admin can read any user's chat messages
- 💎 3D-style pricing cards (Monthly / Yearly / Lifetime — display only)
- 🎨 Landing page with interactive 3D robot (Three.js)

## Tech Stack

- Next.js 16 (App Router, Turbopack, proxy.ts)
- Prisma 8 (contract-first) + Neon Postgres
- Gemini API (`gemini-3.5-flash-lite`)
- bcryptjs + jose (auth), Tailwind CSS

## Environment Variables

Create `.env.local` with these keys (values are **secret** — never commit this file):

```bash
DATABASE_URL=your-neon-postgres-url
GEMINI_API_KEY=your-gemini-api-key
GEMINI_MODEL=gemini-3.5-flash-lite   # optional
AUTH_SECRET=your-random-secret
ADMIN_EMAIL=your-admin-email@example.com
```

## Getting Started

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Deploy

Push to GitHub → import in [Vercel](https://vercel.com/new) → add the env vars above in **Project Settings → Environment Variables** → deploy.

## Database Migrations

Schema lives in `src/prisma/contract.prisma` (source of truth):

```bash
npx prisma contract emit          # emit contract.json / contract.d.ts
npx prisma migration plan --from src/prisma   # generate SQL
```

Apply the generated SQL in the Neon SQL Editor (or `npx prisma db migrate` where the DB is reachable).
