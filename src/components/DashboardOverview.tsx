"use client";

import {
  ArrowRight,
  Compass,
  FileSearch,
  Globe,
  Search,
  ShieldCheck,
  Sparkles,
  Swords,
} from "lucide-react";
import type { ToolId } from "@/lib/types";

interface DashboardOverviewProps {
  onSelectTool: (id: ToolId) => void;
  recentRuns: Array<{ id: string; tool: string; query: string; created_at: string }>;
}

const TOOLS: Array<{
  id: ToolId;
  title: string;
  desc: string;
  tag: string;
  iconBg: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  {
    id: "pinterest-niche",
    title: "Pinterest Niche & Seasonality Researcher",
    desc: "Discover untapped Pinterest sub-niches, seasonal vs evergreen demand curves, and live Pinterest Ideas hubs.",
    tag: "Live Autocomplete + Ideas",
    iconBg: "bg-rose-50 text-rose-600 ring-1 ring-rose-200/70",
    icon: Compass,
  },
  {
    id: "keywords",
    title: "Pinterest & Google Keyword Explorer",
    desc: "Mine dual-platform long-tail keywords, classify search intent, group topic clusters, and export CSV.",
    tag: "Multi-Engine Live",
    iconBg: "bg-indigo-50 text-indigo-600 ring-1 ring-indigo-200/70",
    icon: Search,
  },
  {
    id: "onpage-audit",
    title: "On-Page SEO & Rich-Pin Auditor",
    desc: "Crawl any live URL for title/meta/H1 health, JSON-LD schema, Open Graph Rich Pins, and nopin checks.",
    tag: "Live HTML Crawler",
    iconBg: "bg-emerald-50 text-emerald-600 ring-1 ring-emerald-200/70",
    icon: FileSearch,
  },
  {
    id: "serp-gap",
    title: "SERP & Competitor Gap Analyzer",
    desc: "Inspect top-ranking pages' headings, word counts, and exact topic gaps your URL is missing.",
    tag: "Live Competitor Crawl",
    iconBg: "bg-amber-50 text-amber-700 ring-1 ring-amber-200/70",
    icon: Swords,
  },
  {
    id: "site-crawler",
    title: "Technical Site & Broken Link Crawler",
    desc: "Parse robots.txt & sitemap.xml, check HTTP status codes, TTFB latency, duplicate titles, and missing tags.",
    tag: "Batch Site Scanner",
    iconBg: "bg-sky-50 text-sky-700 ring-1 ring-sky-200/70",
    icon: Globe,
  },
  {
    id: "muse-ai",
    title: "Muse AI Growth Studio",
    desc: "Generate high-CTR Pin titles, SEO Pin descriptions, board structures, and blog outlines grounded in live keywords.",
    tag: "Gemini / OpenAI / Built-in",
    iconBg: "bg-violet-50 text-violet-600 ring-1 ring-violet-200/70",
    icon: Sparkles,
  },
];

export default function DashboardOverview({ onSelectTool, recentRuns }: DashboardOverviewProps) {
  return (
    <div className="space-y-6">
      <div className="bg-[#0B1120] text-white rounded-2xl p-6 md:p-8 border border-slate-800 shadow-sm relative overflow-hidden">
        <div className="absolute -right-24 -top-24 h-72 w-72 rounded-full bg-indigo-600/20 blur-3xl pointer-events-none" />
        <div className="relative flex flex-col md:flex-row md:items-center justify-between gap-5">
          <div className="max-w-2xl">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-indigo-500/15 border border-indigo-400/25 text-indigo-200 text-xs font-medium mb-3">
              <ShieldCheck className="h-3.5 w-3.5 text-emerald-400" />
              100% Authentic Live Engines — Zero Simulated Data
            </div>
            <h1 className="font-display text-2xl md:text-3xl font-bold tracking-tight">
              Organic Search &amp; Pinterest Growth Intelligence
            </h1>
            <p className="text-slate-300 text-sm md:text-[15px] mt-2 leading-relaxed">
              Research winning Pinterest niches, mine dual-platform keywords, audit Rich Pins and on-page SEO,
              reverse-engineer SERP competitors, and craft campaigns with{" "}
              <strong className="text-white">Muse AI</strong>.
            </p>
          </div>
          <div className="flex flex-wrap gap-2.5 shrink-0">
            <button
              onClick={() => onSelectTool("pinterest-niche")}
              className="px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-semibold transition-colors flex items-center gap-2 shadow-lg shadow-indigo-950/50"
            >
              Launch Niche Researcher
              <ArrowRight className="h-4 w-4" />
            </button>
            <button
              onClick={() => onSelectTool("muse-ai")}
              className="px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/15 text-white text-sm font-semibold transition-colors border border-white/15 flex items-center gap-2"
            >
              <Sparkles className="h-4 w-4 text-indigo-300" />
              Open Muse AI
            </button>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {TOOLS.map((tool) => {
          const Icon = tool.icon;
          return (
            <button
              key={tool.id}
              onClick={() => onSelectTool(tool.id)}
              className="group text-left bg-white rounded-2xl p-5 border border-slate-200/90 hover:border-indigo-300 hover:shadow-md transition-all flex flex-col justify-between"
            >
              <div>
                <div className="flex items-start justify-between gap-3 mb-3.5">
                  <div className={`h-10 w-10 rounded-xl ${tool.iconBg} flex items-center justify-center`}>
                    <Icon className="h-5 w-5" />
                  </div>
                  <span className="text-[11px] font-medium px-2.5 py-1 rounded-full bg-slate-100 text-slate-600">
                    {tool.tag}
                  </span>
                </div>
                <h2 className="font-display font-semibold text-slate-900 group-hover:text-indigo-700 transition-colors">
                  {tool.title}
                </h2>
                <p className="text-xs text-slate-600 mt-1.5 leading-relaxed">{tool.desc}</p>
              </div>
              <div className="mt-4 pt-3 border-t border-slate-100 flex items-center text-xs font-semibold text-indigo-600">
                Open Tool
                <ArrowRight className="h-3.5 w-3.5 ml-1 group-hover:translate-x-1 transition-transform" />
              </div>
            </button>
          );
        })}
      </div>

      {recentRuns.length > 0 && (
        <div className="bg-white rounded-2xl border border-slate-200/90 p-5">
          <h3 className="font-display font-semibold text-slate-900 text-sm mb-3">
            Recent Live Runs
          </h3>
          <div className="divide-y divide-slate-100">
            {recentRuns.slice(0, 6).map((run) => (
              <div key={run.id} className="py-2.5 flex items-center justify-between text-xs">
                <div className="flex items-center gap-2.5">
                  <span className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-700 font-mono text-[11px] font-medium">
                    {run.tool}
                  </span>
                  <span className="font-medium text-slate-900">{run.query}</span>
                </div>
                <span className="text-slate-400 font-mono text-[11px] tabular-nums">
                  {new Date(run.created_at).toLocaleString()}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
