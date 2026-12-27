-- ============================================================
-- AI Content Generator — Initial Setup (5 tables)
-- Yeh SQL Neon ke SQL Editor mein paste karein (browser se)
-- ============================================================

CREATE SCHEMA IF NOT EXISTS "public";

CREATE TABLE "public"."User" (
  "createdAt" timestamptz(3) DEFAULT (now()) NOT NULL,
  "email" text NOT NULL,
  "googleId" text NOT NULL,
  "id" SERIAL NOT NULL,
  "name" text,
  "picture" text,
  "role" text DEFAULT 'USER' NOT NULL,
  "updatedAt" timestamptz(3) NOT NULL,
  PRIMARY KEY ("id")
);

CREATE TABLE "public"."Conversation" (
  "createdAt" timestamptz(3) DEFAULT (now()) NOT NULL,
  "deletedAt" timestamptz(3),
  "id" SERIAL NOT NULL,
  "title" text DEFAULT 'New Chat' NOT NULL,
  "updatedAt" timestamptz(3) NOT NULL,
  "userId" int4 NOT NULL,
  PRIMARY KEY ("id")
);

CREATE TABLE "public"."Message" (
  "conversationId" int4 NOT NULL,
  "createdAt" timestamptz(3) DEFAULT (now()) NOT NULL,
  "id" SERIAL NOT NULL,
  "image" text,
  "isPost" bool DEFAULT false NOT NULL,
  "role" text NOT NULL,
  "text" text,
  PRIMARY KEY ("id")
);

CREATE TABLE "public"."BrandKit" (
  "audience" text,
  "brandName" text,
  "colors" text,
  "createdAt" timestamptz(3) DEFAULT (now()) NOT NULL,
  "id" SERIAL NOT NULL,
  "notes" text,
  "tagline" text,
  "updatedAt" timestamptz(3) NOT NULL,
  "userId" int4 NOT NULL,
  "voice" text,
  PRIMARY KEY ("id")
);

CREATE TABLE "public"."Subscription" (
  "createdAt" timestamptz(3) DEFAULT (now()) NOT NULL,
  "endDate" timestamptz(3),
  "id" SERIAL NOT NULL,
  "plan" text DEFAULT 'FREE' NOT NULL,
  "startDate" timestamptz(3) DEFAULT (now()) NOT NULL,
  "status" text DEFAULT 'active' NOT NULL,
  "updatedAt" timestamptz(3) NOT NULL,
  "userId" int4 NOT NULL,
  PRIMARY KEY ("id")
);

ALTER TABLE "public"."BrandKit" ADD CONSTRAINT "BrandKit_userId_key" UNIQUE ("userId");
ALTER TABLE "public"."Subscription" ADD CONSTRAINT "Subscription_userId_key" UNIQUE ("userId");
ALTER TABLE "public"."User" ADD CONSTRAINT "User_email_key" UNIQUE ("email");
ALTER TABLE "public"."User" ADD CONSTRAINT "User_googleId_key" UNIQUE ("googleId");

CREATE INDEX "Conversation_userId_deletedAt_idx_88e5d6f2" ON "public"."Conversation" ("userId", "deletedAt");
CREATE INDEX "Conversation_userId_idx_a489d58a" ON "public"."Conversation" ("userId");
CREATE INDEX "Message_conversationId_idx_669215a6" ON "public"."Message" ("conversationId");

ALTER TABLE "public"."BrandKit"
ADD CONSTRAINT "BrandKit_userId_fkey"
FOREIGN KEY ("userId")
REFERENCES "public"."User" ("id")
ON DELETE CASCADE;

ALTER TABLE "public"."Conversation"
ADD CONSTRAINT "Conversation_userId_fkey"
FOREIGN KEY ("userId")
REFERENCES "public"."User" ("id")
ON DELETE CASCADE;

ALTER TABLE "public"."Message"
ADD CONSTRAINT "Message_conversationId_fkey"
FOREIGN KEY ("conversationId")
REFERENCES "public"."Conversation" ("id")
ON DELETE CASCADE;

ALTER TABLE "public"."Subscription"
ADD CONSTRAINT "Subscription_userId_fkey"
FOREIGN KEY ("userId")
REFERENCES "public"."User" ("id")
ON DELETE CASCADE;
