"use client";

import {
  BookmarkCheck,
  Compass,
  FileSearch,
  Globe,
  KeyRound,
  LayoutDashboard,
  LogOut,
  Search,
  Settings,
  ShieldCheck,
  Sparkles,
  Swords,
  Zap,
} from "lucide-react";
import type { SessionInfo, ToolId, UsageInfo } from "@/lib/types";

interface SidebarProps {
  activeTool: ToolId;
  onSelectTool: (id: ToolId) => void;
  session: SessionInfo | null;
  usage: UsageInfo | null;
  onOpenSettings: () => void;
  onOpenAuth: () => void;
  onLogout: () => void;
}

const NAV_ITEMS: {
  id: ToolId;
  label: string;
  badge?: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  { id: "overview", label: "Suite Overview", icon: LayoutDashboard },
  { id: "pinterest-niche", label: "Pin Niche & Trends", badge: "Core", icon: Compass },
  { id: "keywords", label: "Keyword Explorer", icon: Search },
  { id: "onpage-audit", label: "On-Page & Rich Pin", icon: FileSearch },
  { id: "serp-gap", label: "SERP & Competitor Gap", icon: Swords },
  { id: "site-crawler", label: "Technical Site Crawler", icon: Globe },
  { id: "muse-ai", label: "Muse AI Studio", badge: "AI", icon: Sparkles },
  { id: "saved", label: "Saved Reports", icon: BookmarkCheck },
];

export default function Sidebar({
  activeTool,
  onSelectTool,
  session,
  usage,
  onOpenSettings,
  onOpenAuth,
  onLogout,
}: SidebarProps) {
  const pct = usage ? Math.min(100, Math.round((usage.usedToday / usage.dailyLimit) * 100)) : 0;

  return (
    <aside className="w-64 shrink-0 bg-[#0B1120] text-slate-300 flex flex-col border-r border-slate-800/80 min-h-screen">
      <div className="px-5 py-5 border-b border-slate-800/80 flex items-center gap-3">
        <div className="h-9 w-9 rounded-xl bg-gradient-to-br from-indigo-500 to-indigo-700 flex items-center justify-center shadow-lg shadow-indigo-950/60 ring-1 ring-white/10">
          <Zap className="h-4.5 w-4.5 text-white" />
        </div>
        <div>
          <div className="font-display font-bold text-white tracking-tight leading-none text-base">
            PinPulse <span className="text-indigo-400">SEO</span>
          </div>
          <div className="text-[11px] text-slate-400 mt-1 font-medium">
            Search &amp; Pinterest Intelligence
          </div>
        </div>
      </div>

      {usage?.launchFreeMode && (
        <div className="mx-3 mt-3 px-3 py-2.5 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-300 text-xs">
          <div className="font-semibold flex items-center gap-1.5">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-pulse" />
            Early Access — Free Pro
          </div>
          <div className="text-[11px] text-emerald-200/70 mt-0.5">
            All 6 intelligence tools unlocked.
          </div>
        </div>
      )}

      <nav className="flex-1 px-3 py-4 space-y-1">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const active = activeTool === item.id;
          return (
            <button
              key={item.id}
              onClick={() => onSelectTool(item.id)}
              className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-[13px] font-medium transition-all ${
                active
                  ? "bg-indigo-600 text-white shadow-sm shadow-indigo-950/50"
                  : "text-slate-300 hover:bg-slate-800/60 hover:text-white"
              }`}
            >
              <span className="flex items-center gap-2.5">
                <Icon className={`h-4 w-4 ${active ? "text-white" : "text-slate-400"}`} />
                {item.label}
              </span>
              {item.badge && (
                <span
                  className={`text-[10px] font-semibold px-1.5 py-0.5 rounded-md ${
                    active
                      ? "bg-white/20 text-white"
                      : item.badge === "AI"
                      ? "bg-indigo-500/20 text-indigo-300"
                      : "bg-rose-500/20 text-rose-300"
                  }`}
                >
                  {item.badge}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      <div className="p-3 border-t border-slate-800/80 space-y-2.5">
        {usage && (
          <div className="bg-slate-900/80 rounded-xl p-3 border border-slate-800/80">
            <div className="flex items-center justify-between text-xs text-slate-300 mb-1.5">
              <span>Daily Runs</span>
              <span className="font-mono tabular-nums font-semibold text-white">
                {usage.usedToday} / {usage.dailyLimit}
              </span>
            </div>
            <div className="h-1.5 bg-slate-800 rounded-full overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-indigo-500 to-emerald-400 transition-all"
                style={{ width: `${pct}%` }}
              />
            </div>
            <div className="text-[11px] text-slate-400 mt-1.5 capitalize flex items-center justify-between">
              <span>Tier: {usage.effectivePlan}</span>
              {session && (
                <span className={session.remember ? "text-emerald-400" : "text-amber-300"}>
                  {session.remember ? "Saved login" : "Session only"}
                </span>
              )}
            </div>
          </div>
        )}

        <button
          onClick={onOpenSettings}
          className="w-full flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-medium text-slate-300 hover:bg-slate-800/70 hover:text-white transition-colors border border-slate-800/80"
        >
          <Settings className="h-3.5 w-3.5 text-slate-400" />
          API Keys &amp; Pricing Mode
        </button>

        <div className="flex items-center gap-1.5">
          <button
            onClick={onOpenAuth}
            className="flex-1 min-w-0 flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-medium bg-slate-900 hover:bg-slate-800 text-slate-200 transition-colors border border-slate-800/60"
          >
            {session?.remember ? (
              <ShieldCheck className="h-3.5 w-3.5 text-emerald-400 shrink-0" />
            ) : (
              <KeyRound className="h-3.5 w-3.5 text-indigo-400 shrink-0" />
            )}
            <span className="truncate">@{session?.username || "account"}</span>
          </button>
          <button
            onClick={onLogout}
            title="Sign Out"
            className="p-2 rounded-xl bg-slate-900 hover:bg-rose-950/70 hover:text-rose-300 text-slate-400 border border-slate-800/60 transition-colors"
          >
            <LogOut className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>
    </aside>
  );
}
