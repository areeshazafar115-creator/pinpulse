export type ToolId = "overview" | "pinterest-niche" | "keywords" | "muse-ai";

export interface SessionInfo {
  userId: string;
  username: string;
  email: string;
  name: string;
  plan: "free" | "pro" | "agency";
  remember: boolean;
  isGuest: boolean;
}

export interface UsageInfo {
  usedToday: number;
  dailyLimit: number;
  effectivePlan: "free" | "pro" | "agency";
  launchFreeMode: boolean;
}
export interface KeyStatus {
  configured: boolean;
  hint: string;
}

export interface KeyStatusMap {
  gemini: KeyStatus;
  openai: KeyStatus;
  anthropic: KeyStatus;
  serper: KeyStatus;
  customAiBaseUrl?: string;
  customAiModel?: string;
}

export function downloadCsv(filename: string, headers: string[], rows: (string | number)[][]) {
  const escape = (val: string | number) => {
    const str = String(val ?? "");
    if (str.includes(",") || str.includes('"') || str.includes("\n")) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };
  const csv = [headers.map(escape).join(","), ...rows.map((r) => r.map(escape).join(","))].join(
    "\n"
  );
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}
