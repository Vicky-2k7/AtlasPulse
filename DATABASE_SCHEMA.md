# Database Schema

Target: Cloudflare D1 (SQLite 3). Portable SQL, no SQLite-only extension functions. One migration file per change, numbered: `migrations/0001_init.sql`. The initial migration file is present in `migrations/0001_init.sql` and matches this document. The current browser prototype still stores user places and preferences in localStorage; the schema is the target for server persistence.

Conventions:
- IDs are text UUIDv4 generated on the server (`crypto.randomUUID()`).
- Timestamps are integer Unix milliseconds (`INTEGER`). This avoids timezone bugs.
- Booleans are `INTEGER` 0/1.
- Every user-owned table has `user_id` and an index that leads with `user_id`.
- Foreign keys are enabled per connection (`PRAGMA foreign_keys = ON`).

## 1. Identity

```sql
CREATE TABLE users (
  id            TEXT PRIMARY KEY,          -- Freebuff user.sub
  email         TEXT UNIQUE,
  display_name  TEXT,
  avatar_url    TEXT,
  created_at    INTEGER NOT NULL,
  updated_at    INTEGER NOT NULL,
  last_seen_at  INTEGER
);

CREATE TABLE user_preferences (
  user_id        TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  theme          TEXT NOT NULL DEFAULT 'dark',      -- dark | light | system
  temperature_unit TEXT NOT NULL DEFAULT 'celsius', -- celsius | fahrenheit
  distance_unit  TEXT NOT NULL DEFAULT 'km',        -- km | mi
  home_lat       REAL,
  home_lon       REAL,
  home_label     TEXT,
  briefing_time  TEXT,                              -- 'HH:MM' local preference
  ai_provider    TEXT,                              -- null = server default
  updated_at     INTEGER NOT NULL
);
```

## 2. Saved content and history

```sql
CREATE TABLE saved_locations (
  id           TEXT PRIMARY KEY,
  user_id      TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  label        TEXT NOT NULL,
  place_name   TEXT,                -- resolved place name from geocoding
  latitude     REAL NOT NULL,
  longitude    REAL NOT NULL,
  country      TEXT,
  country_code TEXT,
  admin1       TEXT,
  timezone     TEXT,                -- IANA timezone from geocoding
  population   INTEGER,
  note         TEXT,
  sort_order   INTEGER NOT NULL DEFAULT 0,
  created_at   INTEGER NOT NULL,
  updated_at   INTEGER NOT NULL,
  UNIQUE (user_id, latitude, longitude)
);
CREATE INDEX idx_saved_locations_user ON saved_locations(user_id, sort_order);

CREATE TABLE saved_articles (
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
CREATE INDEX idx_saved_articles_user ON saved_articles(user_id, created_at DESC);

CREATE TABLE search_history (
  id         TEXT PRIMARY KEY,
  user_id    TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  query      TEXT NOT NULL,
  kind       TEXT NOT NULL,   -- country | city | news | all
  result_count INTEGER,
  created_at INTEGER NOT NULL
);
CREATE INDEX idx_search_history_user ON search_history(user_id, created_at DESC);
```

Retention: `search_history` keeps the newest 200 rows per user; a cleanup runs on write.

## 3. Dashboard layout

```sql
CREATE TABLE dashboard_widgets (
  user_id    TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  widget_id  TEXT NOT NULL,   -- weather | news | quakes | currency | air | space | map | briefing
  visible    INTEGER NOT NULL DEFAULT 1,
  position   INTEGER NOT NULL DEFAULT 0,
  size       TEXT NOT NULL DEFAULT 'md',  -- sm | md | lg
  settings_json TEXT,
  PRIMARY KEY (user_id, widget_id)
);
```

## 4. AI

```sql
CREATE TABLE ai_conversations (
  id         TEXT PRIMARY KEY,
  user_id    TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  title      TEXT NOT NULL,
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL
);
CREATE INDEX idx_ai_conversations_user ON ai_conversations(user_id, updated_at DESC);

CREATE TABLE ai_messages (
  id              TEXT PRIMARY KEY,
  conversation_id TEXT NOT NULL REFERENCES ai_conversations(id) ON DELETE CASCADE,
  user_id         TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  role            TEXT NOT NULL,        -- user | assistant | system
  content         TEXT NOT NULL,
  sources_json    TEXT,                 -- [{id, label, url, provider}]
  model           TEXT,
  tokens_in       INTEGER,
  tokens_out      INTEGER,
  created_at      INTEGER NOT NULL
);
CREATE INDEX idx_ai_messages_conversation ON ai_messages(conversation_id, created_at);
CREATE INDEX idx_ai_messages_user ON ai_messages(user_id, created_at DESC);
```

Retention: conversations older than 90 days are deleted with their messages unless the user keeps them.

## 5. Provider cache and status

```sql
CREATE TABLE cache_entries (
  key         TEXT PRIMARY KEY,     -- 'open-meteo:forecast:51.50:-0.12:hourly'
  provider    TEXT NOT NULL,
  payload     TEXT NOT NULL,        -- normalised JSON
  fetched_at  INTEGER NOT NULL,
  expires_at  INTEGER NOT NULL,
  stale_until INTEGER NOT NULL
);
CREATE INDEX idx_cache_expires ON cache_entries(expires_at);

CREATE TABLE provider_status (
  provider            TEXT PRIMARY KEY,
  last_success_at     INTEGER,
  last_failure_at     INTEGER,
  last_error_class    TEXT,
  consecutive_failures INTEGER NOT NULL DEFAULT 0,
  last_latency_ms     INTEGER
);

CREATE TABLE api_usage (
  id         TEXT PRIMARY KEY,
  user_id    TEXT,                  -- null for anonymous/background
  provider   TEXT NOT NULL,
  operation  TEXT NOT NULL,
  status     TEXT NOT NULL,         -- ok | error | rate_limited | timeout | cache_hit
  latency_ms INTEGER,
  created_at INTEGER NOT NULL
);
CREATE INDEX idx_api_usage_created ON api_usage(created_at DESC);
CREATE INDEX idx_api_usage_user_day ON api_usage(user_id, created_at DESC);
```

`api_usage` is append-only and pruned to 30 days.

## 6. Data snapshots

```sql
CREATE TABLE countries (
  code        TEXT PRIMARY KEY,     -- ISO alpha-2, upper case
  code3       TEXT,
  name        TEXT NOT NULL,
  official_name TEXT,
  region      TEXT,
  subregion   TEXT,
  capital     TEXT,
  population  INTEGER,
  area_km2    REAL,
  calling_codes TEXT,               -- JSON array, e.g. ["+91"]
  currency_codes TEXT,              -- JSON array
  languages   TEXT,                 -- JSON array
  borders     TEXT,                 -- JSON array of alpha-3
  timezones   TEXT,                 -- JSON array
  lat         REAL,
  lon         REAL,
  flag_emoji  TEXT,
  flag_png    TEXT,
  data_json   TEXT NOT NULL,        -- full normalised record
  updated_at  INTEGER NOT NULL
);
CREATE INDEX idx_countries_name ON countries(name);
CREATE INDEX idx_countries_region ON countries(region);

CREATE TABLE news_articles (
  id          TEXT PRIMARY KEY,     -- hash of url
  url         TEXT NOT NULL UNIQUE,
  title       TEXT NOT NULL,
  domain      TEXT,
  language    TEXT,
  source_country TEXT,
  image_url   TEXT,
  seen_at     INTEGER,
  context_text TEXT,                -- matching sentence from GDELT Context, when present
  topic       TEXT,                 -- query tag that found it
  fetched_at  INTEGER NOT NULL
);
CREATE INDEX idx_news_seen ON news_articles(seen_at DESC);
CREATE INDEX idx_news_topic ON news_articles(topic, seen_at DESC);

CREATE TABLE earthquakes (
  id          TEXT PRIMARY KEY,     -- USGS event id
  time_ms     INTEGER NOT NULL,
  magnitude   REAL,
  place       TEXT,
  depth_km    REAL,
  latitude    REAL,
  longitude   REAL,
  url         TEXT,
  tsunami     INTEGER DEFAULT 0,
  fetched_at  INTEGER NOT NULL
);
CREATE INDEX idx_quakes_time ON earthquakes(time_ms DESC);
CREATE INDEX idx_quakes_mag ON earthquakes(magnitude DESC, time_ms DESC);
```

`news_articles` and `earthquakes` act as a durable cache and a fallback when a provider is down. They are pruned: news after 30 days, quakes after 30 days.

## 6b. Air-quality history

```sql
CREATE TABLE air_quality_hourly (
  id          TEXT PRIMARY KEY,
  latitude    REAL NOT NULL,
  longitude   REAL NOT NULL,
  location_id TEXT,
  station_id  TEXT,
  kind        TEXT NOT NULL CHECK (kind IN ('modeled', 'station')), -- modeled CAMS vs OpenAQ station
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
CREATE INDEX idx_air_quality_place_time
  ON air_quality_hourly(latitude, longitude, kind, observed_at DESC);
```

The `kind` column keeps modeled Open-Meteo CAMS estimates separate from OpenAQ ground-station measurements so they are never mixed in the UI.

## 7. Rate limiting

```sql
CREATE TABLE rate_limits (
  bucket      TEXT NOT NULL,        -- 'user:<sub>:ai' or 'ip:<hash>:nominatim'
  window_start INTEGER NOT NULL,
  count       INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (bucket, window_start)
);
CREATE INDEX idx_rate_limits_window ON rate_limits(window_start);
```

## 8. Ownership and deletion

- Every read and write of a user table includes `user_id = ?` bound to the verified `user.sub`. A route that does not receive a user id from the session returns 401.
- `DELETE /api/me` deletes the user row; `ON DELETE CASCADE` removes preferences, locations, articles, history, widgets, conversations, messages. `api_usage` rows are anonymised (set `user_id = NULL`) rather than deleted, so provider accounting stays correct, and the UI says so.
- No table stores provider API keys. Keys live only in Worker secrets.

## 9. Size estimate

| Table | Rows (12 months) | Notes |
| --- | --- | --- |
| users | thousands | small |
| cache_entries | bounded by unique keys | prune on write |
| news_articles | ~100k | pruned at 30 days |
| earthquakes | ~5k/month | pruned at 30 days |
| api_usage | ~1M | pruned at 30 days |
| ai_messages | tens of thousands | 90-day retention |

Well inside the D1 free tier if pruning runs.
