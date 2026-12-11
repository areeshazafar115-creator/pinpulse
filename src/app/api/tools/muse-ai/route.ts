import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { checkAndRecordUsage, getAuthenticatedSession } from "@/lib/auth";
import { runMuseAiStudio } from "@/lib/engines/muse-ai";
import { getWorkspaceKeys } from "@/lib/workspace-keys";

const Schema = z.object({
  topic: z.string().trim().min(2).max(160),
  goal: z.enum(["pinterest_pack", "blog_outline", "pin_rewrite", "traffic_roadmap"]).default("pinterest_pack"),
  audience: z.string().trim().max(120).optional(),
  targetUrl: z.string().trim().max(400).optional(),
  seedKeywords: z.array(z.string()).max(20).optional(),
});

export async function POST(req: NextRequest) {
  try {
    const session = await getAuthenticatedSession();
    if (!session) return NextResponse.json({ error: "Authentication required." }, { status: 401 });

    const body = await req.json();
    const parsed = Schema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Enter a topic for Muse AI." }, { status: 400 });
    }

    const quota = checkAndRecordUsage(session, "muse-ai", parsed.data.topic);
    if (!quota.allowed) {
      return NextResponse.json(
        { error: "Daily free quota reached. Upgrade to Pro to continue.", quota },
        { status: 429 }
      );
    }

    const keys = getWorkspaceKeys(session.userId);
    const result = await runMuseAiStudio(parsed.data, keys);
    return NextResponse.json({ result, quota });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Muse AI generation failed." },
      { status: 500 }
    );
  }
}
