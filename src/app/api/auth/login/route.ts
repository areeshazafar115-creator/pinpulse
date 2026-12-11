import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getDb } from "@/lib/db";
import { setSessionCookie, verifyPassword, type PlanTier } from "@/lib/auth";

const Schema = z.object({
  identifier: z.string().trim().min(2),
  password: z.string().min(1),
});

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    // Accept either `identifier` or `username` or `email`
    const normalized = {
      identifier: body?.identifier || body?.username || body?.email || "",
      password: body?.password || "",
    };
    const parsed = Schema.safeParse(normalized);
    if (!parsed.success) {
      return NextResponse.json({ error: "Enter your username and password." }, { status: 400 });
    }

    const db = getDb();
    const idLower = parsed.data.identifier.toLowerCase();
    const row = db
      .prepare(
        "SELECT id, username, email, name, password_hash, plan FROM users WHERE username = ? OR email = ?"
      )
      .get(idLower, idLower) as
      | {
          id: string;
          username: string | null;
          email: string;
          name: string;
          password_hash: string;
          plan: PlanTier;
        }
      | undefined;

    if (!row || !verifyPassword(parsed.data.password, row.password_hash)) {
      return NextResponse.json({ error: "Incorrect username or password." }, { status: 401 });
    }

    // Start as ephemeral until user confirms "Save" in the server popup
    await setSessionCookie(row.id, false);
    return NextResponse.json({
      user: {
        userId: row.id,
        username: row.username || row.email.split("@")[0],
        email: row.email,
        name: row.name,
        plan: row.plan,
        remember: false,
        isGuest: false,
      },
    });
  } catch {
    return NextResponse.json({ error: "Sign in failed." }, { status: 500 });
  }
}
