import { fetchBingSuggest, fetchGoogleSuggest } from "./pinterest";

export type SearchIntent =
  | "Visual / Pin"
  | "Informational"
  | "Commercial"
  | "Transactional"
  | "Comparison";

export interface KeywordRow {
  keyword: string;
  sources: string[];
  wordCount: number;
  intent: SearchIntent;
  platformFit: "Pinterest-First" | "Google-First" | "Dual Traffic";
  difficultyEstimate: number;
  opportunityScore: number;
  cluster: string;
}

export interface KeywordCluster {
  name: string;
  count: number;
  avgDifficulty: number;
  keywords: string[];
}

export interface KeywordExplorerResult {
  seed: string;
  mode: "quick" | "deep";
  fetchedAt: string;
  sourcesUsed: string[];
  totalKeywords: number;
  keywords: KeywordRow[];
  clusters: KeywordCluster[];
  hasPaidEnrichment: boolean;
}

function detectIntent(kw: string): SearchIntent {
  const l = kw.toLowerCase();
  if (/(vs|versus|compare|comparison|alternative)/.test(l)) return "Comparison";
  if (/(buy|price|discount|coupon|for sale|shop|order|cheap|deal)/.test(l)) return "Transactional";
  if (/(best|top|review|tool|software|kit|product|app|brand)/.test(l)) return "Commercial";
  if (/(aesthetic|ideas|inspo|board|outfit|decor|wallpaper|pin|design|style)/.test(l))
    return "Visual / Pin";
  return "Informational";
}

function detectPlatformFit(
  kw: string,
  sources: Set<string>
): "Pinterest-First" | "Google-First" | "Dual Traffic" {
  const hasPin = sources.has("Pinterest Intent");
  const hasSearch = sources.has("Google") || sources.has("Bing");
  if (hasPin && hasSearch) return "Dual Traffic";
  if (hasPin) return "Pinterest-First";
  if (/(ideas|aesthetic|decor|outfit|diy|recipe|craft|hairstyle|nails|wedding|design)/.test(kw.toLowerCase())) {
    return "Dual Traffic";
  }
  return "Google-First";
}

function assignCluster(seed: string, kw: string): string {
  const seedWords = new Set(seed.toLowerCase().split(/\s+/));
  const tokens = kw
    .toLowerCase()
    .split(/\s+/)
    .filter((w) => w.length > 2 && !seedWords.has(w) && !["the", "and", "for", "with"].includes(w));
  if (tokens.length === 0) return "Core Seed";
  const top = tokens[0];
  return top.charAt(0).toUpperCase() + top.slice(1);
}

function computeDifficulty(kw: string, intent: SearchIntent): number {
  const words = kw.trim().split(/\s+/).length;
  let base = 68 - Math.min(40, (words - 1) * 9);
  if (intent === "Transactional") base += 14;
  if (intent === "Commercial") base += 10;
  if (intent === "Visual / Pin") base -= 6;
  if (/\b(2025|2026|beginner|small|budget|easy|template)\b/i.test(kw)) base -= 8;
  return Math.max(8, Math.min(92, base));
}

export async function runKeywordExplorer(
  rawSeed: string,
  mode: "quick" | "deep" = "quick",
  serperApiKey?: string
): Promise<KeywordExplorerResult> {
  const seed = rawSeed.trim();
  const sourcesUsed = new Set<string>();

  const modifiers =
    mode === "deep"
      ? [
          seed,
          `${seed} ideas`,
          `best ${seed}`,
          `how to ${seed}`,
          `${seed} for beginners`,
          `${seed} tips`,
          `${seed} a`,
          `${seed} b`,
          `${seed} c`,
          `${seed} d`,
          `${seed} m`,
          `${seed} p`,
          `${seed} s`,
          `${seed} t`,
        ]
      : [seed, `${seed} ideas`, `best ${seed}`, `how to ${seed}`, `${seed} for beginners`];

  const [bingBase, bingPin, ...googleLists] = await Promise.all([
    fetchBingSuggest(seed),
    fetchBingSuggest(`${seed} pinterest`),
    ...modifiers.map((q) => fetchGoogleSuggest(q)),
  ]);

  const kwSources = new Map<string, Set<string>>();
  const add = (kw: string, source: string) => {
    const clean = kw.replace(/\s+pinterest$/i, "").replace(/\s+/g, " ").trim().toLowerCase();
    if (!clean || clean.length < 2) return;
    if (!kwSources.has(clean)) kwSources.set(clean, new Set());
    kwSources.get(clean)!.add(source);
  };

  if (bingBase.length || bingPin.length) {
    sourcesUsed.add("Bing Live Autosuggest");
    bingBase.forEach((k) => add(k, "Bing"));
    bingPin.forEach((k) => add(k, "Pinterest Intent"));
  }

  googleLists.forEach((list) => {
    if (list.length) {
      sourcesUsed.add("Google Live Suggest");
      list.forEach((k) => add(k, "Google"));
    }
  });

  let hasPaidEnrichment = false;
  if (serperApiKey) {
    try {
      const serperRes = await fetch("https://google.serper.dev/search", {
        method: "POST",
        headers: {
          "X-API-KEY": serperApiKey,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ q: seed, num: 10 }),
        signal: AbortSignal.timeout(7000),
      });
      if (serperRes.ok) {
        hasPaidEnrichment = true;
        sourcesUsed.add("Serper.dev Live SERP");
        const data = (await serperRes.json()) as {
          relatedSearches?: Array<{ query?: string }>;
          peopleAlsoAsk?: Array<{ question?: string }>;
        };
        data.relatedSearches?.forEach((r) => r.query && add(r.query, "Serper Related"));
        data.peopleAlsoAsk?.forEach((p) => p.question && add(p.question, "People Also Ask"));
      }
    } catch {
      // ignore
    }
  }

  const rows: KeywordRow[] = Array.from(kwSources.entries())
    .map(([keyword, srcs]) => {
      const wordCount = keyword.split(/\s+/).length;
      const intent = detectIntent(keyword);
      const platformFit = detectPlatformFit(keyword, srcs);
      const difficultyEstimate = computeDifficulty(keyword, intent);
      const multiSourceBonus = srcs.size > 1 ? 14 : 0;
      const opportunityScore = Math.max(
        10,
        Math.min(99, 100 - difficultyEstimate + multiSourceBonus)
      );
      return {
        keyword,
        sources: Array.from(srcs),
        wordCount,
        intent,
        platformFit,
        difficultyEstimate,
        opportunityScore,
        cluster: assignCluster(seed, keyword),
      };
    })
    .sort((a, b) => b.opportunityScore - a.opportunityScore || b.sources.length - a.sources.length)
    .slice(0, mode === "deep" ? 120 : 60);

  const clusterMap = new Map<string, KeywordRow[]>();
  for (const row of rows) {
    if (!clusterMap.has(row.cluster)) clusterMap.set(row.cluster, []);
    clusterMap.get(row.cluster)!.push(row);
  }

  const clusters: KeywordCluster[] = Array.from(clusterMap.entries())
    .map(([name, items]) => ({
      name,
      count: items.length,
      avgDifficulty: Math.round(
        items.reduce((acc, item) => acc + item.difficultyEstimate, 0) / items.length
      ),
      keywords: items.map((i) => i.keyword),
    }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 12);

  return {
    seed,
    mode,
    fetchedAt: new Date().toISOString(),
    sourcesUsed: Array.from(sourcesUsed),
    totalKeywords: rows.length,
    keywords: rows,
    clusters,
    hasPaidEnrichment,
  };
}
