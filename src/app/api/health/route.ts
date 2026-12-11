import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { isLaunchFreeMode } from "@/lib/auth";

export async function GET() {
  const db = getDb();
  db.prepare("SELECT 1 as ok").get();
  return NextResponse.json({
    ok: true,
    launchFreeMode: isLaunchFreeMode(),
    timestamp: new Date().toISOString(),
  });
}
