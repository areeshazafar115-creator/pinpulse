"use client";

import { useCallback, useEffect, useState } from "react";
import { Loader2, Menu, ShieldCheck, Sparkles, X } from "lucide-react";
import AuthGate from "@/components/AuthGate";
import Sidebar from "@/components/Sidebar";
import DashboardOverview from "@/components/DashboardOverview";
import PinterestNicheTool from "@/components/PinterestNicheTool";
import KeywordExplorerTool from "@/components/KeywordExplorerTool";
import OnPageAuditTool from "@/components/OnPageAuditTool";
import SerpGapTool from "@/components/SerpGapTool";
import SiteCrawlerTool from "@/components/SiteCrawlerTool";
import MuseAiStudioTool from "@/components/MuseAiStudioTool";
import SavedWorkspaceView, { type SavedItemRecord } from "@/components/SavedWorkspaceView";
import PricingAndSettingsModal from "@/components/PricingAndSettingsModal";
import type { SessionInfo, ToolId, UsageInfo } from "@/lib/types";

export default function HomePage() {
  const [authChecked, setAuthChecked] = useState(false);
  const [launchFreeMode, setLaunchFreeMode] = useState(true);
  const [showSaveLoginPrompt, setShowSaveLoginPrompt] = useState(false);

  const [activeTool, setActiveTool] = useState<ToolId>("overview");
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [session, setSession] = useState<SessionInfo | null>(null);
  const [usage, setUsage] = useState<UsageInfo | null>(null);
  const [savedItems, setSavedItems] = useState<SavedItemRecord[]>([]);
  const [recentRuns, setRecentRuns] = useState<
    Array<{ id: string; tool: string; query: string; created_at: string }>
  >([]);

  // Cross-tool handoff state
  const [museTopic, setMuseTopic] = useState<string>("");
  const [museKeywords, setMuseKeywords] = useState<string[]>([]);
  const [serpQuery, setSerpQuery] = useState<string>("");

  const [modalMode, setModalMode] = useState<"settings" | "auth" | null>(null);

  const refreshWorkspace = useCallback(async () => {
    try {
      const meRes = await fetch("/api/auth/me");
      if (!meRes.ok) {
        setAuthChecked(true);
        return;
      }
      const meData = await meRes.json();
      setLaunchFreeMode(Boolean(meData.launchFreeMode));

      if (!meData.authenticated || !meData.session) {
        setSession(null);
        setUsage(null);
        setAuthChecked(true);
        return;
      }

      const sess: SessionInfo = meData.session;
      const isCurrentTabSession =
        typeof window !== "undefined" &&
        window.sessionStorage.getItem("pinpulse_ephemeral_active") === "1";

      // If user clicked "Cancel" on Save Login previously and reopened the web app fresh, require login again
      if (!sess.remember && !isCurrentTabSession) {
        await fetch("/api/auth/logout", { method: "POST" });
        setSession(null);
        setUsage(null);
        setAuthChecked(true);
        return;
      }

      setSession(sess);
      setUsage(meData.usage);
      setAuthChecked(true);

      const projRes = await fetch("/api/projects");
      if (projRes.ok) {
        const projData = await projRes.json();
        setSavedItems(projData.saved ?? []);
        setRecentRuns(projData.recentRuns ?? []);
      }
    } catch {
      setAuthChecked(true);
    }
  }, []);

  useEffect(() => {
    refreshWorkspace();
  }, [refreshWorkspace]);

  async function handleAuthenticated(user: SessionInfo) {
    if (typeof window !== "undefined") {
      window.sessionStorage.setItem("pinpulse_ephemeral_active", "1");
    }
    setSession(user);
    setShowSaveLoginPrompt(true);
    await refreshWorkspace();
  }

  async function handleSaveLoginDecision(remember: boolean) {
    await fetch("/api/auth/remember", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ remember }),
    });
    setShowSaveLoginPrompt(false);
    await refreshWorkspace();
  }

  async function handleLogout() {
    if (typeof window !== "undefined") {
      window.sessionStorage.removeItem("pinpulse_ephemeral_active");
    }
    await fetch("/api/auth/logout", { method: "POST" });
    setSession(null);
    setUsage(null);
    setSavedItems([]);
    setRecentRuns([]);
    setShowSaveLoginPrompt(false);
  }

  function handleSendToMuse(topic: string, keywords: string[]) {
    setMuseTopic(topic);
    setMuseKeywords(keywords);
    setActiveTool("muse-ai");
  }

  function handleSendToSerp(query: string) {
    setSerpQuery(query);
    setActiveTool("serp-gap");
  }

  async function handleDeleteSaved(id: string) {
    await fetch(`/api/projects?id=${encodeURIComponent(id)}`, { method: "DELETE" });
    refreshWorkspace();
  }

  function selectTool(id: ToolId) {
    setActiveTool(id);
    setMobileMenuOpen(false);
  }

  if (!authChecked) {
    return (
      <div className="min-h-screen bg-[#0B1120] flex items-center justify-center text-slate-300 gap-2.5 text-sm">
        <Loader2 className="h-5 w-5 animate-spin text-indigo-400" />
        Loading PinPulse SEO...
      </div>
    );
  }

  if (!session) {
    return <AuthGate launchFreeMode={launchFreeMode} onAuthenticated={handleAuthenticated} />;
  }

  return (
    <div className="min-h-screen flex bg-[#F3F5F9]">
      {/* Desktop Sidebar */}
      <div className="hidden lg:block">
        <Sidebar
          activeTool={activeTool}
          onSelectTool={selectTool}
          session={session}
          usage={usage}
          onOpenSettings={() => setModalMode("settings")}
          onOpenAuth={() => setModalMode("auth")}
          onLogout={handleLogout}
        />
      </div>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-40 lg:hidden flex">
          <div className="relative z-10">
            <Sidebar
              activeTool={activeTool}
              onSelectTool={selectTool}
              session={session}
              usage={usage}
              onOpenSettings={() => {
                setMobileMenuOpen(false);
                setModalMode("settings");
              }}
              onOpenAuth={() => {
                setMobileMenuOpen(false);
                setModalMode("auth");
              }}
              onLogout={() => {
                setMobileMenuOpen(false);
                handleLogout();
              }}
            />
          </div>
          <div className="flex-1 bg-slate-950/60" onClick={() => setMobileMenuOpen(false)}>
            <button
              onClick={() => setMobileMenuOpen(false)}
              className="m-4 p-2 rounded-lg bg-white text-slate-900"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>
      )}

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="bg-white/95 backdrop-blur-xs border-b border-slate-200/90 px-4 sm:px-8 py-3.5 flex items-center justify-between sticky top-0 z-20">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden p-2 rounded-lg border border-slate-200 text-slate-700"
            >
              <Menu className="h-4 w-4" />
            </button>
            <div className="font-display text-sm font-semibold text-slate-900">
              {activeTool === "overview" && "Dashboard Overview"}
              {activeTool === "pinterest-niche" && "Pinterest Niche & Seasonality Researcher"}
              {activeTool === "keywords" && "Pinterest & Google Keyword Explorer"}
              {activeTool === "onpage-audit" && "On-Page SEO & Rich-Pin Auditor"}
              {activeTool === "serp-gap" && "SERP & Competitor Gap Analyzer"}
              {activeTool === "site-crawler" && "Technical Site & Broken Link Crawler"}
              {activeTool === "muse-ai" && "Muse AI Growth Studio"}
              {activeTool === "saved" && "Saved Reports"}
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            {usage?.launchFreeMode && (
              <span className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs font-semibold">
                <Sparkles className="h-3.5 w-3.5" />
                Free Early Access (Pro Unlocked)
              </span>
            )}
            <button
              onClick={() => setModalMode("settings")}
              className="px-3 py-1.5 rounded-lg border border-slate-200 hover:bg-slate-50 text-xs font-medium text-slate-700"
            >
              API Keys
            </button>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-8 max-w-7xl w-full mx-auto">
          {activeTool === "overview" && (
            <DashboardOverview onSelectTool={selectTool} recentRuns={recentRuns} />
          )}
          {activeTool === "pinterest-niche" && (
            <PinterestNicheTool onSendToMuse={handleSendToMuse} onAfterRun={refreshWorkspace} />
          )}
          {activeTool === "keywords" && (
            <KeywordExplorerTool
              onSendToMuse={handleSendToMuse}
              onSendToSerp={handleSendToSerp}
              onAfterRun={refreshWorkspace}
            />
          )}
          {activeTool === "onpage-audit" && <OnPageAuditTool onAfterRun={refreshWorkspace} />}
          {activeTool === "serp-gap" && (
            <SerpGapTool initialQuery={serpQuery} onAfterRun={refreshWorkspace} />
          )}
          {activeTool === "site-crawler" && <SiteCrawlerTool onAfterRun={refreshWorkspace} />}
          {activeTool === "muse-ai" && (
            <MuseAiStudioTool
              initialTopic={museTopic}
              initialKeywords={museKeywords}
              onAfterRun={refreshWorkspace}
            />
          )}
          {activeTool === "saved" && (
            <SavedWorkspaceView items={savedItems} onDelete={handleDeleteSaved} />
          )}
        </main>
      </div>

      {/* Save Login Confirmation Popup */}
      {showSaveLoginPrompt && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 w-full max-w-md shadow-2xl p-6 space-y-4">
            <div className="flex items-start gap-3">
              <div className="h-10 w-10 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center shrink-0">
                <ShieldCheck className="h-5 w-5" />
              </div>
              <div>
                <h2 className="font-display font-bold text-slate-900 text-base">
                  Save login for future visits?
                </h2>
                <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                  Signed in as <strong className="text-slate-900">@{session.username}</strong>. Would
                  you like the server to save your session so you are logged in automatically whenever
                  you open PinPulse SEO?
                </p>
              </div>
            </div>

            <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/80 text-[11px] text-slate-600 space-y-1">
              <div>
                <strong className="text-slate-800">Save Login:</strong> Stay logged in by default every
                time you reopen the app.
              </div>
              <div>
                <strong className="text-slate-800">Cancel:</strong> Session-only access — next time you
                open the app, you will sign in or sign up again.
              </div>
            </div>

            <div className="flex items-center justify-end gap-2.5 pt-1">
              <button
                type="button"
                onClick={() => handleSaveLoginDecision(false)}
                className="px-4 py-2 rounded-xl border border-slate-300 hover:bg-slate-50 text-xs font-semibold text-slate-700"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => handleSaveLoginDecision(true)}
                className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-xs font-semibold text-white shadow-xs"
              >
                Save Login
              </button>
            </div>
          </div>
        </div>
      )}

      <PricingAndSettingsModal
        mode={modalMode}
        onClose={() => setModalMode(null)}
        session={session}
        usage={usage}
        onRefresh={refreshWorkspace}
        onLogout={handleLogout}
      />
    </div>
  );
}
