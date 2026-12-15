-- WasteWise database schema (SQLite), version 3
-- Version 3 added: users.role, support ticket status/owner, ticket_replies. Older databases are upgraded in place
-- by backend/src/config/database.js, so existing accounts are kept.
-- The backend runs this automatically on start (see backend/src/config/database.js).
-- The database file itself is created at database/wastewise.db.

PRAGMA foreign_keys = ON;

-- Accounts. email and password_hash are NULL for the sample leaderboard players, who can't sign in.
-- role: 'user' (everyone) or 'staff' (answers support tickets; not shown on the leaderboard).
-- password_hash format: scrypt$<salt base64>$<hash base64>
CREATE TABLE IF NOT EXISTS users (
  id             INTEGER PRIMARY KEY AUTOINCREMENT,
  name           TEXT    NOT NULL,
  email          TEXT    UNIQUE COLLATE NOCASE,
  password_hash  TEXT,
  city           TEXT    NOT NULL DEFAULT 'Cairo, Egypt',
  points         INTEGER NOT NULL DEFAULT 0 CHECK (points >= 0),
  role           TEXT    NOT NULL DEFAULT 'user' CHECK (role IN ('user','staff')),
  created_at     INTEGER NOT NULL DEFAULT (unixepoch() * 1000)
);

-- Signed-in browsers. Only a SHA-256 hash of the session token is stored.
CREATE TABLE IF NOT EXISTS sessions (
  token_hash  TEXT    PRIMARY KEY,
  user_id     INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  created_at  INTEGER NOT NULL,
  expires_at  INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_sessions_user ON sessions(user_id);

-- Recyclable items the AI can detect, and how many points each is worth.
CREATE TABLE IF NOT EXISTS catalog (
  item_key   TEXT    PRIMARY KEY,
  label      TEXT    NOT NULL,
  material   TEXT    NOT NULL CHECK (material IN ('plastic','metal','paper','glass')),
  size       TEXT    NOT NULL CHECK (size IN ('small','medium','large')),
  length_cm  REAL    NOT NULL,
  volume_ml  REAL    NOT NULL,
  points     INTEGER NOT NULL CHECK (points > 0)
);

-- Every successful scan. image_hash stops the same photo earning points twice.
-- method: 'ai' (the AI was sure), 'confirmed' (user picked from the AI's guesses), 'manual' (user picked from the full list)
CREATE TABLE IF NOT EXISTS scans (
  id          TEXT    PRIMARY KEY,
  user_id     INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  item_key    TEXT    NOT NULL REFERENCES catalog(item_key),
  item_name   TEXT    NOT NULL,
  material    TEXT    NOT NULL,
  size        TEXT    NOT NULL,
  points      INTEGER NOT NULL,
  confidence  REAL    NOT NULL,
  method      TEXT    NOT NULL DEFAULT 'ai' CHECK (method IN ('ai','confirmed','manual')),
  length_cm   REAL,
  volume_ml   REAL,
  image_hash  TEXT,
  created_at  INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_scans_user ON scans(user_id, created_at DESC);
CREATE UNIQUE INDEX IF NOT EXISTS idx_scans_user_image ON scans(user_id, image_hash) WHERE image_hash IS NOT NULL;

-- Rewards that can be bought with points.
CREATE TABLE IF NOT EXISTS rewards (
  id       TEXT    PRIMARY KEY,
  name     TEXT    NOT NULL,
  partner  TEXT    NOT NULL,
  cost     INTEGER NOT NULL CHECK (cost > 0),
  icon     TEXT    NOT NULL
);

-- Rewards a user has redeemed. A reward can be redeemed again whenever the user has enough points.
CREATE TABLE IF NOT EXISTS redemptions (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id     INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  reward_id   TEXT    NOT NULL REFERENCES rewards(id),
  code        TEXT    NOT NULL,
  ticket_id   TEXT    NOT NULL,
  cost        INTEGER NOT NULL,
  created_at  INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_redemptions_user ON redemptions(user_id, created_at DESC);

-- Support tickets: messages sent from the Contact page. user_id is set when the sender was signed in; guests' tickets
-- are matched to an account by email, so signing up later with the same email shows them.
CREATE TABLE IF NOT EXISTS contact_messages (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  ticket_id   TEXT    NOT NULL,
  user_id     INTEGER REFERENCES users(id) ON DELETE SET NULL,
  name        TEXT    NOT NULL,
  email       TEXT    NOT NULL,
  subject     TEXT,
  message     TEXT    NOT NULL,
  status      TEXT    NOT NULL DEFAULT 'open' CHECK (status IN ('open','answered','closed')),
  created_at  INTEGER NOT NULL,
  updated_at  INTEGER
);
CREATE INDEX IF NOT EXISTS idx_tickets_user ON contact_messages(user_id);
CREATE INDEX IF NOT EXISTS idx_tickets_email ON contact_messages(email COLLATE NOCASE);

-- Replies in a ticket's conversation. author_type: 'staff' (support team), 'user' (the sender), 'bot' (instant
-- automatic answer from the WasteWise Helper). seen_by_user = 0 means the sender hasn't read it yet.
CREATE TABLE IF NOT EXISTS ticket_replies (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  ticket_ref    INTEGER NOT NULL REFERENCES contact_messages(id) ON DELETE CASCADE,
  author_type   TEXT    NOT NULL CHECK (author_type IN ('staff','user','bot')),
  author_name   TEXT    NOT NULL,
  body          TEXT    NOT NULL,
  seen_by_user  INTEGER NOT NULL DEFAULT 0,
  created_at    INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_replies_ticket ON ticket_replies(ticket_ref, created_at);

-- Short help answers the AI helper can search and quote.
CREATE TABLE IF NOT EXISTS help_articles (
  id        INTEGER PRIMARY KEY AUTOINCREMENT,
  slug      TEXT,                          -- address of the article page: /help/<slug>
  category  TEXT NOT NULL DEFAULT 'getting-started',
  position  INTEGER NOT NULL DEFAULT 0,    -- order within its category
  question  TEXT NOT NULL,                 -- the article's title
  answer    TEXT NOT NULL,                 -- one-line summary (also the instant answer for tickets)
  body      TEXT NOT NULL DEFAULT ''       -- the full article
);
CREATE UNIQUE INDEX IF NOT EXISTS idx_help_slug ON help_articles(slug);
CREATE INDEX IF NOT EXISTS idx_help_category ON help_articles(category, position);
