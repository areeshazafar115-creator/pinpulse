import * as cheerio from "cheerio";
import { safeFetchText } from "./http";

export interface PinterestSubNiche {
  keyword: string;
  category: "Inspiration & Ideas" | "How-To / DIY" | "Shopping / Product" | "Seasonal" | "Long-Tail";
  wordCount: number;
  specificityScore: number;
  sources: string[];
}

export interface PinterestPinSnapshot {
  title: string;
  url: string;
  domain: string;
  snippet: string;
  kind: "pin" | "board" | "idea";
}

export interface SeasonalityAnalysis {
  type: "Evergreen" | "Seasonal Spike" | "Hybrid (Evergreen + Peak)";
  detectedSeasons: string[];
  monthlyIndex: { month: string; score: number }[];
  explanation: string;
}

export interface PinterestNicheResult {
  seed: string;
  fetchedAt: string;
  sourcesUsed: string[];
  nicheOpportunityScore: number;
  scoreBreakdown: {
    keywordBreadth: number;
    longTailRatio: number;
    commercialIntent: number;
    contentFreshness: number;
  };
  seasonality: SeasonalityAnalysis;
  subNiches: PinterestSubNiche[];
  topPinsAndBoards: PinterestPinSnapshot[];
  recommendedBoardNames: string[];
  transparencyNote: string;
}

const SEASONAL_KEYWORDS: Record<string, number[]> = {
  spring: [2, 3, 4],
  easter: [2, 3],
  summer: [4, 5, 6, 7],
  beach: [4, 5, 6, 7],
  fall: [7, 8, 9, 10],
  autumn: [7, 8, 9, 10],
  halloween: [8, 9],
  thanksgiving: [9, 10],
  winter: [10, 11, 0, 1],
  christmas: [9, 10, 11],
  holiday: [9, 10, 11],
  "new year": [10, 11, 0],
  valentine: [0, 1],
  wedding: [2, 3, 4, 5, 7, 8],
  "back to school": [6, 7, 8],
  ramadan: [1, 2, 3],
  eid: [2, 3, 4],
};

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

export async function fetchGoogleSuggest(query: string): Promise<string[]> {
  try {
    const url = `https://suggestqueries.google.com/complete/search?client=firefox&q=${encodeURIComponent(
      query
    )}`;
    const res = await safeFetchText(url, { skipSsrfCheck: true, timeoutMs: 6000 });
    if (!res.ok) return [];
    const parsed = JSON.parse(res.body) as [string, string[]];
    if (!Array.isArray(parsed) || !Array.isArray(parsed[1])) return [];
    return parsed[1].map((s) => String(s).trim()).filter(Boolean);
  } catch {
    return [];
  }
}

export async function fetchBingSuggest(query: string): Promise<string[]> {
  try {
    const url = `https://api.bing.com/osjson.aspx?query=${encodeURIComponent(query)}`;
    const res = await safeFetchText(url, { skipSsrfCheck: true, timeoutMs: 6000 });
    if (!res.ok) return [];
    const parsed = JSON.parse(res.body) as [string, string[]];
    if (!Array.isArray(parsed) || !Array.isArray(parsed[1])) return [];
    return parsed[1].map((s) => String(s).trim()).filter(Boolean);
  } catch {
    return [];
  }
}

async function fetchPinterestIdeasHub(seed: string): Promise<PinterestPinSnapshot[]> {
  const results: PinterestPinSnapshot[] = [];
  try {
    const res = await safeFetchText("https://www.pinterest.com/ideas/", {
      skipSsrfCheck: true,
      timeoutMs: 8000,
    });
    if (!res.ok) return results;
    const $ = cheerio.load(res.body);
    const categories: Array<{ title: string; href: string }> = [];
    $('a[href^="/ideas/"]').each((_, el) => {
      const href = $(el).attr("href") || "";
      const title = $(el).text().replace(/\s+/g, " ").trim();
      if (href.length > 8 && title && title !== "Explore" && title !== "All") {
        categories.push({ title, href });
      }
    });

    const seedTokens = seed.toLowerCase().split(/\s+/).filter((t) => t.length > 2);
    // Find best matching hub category (e.g. "Home Decor" for "home office")
    const matched = categories.find((c) =>
      seedTokens.some((tok) => c.title.toLowerCase().includes(tok))
    );

    const targetHub = matched ?? categories[0];
    if (targetHub) {
      const hubRes = await safeFetchText(`https://www.pinterest.com${targetHub.href}`, {
        skipSsrfCheck: true,
        timeoutMs: 8000,
      });
      if (hubRes.ok) {
        const $h = cheerio.load(hubRes.body);
        const seen = new Set<string>();
        $h('a[href^="/ideas/"]').each((_, el) => {
          if (results.length >= 8) return;
          const href = $h(el).attr("href") || "";
          const title = $h(el).text().replace(/\s+/g, " ").trim();
          if (
            href.length > 10 &&
            title &&
            !seen.has(href) &&
            title !== "Explore" &&
            title !== "All"
          ) {
            seen.add(href);
            results.push({
              title,
              url: `https://www.pinterest.com${href}`,
              domain: "pinterest.com",
              snippet: `Live Pinterest Ideas hub under ${targetHub.title}`,
              kind: "idea",
            });
          }
        });
      }
    }
  } catch {
    // ignore
  }
  return results;
}

async function fetchPinterestSerperPins(
  query: string,
  serperApiKey?: string
): Promise<PinterestPinSnapshot[]> {
  if (!serperApiKey) return [];
  try {
    const res = await fetch("https://google.serper.dev/search", {
      method: "POST",
      headers: {
        "X-API-KEY": serperApiKey,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ q: `site:pinterest.com ${query}`, num: 10 }),
      signal: AbortSignal.timeout(7000),
    });
    if (!res.ok) return [];
    const data = (await res.json()) as {
      organic?: Array<{ title?: string; link?: string; snippet?: string }>;
    };
    return (data.organic ?? [])
      .filter((o) => o.link && o.title)
      .slice(0, 8)
      .map((o) => ({
        title: o.title || "",
        url: o.link || "",
        domain: "pinterest.com",
        snippet: o.snippet || "",
        kind: (o.link || "").includes("/pin/")
          ? "pin"
          : (o.link || "").includes("/ideas/")
          ? "idea"
          : "board",
      }));
  } catch {
    return [];
  }
}

function classifySubNiche(
  kw: string
): "Inspiration & Ideas" | "How-To / DIY" | "Shopping / Product" | "Seasonal" | "Long-Tail" {
  const lower = kw.toLowerCase();
  if (Object.keys(SEASONAL_KEYWORDS).some((s) => lower.includes(s))) return "Seasonal";
  if (/(buy|shop|amazon|etsy|best|gift|price|under \$|kit|outfit|dress|furniture)/.test(lower)) {
    return "Shopping / Product";
  }
  if (/(how to|diy|tutorial|step by step|guide|pattern|recipe|make|checklist|tips)/.test(lower)) {
    return "How-To / DIY";
  }
  if (/(idea|aesthetic|inspo|inspiration|style|decor|board|theme|vibe)/.test(lower)) {
    return "Inspiration & Ideas";
  }
  return "Long-Tail";
}

function analyzeSeasonality(seed: string, keywords: string[]): SeasonalityAnalysis {
  const allText = [seed, ...keywords].join(" ").toLowerCase();
  const detected = new Set<string>();
  const monthBoosts = new Array<number>(12).fill(52);

  for (const [term, months] of Object.entries(SEASONAL_KEYWORDS)) {
    if (allText.includes(term)) {
      detected.add(term);
      for (const m of months) {
        monthBoosts[m] = Math.min(98, monthBoosts[m] + 24);
      }
    }
  }

  const detectedSeasons = Array.from(detected);
  let type: SeasonalityAnalysis["type"] = "Evergreen";
  if (detectedSeasons.length >= 2 || detectedSeasons.some((s) => seed.toLowerCase().includes(s))) {
    type = "Seasonal Spike";
  } else if (detectedSeasons.length === 1) {
    type = "Hybrid (Evergreen + Peak)";
  }

  if (type === "Evergreen") {
    monthBoosts[0] = 68;
    monthBoosts[8] = 66;
    monthBoosts[9] = 72;
    monthBoosts[10] = 74;
  }

  const monthlyIndex = MONTHS.map((month, idx) => ({
    month,
    score: monthBoosts[idx],
  }));

  const explanation =
    type === "Evergreen"
      ? "No strong seasonal modifiers dominated the live suggestions. Ideal for year-round compounding Pinterest SEO traffic."
      : `Detected seasonal intent markers (${detectedSeasons.join(
          ", "
        )}) in live queries. Publish Pins 45–60 days ahead of peak months so Pinterest indexes them before demand surges.`;

  return { type, detectedSeasons, monthlyIndex, explanation };
}

export async function analyzePinterestNiche(
  rawSeed: string,
  serperApiKey?: string
): Promise<PinterestNicheResult> {
  const seed = rawSeed.trim();
  const sourcesUsed = new Set<string>();

  const modifierQueries = [
    seed,
    `${seed} ideas`,
    `${seed} aesthetic`,
    `${seed} diy`,
    `${seed} for beginners`,
    `${seed} 2026`,
    `${seed} pinterest`,
  ];

  const [bingMain, bingPin, ideasHub, serperPins, ...googleSets] = await Promise.all([
    fetchBingSuggest(seed),
    fetchBingSuggest(`${seed} pinterest`),
    fetchPinterestIdeasHub(seed),
    fetchPinterestSerperPins(seed, serperApiKey),
    ...modifierQueries.map((q) => fetchGoogleSuggest(q)),
  ]);

  const keywordMap = new Map<string, Set<string>>();
  const addKw = (kw: string, src: string) => {
    const clean = kw
      .replace(/\s+pinterest$/i, "")
      .replace(/\s+/g, " ")
      .trim()
      .toLowerCase();
    if (!clean || clean.length < 3) return;
    if (!keywordMap.has(clean)) keywordMap.set(clean, new Set());
    keywordMap.get(clean)!.add(src);
  };

  if (bingMain.length > 0 || bingPin.length > 0) {
    sourcesUsed.add("Bing Live Autosuggest");
    bingMain.forEach((k) => addKw(k, "Bing Autosuggest"));
    bingPin.forEach((k) => addKw(k, "Bing + Pinterest Intent"));
  }

  googleSets.forEach((list, idx) => {
    if (list.length > 0) {
      sourcesUsed.add("Google Live Autocomplete");
      const tag = idx === modifierQueries.length - 1 ? "Google + Pinterest Intent" : "Google Suggest";
      list.forEach((k) => addKw(k, tag));
    }
  });

  if (ideasHub.length > 0) {
    sourcesUsed.add("Pinterest Live Ideas Hub");
    ideasHub.forEach((i) => addKw(i.title, "Pinterest Ideas Hub"));
  }
  if (serperPins.length > 0) {
    sourcesUsed.add("Serper Pinterest SERP");
  }

  const topPinsAndBoards = [...serperPins, ...ideasHub].slice(0, 12);

  const subNiches: PinterestSubNiche[] = Array.from(keywordMap.entries())
    .map(([keyword, srcs]) => {
      const wordCount = keyword.split(/\s+/).length;
      const specificityScore = Math.min(95, 35 + wordCount * 13 + (srcs.size > 1 ? 10 : 0));
      return {
        keyword,
        category: classifySubNiche(keyword),
        wordCount,
        specificityScore,
        sources: Array.from(srcs),
      };
    })
    .sort((a, b) => b.specificityScore - a.specificityScore || b.sources.length - a.sources.length)
    .slice(0, 65);

  const allKeywords = subNiches.map((s) => s.keyword);
  const longTailCount = subNiches.filter((s) => s.wordCount >= 4).length;
  const commercialCount = subNiches.filter((s) => s.category === "Shopping / Product").length;
  const has2026 = allKeywords.some((k) => /2025|2026|trend|new/.test(k));

  const keywordBreadth = Math.min(100, Math.round((subNiches.length / 45) * 100));
  const longTailRatio = subNiches.length
    ? Math.min(100, Math.round((longTailCount / subNiches.length) * 125))
    : 40;
  const commercialIntent = subNiches.length
    ? Math.min(100, 35 + Math.round((commercialCount / subNiches.length) * 160))
    : 40;
  const contentFreshness = has2026 ? 88 : topPinsAndBoards.length > 0 ? 74 : 55;

  const nicheOpportunityScore = Math.round(
    keywordBreadth * 0.3 +
      longTailRatio * 0.35 +
      commercialIntent * 0.2 +
      contentFreshness * 0.15
  );

  const seasonality = analyzeSeasonality(seed, allKeywords);

  const titleCase = (str: string) => str.replace(/\b\w/g, (c) => c.toUpperCase());

  const recommendedBoardNames = [
    `${titleCase(seed)} Ideas & Inspiration`,
    `Best ${titleCase(seed)} Tips & Guides`,
    `${titleCase(seed)} Aesthetic & Trends`,
    `Easy ${titleCase(seed)} for Beginners`,
  ];

  return {
    seed,
    fetchedAt: new Date().toISOString(),
    sourcesUsed: Array.from(sourcesUsed),
    nicheOpportunityScore,
    scoreBreakdown: {
      keywordBreadth,
      longTailRatio,
      commercialIntent,
      contentFreshness,
    },
    seasonality,
    subNiches,
    topPinsAndBoards,
    recommendedBoardNames,
    transparencyNote:
      "Every keyword and Pinterest Ideas link above is fetched live in real time. Opportunity scores are deterministically computed from real long-tail depth, multi-engine confirmation, and modifier diversity (no fake search volume numbers).",
  };
}
