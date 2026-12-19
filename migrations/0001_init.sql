-- AtlasPulse schema migration 0001.
-- Target: Cloudflare D1 (SQLite 3). Portable SQL only.
-- IDs are text UUIDv4 generated on the server. Timestamps are Unix milliseconds.
-- Run with: wrangler d1 execute atlaspulse --file=migrations/0001_init.sql
-- This schema is the target for persistent storage; the current browser
-- prototype stores saved places and preferences in localStorage.

PRAGMA foreign_keys = ON;

-- 1. Identity -----------------------------------------------------------------
CREATE TABLE IF NOT EXISTS users (
  id              TEXT PRIMARY KEY,
  email           TEXT UNIQUE,
  display_name    TEXT,
  avatar_url      TEXT,
  created_at      INTEGER NOT NULL,
  updated_at      INTEGER NOT NULL,
  last_seen_at    INTEGER
);

CREATE TABLE IF NOT EXISTS user_preferences (
  user_id          TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  theme            TEXT NOT NULL DEFAULT 'dark',
  temperature_unit TEXT NOT NULL DEFAULT 'celsius',
  distance_unit    TEXT NOT NULL DEFAULT 'km',
  home_lat         REAL,
  home_lon         REAL,
  home_label       TEXT,
  briefing_time    TEXT,
  ai_provider      TEXT,
  updated_at       INTEGER NOT NULL
);

-- 2. Saved content and history ------------------------------------------------
CREATE TABLE IF NOT EXISTS saved_locations (
  id           TEXT PRIMARY KEY,
  user_id      TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  label        TEXT NOT NULL,
  place_name   TEXT,
  latitude     REAL NOT NULL,
  longitude    REAL NOT NULL,
  country      TEXT,
  country_code TEXT,
  admin1       TEXT,
  timezone     TEXT,
  population   INTEGER,
  note         TEXT,
  sort_order   INTEGER NOT NULL DEFAULT 0,
  created_at   INTEGER NOT NULL,
  updated_at   INTEGER NOT NULL,
  UNIQUE (user_id, latitude, longitude)
);
CREATE INDEX IF NOT EXISTS idx_saved_locations_user ON saved_locations(user_id, sort_order);

CREATE TABLE IF NOT EXISTS saved_articles (
  id         TEXT PRIMARY KEY,
  user_id    TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  url        TEXT NOT NULL,
  title      TEXT NOT NULL,
  domain     TEXT,
  seen_at    INTEGER,
  image_url  TEXT,
  note       TEXT,
  created_at INTEGER NOT NULL,
  UNIQUE (user_id, url)
);
CREATE INDEX IF NOT EXISTS idx_saved_articles_user ON saved_articles(user_id, created_at DESC);

CREATE TABLE IF NOT EXISTS search_history (
  id           TEXT PRIMARY KEY,
  user_id      TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  query        TEXT NOT NULL,
  kind         TEXT NOT NULL,
  result_count INTEGER,
  created_at   INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_search_history_user ON search_history(user_id, created_at DESC);

-- 3. Dashboard layout ----------------------------------------------------------
CREATE TABLE IF NOT EXISTS dashboard_widgets (
  user_id       TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  widget_id     TEXT NOT NULL,
  visible       INTEGER NOT NULL DEFAULT 1,
  position      INTEGER NOT NULL DEFAULT 0,
  size          TEXT NOT NULL DEFAULT 'md',
  settings_json TEXT,
  PRIMARY KEY (user_id, widget_id)
);

-- 4. AI ------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS ai_conversations (
  id         TEXT PRIMARY KEY,
  user_id    TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  title      TEXT NOT NULL,
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_ai_conversations_user ON ai_conversations(user_id, updated_at DESC);

CREATE TABLE IF NOT EXISTS ai_messages (
  id              TEXT PRIMARY KEY,
  conversation_id TEXT NOT NULL REFERENCES ai_conversations(id) ON DELETE CASCADE,
  user_id         TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  role            TEXT NOT NULL,
  content         TEXT NOT NULL,
  sources_json    TEXT,
  model           TEXT,
  tokens_in       INTEGER,
  tokens_out      INTEGER,
  created_at      INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_ai_messages_conversation ON ai_messages(conversation_id, created_at);
CREATE INDEX IF NOT EXISTS idx_ai_messages_user ON ai_messages(user_id, created_at DESC);

-- 5. Provider cache and status -------------------------------------------------
CREATE TABLE IF NOT EXISTS cache_entries (
  key         TEXT PRIMARY KEY,
  provider    TEXT NOT NULL,
  payload     TEXT NOT NULL,
  fetched_at  INTEGER NOT NULL,
  expires_at  INTEGER NOT NULL,
  stale_until INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_cache_expires ON cache_entries(expires_at);

CREATE TABLE IF NOT EXISTS provider_status (
  provider             TEXT PRIMARY KEY,
  last_success_at      INTEGER,
  last_failure_at      INTEGER,
  last_error_class     TEXT,
  consecutive_failures INTEGER NOT NULL DEFAULT 0,
  last_latency_ms      INTEGER
);

CREATE TABLE IF NOT EXISTS api_usage (
  id         TEXT PRIMARY KEY,
  user_id    TEXT,
  provider   TEXT NOT NULL,
  operation  TEXT NOT NULL,
  status     TEXT NOT NULL,
  latency_ms INTEGER,
  created_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_api_usage_created ON api_usage(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_api_usage_user_day ON api_usage(user_id, created_at DESC);

-- 6. Data snapshots ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS countries (
  code           TEXT PRIMARY KEY,
  code3          TEXT,
  name           TEXT NOT NULL,
  official_name  TEXT,
  region         TEXT,
  subregion      TEXT,
  capital        TEXT,
  population     INTEGER,
  area_km2       REAL,
  calling_codes  TEXT,
  currency_codes TEXT,
  languages      TEXT,
  borders        TEXT,
  timezones      TEXT,
  lat            REAL,
  lon            REAL,
  flag_emoji     TEXT,
  flag_png       TEXT,
  data_json      TEXT NOT NULL,
  updated_at     INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_countries_name ON countries(name);
CREATE INDEX IF NOT EXISTS idx_countries_region ON countries(region);

CREATE TABLE IF NOT EXISTS news_articles (
  id             TEXT PRIMARY KEY,
  url            TEXT NOT NULL UNIQUE,
  title          TEXT NOT NULL,
  domain         TEXT,
  language       TEXT,
  source_country TEXT,
  image_url      TEXT,
  seen_at        INTEGER,
  context_text   TEXT,
  topic          TEXT,
  fetched_at     INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_news_seen ON news_articles(seen_at DESC);
CREATE INDEX IF NOT EXISTS idx_news_topic ON news_articles(topic, seen_at DESC);

CREATE TABLE IF NOT EXISTS earthquakes (
  id         TEXT PRIMARY KEY,
  time_ms    INTEGER NOT NULL,
  magnitude  REAL,
  place      TEXT,
  depth_km   REAL,
  latitude   REAL,
  longitude  REAL,
  url        TEXT,
  tsunami    INTEGER DEFAULT 0,
  fetched_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_quakes_time ON earthquakes(time_ms DESC);
CREATE INDEX IF NOT EXISTS idx_quakes_mag ON earthquakes(magnitude DESC, time_ms DESC);

-- 7. Air-quality history -------------------------------------------------------
-- kind separates modeled CAMS estimates from OpenAQ ground-station measurements.
CREATE TABLE IF NOT EXISTS air_quality_hourly (
  id          TEXT PRIMARY KEY,
  latitude    REAL NOT NULL,
  longitude   REAL NOT NULL,
  location_id TEXT,
  station_id  TEXT,
  kind        TEXT NOT NULL CHECK (kind IN ('modeled', 'station')),
  provider    TEXT NOT NULL,
  observed_at INTEGER NOT NULL,
  pm25        REAL,
  pm10        REAL,
  us_aqi      INTEGER,
  ozone       REAL,
  no2         REAL,
  fetched_at  INTEGER NOT NULL,
  UNIQUE (provider, kind, station_id, latitude, longitude, observed_at)
);
CREATE INDEX IF NOT EXISTS idx_air_quality_place_time
  ON air_quality_hourly(latitude, longitude, kind, observed_at DESC);

-- 8. Rate limiting -------------------------------------------------------------
CREATE TABLE IF NOT EXISTS rate_limits (
  bucket       TEXT NOT NULL,
  window_start INTEGER NOT NULL,
  count        INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (bucket, window_start)
);
CREATE INDEX IF NOT EXISTS idx_rate_limits_window ON rate_limits(window_start);

-- 9. Retention notes -----------------------------------------------------------
-- search_history: keep newest 200 rows per user.
-- api_usage: append-only, prune after 30 days.
-- news_articles and earthquakes: prune after 30 days.
-- ai_messages / ai_conversations: prune after 90 days unless kept.
-- Provider API keys are never stored in the database.
