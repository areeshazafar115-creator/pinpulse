import dns from "node:dns/promises";
import net from "node:net";

const DEFAULT_USER_AGENT =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36";

function isPrivateIp(ip: string): boolean {
  if (net.isIPv4(ip)) {
    const parts = ip.split(".").map(Number);
    if (parts[0] === 10) return true;
    if (parts[0] === 127) return true;
    if (parts[0] === 0) return true;
    if (parts[0] === 169 && parts[1] === 254) return true;
    if (parts[0] === 172 && parts[1] >= 16 && parts[1] <= 31) return true;
    if (parts[0] === 192 && parts[1] === 168) return true;
    if (parts[0] === 100 && parts[1] >= 64 && parts[1] <= 127) return true;
    return false;
  }
  if (net.isIPv6(ip)) {
    const normalized = ip.toLowerCase();
    if (normalized === "::1" || normalized === "::") return true;
    if (normalized.startsWith("fc") || normalized.startsWith("fd")) return true;
    if (normalized.startsWith("fe80")) return true;
    if (normalized.startsWith("::ffff:")) {
      return isPrivateIp(normalized.replace("::ffff:", ""));
    }
  }
  return false;
}

export async function validatePublicUrl(rawUrl: string): Promise<URL> {
  const trimmed = rawUrl.trim();
  const withProto = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
  const parsed = new URL(withProto);

  if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
    throw new Error("Only HTTP and HTTPS URLs are supported.");
  }

  const host = parsed.hostname.toLowerCase();
  if (
    host === "localhost" ||
    host.endsWith(".local") ||
    host.endsWith(".internal") ||
    host === "0.0.0.0"
  ) {
    throw new Error("Private or local hostnames are blocked for security.");
  }

  if (net.isIP(host)) {
    if (isPrivateIp(host)) {
      throw new Error("Private IP addresses are blocked for security.");
    }
    return parsed;
  }

  try {
    const records = await dns.lookup(host, { all: true });
    for (const rec of records) {
      if (isPrivateIp(rec.address)) {
        throw new Error("Target resolves to a private network address.");
      }
    }
  } catch (err) {
    if (err instanceof Error && err.message.includes("private")) {
      throw err;
    }
    // Allow fetch to surface clean DNS error if lookup failed
  }

  return parsed;
}

export interface FetchResult {
  ok: boolean;
  status: number;
  url: string;
  finalUrl: string;
  ttfbMs: number;
  contentType: string;
  body: string;
  headers: Record<string, string>;
}

export async function safeFetchText(
  targetUrl: string,
  options?: { timeoutMs?: number; headers?: Record<string, string>; skipSsrfCheck?: boolean }
): Promise<FetchResult> {
  const url = options?.skipSsrfCheck
    ? new URL(targetUrl)
    : await validatePublicUrl(targetUrl);

  const started = Date.now();
  const res = await fetch(url.toString(), {
    method: "GET",
    redirect: "follow",
    signal: AbortSignal.timeout(options?.timeoutMs ?? 12000),
    headers: {
      "User-Agent": DEFAULT_USER_AGENT,
      Accept:
        "text/html,application/xhtml+xml,application/xml;q=0.9,application/json;q=0.8,*/*;q=0.7",
      "Accept-Language": "en-US,en;q=0.9",
      ...(options?.headers ?? {}),
    },
  });

  const ttfbMs = Date.now() - started;
  const contentType = res.headers.get("content-type") ?? "";
  const body = await res.text();
  const headers: Record<string, string> = {};
  res.headers.forEach((v, k) => {
    headers[k.toLowerCase()] = v;
  });

  return {
    ok: res.ok,
    status: res.status,
    url: url.toString(),
    finalUrl: res.url || url.toString(),
    ttfbMs,
    contentType,
    body,
    headers,
  };
}
