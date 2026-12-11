import { fetchBingSuggest, fetchGoogleSuggest } from "./pinterest";

export interface MuseAiInput {
  topic: string;
  goal: "pinterest_pack" | "blog_outline" | "pin_rewrite" | "traffic_roadmap";
  audience?: string;
  targetUrl?: string;
  seedKeywords?: string[];
}

export interface MuseAiOutput {
  provider: string;
  groundedKeywords: string[];
  pinTitles: string[];
  pinDescriptions: string[];
  boardNames: string[];
  hashtags: string[];
  articleOutline: { heading: string; notes: string }[];
  actionPlan: string[];
}

export interface AiKeysConfig {
  geminiApiKey?: string;
  openaiApiKey?: string;
  anthropicApiKey?: string;
  customAiBaseUrl?: string;
  customAiApiKey?: string;
  customAiModel?: string;
}

function buildPrompt(input: MuseAiInput, liveKeywords: string[]): string {
  return `You are Muse AI, an elite Pinterest SEO & Organic Search Growth strategist.
Topic: "${input.topic}"
Goal: ${input.goal}
Audience: ${input.audience || "General Pinterest & Google searchers"}
${input.targetUrl ? `Target URL: ${input.targetUrl}` : ""}
Live verified Pinterest & Google keywords for grounding: ${liveKeywords.slice(0, 20).join(", ")}

Return ONLY valid JSON matching this exact schema (no markdown fences):
{
  "pinTitles": ["5 high-CTR Pinterest pin titles using natural keywords"],
  "pinDescriptions": ["3 keyword-rich 200-350 char Pinterest pin descriptions with clear CTAs"],
  "boardNames": ["4 SEO-friendly Pinterest board names"],
  "hashtags": ["8 relevant Pinterest/social tags without #"],
  "articleOutline": [{"heading": "H2 heading", "notes": "1-sentence angle"}],
  "actionPlan": ["4 concrete steps to rank on Pinterest & Google"]
}`;
}

function safeParseAiJson(raw: string): Omit<MuseAiOutput, "provider" | "groundedKeywords"> | null {
  try {
    const cleaned = raw
      .replace(/^```json\s*/i, "")
      .replace(/^```\s*/i, "")
      .replace(/\s*```$/i, "")
      .trim();
    const firstBrace = cleaned.indexOf("{");
    const lastBrace = cleaned.lastIndexOf("}");
    if (firstBrace === -1 || lastBrace === -1) return null;
    const obj = JSON.parse(cleaned.slice(firstBrace, lastBrace + 1)) as Partial<MuseAiOutput>;
    if (!Array.isArray(obj.pinTitles) || !Array.isArray(obj.pinDescriptions)) return null;
    return {
      pinTitles: obj.pinTitles.map(String).slice(0, 6),
      pinDescriptions: obj.pinDescriptions.map(String).slice(0, 4),
      boardNames: Array.isArray(obj.boardNames) ? obj.boardNames.map(String).slice(0, 5) : [],
      hashtags: Array.isArray(obj.hashtags) ? obj.hashtags.map(String).slice(0, 10) : [],
      articleOutline: Array.isArray(obj.articleOutline)
        ? obj.articleOutline.slice(0, 8).map((x) => ({
            heading: String((x as { heading?: string }).heading || ""),
            notes: String((x as { notes?: string }).notes || ""),
          }))
        : [],
      actionPlan: Array.isArray(obj.actionPlan) ? obj.actionPlan.map(String).slice(0, 6) : [],
    };
  } catch {
    return null;
  }
}

function titleCase(s: string): string {
  return s.replace(/\b\w/g, (c) => c.toUpperCase());
}

function buildDeterministicMuseOutput(
  input: MuseAiInput,
  liveKeywords: string[]
): Omit<MuseAiOutput, "provider" | "groundedKeywords"> {
  const topic = titleCase(input.topic.trim());
  const kw1 = liveKeywords[0] || input.topic.toLowerCase();
  const kw2 = liveKeywords[1] || `${input.topic.toLowerCase()} ideas`;
  const kw3 = liveKeywords[2] || `${input.topic.toLowerCase()} for beginners`;
  const kw4 = liveKeywords[3] || `best ${input.topic.toLowerCase()}`;
  const audience = input.audience?.trim() || "creators & shoppers";

  const pinTitles = [
    `${topic}: 15+ Fresh Ideas That Actually Work in 2026`,
    `The Complete ${topic} Guide for ${titleCase(audience)}`,
    `Stop Guessing: Smart ${titleCase(kw2)} You Can Save Today`,
    `${titleCase(kw3)} — Step-by-Step Checklist & Examples`,
    `Trending Now: ${titleCase(kw4)} Worth Bookmarking`,
  ];

  const pinDescriptions = [
    `Looking for practical ${kw1}? Save this pin for proven ${kw2} and step-by-step ${kw3} tailored for ${audience}. Click through for the full breakdown and free checklist.`,
    `Discover the smartest ${kw4} without wasting hours searching. Includes curated examples, common mistakes to avoid, and actionable ${kw1} tips you can apply right away.`,
    `Upgrade your workflow with these tested ${kw2}. Bookmark this board-worthy guide so you always have fresh ${kw1} inspiration ready whenever you need it.`,
  ];

  const boardNames = [
    `${topic} Ideas & Inspiration`,
    `Best ${topic} Guides & Checklists`,
    `${topic} Trends 2026`,
    `Easy ${titleCase(kw3)}`,
  ];

  const tokens = Array.from(
    new Set(
      [input.topic, ...liveKeywords.slice(0, 6)]
        .join(" ")
        .toLowerCase()
        .split(/[^a-z0-9]+/)
        .filter((w) => w.length > 3)
    )
  ).slice(0, 8);

  const articleOutline = [
    {
      heading: `What Makes Great ${topic} Stand Out Right Now`,
      notes: `Open with a quick-win visual summary targeting "${kw1}" so Pinterest & Google visitors immediately see value.`,
    },
    {
      heading: `Top ${titleCase(kw2)} Backed by Real Search Demand`,
      notes: `Group your recommendations around live sub-queries (${liveKeywords.slice(0, 3).join(", ") || kw2}).`,
    },
    {
      heading: `Step-by-Step Guide: ${titleCase(kw3)}`,
      notes: `Break the process into 4–5 scannable steps with a vertical 2:3 summary graphic inside the post.`,
    },
    {
      heading: `Common ${topic} Mistakes & How to Fix Them`,
      notes: `Captures problem-aware searchers and boosts dwell time with before/after comparisons.`,
    },
    {
      heading: `Quick FAQ & Tools Checklist`,
      notes: `Add concise answers for rich snippets and link to your most relevant Pinterest board.`,
    },
  ];

  const actionPlan = [
    `Design 3 distinct vertical Pins (1000×1500 px, 2:3 ratio) targeting "${kw1}" and "${kw2}".`,
    `Pin the primary graphic first to your most relevant niche board ("${boardNames[0]}"), then space fresh Pin variants 5–7 days apart.`,
    `Verify your page has og:title, og:description, and a crisp hero og:image so Rich Pins sync automatically.`,
    `Include "${kw3}" and "${kw4}" naturally in your H2 headings and image alt attributes.`,
  ];

  return {
    pinTitles,
    pinDescriptions,
    boardNames,
    hashtags: tokens,
    articleOutline,
    actionPlan,
  };
}

export async function runMuseAiStudio(
  input: MuseAiInput,
  keys: AiKeysConfig
): Promise<MuseAiOutput> {
  // Always ground Muse AI in real live Bing + Google suggestions first
  const [pinSug, googleSug] = await Promise.all([
    fetchBingSuggest(`${input.topic} pinterest`),
    fetchGoogleSuggest(input.topic),
  ]);

  const groundedKeywords = Array.from(
    new Set([...(input.seedKeywords ?? []), ...pinSug, ...googleSug])
  ).slice(0, 20);

  const prompt = buildPrompt(input, groundedKeywords);

  // 1. Gemini
  if (keys.geminiApiKey) {
    try {
      const res = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(
          keys.geminiApiKey
        )}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            contents: [{ parts: [{ text: prompt }] }],
            generationConfig: { temperature: 0.7 },
          }),
          signal: AbortSignal.timeout(18000),
        }
      );
      if (res.ok) {
        const data = (await res.json()) as {
          candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
        };
        const text = data.candidates?.[0]?.content?.parts?.[0]?.text || "";
        const parsed = safeParseAiJson(text);
        if (parsed) {
          return { provider: "Muse AI (Gemini 2.5 Flash)", groundedKeywords, ...parsed };
        }
      }
    } catch {
      // fall through
    }
  }

  // 2. OpenAI or Custom OpenAI-Compatible (Groq / OpenRouter / Ollama)
  const openaiUrl = keys.customAiBaseUrl
    ? `${keys.customAiBaseUrl.replace(/\/$/, "")}/chat/completions`
    : "https://api.openai.com/v1/chat/completions";
  const openaiKey = keys.customAiBaseUrl ? keys.customAiApiKey : keys.openaiApiKey;
  const openaiModel = keys.customAiBaseUrl
    ? keys.customAiModel || "llama-3.3-70b-versatile"
    : "gpt-4o-mini";

  if (openaiKey || keys.customAiBaseUrl) {
    try {
      const res = await fetch(openaiUrl, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(openaiKey ? { Authorization: `Bearer ${openaiKey}` } : {}),
        },
        body: JSON.stringify({
          model: openaiModel,
          messages: [{ role: "user", content: prompt }],
          temperature: 0.7,
        }),
        signal: AbortSignal.timeout(18000),
      });
      if (res.ok) {
        const data = (await res.json()) as {
          choices?: Array<{ message?: { content?: string } }>;
        };
        const text = data.choices?.[0]?.message?.content || "";
        const parsed = safeParseAiJson(text);
        if (parsed) {
          return {
            provider: keys.customAiBaseUrl
              ? `Muse AI (${openaiModel})`
              : "Muse AI (OpenAI GPT-4o-mini)",
            groundedKeywords,
            ...parsed,
          };
        }
      }
    } catch {
      // fall through
    }
  }

  // 3. Anthropic
  if (keys.anthropicApiKey) {
    try {
      const res = await fetch("https://api.anthropic.com/v1/messages", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-api-key": keys.anthropicApiKey,
          "anthropic-version": "2023-06-01",
        },
        body: JSON.stringify({
          model: "claude-3-5-haiku-latest",
          max_tokens: 1200,
          messages: [{ role: "user", content: prompt }],
        }),
        signal: AbortSignal.timeout(18000),
      });
      if (res.ok) {
        const data = (await res.json()) as { content?: Array<{ text?: string }> };
        const text = data.content?.[0]?.text || "";
        const parsed = safeParseAiJson(text);
        if (parsed) {
          return { provider: "Muse AI (Claude 3.5 Haiku)", groundedKeywords, ...parsed };
        }
      }
    } catch {
      // fall through
    }
  }

  // 4. Built-in Live-Keyword-Grounded Muse Synthesis Engine (zero-key fallback)
  const fallback = buildDeterministicMuseOutput(input, groundedKeywords);
  return {
    provider: "Muse Built-in Synthesis (Live Keyword-Grounded — add Gemini/OpenAI key in Settings for LLM mode)",
    groundedKeywords,
    ...fallback,
  };
}
