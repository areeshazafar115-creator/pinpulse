import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
import os from "node:os";
interface SqlStatement {
  run: (...params: unknown[]) => { changes: number; lastInsertRowid: number | bigint };
  get: (...params: unknown[]) => Record<string, unknown> | undefined;
  all: (...params: unknown[]) => Record<string, unknown>[];
}

interface SqlDatabase {
  exec: (sql: string) => void;
  prepare: (sql: string) => SqlStatement;
}

const require = createRequire(import.meta.url);
const { DatabaseSync } = require("node:sqlite") as {
  DatabaseSync: new (filename: string) => SqlDatabase;
};

let dbInstance: SqlDatabase | null = null;

function initSchema(db: SqlDatabase) {
  db.exec(`
    PRAGMA foreign_keys = ON;

    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      username TEXT UNIQUE,
      email TEXT UNIQUE NOT NULL,
      name TEXT NOT NULL,
      password_hash TEXT NOT NULL,
      plan TEXT NOT NULL DEFAULT 'free',
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS projects (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      name TEXT NOT NULL,
      domain TEXT DEFAULT '',
      niche TEXT DEFAULT '',
      created_at TEXT NOT NULL,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS saved_items (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      project_id TEXT,
      tool TEXT NOT NULL,
      query TEXT NOT NULL,
      summary TEXT DEFAULT '',
      payload_json TEXT NOT NULL,
      created_at TEXT NOT NULL,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS usage_logs (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      tool TEXT NOT NULL,
      query TEXT NOT NULL,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS workspace_config (
      user_id TEXT PRIMARY KEY,
      gemini_api_key_enc TEXT DEFAULT '',
      openai_api_key_enc TEXT DEFAULT '',
      anthropic_api_key_enc TEXT DEFAULT '',
      serper_api_key_enc TEXT DEFAULT '',
      custom_ai_base_url TEXT DEFAULT '',
      custom_ai_api_key_enc TEXT DEFAULT '',
      custom_ai_model TEXT DEFAULT '',
      updated_at TEXT NOT NULL,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE INDEX IF NOT EXISTS idx_usage_user_date ON usage_logs(user_id, created_at);
    CREATE INDEX IF NOT EXISTS idx_saved_user ON saved_items(user_id, created_at);
  `);

  // Safe migration for existing databases created before username column
  const cols = db.prepare("PRAGMA table_info(users)").all();
  const hasUsername = cols.some((c) => c.name === "username");
  if (!hasUsername) {
    db.exec("ALTER TABLE users ADD COLUMN username TEXT");
  }
  db.exec("CREATE UNIQUE INDEX IF NOT EXISTS idx_users_username ON users(username)");
}

export function getDb(): SqlDatabase {
  if (dbInstance) return dbInstance;

  const dataDir = process.env.VERCEL
    ? path.join(os.tmpdir(), "pinpulse-data")
    : path.join(process.cwd(), ".data");

  if (!fs.existsSync(dataDir)) {
    fs.mkdirSync(dataDir, { recursive: true });
  }

  const dbPath = path.join(dataDir, "pinpulse.sqlite");
  dbInstance = new DatabaseSync(dbPath);
  initSchema(dbInstance);
  return dbInstance;
}
