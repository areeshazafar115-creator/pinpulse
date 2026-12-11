import { decryptSecret } from "./auth";
import { getDb } from "./db";
import type { AiKeysConfig } from "./engines/muse-ai";

export interface ResolvedWorkspaceKeys extends AiKeysConfig {
  serperApiKey?: string;
}

export function getWorkspaceKeys(userId: string): ResolvedWorkspaceKeys {
  const db = getDb();
  const row = db
    .prepare(
      `SELECT gemini_api_key_enc, openai_api_key_enc, anthropic_api_key_enc,
              serper_api_key_enc, custom_ai_base_url, custom_ai_api_key_enc, custom_ai_model
       FROM workspace_config WHERE user_id = ?`
    )
    .get(userId) as
    | {
        gemini_api_key_enc?: string;
        openai_api_key_enc?: string;
        anthropic_api_key_enc?: string;
        serper_api_key_enc?: string;
        custom_ai_base_url?: string;
        custom_ai_api_key_enc?: string;
        custom_ai_model?: string;
      }
    | undefined;

  return {
    geminiApiKey:
      (row?.gemini_api_key_enc ? decryptSecret(row.gemini_api_key_enc) : "") ||
      process.env.GEMINI_API_KEY ||
      "",
    openaiApiKey:
      (row?.openai_api_key_enc ? decryptSecret(row.openai_api_key_enc) : "") ||
      process.env.OPENAI_API_KEY ||
      "",
    anthropicApiKey:
      (row?.anthropic_api_key_enc ? decryptSecret(row.anthropic_api_key_enc) : "") ||
      process.env.ANTHROPIC_API_KEY ||
      "",
    serperApiKey:
      (row?.serper_api_key_enc ? decryptSecret(row.serper_api_key_enc) : "") ||
      process.env.SERPER_API_KEY ||
      "",
    customAiBaseUrl: row?.custom_ai_base_url || process.env.CUSTOM_AI_BASE_URL || "",
    customAiApiKey:
      (row?.custom_ai_api_key_enc ? decryptSecret(row.custom_ai_api_key_enc) : "") ||
      process.env.CUSTOM_AI_API_KEY ||
      "",
    customAiModel: row?.custom_ai_model || process.env.CUSTOM_AI_MODEL || "",
  };
}

export function maskSecret(val: string | undefined): { configured: boolean; hint: string } {
  if (!val) return { configured: false, hint: "" };
  if (val.length <= 8) return { configured: true, hint: "••••" };
  return { configured: true, hint: `${val.slice(0, 4)}••••${val.slice(-3)}` };
}
