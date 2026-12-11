import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getAuthenticatedSession, setSessionCookie } from "@/lib/auth";

const Schema = z.object({
  remember: z.boolean(),
});

export async function POST(req: NextRequest) {
  const session = await getAuthenticatedSession();
  if (!session) {
    return NextResponse.json({ error: "Not authenticated." }, { status: 401 });
  }
  const body = await req.json();
  const parsed = Schema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }

  await setSessionCookie(session.userId, parsed.data.remember);
  return NextResponse.json({ ok: true, remember: parsed.data.remember });
}
