import crypto from "node:crypto";
import { cookies } from "next/headers";
import { getDb } from "./db";

export type PlanTier = "free" | "pro" | "agency";

export interface UserSession {
  userId: string;
  username: string;
  email: string;
  name: string;
  plan: PlanTier;
  remember: boolean;
  isGuest: boolean;
}

export const PLAN_LIMITS: Record<
  PlanTier,
  { dailyRuns: number; maxCrawlPages: number; aiGenerationsPerDay: number; label: string }
> = {
  free: { dailyRuns: 15, maxCrawlPages: 10, aiGenerationsPerDay: 10, label: "Starter (Free)" },
  pro: { dailyRuns: 250, maxCrawlPages: 50, aiGenerationsPerDay: 150, label: "Pro Creator" },
  agency: { dailyRuns: 2000, maxCrawlPages: 150, aiGenerationsPerDay: 1000, label: "Agency" },
};

const COOKIE_NAME = "pinpulse_session";

function getSecret(): string {
  return process.env.APP_SECRET || "pinpulse-dev-secret-change-in-production";
}

export function isLaunchFreeMode(): boolean {
  return (process.env.LAUNCH_FREE_MODE ?? "true").toLowerCase() === "true";
}

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString("hex");
  const derived = crypto.scryptSync(password, salt, 64).toString("hex");
  return `${salt}:${derived}`;
}

export function verifyPassword(password: string, stored: string): boolean {
  const [salt, hash] = stored.split(":");
  if (!salt || !hash) return false;
  const derived = crypto.scryptSync(password, salt, 64);
  const hashBuf = Buffer.from(hash, "hex");
  if (derived.length !== hashBuf.length) return false;
  return crypto.timingSafeEqual(derived, hashBuf);
}

export function encryptSecret(plain: string): string {
  if (!plain.trim()) return "";
  const key = crypto.createHash("sha256").update(getSecret()).digest();
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv("aes-256-gcm", key, iv);
  const encrypted = Buffer.concat([cipher.update(plain, "utf8"), cipher.final()]);
  const tag = cipher.getAuthTag();
  return `${iv.toString("hex")}:${tag.toString("hex")}:${encrypted.toString("hex")}`;
}

export function decryptSecret(cipherText: string): string {
  if (!cipherText || !cipherText.includes(":")) return "";
  try {
    const [ivHex, tagHex, dataHex] = cipherText.split(":");
    const key = crypto.createHash("sha256").update(getSecret()).digest();
    const decipher = crypto.createDecipheriv("aes-256-gcm", key, Buffer.from(ivHex, "hex"));
    decipher.setAuthTag(Buffer.from(tagHex, "hex"));
    const dec = Buffer.concat([decipher.update(Buffer.from(dataHex, "hex")), decipher.final()]);
    return dec.toString("utf8");
  } catch {
    return "";
  }
}

export function signToken(payload: { userId: string; remember: boolean; exp: number }): string {
  const data = Buffer.from(JSON.stringify(payload)).toString("base64url");
  const sig = crypto.createHmac("sha256", getSecret()).update(data).digest("base64url");
  return `${data}.${sig}`;
}

export function verifyToken(
  token: string
): { userId: string; remember: boolean; exp: number } | null {
  const [data, sig] = token.split(".");
  if (!data || !sig) return null;
  const expected = crypto.createHmac("sha256", getSecret()).update(data).digest("base64url");
  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expected);
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    return null;
  }
  try {
    const parsed = JSON.parse(Buffer.from(data, "base64url").toString("utf8")) as {
      userId: string;
      remember?: boolean;
      exp: number;
    };
    if (!parsed.userId || Date.now() > parsed.exp) return null;
    return { userId: parsed.userId, remember: Boolean(parsed.remember), exp: parsed.exp };
  } catch {
    return null;
  }
}

export async function getAuthenticatedSession(): Promise<UserSession | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(COOKIE_NAME)?.value;
  if (!token) return null;

  const verified = verifyToken(token);
  if (!verified) return null;

  const db = getDb();
  const row = db
    .prepare("SELECT id, username, email, name, plan FROM users WHERE id = ?")
    .get(verified.userId) as
    | { id: string; username: string | null; email: string; name: string; plan: PlanTier }
    | undefined;

  if (!row) return null;

  return {
    userId: row.id,
    username: row.username || row.email.split("@")[0],
    email: row.email,
    name: row.name,
    plan: row.plan,
    remember: verified.remember,
    isGuest: false,
  };
}

export async function getCurrentSession(): Promise<UserSession> {
  const auth = await getAuthenticatedSession();
  if (auth) return auth;
  throw new Error("AUTH_REQUIRED");
}

export async function setSessionCookie(userId: string, remember: boolean): Promise<void> {
  const cookieStore = await cookies();
  const ttlMs = remember ? 1000 * 60 * 60 * 24 * 30 : 1000 * 60 * 60 * 12;
  const token = signToken({ userId, remember, exp: Date.now() + ttlMs });
  cookieStore.set(COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    ...(remember ? { maxAge: 60 * 60 * 24 * 30 } : {}),
  });
}

export async function clearSessionCookie(): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.delete(COOKIE_NAME);
}

export function getEffectivePlan(session: UserSession): PlanTier {
  if (isLaunchFreeMode()) return "pro";
  return session.plan;
}

export function checkAndRecordUsage(
  session: UserSession,
  tool: string,
  query: string
): { allowed: boolean; usedToday: number; dailyLimit: number; effectivePlan: PlanTier } {
  const db = getDb();
  const effectivePlan = getEffectivePlan(session);
  const dailyLimit = PLAN_LIMITS[effectivePlan].dailyRuns;

  const todayPrefix = new Date().toISOString().slice(0, 10);
  const countRow = db
    .prepare("SELECT COUNT(*) as cnt FROM usage_logs WHERE user_id = ? AND created_at LIKE ?")
    .get(session.userId, `${todayPrefix}%`) as { cnt: number } | undefined;

  const usedToday = Number(countRow?.cnt ?? 0);
  if (!isLaunchFreeMode() && usedToday >= dailyLimit) {
    return { allowed: false, usedToday, dailyLimit, effectivePlan };
  }

  db.prepare(
    "INSERT INTO usage_logs (id, user_id, tool, query, created_at) VALUES (?, ?, ?, ?, ?)"
  ).run(
    crypto.randomUUID(),
    session.userId,
    tool,
    query.slice(0, 200),
    new Date().toISOString()
  );

  return { allowed: true, usedToday: usedToday + 1, dailyLimit, effectivePlan };
}

export function getUsageSummary(session: UserSession): {
  usedToday: number;
  dailyLimit: number;
  effectivePlan: PlanTier;
  launchFreeMode: boolean;
} {
  const db = getDb();
  const effectivePlan = getEffectivePlan(session);
  const dailyLimit = PLAN_LIMITS[effectivePlan].dailyRuns;
  const todayPrefix = new Date().toISOString().slice(0, 10);
  const countRow = db
    .prepare("SELECT COUNT(*) as cnt FROM usage_logs WHERE user_id = ? AND created_at LIKE ?")
    .get(session.userId, `${todayPrefix}%`) as { cnt: number } | undefined;

  return {
    usedToday: Number(countRow?.cnt ?? 0),
    dailyLimit,
    effectivePlan,
    launchFreeMode: isLaunchFreeMode(),
  };
}
