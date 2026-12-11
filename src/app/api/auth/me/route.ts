import { NextResponse } from "next/server";
import { getAuthenticatedSession, getUsageSummary, isLaunchFreeMode } from "@/lib/auth";

export async function GET() {
  const session = await getAuthenticatedSession();
  if (!session) {
    return NextResponse.json({
      authenticated: false,
      session: null,
      usage: null,
      launchFreeMode: isLaunchFreeMode(),
    });
  }
  const usage = getUsageSummary(session);
  return NextResponse.json({
    authenticated: true,
    session,
    usage,
    launchFreeMode: isLaunchFreeMode(),
  });
}
