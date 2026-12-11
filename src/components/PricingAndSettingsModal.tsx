"use client";

import { useEffect, useState } from "react";
import { CheckCircle2, KeyRound, ShieldCheck, Sparkles, X } from "lucide-react";
import type { KeyStatusMap, SessionInfo, UsageInfo } from "@/lib/types";

interface SettingsModalProps {
  mode: "settings" | "auth" | null;
  onClose: () => void;
  session: SessionInfo | null;
  usage: UsageInfo | null;
  onRefresh: () => void;
  onLogout: () => void;
}

export default function PricingAndSettingsModal({
  mode,
  onClose,
  session,
  usage,
  onRefresh,
  onLogout,
}: SettingsModalProps) {
  const [keys, setKeys] = useState<KeyStatusMap | null>(null);
  const [gemini, setGemini] = useState("");
  const [openai, setOpenai] = useState("");
  const [anthropic, setAnthropic] = useState("");
  const [serper, setSerper] = useState("");
  const [customUrl, setCustomUrl] = useState("");
  const [customModel, setCustomModel] = useState("");
  const [saving, setSaving] = useState(false);
  const [statusMsg, setStatusMsg] = useState("");
  const [rememberSaving, setRememberSaving] = useState(false);

  useEffect(() => {
    if (mode === "settings") {
      fetch("/api/settings")
        .then((r) => r.json())
        .then((d) => {
          if (d.keys) {
            setKeys(d.keys);
            setCustomUrl(d.keys.customAiBaseUrl || "");
            setCustomModel(d.keys.customAiModel || "");
          }
        })
        .catch(() => {});
    }
  }, [mode]);

  if (!mode) return null;

  async function saveSettings(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setStatusMsg("");
    const payload: Record<string, string> = {};
    if (gemini.trim()) payload.geminiApiKey = gemini.trim();
    if (openai.trim()) payload.openaiApiKey = openai.trim();
    if (anthropic.trim()) payload.anthropicApiKey = anthropic.trim();
    if (serper.trim()) payload.serperApiKey = serper.trim();
    payload.customAiBaseUrl = customUrl.trim();
    payload.customAiModel = customModel.trim();

    const res = await fetch("/api/settings", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const json = await res.json();
    setSaving(false);
    if (json.ok) {
      setKeys(json.keys);
      setGemini("");
      setOpenai("");
      setAnthropic("");
      setSerper("");
      setStatusMsg("Encrypted & saved to your account.");
    }
  }

  async function toggleRemember(nextVal: boolean) {
    setRememberSaving(true);
    await fetch("/api/auth/remember", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ remember: nextVal }),
    });
    if (nextVal) {
      sessionStorage.setItem("pinpulse_ephemeral_active", "1");
    }
    setRememberSaving(false);
    onRefresh();
  }

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl border border-slate-200 w-full max-w-2xl max-h-[90vh] overflow-y-auto shadow-2xl">
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
          <div className="font-display font-bold text-slate-900 flex items-center gap-2">
            {mode === "settings" ? (
              <>
                <Sparkles className="h-4 w-4 text-indigo-600" />
                Workspace API Keys &amp; Pricing Mode
              </>
            ) : (
              <>
                <KeyRound className="h-4 w-4 text-indigo-600" />
                Account &amp; Saved Login Settings
              </>
            )}
          </div>
          <button onClick={onClose} className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-500">
            <X className="h-4 w-4" />
          </button>
        </div>

        {mode === "settings" ? (
          <div className="p-6 space-y-6">
            <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-900">
              <div className="font-bold flex items-center gap-1.5">
                <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                Free-Launch Mode is{" "}
                {usage?.launchFreeMode ? "ACTIVE (LAUNCH_FREE_MODE=true)" : "OFF (Paid Quotas Enforced)"}
              </div>
              <p className="mt-1 text-emerald-800">
                All users get full Pro limits ({usage?.dailyLimit ?? 250} runs/day) free during launch.
                Set <code className="bg-white px-1 py-0.5 rounded">LAUNCH_FREE_MODE=false</code> in{" "}
                <code className="bg-white px-1 py-0.5 rounded">.env.local</code> when you enable paid plans.
              </p>
            </div>

            <form onSubmit={saveSettings} className="space-y-3 text-xs">
              <h3 className="font-display font-semibold text-sm text-slate-900">
                Optional AI &amp; SERP API Keys (AES-256-GCM Encrypted)
              </h3>
              <p className="text-slate-500">
                All 6 tools work live out of the box without keys. Add keys below to unlock LLM mode for Muse AI or Serper.dev Top-10 SERPs.
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                <div>
                  <label className="block font-medium text-slate-700 mb-1">
                    Gemini API Key{" "}
                    {keys?.gemini.configured && (
                      <span className="text-emerald-600 font-mono">({keys.gemini.hint})</span>
                    )}
                  </label>
                  <input
                    type="password"
                    value={gemini}
                    onChange={(e) => setGemini(e.target.value)}
                    placeholder="AIza..."
                    className="w-full px-3 py-2 rounded-lg border border-slate-300"
                  />
                </div>
                <div>
                  <label className="block font-medium text-slate-700 mb-1">
                    OpenAI API Key{" "}
                    {keys?.openai.configured && (
                      <span className="text-emerald-600 font-mono">({keys.openai.hint})</span>
                    )}
                  </label>
                  <input
                    type="password"
                    value={openai}
                    onChange={(e) => setOpenai(e.target.value)}
                    placeholder="sk-..."
                    className="w-full px-3 py-2 rounded-lg border border-slate-300"
                  />
                </div>
                <div>
                  <label className="block font-medium text-slate-700 mb-1">
                    Anthropic Key{" "}
                    {keys?.anthropic.configured && (
                      <span className="text-emerald-600 font-mono">({keys.anthropic.hint})</span>
                    )}
                  </label>
                  <input
                    type="password"
                    value={anthropic}
                    onChange={(e) => setAnthropic(e.target.value)}
                    placeholder="sk-ant-..."
                    className="w-full px-3 py-2 rounded-lg border border-slate-300"
                  />
                </div>
                <div>
                  <label className="block font-medium text-slate-700 mb-1">
                    Serper.dev Key{" "}
                    {keys?.serper.configured && (
                      <span className="text-emerald-600 font-mono">({keys.serper.hint})</span>
                    )}
                  </label>
                  <input
                    type="password"
                    value={serper}
                    onChange={(e) => setSerper(e.target.value)}
                    placeholder="Optional Google SERP key"
                    className="w-full px-3 py-2 rounded-lg border border-slate-300"
                  />
                </div>
                <div>
                  <label className="block font-medium text-slate-700 mb-1">
                    Custom OpenAI-Compatible Base URL
                  </label>
                  <input
                    type="text"
                    value={customUrl}
                    onChange={(e) => setCustomUrl(e.target.value)}
                    placeholder="e.g. http://localhost:11434/v1"
                    className="w-full px-3 py-2 rounded-lg border border-slate-300"
                  />
                </div>
                <div>
                  <label className="block font-medium text-slate-700 mb-1">Custom Model Name</label>
                  <input
                    type="text"
                    value={customModel}
                    onChange={(e) => setCustomModel(e.target.value)}
                    placeholder="e.g. llama3.2"
                    className="w-full px-3 py-2 rounded-lg border border-slate-300"
                  />
                </div>
              </div>

              <div className="flex items-center justify-between pt-2">
                <span className="text-emerald-700 font-medium">{statusMsg}</span>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-semibold"
                >
                  {saving ? "Saving..." : "Save Keys"}
                </button>
              </div>
            </form>
          </div>
        ) : (
          <div className="p-6 space-y-4 text-sm">
            {session && (
              <>
                <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-1">
                  <div className="font-display font-bold text-slate-900">@{session.username}</div>
                  <div className="text-xs text-slate-500">{session.email}</div>
                  <div className="text-xs text-emerald-700 font-semibold pt-1 capitalize">
                    Active Tier: {usage?.effectivePlan || session.plan}{" "}
                    {usage?.launchFreeMode ? "(Free Early Access)" : ""}
                  </div>
                </div>

                <div className="p-4 rounded-xl border border-slate-200 flex items-center justify-between gap-4">
                  <div>
                    <div className="text-xs font-semibold text-slate-900 flex items-center gap-1.5">
                      <ShieldCheck className="h-4 w-4 text-indigo-600" />
                      Remember Login on This Device
                    </div>
                    <p className="text-[11px] text-slate-500 mt-0.5">
                      {session.remember
                        ? "Saved: you will be logged in automatically whenever you open the app."
                        : "Not saved: you will need to sign in again when reopening the app."}
                    </p>
                  </div>
                  <button
                    disabled={rememberSaving}
                    onClick={() => toggleRemember(!session.remember)}
                    className={`px-3.5 py-2 rounded-xl text-xs font-semibold transition-colors shrink-0 ${
                      session.remember
                        ? "bg-slate-100 hover:bg-slate-200 text-slate-700"
                        : "bg-indigo-600 hover:bg-indigo-500 text-white"
                    }`}
                  >
                    {session.remember ? "Forget Saved Login" : "Save Login"}
                  </button>
                </div>

                <button
                  onClick={() => {
                    onLogout();
                    onClose();
                  }}
                  className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-semibold"
                >
                  Sign Out
                </button>
              </>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
