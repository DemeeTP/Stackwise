CREATE TABLE IF NOT EXISTS users (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  username TEXT NOT NULL UNIQUE COLLATE NOCASE,
  name TEXT NOT NULL DEFAULT '',
  email TEXT,
  bio TEXT NOT NULL DEFAULT '',
  location TEXT NOT NULL DEFAULT '',
  website TEXT NOT NULL DEFAULT '',
  github TEXT NOT NULL DEFAULT '',
  linkedin TEXT NOT NULL DEFAULT '',
  avatar TEXT NOT NULL DEFAULT '',
  banner TEXT NOT NULL DEFAULT 'pipeline',
  is_public INTEGER NOT NULL DEFAULT 1,
  summary TEXT NOT NULL DEFAULT '{}',
  created_at INTEGER NOT NULL,
  last_active INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS identities (
  provider TEXT NOT NULL,
  provider_id TEXT NOT NULL,
  user_id INTEGER NOT NULL,
  email TEXT,
  PRIMARY KEY (provider, provider_id)
);
CREATE INDEX IF NOT EXISTS idx_identities_user ON identities(user_id);
CREATE TABLE IF NOT EXISTS sessions (
  token_hash TEXT PRIMARY KEY,
  user_id INTEGER NOT NULL,
  created_at INTEGER NOT NULL,
  expires_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_sessions_user ON sessions(user_id);
CREATE TABLE IF NOT EXISTS progress (
  user_id INTEGER NOT NULL,
  key TEXT NOT NULL,
  value TEXT NOT NULL,
  updated_at INTEGER NOT NULL,
  PRIMARY KEY (user_id, key)
);
CREATE TABLE IF NOT EXISTS reviews (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  item TEXT NOT NULL,
  user_id INTEGER NOT NULL,
  stars INTEGER NOT NULL,
  body TEXT NOT NULL DEFAULT '',
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL,
  UNIQUE (item, user_id)
);
CREATE INDEX IF NOT EXISTS idx_reviews_item ON reviews(item);
CREATE INDEX IF NOT EXISTS idx_reviews_user ON reviews(user_id);
CREATE TABLE IF NOT EXISTS review_votes (
  review_id INTEGER NOT NULL,
  user_id INTEGER NOT NULL,
  value INTEGER NOT NULL,
  PRIMARY KEY (review_id, user_id)
);
CREATE TABLE IF NOT EXISTS review_replies (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  review_id INTEGER NOT NULL,
  user_id INTEGER NOT NULL,
  body TEXT NOT NULL,
  created_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_replies_review ON review_replies(review_id);
CREATE TABLE IF NOT EXISTS friendships (
  user_low INTEGER NOT NULL,
  user_high INTEGER NOT NULL,
  requested_by INTEGER NOT NULL,
  status TEXT NOT NULL,
  created_at INTEGER NOT NULL,
  PRIMARY KEY (user_low, user_high)
);
CREATE INDEX IF NOT EXISTS idx_friendships_high ON friendships(user_high);
CREATE TABLE IF NOT EXISTS notifications (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL,
  kind TEXT NOT NULL,
  actor_id INTEGER,
  item TEXT,
  review_id INTEGER,
  body TEXT NOT NULL DEFAULT '',
  created_at INTEGER NOT NULL,
  read INTEGER NOT NULL DEFAULT 0
);
CREATE INDEX IF NOT EXISTS idx_notifications_user ON notifications(user_id, created_at);

CREATE TABLE IF NOT EXISTS feedback (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER,
  username TEXT,
  sender TEXT NOT NULL,
  email TEXT NOT NULL,
  topic TEXT NOT NULL,
  message TEXT NOT NULL,
  page TEXT NOT NULL DEFAULT '',
  user_agent TEXT NOT NULL DEFAULT '',
  created_at INTEGER NOT NULL,
  handled INTEGER NOT NULL DEFAULT 0
);
CREATE INDEX IF NOT EXISTS idx_feedback_sender ON feedback(sender, created_at);

CREATE TABLE IF NOT EXISTS news (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  title TEXT NOT NULL,
  body TEXT NOT NULL DEFAULT '',
  link TEXT NOT NULL DEFAULT '',
  created_at INTEGER NOT NULL,
  author_id INTEGER
);
CREATE INDEX IF NOT EXISTS idx_news_created ON news(created_at);
CREATE TABLE IF NOT EXISTS news_reads (
  user_id INTEGER NOT NULL,
  news_id INTEGER NOT NULL,
  PRIMARY KEY (user_id, news_id)
);

CREATE TABLE IF NOT EXISTS user_meta (
  user_id INTEGER PRIMARY KEY,
  signup_country TEXT, signup_region TEXT, signup_city TEXT, signup_tz TEXT,
  signup_device TEXT, signup_browser TEXT, signup_os TEXT, signup_ref TEXT, signup_landing TEXT, signup_provider TEXT,
  last_country TEXT, last_city TEXT, last_device TEXT, last_browser TEXT, last_os TEXT, last_seen INTEGER,
  visits INTEGER NOT NULL DEFAULT 0
);
CREATE TABLE IF NOT EXISTS page_hits (
  day TEXT NOT NULL, path TEXT NOT NULL, country TEXT NOT NULL, ref TEXT NOT NULL, device TEXT NOT NULL, signed INTEGER NOT NULL,
  n INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (day, path, country, ref, device, signed)
);
CREATE TABLE IF NOT EXISTS watch_progress (
  user_id INTEGER NOT NULL, video_id TEXT NOT NULL, duration INTEGER NOT NULL DEFAULT 0, buckets TEXT NOT NULL DEFAULT '',
  watched_secs INTEGER NOT NULL DEFAULT 0, last_pos INTEGER NOT NULL DEFAULT 0,
  started_at INTEGER NOT NULL, updated_at INTEGER NOT NULL, completed_at INTEGER,
  PRIMARY KEY (user_id, video_id)
);

-- v169: errors real users hit in the page, grouped (same message + same place = one row with a count)
CREATE TABLE IF NOT EXISTS client_errors (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  sig TEXT NOT NULL UNIQUE,
  message TEXT NOT NULL,
  source TEXT NOT NULL DEFAULT '',
  stack TEXT NOT NULL DEFAULT '',
  page TEXT NOT NULL DEFAULT '',
  browser TEXT NOT NULL DEFAULT '',
  os TEXT NOT NULL DEFAULT '',
  device TEXT NOT NULL DEFAULT '',
  signed INTEGER NOT NULL DEFAULT 0,
  count INTEGER NOT NULL DEFAULT 1,
  first_seen INTEGER NOT NULL,
  last_seen INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_client_errors_last ON client_errors(last_seen);

-- v183: certificate tests. One attempt per topic per day; a pass issues a certificate with a public page at /cert/<id>.
CREATE TABLE IF NOT EXISTS cert_attempts (
  id TEXT PRIMARY KEY,
  user_id INTEGER NOT NULL,
  topic TEXT NOT NULL,
  questions TEXT NOT NULL,
  started_at INTEGER NOT NULL,
  submitted_at INTEGER,
  score INTEGER
);
CREATE INDEX IF NOT EXISTS idx_cert_attempts_user ON cert_attempts(user_id, topic, started_at);
CREATE TABLE IF NOT EXISTS certificates (
  id TEXT PRIMARY KEY,
  user_id INTEGER NOT NULL,
  topic TEXT NOT NULL,
  score INTEGER NOT NULL,
  total INTEGER NOT NULL,
  issued_at INTEGER NOT NULL,
  UNIQUE (user_id, topic)
);
