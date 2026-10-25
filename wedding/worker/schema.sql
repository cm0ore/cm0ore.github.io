-- One row per character. A party (guest + plus-one) shares an email hash and uses slots 0 and 1.
CREATE TABLE IF NOT EXISTS characters (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  email_hash  TEXT    NOT NULL,
  slot        INTEGER NOT NULL,
  name        TEXT    NOT NULL,
  look        TEXT    NOT NULL,           -- JSON array of small integers: [version, ...values]
  lines       TEXT    NOT NULL,           -- JSON array of strings
  hidden      INTEGER NOT NULL DEFAULT 0, -- set by the admin endpoint to hide a character
  created_at  TEXT    NOT NULL DEFAULT (datetime('now')),
  updated_at  TEXT    NOT NULL DEFAULT (datetime('now')),
  UNIQUE (email_hash, slot)
);
CREATE INDEX IF NOT EXISTS characters_visible ON characters (hidden, id);
