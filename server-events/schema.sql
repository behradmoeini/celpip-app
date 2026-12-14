-- CELPIP Coach server, step 1: devices and the event log. See docs/SERVER-SYNC.md.

-- One row per browser or app install. id is a random value the app makes once.
CREATE TABLE IF NOT EXISTS devices (
  id         TEXT PRIMARY KEY,
  first_day  TEXT NOT NULL,              -- YYYY-MM-DD (UTC) of the first event
  last_day   TEXT NOT NULL,              -- YYYY-MM-DD (UTC) of the latest event
  platform   TEXT NOT NULL,              -- web | android
  version    TEXT NOT NULL,              -- build id of the app
  user_id    TEXT,                       -- filled in when sign-in exists (step 2)
  day_events INTEGER NOT NULL DEFAULT 0  -- events accepted on last_day; the daily cap is checked against this
) WITHOUT ROWID;

-- Append-only: rows are never changed. id is made on the device, so a retry cannot store an event twice.
CREATE TABLE IF NOT EXISTS events (
  id        TEXT PRIMARY KEY,
  device_id TEXT NOT NULL,
  user_id   TEXT,
  ts        INTEGER NOT NULL,            -- device time, ms
  received  INTEGER NOT NULL,            -- server time, ms
  day       TEXT NOT NULL,               -- YYYY-MM-DD (UTC) the server received it
  type      TEXT NOT NULL,
  ref       TEXT NOT NULL DEFAULT '',    -- content id or screen
  version   TEXT NOT NULL DEFAULT '',
  data      TEXT NOT NULL DEFAULT '{}'   -- small JSON
) WITHOUT ROWID;
CREATE INDEX IF NOT EXISTS events_day_type ON events (day, type);
