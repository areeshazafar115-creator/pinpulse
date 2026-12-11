import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { checkAndRecordUsage, getAuthenticatedSession } from "@/lib/auth";
import { analyzePinterestNiche } from "@/lib/engines/pinterest";
import { getWorkspaceKeys } from "@/lib/workspace-keys";

const Schema = z.object({
  seed: z.string().trim().min(2).max(120),
});

export async function POST(req: NextRequest) {
  try {
    const session = await getAuthenticatedSession();
    if (!session) return NextResponse.json({ error: "Authentication required." }, { status: 401 });

    const body = await req.json();
    const parsed = Schema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Enter a niche or topic (at least 2 characters)." }, { status: 400 });
    }

    const quota = checkAndRecordUsage(session, "pinterest-niche", parsed.data.seed);
    if (!quota.allowed) {
      return NextResponse.json(
        { error: "Daily free quota reached. Upgrade to Pro for unlimited niche research.", quota },
        { status: 429 }
      );
    }

    const keys = getWorkspaceKeys(session.userId);
    const result = await analyzePinterestNiche(parsed.data.seed, keys.serperApiKey);
    return NextResponse.json({ result, quota });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to analyze Pinterest niche." },
      { status: 500 }
    );
  }
}
