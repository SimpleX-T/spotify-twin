import { createClient, type Client } from "@libsql/client";
import { drizzle, type LibSQLDatabase } from "drizzle-orm/libsql";
import { eq } from "drizzle-orm";
import { mkdirSync } from "node:fs";
import { dirname } from "node:path";
import * as schema from "./schema";
import type { GeoCacheAdapter } from "@/lib/geo";
import type { Place } from "@/lib/types";

let cachedClient: Client | null = null;
let cachedDb: LibSQLDatabase<typeof schema> | null = null;
let initPromise: Promise<void> | null = null;

function getDbUrl(): string {
  return process.env.TURSO_DATABASE_URL || "file:./data/doppel.db";
}

function ensureLocalDir(url: string) {
  if (url.startsWith("file:") && url !== "file::memory:") {
    const filePath = url.slice("file:".length);
    const dir = dirname(filePath);
    if (dir && dir !== ".") {
      mkdirSync(dir, { recursive: true });
    }
  }
}

export function getClient(): Client {
  if (!cachedClient) {
    const url = getDbUrl();
    ensureLocalDir(url);
    cachedClient = createClient({
      url,
      authToken: process.env.TURSO_AUTH_TOKEN,
    });
  }
  return cachedClient;
}

export function getDb(): LibSQLDatabase<typeof schema> {
  if (!cachedDb) {
    cachedDb = drizzle(getClient(), { schema });
  }
  return cachedDb;
}

const INIT_STATEMENTS = [
  `CREATE TABLE IF NOT EXISTS profiles (
    id TEXT PRIMARY KEY NOT NULL,
    slug TEXT NOT NULL UNIQUE,
    display_name TEXT,
    contacts_json TEXT NOT NULL,
    note TEXT,
    self_age INTEGER NOT NULL,
    self_bday_md TEXT NOT NULL,
    self_sign TEXT NOT NULL,
    self_city TEXT NOT NULL,
    self_country TEXT NOT NULL,
    self_country_code TEXT NOT NULL,
    self_lat REAL NOT NULL,
    self_lon REAL NOT NULL,
    self_joined_ym TEXT,
    self_listens TEXT,
    twin_age INTEGER NOT NULL,
    twin_sign TEXT NOT NULL,
    twin_city TEXT NOT NULL,
    twin_country TEXT NOT NULL,
    twin_country_code TEXT NOT NULL,
    twin_lat REAL NOT NULL,
    twin_lon REAL NOT NULL,
    twin_joined_ym TEXT,
    twin_listens TEXT,
    handshake_key TEXT,
    artists_json TEXT,
    source TEXT NOT NULL DEFAULT 'manual',
    edit_token_hash TEXT NOT NULL UNIQUE,
    notify_email TEXT,
    push_sub_json TEXT,
    public_poster INTEGER NOT NULL DEFAULT 1,
    created_at INTEGER NOT NULL
  )`,
  `CREATE INDEX IF NOT EXISTS idx_profiles_handshake ON profiles(handshake_key)`,
  `CREATE INDEX IF NOT EXISTS idx_profiles_twin_sign_age ON profiles(twin_sign, twin_age)`,
  `CREATE INDEX IF NOT EXISTS idx_profiles_self_sign_age ON profiles(self_sign, self_age)`,
  `CREATE INDEX IF NOT EXISTS idx_profiles_country ON profiles(self_country_code)`,
  `CREATE INDEX IF NOT EXISTS idx_profiles_public ON profiles(public_poster, created_at)`,
  `CREATE TABLE IF NOT EXISTS confirmations (
    id TEXT PRIMARY KEY NOT NULL,
    profile_id TEXT NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
    candidate_id TEXT NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
    confirmed_at INTEGER NOT NULL
  )`,
  `CREATE UNIQUE INDEX IF NOT EXISTS uq_confirmations_pair ON confirmations(profile_id, candidate_id)`,
  `CREATE INDEX IF NOT EXISTS idx_confirmations_candidate ON confirmations(candidate_id)`,
  `CREATE TABLE IF NOT EXISTS geocache (
    query TEXT PRIMARY KEY NOT NULL,
    results_json TEXT NOT NULL,
    created_at INTEGER NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS reports (
    id TEXT PRIMARY KEY NOT NULL,
    target_profile_id TEXT NOT NULL,
    reason TEXT NOT NULL,
    created_at INTEGER NOT NULL
  )`,
];

export async function ensureDbReady(): Promise<LibSQLDatabase<typeof schema>> {
  const db = getDb();
  if (!initPromise) {
    const client = getClient();
    initPromise = (async () => {
      await client.execute("PRAGMA foreign_keys = ON;");
      if (getDbUrl().startsWith("file:")) {
        await client.execute("PRAGMA journal_mode = WAL;");
        await client.execute("PRAGMA busy_timeout = 5000;");
      }
      for (const sql of INIT_STATEMENTS) {
        await client.execute(sql);
      }
    })();
  }
  await initPromise;
  return db;
}

export const dbGeoCache: GeoCacheAdapter = {
  async get(key: string): Promise<Place[] | null> {
    try {
      const db = await ensureDbReady();
      const rows = await db
        .select()
        .from(schema.geocache)
        .where(eq(schema.geocache.query, key))
        .limit(1);
      if (rows.length === 0) return null;
      return JSON.parse(rows[0].resultsJson) as Place[];
    } catch {
      return null;
    }
  },
  async set(key: string, places: Place[]): Promise<void> {
    try {
      const db = await ensureDbReady();
      await db
        .insert(schema.geocache)
        .values({
          query: key,
          resultsJson: JSON.stringify(places),
          createdAt: Date.now(),
        })
        .onConflictDoUpdate({
          target: schema.geocache.query,
          set: { resultsJson: JSON.stringify(places), createdAt: Date.now() },
        });
    } catch {
      // ignore cache write failure
    }
  },
};
