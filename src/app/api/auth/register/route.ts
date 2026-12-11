import crypto from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getDb } from "@/lib/db";
import { hashPassword, isLaunchFreeMode, setSessionCookie } from "@/lib/auth";

const Schema = z.object({
  username: z
    .string()
    .trim()
    .min(3, "Username must be at least 3 characters")
    .max(40)
    .regex(/^[a-zA-Z0-9._-]+$/, "Username may only contain letters, numbers, ., _, or -"),
  email: z.string().trim().email().optional().or(z.literal("")),
  name: z.string().trim().min(1).max(60).optional(),
  password: z.string().min(6, "Password must be at least 6 characters").max(100),
});

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = Schema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid registration details." },
        { status: 400 }
      );
    }

    const db = getDb();
    const username = parsed.data.username.toLowerCase();
    const email = parsed.data.email?.trim()
      ? parsed.data.email.trim().toLowerCase()
      : `${username}@users.pinpulse.local`;
    const displayName = parsed.data.name?.trim() || parsed.data.username;

    const existingUser = db
      .prepare("SELECT id FROM users WHERE username = ? OR email = ?")
      .get(username, email);
    if (existingUser) {
      return NextResponse.json(
        { error: "That username or email is already registered. Please sign in." },
        { status: 409 }
      );
    }

    const userId = crypto.randomUUID();
    const plan = isLaunchFreeMode() ? "pro" : "free";
    db.prepare(
      "INSERT INTO users (id, username, email, name, password_hash, plan, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)"
    ).run(
      userId,
      username,
      email,
      displayName,
      hashPassword(parsed.data.password),
      plan,
      new Date().toISOString()
    );

    // Start as ephemeral until user chooses "Save" on the confirmation popup
    await setSessionCookie(userId, false);
    return NextResponse.json({
      user: {
        userId,
        username,
        email,
        name: displayName,
        plan,
        remember: false,
        isGuest: false,
      },
    });
   } catch (err) {
    console.error("Register error:", err);
    const message = err instanceof Error ? err.message : String(err);
    return NextResponse.json({ error: `Registration failed: ${message}` }, { status: 500 });
  }
}
