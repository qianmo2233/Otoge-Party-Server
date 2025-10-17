CREATE TABLE IF NOT EXISTS user_sessions (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  openid TEXT NOT NULL UNIQUE,
  session_key TEXT NOT NULL,
  refresh_token TEXT NOT NULL UNIQUE,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE IF NOT EXISTS "users" (
    user_id TEXT NOT NULL PRIMARY KEY, -- UUID
    username TEXT NOT NULL UNIQUE,
    birthday DATE,
    billing_preference TEXT NOT NULL DEFAULT 'pass',
    openid TEXT UNIQUE, -- 与 user_sessions.openid 对应
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP, admin BOOLEAN NOT NULL DEFAULT 0,
    FOREIGN KEY (openid) REFERENCES user_sessions(openid)
);
CREATE TABLE IF NOT EXISTS passes (
    id TEXT PRIMARY KEY NOT NULL, -- UUID
    name TEXT NOT NULL,
    price NUMERIC NOT NULL,
    hours_included NUMERIC NOT NULL,
    valid_days INTEGER NOT NULL,
    daily_bonus_drink BOOLEAN DEFAULT 0,
    extend_on_remaining BOOLEAN DEFAULT 0,
    overuse_discount NUMERIC,
    support_discount BOOLEAN DEFAULT 1,
    level INTEGER
);
CREATE TABLE IF NOT EXISTS user_topups (
    id TEXT PRIMARY KEY NOT NULL, -- UUID
    user_id TEXT,               -- 引用 users.user_id
    hours_remaining NUMERIC NOT NULL,
    source TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(user_id) ON DELETE CASCADE
);
CREATE TABLE IF NOT EXISTS drink_tickets (
    id TEXT PRIMARY KEY NOT NULL, -- UUID
    user_id TEXT NOT NULL,       -- 引用 users.user_id
    source TEXT NOT NULL,
    redeemed BOOLEAN NOT NULL DEFAULT 0,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    unlimited BOOLEAN NOT NULL DEFAULT 0,
    FOREIGN KEY (user_id) REFERENCES users(user_id) ON DELETE CASCADE
);
CREATE TABLE IF NOT EXISTS services (
    id TEXT PRIMARY KEY NOT NULL, -- UUID
    name TEXT NOT NULL,
    price_per_hour NUMERIC NOT NULL,
    multiplier NUMERIC,
    allow_topup BOOLEAN DEFAULT 1,
    allow_pass BOOLEAN DEFAULT 1,
    allow_discount BOOLEAN DEFAULT 1,
    allow_individual BOOLEAN DEFAULT 1,
    notes TEXT,
    alias TEXT
);
CREATE TABLE IF NOT EXISTS user_passes (
    id TEXT PRIMARY KEY NOT NULL, -- UUID
    user_id TEXT,  -- 引用 users.id
    pass_id TEXT,  -- 引用 passes.id
    hours_remaining NUMERIC NOT NULL,
    activated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    valid_until TIMESTAMP,
    FOREIGN KEY (pass_id) REFERENCES passes(id) ON DELETE CASCADE,
    FOREIGN KEY (user_id) REFERENCES users(user_id) ON DELETE CASCADE
);