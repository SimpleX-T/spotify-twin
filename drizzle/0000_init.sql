CREATE TABLE IF NOT EXISTS profiles (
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
);

CREATE INDEX IF NOT EXISTS idx_profiles_handshake ON profiles(handshake_key);
CREATE INDEX IF NOT EXISTS idx_profiles_twin_sign_age ON profiles(twin_sign, twin_age);
CREATE INDEX IF NOT EXISTS idx_profiles_self_sign_age ON profiles(self_sign, self_age);
CREATE INDEX IF NOT EXISTS idx_profiles_country ON profiles(self_country_code);
CREATE INDEX IF NOT EXISTS idx_profiles_public ON profiles(public_poster, created_at);

CREATE TABLE IF NOT EXISTS confirmations (
  id TEXT PRIMARY KEY NOT NULL,
  profile_id TEXT NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  candidate_id TEXT NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  confirmed_at INTEGER NOT NULL
);

CREATE UNIQUE INDEX IF NOT EXISTS uq_confirmations_pair ON confirmations(profile_id, candidate_id);
CREATE INDEX IF NOT EXISTS idx_confirmations_candidate ON confirmations(candidate_id);

CREATE TABLE IF NOT EXISTS geocache (
  query TEXT PRIMARY KEY NOT NULL,
  results_json TEXT NOT NULL,
  created_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS reports (
  id TEXT PRIMARY KEY NOT NULL,
  target_profile_id TEXT NOT NULL,
  reason TEXT NOT NULL,
  created_at INTEGER NOT NULL
);
