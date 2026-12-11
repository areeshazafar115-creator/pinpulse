"use client";

import { useState } from "react";
import {
  Bookmark,
  Calendar,
  Compass,
  Download,
  ExternalLink,
  Loader2,
  Sparkles,
  TrendingUp,
} from "lucide-react";
import type { PinterestNicheResult } from "@/lib/engines/pinterest";
import { downloadCsv } from "@/lib/types";

interface PinterestNicheToolProps {
  onSendToMuse: (topic: string, keywords: string[]) => void;
  onAfterRun: () => void;
}

const EXAMPLE_NICHES = [
  "minimalist home office",
  "high protein meal prep",
  "boho wedding decor",
  "crochet tote bag",
  "capsule wardrobe 2026",
];

export default function PinterestNicheTool({ onSendToMuse, onAfterRun }: PinterestNicheToolProps) {
  const [seed, setSeed] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [data, setData] = useState<PinterestNicheResult | null>(null);
  const [categoryFilter, setCategoryFilter] = useState<string>("All");
  const [savedToast, setSavedToast] = useState(false);

  async function runSearch(queryToRun?: string) {
    const q = (queryToRun ?? seed).trim();
    if (!q) return;
    if (queryToRun) setSeed(queryToRun);
    setLoading(true);
    setError("");
    setSavedToast(false);
    try {
      const res = await fetch("/api/tools/pinterest-niche", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ seed: q }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Analysis failed");
      setData(json.result);
      onAfterRun();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong");
    } finally {
      setLoading(false);
    }
  }

  async function saveSnapshot() {
    if (!data) return;
    await fetch("/api/projects", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        tool: "pinterest-niche",
        query: data.seed,
        summary: `Opportunity ${data.nicheOpportunityScore}/100 • ${data.subNiches.length} sub-niches • ${data.seasonality.type}`,
        payload: data,
      }),
    });
    setSavedToast(true);
    onAfterRun();
  }

  const filteredSubNiches =
    data?.subNiches.filter((s) => categoryFilter === "All" || s.category === categoryFilter) ?? [];

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
        <div className="flex items-center gap-2.5 mb-2">
          <div className="h-8 w-8 rounded-lg bg-rose-100 text-rose-600 flex items-center justify-center">
            <Compass className="h-4 w-4" />
          </div>
          <div>
            <h1 className="text-lg font-bold text-slate-900">
              Pinterest Niche & Seasonality Researcher
            </h1>
            <p className="text-xs text-slate-500">
              Discovers real sub-niches, seasonality curves, recommended boards, and live competing pins.
            </p>
          </div>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            runSearch();
          }}
          className="mt-4 flex flex-col sm:flex-row gap-2.5"
        >
          <input
            type="text"
            value={seed}
            onChange={(e) => setSeed(e.target.value)}
            placeholder="Enter a Pinterest niche (e.g., minimalist home office, keto breakfast, fall outfits)..."
            className="flex-1 px-4 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-rose-500"
          />
          <button
            type="submit"
            disabled={loading || seed.trim().length < 2}
            className="px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white text-sm font-semibold flex items-center justify-center gap-2 transition-colors"
          >
            {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <TrendingUp className="h-4 w-4" />}
            {loading ? "Researching Live..." : "Analyze Niche"}
          </button>
        </form>

        <div className="mt-3 flex flex-wrap items-center gap-1.5 text-xs">
          <span className="text-slate-400 mr-1">Try:</span>
          {EXAMPLE_NICHES.map((ex) => (
            <button
              key={ex}
              type="button"
              onClick={() => runSearch(ex)}
              className="px-2.5 py-1 rounded-full bg-slate-100 hover:bg-rose-50 hover:text-rose-700 text-slate-600 transition-colors"
            >
              {ex}
            </button>
          ))}
        </div>

        {error && (
          <div className="mt-4 p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700">
            {error}
          </div>
        )}
      </div>

      {data && (
        <>
          <div className="flex flex-wrap items-center justify-between gap-3 bg-slate-900 text-white rounded-2xl px-5 py-3.5">
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="text-slate-400">Live Sources:</span>
              {data.sourcesUsed.map((s) => (
                <span key={s} className="px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300 font-medium">
                  {s}
                </span>
              ))}
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={saveSnapshot}
                className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-medium flex items-center gap-1.5"
              >
                <Bookmark className="h-3.5 w-3.5 text-amber-400" />
                {savedToast ? "Saved!" : "Save Snapshot"}
              </button>
              <button
                onClick={() =>
                  downloadCsv(
                    `pinterest-niche-${data.seed.replace(/\s+/g, "-")}.csv`,
                    ["Keyword", "Category", "Word Count", "Specificity Score", "Sources"],
                    data.subNiches.map((n) => [
                      n.keyword,
                      n.category,
                      n.wordCount,
                      n.specificityScore,
                      n.sources.join(" | "),
                    ])
                  )
                }
                className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-medium flex items-center gap-1.5"
              >
                <Download className="h-3.5 w-3.5" />
                Export CSV
              </button>
              <button
                onClick={() =>
                  onSendToMuse(
                    data.seed,
                    data.subNiches.slice(0, 12).map((s) => s.keyword)
                  )
                }
                className="px-3 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-500 text-xs font-semibold flex items-center gap-1.5"
              >
                <Sparkles className="h-3.5 w-3.5" />
                Send to Muse AI
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            {/* Opportunity Score */}
            <div className="bg-white rounded-2xl border border-slate-200 p-5">
              <div className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
                Niche Opportunity Score
              </div>
              <div className="mt-3 flex items-baseline gap-2">
                <span className="text-4xl font-extrabold text-slate-900 tabular-nums">
                  {data.nicheOpportunityScore}
                </span>
                <span className="text-sm text-slate-400">/ 100</span>
              </div>
              <div className="mt-4 space-y-2.5 text-xs">
                {[
                  ["Keyword Breadth", data.scoreBreakdown.keywordBreadth],
                  ["Long-Tail Depth", data.scoreBreakdown.longTailRatio],
                  ["Commercial Signal", data.scoreBreakdown.commercialIntent],
                  ["Freshness Signal", data.scoreBreakdown.contentFreshness],
                ].map(([label, val]) => (
                  <div key={String(label)}>
                    <div className="flex justify-between text-slate-600 mb-1">
                      <span>{label}</span>
                      <span className="font-semibold tabular-nums">{val}%</span>
                    </div>
                    <div className="h-1.5 bg-slate-100 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-rose-500 rounded-full"
                        style={{ width: `${val}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Seasonality Curve */}
            <div className="bg-white rounded-2xl border border-slate-200 p-5 lg:col-span-2">
              <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                <div className="flex items-center gap-2">
                  <Calendar className="h-4 w-4 text-indigo-600" />
                  <h2 className="font-semibold text-slate-900 text-sm">
                    Seasonality & Demand Curve
                  </h2>
                </div>
                <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-indigo-50 text-indigo-700">
                  {data.seasonality.type}
                </span>
              </div>
              <p className="text-xs text-slate-600 mb-4">{data.seasonality.explanation}</p>

              <div className="h-32 flex items-end gap-1.5 pt-2">
                {data.seasonality.monthlyIndex.map((m) => (
                  <div key={m.month} className="flex-1 flex flex-col items-center gap-1">
                    <div className="w-full bg-slate-100 rounded-t-md h-24 flex items-end overflow-hidden">
                      <div
                        className={`w-full rounded-t-md transition-all ${
                          m.score >= 75 ? "bg-rose-500" : "bg-indigo-500/80"
                        }`}
                        style={{ height: `${m.score}%` }}
                        title={`${m.month}: ${m.score}/100`}
                      />
                    </div>
                    <span className="text-[10px] text-slate-500 font-medium">{m.month}</span>
                  </div>
                ))}
              </div>

              <div className="mt-4 pt-3 border-t border-slate-100">
                <div className="text-xs font-semibold text-slate-700 mb-2">
                  Recommended SEO Board Names
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {data.recommendedBoardNames.map((b) => (
                    <span
                      key={b}
                      className="text-xs px-2.5 py-1 rounded-lg bg-slate-100 text-slate-700 font-medium"
                    >
                      {b}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* Sub-Niches Table */}
          <div className="bg-white rounded-2xl border border-slate-200 p-5">
            <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
              <h2 className="font-semibold text-slate-900 text-sm">
                Discovered Sub-Niches & Long-Tail Pin Topics ({filteredSubNiches.length})
              </h2>
              <div className="flex flex-wrap gap-1.5">
                {[
                  "All",
                  "Inspiration & Ideas",
                  "How-To / DIY",
                  "Shopping / Product",
                  "Seasonal",
                  "Long-Tail",
                ].map((cat) => (
                  <button
                    key={cat}
                    onClick={() => setCategoryFilter(cat)}
                    className={`px-2.5 py-1 rounded-lg text-xs font-medium transition-colors ${
                      categoryFilter === cat
                        ? "bg-slate-900 text-white"
                        : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-200 text-slate-500">
                    <th className="py-2.5 pr-4 font-semibold">Sub-Niche / Keyword</th>
                    <th className="py-2.5 px-3 font-semibold">Category</th>
                    <th className="py-2.5 px-3 font-semibold">Words</th>
                    <th className="py-2.5 px-3 font-semibold">Specificity</th>
                    <th className="py-2.5 pl-3 font-semibold">Live Sources</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredSubNiches.map((row) => (
                    <tr key={row.keyword} className="hover:bg-slate-50">
                      <td className="py-2.5 pr-4 font-medium text-slate-900">{row.keyword}</td>
                      <td className="py-2.5 px-3">
                        <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-700">
                          {row.category}
                        </span>
                      </td>
                      <td className="py-2.5 px-3 tabular-nums text-slate-600">{row.wordCount}</td>
                      <td className="py-2.5 px-3 tabular-nums font-semibold text-emerald-700">
                        {row.specificityScore}/100
                      </td>
                      <td className="py-2.5 pl-3 text-slate-500">{row.sources.join(", ")}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Live Competing Pins & Boards */}
          {data.topPinsAndBoards.length > 0 && (
            <div className="bg-white rounded-2xl border border-slate-200 p-5">
              <h2 className="font-semibold text-slate-900 text-sm mb-3">
                Live Competing Pinterest Pins & Boards
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {data.topPinsAndBoards.map((pin) => (
                  <a
                    key={pin.url}
                    href={pin.url}
                    target="_blank"
                    rel="noreferrer"
                    className="p-3.5 rounded-xl border border-slate-200 hover:border-rose-300 transition-colors block"
                  >
                    <div className="flex items-center justify-between gap-2 mb-1">
                      <span className="text-[10px] uppercase font-bold px-2 py-0.5 rounded bg-rose-50 text-rose-700">
                        {pin.kind}
                      </span>
                      <ExternalLink className="h-3.5 w-3.5 text-slate-400" />
                    </div>
                    <div className="font-semibold text-xs text-slate-900 line-clamp-1">
                      {pin.title}
                    </div>
                    {pin.snippet && (
                      <p className="text-[11px] text-slate-500 mt-1 line-clamp-2">{pin.snippet}</p>
                    )}
                  </a>
                ))}
              </div>
            </div>
          )}

          <p className="text-[11px] text-slate-500 px-1">{data.transparencyNote}</p>
        </>
      )}
    </div>
  );
}
