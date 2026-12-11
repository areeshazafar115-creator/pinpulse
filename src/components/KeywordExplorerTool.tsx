"use client";

import { useState } from "react";
import { Bookmark, Download, Filter, Loader2, Search, Sparkles, Swords } from "lucide-react";
import type { KeywordExplorerResult } from "@/lib/engines/keywords";
import { downloadCsv } from "@/lib/types";

interface KeywordExplorerToolProps {
  onSendToMuse: (topic: string, keywords: string[]) => void;
  onSendToSerp?: (query: string) => void;
  onAfterRun: () => void;
}

export default function KeywordExplorerTool({
  onSendToMuse,
  onSendToSerp,
  onAfterRun,
}: KeywordExplorerToolProps) {
  const [seed, setSeed] = useState("");
  const [mode, setMode] = useState<"quick" | "deep">("quick");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [data, setData] = useState<KeywordExplorerResult | null>(null);
  const [intentFilter, setIntentFilter] = useState("All");
  const [platformFilter, setPlatformFilter] = useState("All");
  const [searchFilter, setSearchFilter] = useState("");
  const [savedToast, setSavedToast] = useState(false);

  async function runExplore(overrideSeed?: string) {
    const q = (overrideSeed ?? seed).trim();
    if (!q) return;
    if (overrideSeed) setSeed(overrideSeed);
    setLoading(true);
    setError("");
    setSavedToast(false);
    try {
      const res = await fetch("/api/tools/keywords", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ seed: q, mode }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Keyword lookup failed");
      setData(json.result);
      onAfterRun();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to load keywords");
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
        tool: "keywords",
        query: data.seed,
        summary: `${data.totalKeywords} live keywords (${data.mode}) • ${data.clusters.length} clusters`,
        payload: data,
      }),
    });
    setSavedToast(true);
    onAfterRun();
  }

  const filtered =
    data?.keywords.filter((row) => {
      if (intentFilter !== "All" && row.intent !== intentFilter) return false;
      if (platformFilter !== "All" && row.platformFit !== platformFilter) return false;
      if (searchFilter && !row.keyword.includes(searchFilter.toLowerCase())) return false;
      return true;
    }) ?? [];

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
        <div className="flex items-center gap-2.5 mb-2">
          <div className="h-8 w-8 rounded-lg bg-indigo-100 text-indigo-600 flex items-center justify-center">
            <Search className="h-4 w-4" />
          </div>
          <div>
            <h1 className="text-lg font-bold text-slate-900">
              Pinterest & Google Keyword Explorer
            </h1>
            <p className="text-xs text-slate-500">
              Live multi-engine autocomplete mining, search intent classification, and keyword clustering.
            </p>
          </div>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            runExplore();
          }}
          className="mt-4 flex flex-col md:flex-row gap-2.5"
        >
          <input
            type="text"
            value={seed}
            onChange={(e) => setSeed(e.target.value)}
            placeholder="Enter seed keyword (e.g., sourdough bread, small bedroom decor, Notion template)..."
            className="flex-1 px-4 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
          />
          <select
            value={mode}
            onChange={(e) => setMode(e.target.value as "quick" | "deep")}
            className="px-3 py-2.5 rounded-xl border border-slate-300 text-sm bg-white"
          >
            <option value="quick">Quick Scan (~40–60 KWs)</option>
            <option value="deep">Deep A–Z Mine (~100+ KWs)</option>
          </select>
          <button
            type="submit"
            disabled={loading || seed.trim().length < 2}
            className="px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white text-sm font-semibold flex items-center justify-center gap-2 transition-colors"
          >
            {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Search className="h-4 w-4" />}
            {loading ? "Mining..." : "Find Keywords"}
          </button>
        </form>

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
              <span className="font-semibold text-white">{data.totalKeywords} Keywords</span>
              <span className="text-slate-400">•</span>
              {data.sourcesUsed.map((s) => (
                <span key={s} className="px-2 py-0.5 rounded bg-indigo-500/20 text-indigo-300 font-medium">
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
                {savedToast ? "Saved!" : "Save List"}
              </button>
              <button
                onClick={() =>
                  downloadCsv(
                    `keywords-${data.seed.replace(/\s+/g, "-")}.csv`,
                    ["Keyword", "Cluster", "Intent", "Platform Fit", "Est. Difficulty", "Opportunity", "Sources"],
                    filtered.map((k) => [
                      k.keyword,
                      k.cluster,
                      k.intent,
                      k.platformFit,
                      k.difficultyEstimate,
                      k.opportunityScore,
                      k.sources.join(" | "),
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
                    filtered.slice(0, 12).map((k) => k.keyword)
                  )
                }
                className="px-3 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-500 text-xs font-semibold flex items-center gap-1.5"
              >
                <Sparkles className="h-3.5 w-3.5" />
                Muse AI Pack
              </button>
            </div>
          </div>

          {/* Clusters */}
          <div className="bg-white rounded-2xl border border-slate-200 p-5">
            <h2 className="font-semibold text-slate-900 text-sm mb-3">
              Topic Clusters ({data.clusters.length})
            </h2>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2.5">
              {data.clusters.map((c) => (
                <button
                  key={c.name}
                  onClick={() => setSearchFilter(c.name === "Core Seed" ? "" : c.name.toLowerCase())}
                  className="text-left p-3 rounded-xl border border-slate-200 hover:border-indigo-300 bg-slate-50/70 transition-colors"
                >
                  <div className="font-semibold text-xs text-slate-900">{c.name}</div>
                  <div className="text-[11px] text-slate-500 mt-1 flex justify-between">
                    <span>{c.count} KWs</span>
                    <span>Avg KD {c.avgDifficulty}</span>
                  </div>
                </button>
              ))}
            </div>
          </div>

          {/* Filters & Table */}
          <div className="bg-white rounded-2xl border border-slate-200 p-5">
            <div className="flex flex-wrap items-center gap-2.5 mb-4">
              <div className="flex items-center gap-1.5 text-xs text-slate-500 mr-1">
                <Filter className="h-3.5 w-3.5" />
                Filters:
              </div>
              <input
                type="text"
                value={searchFilter}
                onChange={(e) => setSearchFilter(e.target.value)}
                placeholder="Contains text..."
                className="px-3 py-1.5 rounded-lg border border-slate-300 text-xs"
              />
              <select
                value={intentFilter}
                onChange={(e) => setIntentFilter(e.target.value)}
                className="px-3 py-1.5 rounded-lg border border-slate-300 text-xs bg-white"
              >
                <option value="All">All Intents</option>
                <option value="Visual / Pin">Visual / Pin</option>
                <option value="Informational">Informational</option>
                <option value="Commercial">Commercial</option>
                <option value="Transactional">Transactional</option>
                <option value="Comparison">Comparison</option>
              </select>
              <select
                value={platformFilter}
                onChange={(e) => setPlatformFilter(e.target.value)}
                className="px-3 py-1.5 rounded-lg border border-slate-300 text-xs bg-white"
              >
                <option value="All">All Platforms</option>
                <option value="Dual Traffic">Dual Traffic (Pin + Google)</option>
                <option value="Pinterest-First">Pinterest-First</option>
                <option value="Google-First">Google-First</option>
              </select>
              {searchFilter && (
                <button
                  onClick={() => setSearchFilter("")}
                  className="text-xs text-rose-600 font-medium"
                >
                  Clear
                </button>
              )}
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-200 text-slate-500">
                    <th className="py-2.5 pr-4 font-semibold">Keyword</th>
                    <th className="py-2.5 px-3 font-semibold">Intent</th>
                    <th className="py-2.5 px-3 font-semibold">Platform Fit</th>
                    <th className="py-2.5 px-3 font-semibold">Est. KD</th>
                    <th className="py-2.5 px-3 font-semibold">Opportunity</th>
                    <th className="py-2.5 px-3 font-semibold">Sources</th>
                    <th className="py-2.5 pl-3 font-semibold text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filtered.map((row) => (
                    <tr key={row.keyword} className="hover:bg-slate-50">
                      <td className="py-2.5 pr-4 font-medium text-slate-900">{row.keyword}</td>
                      <td className="py-2.5 px-3">
                        <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-700">
                          {row.intent}
                        </span>
                      </td>
                      <td className="py-2.5 px-3">
                        <span
                          className={`px-2 py-0.5 rounded font-medium ${
                            row.platformFit === "Dual Traffic"
                              ? "bg-emerald-50 text-emerald-700"
                              : row.platformFit === "Pinterest-First"
                              ? "bg-rose-50 text-rose-700"
                              : "bg-indigo-50 text-indigo-700"
                          }`}
                        >
                          {row.platformFit}
                        </span>
                      </td>
                      <td className="py-2.5 px-3 tabular-nums">
                        <span
                          className={`font-semibold ${
                            row.difficultyEstimate <= 35
                              ? "text-emerald-600"
                              : row.difficultyEstimate <= 60
                              ? "text-amber-600"
                              : "text-rose-600"
                          }`}
                        >
                          {row.difficultyEstimate}
                        </span>
                      </td>
                      <td className="py-2.5 px-3 tabular-nums font-bold text-slate-900">
                        {row.opportunityScore}
                      </td>
                      <td className="py-2.5 px-3 text-slate-500">{row.sources.join(", ")}</td>
                      <td className="py-2.5 pl-3 text-right">
                        <button
                          onClick={() => onSendToSerp?.(row.keyword)}
                          className="inline-flex items-center gap-1 px-2 py-1 rounded bg-slate-100 hover:bg-indigo-50 hover:text-indigo-700 text-slate-700 font-medium"
                          title="Inspect SERP Competitors"
                        >
                          <Swords className="h-3 w-3" />
                          SERP
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
