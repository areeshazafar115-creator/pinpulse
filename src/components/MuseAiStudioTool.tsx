"use client";

import { useEffect, useState } from "react";
import { Bookmark, Check, Copy, Loader2, Sparkles } from "lucide-react";
import type { MuseAiOutput } from "@/lib/engines/muse-ai";

interface MuseAiStudioToolProps {
  initialTopic?: string;
  initialKeywords?: string[];
  onAfterRun: () => void;
}

export default function MuseAiStudioTool({
  initialTopic,
  initialKeywords,
  onAfterRun,
}: MuseAiStudioToolProps) {
  const [topic, setTopic] = useState(initialTopic || "");
  const [goal, setGoal] = useState<"pinterest_pack" | "blog_outline" | "pin_rewrite" | "traffic_roadmap">(
    "pinterest_pack"
  );
  const [audience, setAudience] = useState("");
  const [seedKeywords, setSeedKeywords] = useState<string[]>(initialKeywords || []);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [data, setData] = useState<MuseAiOutput | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [savedToast, setSavedToast] = useState(false);

  useEffect(() => {
    if (initialTopic) setTopic(initialTopic);
    if (initialKeywords) setSeedKeywords(initialKeywords);
  }, [initialTopic, initialKeywords]);

  function copyText(id: string, text: string) {
    navigator.clipboard.writeText(text);
    setCopiedKey(id);
    setTimeout(() => setCopiedKey(null), 1500);
  }

  async function generate() {
    if (!topic.trim()) return;
    setLoading(true);
    setError("");
    setSavedToast(false);
    try {
      const res = await fetch("/api/tools/muse-ai", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          topic: topic.trim(),
          goal,
          audience: audience.trim() || undefined,
          seedKeywords: seedKeywords.length ? seedKeywords : undefined,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Muse AI generation failed");
      setData(json.result);
      onAfterRun();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Generation failed");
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
        tool: "muse-ai",
        query: topic,
        summary: `${data.pinTitles.length} Pin titles • ${data.articleOutline.length} H2 sections (${data.provider})`,
        payload: data,
      }),
    });
    setSavedToast(true);
    onAfterRun();
  }

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
        <div className="flex items-center gap-2.5 mb-2">
          <div className="h-8 w-8 rounded-lg bg-violet-100 text-violet-600 flex items-center justify-center">
            <Sparkles className="h-4 w-4" />
          </div>
          <div>
            <h1 className="text-lg font-bold text-slate-900">
              Muse AI — Pinterest & SEO Content Studio
            </h1>
            <p className="text-xs text-slate-500">
              Crafts high-CTR Pin titles, keyword-rich descriptions, board architectures, and blog outlines grounded in live Pinterest & Google autocomplete data.
            </p>
          </div>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            generate();
          }}
          className="mt-4 space-y-3"
        >
          <div className="grid grid-cols-1 md:grid-cols-12 gap-2.5">
            <input
              type="text"
              value={topic}
              onChange={(e) => setTopic(e.target.value)}
              placeholder="Topic or target keyword (e.g., minimalist home office, healthy air fryer recipes)..."
              className="md:col-span-6 px-4 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-violet-500"
            />
            <input
              type="text"
              value={audience}
              onChange={(e) => setAudience(e.target.value)}
              placeholder="Target audience (optional, e.g. busy moms)"
              className="md:col-span-3 px-4 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-violet-500"
            />
            <select
              value={goal}
              onChange={(e) =>
                setGoal(
                  e.target.value as
                    | "pinterest_pack"
                    | "blog_outline"
                    | "pin_rewrite"
                    | "traffic_roadmap"
                )
              }
              className="md:col-span-3 px-3 py-2.5 rounded-xl border border-slate-300 text-sm bg-white"
            >
              <option value="pinterest_pack">Full Pinterest + SEO Pack</option>
              <option value="blog_outline">Blog-to-Pin Outline</option>
              <option value="pin_rewrite">High-CTR Pin Copy</option>
              <option value="traffic_roadmap">Traffic Growth Roadmap</option>
            </select>
          </div>

          {seedKeywords.length > 0 && (
            <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
              <span className="text-slate-500 font-medium">Grounded from Niche/KW Explorer:</span>
              {seedKeywords.slice(0, 8).map((kw) => (
                <span key={kw} className="px-2 py-0.5 rounded bg-violet-50 text-violet-700">
                  {kw}
                </span>
              ))}
              <button
                type="button"
                onClick={() => setSeedKeywords([])}
                className="text-slate-400 hover:text-slate-700 ml-1"
              >
                Clear
              </button>
            </div>
          )}

          <button
            type="submit"
            disabled={loading || topic.trim().length < 2}
            className="px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white text-sm font-semibold inline-flex items-center gap-2 transition-colors"
          >
            {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
            {loading ? "Muse AI is synthesizing..." : "Generate with Muse AI"}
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
          <div className="flex flex-wrap items-center justify-between gap-3 bg-slate-900 text-white rounded-2xl px-5 py-3.5 text-xs">
            <div>
              <span className="text-slate-400 mr-2">Engine:</span>
              <span className="font-semibold text-violet-300">{data.provider}</span>
            </div>
            <button
              onClick={saveSnapshot}
              className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 font-medium flex items-center gap-1.5"
            >
              <Bookmark className="h-3.5 w-3.5 text-amber-400" />
              {savedToast ? "Saved!" : "Save Muse Pack"}
            </button>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {/* Pin Titles */}
            <div className="bg-white rounded-2xl border border-slate-200 p-5">
              <h2 className="font-semibold text-slate-900 text-sm mb-3">
                High-CTR Pinterest Pin Titles
              </h2>
              <div className="space-y-2">
                {data.pinTitles.map((t, idx) => (
                  <div
                    key={idx}
                    className="p-3 rounded-xl bg-slate-50 border border-slate-100 flex items-center justify-between gap-3 text-xs"
                  >
                    <span className="font-medium text-slate-900">{t}</span>
                    <button
                      onClick={() => copyText(`title-${idx}`, t)}
                      className="text-slate-400 hover:text-slate-700 shrink-0"
                    >
                      {copiedKey === `title-${idx}` ? (
                        <Check className="h-3.5 w-3.5 text-emerald-600" />
                      ) : (
                        <Copy className="h-3.5 w-3.5" />
                      )}
                    </button>
                  </div>
                ))}
              </div>
            </div>

            {/* Pin Descriptions */}
            <div className="bg-white rounded-2xl border border-slate-200 p-5">
              <h2 className="font-semibold text-slate-900 text-sm mb-3">
                SEO Pin Descriptions
              </h2>
              <div className="space-y-2.5">
                {data.pinDescriptions.map((d, idx) => (
                  <div
                    key={idx}
                    className="p-3 rounded-xl bg-slate-50 border border-slate-100 flex items-start justify-between gap-3 text-xs"
                  >
                    <p className="text-slate-700 leading-relaxed">{d}</p>
                    <button
                      onClick={() => copyText(`desc-${idx}`, d)}
                      className="text-slate-400 hover:text-slate-700 shrink-0 mt-0.5"
                    >
                      {copiedKey === `desc-${idx}` ? (
                        <Check className="h-3.5 w-3.5 text-emerald-600" />
                      ) : (
                        <Copy className="h-3.5 w-3.5" />
                      )}
                    </button>
                  </div>
                ))}
              </div>
            </div>

            {/* Article Outline */}
            <div className="bg-white rounded-2xl border border-slate-200 p-5">
              <h2 className="font-semibold text-slate-900 text-sm mb-3">
                SEO Article / Landing Page H2 Outline
              </h2>
              <div className="space-y-2.5">
                {data.articleOutline.map((sec, idx) => (
                  <div key={idx} className="p-3 rounded-xl border border-slate-100 bg-slate-50/70">
                    <div className="font-semibold text-xs text-slate-900">
                      H2: {sec.heading}
                    </div>
                    <p className="text-[11px] text-slate-600 mt-1">{sec.notes}</p>
                  </div>
                ))}
              </div>
            </div>

            {/* Boards, Hashtags, Action Plan */}
            <div className="space-y-4">
              <div className="bg-white rounded-2xl border border-slate-200 p-5">
                <h2 className="font-semibold text-slate-900 text-sm mb-2">
                  Boards & Live Grounded Keywords
                </h2>
                <div className="flex flex-wrap gap-1.5 mb-3">
                  {data.boardNames.map((b) => (
                    <span key={b} className="text-xs px-2.5 py-1 rounded-lg bg-rose-50 text-rose-700 font-medium">
                      {b}
                    </span>
                  ))}
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {data.hashtags.map((h) => (
                    <span key={h} className="text-[11px] px-2 py-0.5 rounded bg-slate-100 text-slate-600">
                      #{h}
                    </span>
                  ))}
                </div>
              </div>

              <div className="bg-white rounded-2xl border border-slate-200 p-5">
                <h2 className="font-semibold text-slate-900 text-sm mb-2">
                  Muse AI Execution Plan
                </h2>
                <ol className="space-y-2 text-xs text-slate-700 list-decimal list-inside">
                  {data.actionPlan.map((step, i) => (
                    <li key={i} className="leading-relaxed">
                      {step}
                    </li>
                  ))}
                </ol>
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
