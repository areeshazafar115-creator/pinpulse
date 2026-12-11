import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { checkAndRecordUsage, getAuthenticatedSession } from "@/lib/auth";
import { runKeywordExplorer } from "@/lib/engines/keywords";
import { getWorkspaceKeys } from "@/lib/workspace-keys";

const Schema = z.object({
  seed: z.string().trim().min(2).max(120),
  mode: z.enum(["quick", "deep"]).default("quick"),
});

export async function POST(req: NextRequest) {
  try {
    const session = await getAuthenticatedSession();
    if (!session) return NextResponse.json({ error: "Authentication required." }, { status: 401 });

    const body = await req.json();
    const parsed = Schema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Enter a seed keyword (at least 2 characters)." }, { status: 400 });
    }

    const quota = checkAndRecordUsage(session, "keywords", parsed.data.seed);
    if (!quota.allowed) {
      return NextResponse.json(
        { error: "Daily free quota reached. Upgrade to Pro to continue.", quota },
        { status: 429 }
      );
    }

    const keys = getWorkspaceKeys(session.userId);
    const result = await runKeywordExplorer(parsed.data.seed, parsed.data.mode, keys.serperApiKey);
    return NextResponse.json({ result, quota });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Keyword lookup failed." },
      { status: 500 }
    );
  }
}
