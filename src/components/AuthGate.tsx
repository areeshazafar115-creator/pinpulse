"use client";

import { useState } from "react";
import { ArrowRight, CheckCircle2, Lock, ShieldCheck, User, Zap } from "lucide-react";
import type { SessionInfo } from "@/lib/types";

interface AuthGateProps {
  launchFreeMode: boolean;
  onAuthenticated: (user: SessionInfo) => void;
}

export default function AuthGate({ launchFreeMode, onAuthenticated }: AuthGateProps) {
  const [tab, setTab] = useState<"login" | "register">("register");
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const endpoint = tab === "login" ? "/api/auth/login" : "/api/auth/register";
      const body =
        tab === "login"
          ? { identifier: username.trim(), password }
          : {
              username: username.trim(),
              email: email.trim() || undefined,
              password,
            };

      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error || "Authentication failed.");
        return;
      }
      onAuthenticated(json.user);
    } catch {
      setError("Network error while signing in.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-[#0B1120] flex flex-col lg:flex-row">
      {/* Left Executive Brand Panel */}
      <div className="lg:w-1/2 p-8 lg:p-14 flex flex-col justify-between relative overflow-hidden border-b lg:border-b-0 lg:border-r border-slate-800/80">
        <div className="absolute -left-24 -top-24 h-96 w-96 rounded-full bg-indigo-600/20 blur-3xl pointer-events-none" />
        <div className="absolute right-0 bottom-0 h-80 w-80 rounded-full bg-emerald-500/10 blur-3xl pointer-events-none" />

        <div className="relative flex items-center gap-3">
          <div className="h-10 w-10 rounded-xl bg-gradient-to-br from-indigo-500 to-indigo-700 flex items-center justify-center ring-1 ring-white/15 shadow-lg">
            <Zap className="h-5 w-5 text-white" />
          </div>
          <div>
            <div className="font-display font-bold text-white text-lg tracking-tight">
              PinPulse <span className="text-indigo-400">SEO</span>
            </div>
            <div className="text-xs text-slate-400">Search &amp; Pinterest Growth Intelligence</div>
          </div>
        </div>

        <div className="relative my-10 lg:my-0 max-w-lg">
          {launchFreeMode && (
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/15 border border-emerald-400/30 text-emerald-300 text-xs font-semibold mb-4">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-pulse" />
              Early Access Launch — 100% Free Pro Access
            </div>
          )}
          <h1 className="font-display text-3xl lg:text-4xl font-extrabold text-white leading-tight tracking-tight">
            Six Authentic SEO &amp; Pinterest Tools in One Workspace.
          </h1>
          <p className="text-slate-300 text-sm lg:text-base mt-3 leading-relaxed">
            Discover untapped Pinterest niches, mine dual-platform keywords, audit Rich Pins,
            benchmark SERP gaps, crawl sites, and craft high-CTR campaigns with Muse AI.
          </p>

          <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs text-slate-300">
            {[
              "Pinterest Niche & Seasonality",
              "Google + Bing Keyword Explorer",
              "On-Page & Rich-Pin Auditor",
              "SERP & Competitor Gap",
              "Technical Site & Link Crawler",
              "Muse AI Growth Studio",
            ].map((feat) => (
              <div key={feat} className="flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0" />
                <span>{feat}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="relative text-xs text-slate-500 flex items-center gap-2">
          <ShieldCheck className="h-4 w-4 text-indigo-400" />
          Passwords hashed with scrypt • Encrypted workspace API keys
        </div>
      </div>

      {/* Right Auth Card */}
      <div className="lg:w-1/2 bg-[#F3F5F9] flex items-center justify-center p-6 sm:p-12">
        <div className="w-full max-w-md bg-white rounded-2xl border border-slate-200/90 shadow-xl shadow-slate-900/5 p-7 sm:p-8">
          <div className="flex gap-1 p-1 rounded-xl bg-slate-100 mb-6">
            <button
              type="button"
              onClick={() => {
                setTab("register");
                setError("");
              }}
              className={`flex-1 py-2 rounded-lg text-xs font-semibold transition-all ${
                tab === "register"
                  ? "bg-white text-slate-900 shadow-xs"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              Sign Up (Free Pro)
            </button>
            <button
              type="button"
              onClick={() => {
                setTab("login");
                setError("");
              }}
              className={`flex-1 py-2 rounded-lg text-xs font-semibold transition-all ${
                tab === "login"
                  ? "bg-white text-slate-900 shadow-xs"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              Sign In
            </button>
          </div>

          <h2 className="font-display text-xl font-bold text-slate-900">
            {tab === "register" ? "Create your workspace account" : "Welcome back"}
          </h2>
          <p className="text-xs text-slate-500 mt-1 mb-5">
            {tab === "register"
              ? "Choose a username and password. After submitting, you can choose whether to save your login on this device."
              : "Enter your username and password to access your saved SEO & Pinterest workspace."}
          </p>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                {tab === "login" ? "Username or Email" : "Username"}
              </label>
              <div className="relative">
                <User className="h-4 w-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  required
                  autoComplete="username"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder={tab === "login" ? "e.g. your_username" : "Pick a username (3+ chars)"}
                  className="w-full pl-10 pr-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>
            </div>

            {tab === "register" && (
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Email <span className="text-slate-400 font-normal">(optional)</span>
                </label>
                <input
                  type="email"
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>
            )}

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">Password</label>
              <div className="relative">
                <Lock className="h-4 w-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="password"
                  required
                  autoComplete={tab === "login" ? "current-password" : "new-password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Minimum 6 characters"
                  className="w-full pl-10 pr-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>
            </div>

            {error && (
              <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-700 font-medium">
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 disabled:opacity-60 text-white text-sm font-semibold flex items-center justify-center gap-2 transition-colors shadow-sm"
            >
              {loading
                ? "Authenticating..."
                : tab === "register"
                ? "Create Account & Continue"
                : "Sign In"}
              <ArrowRight className="h-4 w-4" />
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
