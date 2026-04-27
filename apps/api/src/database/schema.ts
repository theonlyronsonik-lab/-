// ============================================================
// Zoe Database Schema — PostgreSQL DDL
// ============================================================

export const schema = `
-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ── Users ────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS users (
  id            UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  code_name     VARCHAR(50)  UNIQUE NOT NULL,
  email         VARCHAR(255) UNIQUE NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  bio           TEXT,
  avatar_url    VARCHAR(500),
  vibrancy      INTEGER      DEFAULT 0,
  joy_score     NUMERIC(5,2) DEFAULT 0.00,
  is_admin      BOOLEAN      DEFAULT FALSE,
  is_online     BOOLEAN      DEFAULT FALSE,
  last_seen     TIMESTAMPTZ  DEFAULT NOW(),
  created_at    TIMESTAMPTZ  DEFAULT NOW()
);

-- ── Communities ──────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS communities (
  id               UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name             VARCHAR(100) UNIQUE NOT NULL,
  description      TEXT,
  header_image     VARCHAR(500),
  admin_id         UUID REFERENCES users(id) ON DELETE SET NULL,
  entry_questions  JSONB        DEFAULT '[]',
  is_approved      BOOLEAN      DEFAULT FALSE,
  member_count     INTEGER      DEFAULT 0,
  created_at       TIMESTAMPTZ  DEFAULT NOW()
);

-- ── Community Members ────────────────────────────────────────
CREATE TABLE IF NOT EXISTS community_members (
  user_id      UUID REFERENCES users(id)        ON DELETE CASCADE,
  community_id UUID REFERENCES communities(id)  ON DELETE CASCADE,
  role         VARCHAR(20)  DEFAULT 'member',
  joined_at    TIMESTAMPTZ  DEFAULT NOW(),
  PRIMARY KEY (user_id, community_id)
);

-- ── Messages ─────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS messages (
  id           UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  sender_id    UUID REFERENCES users(id) ON DELETE CASCADE,
  recipient_id UUID REFERENCES users(id) ON DELETE CASCADE,
  community_id UUID REFERENCES communities(id) ON DELETE CASCADE,
  content      TEXT,
  media_url    VARCHAR(500),
  media_type   VARCHAR(50),
  is_read      BOOLEAN     DEFAULT FALSE,
  timestamp    TIMESTAMPTZ DEFAULT NOW(),
  CONSTRAINT chk_message_target CHECK (
    (recipient_id IS NOT NULL AND community_id IS NULL) OR
    (recipient_id IS NULL AND community_id IS NOT NULL)
  )
);

-- ── Notes (ephemeral) ────────────────────────────────────────
CREATE TABLE IF NOT EXISTS notes (
  id         UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id    UUID REFERENCES users(id) ON DELETE CASCADE,
  content    TEXT NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  expires_at TIMESTAMPTZ DEFAULT (NOW() + INTERVAL '24 hours')
);

-- ── Flares (location-based timed invites) ────────────────────
CREATE TABLE IF NOT EXISTS flares (
  id          UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id     UUID REFERENCES users(id) ON DELETE CASCADE,
  location    VARCHAR(255),
  latitude    NUMERIC(10,7),
  longitude   NUMERIC(10,7),
  description TEXT NOT NULL,
  max_guests  INTEGER     DEFAULT 10,
  expires_at  TIMESTAMPTZ DEFAULT (NOW() + INTERVAL '2 hours'),
  created_at  TIMESTAMPTZ DEFAULT NOW()
);

-- ── Quests ───────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS quests (
  id           UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id      UUID REFERENCES users(id) ON DELETE CASCADE,
  type         VARCHAR(50)  NOT NULL,
  title        VARCHAR(255) NOT NULL,
  description  TEXT,
  xp_reward    INTEGER      DEFAULT 10,
  completed    BOOLEAN      DEFAULT FALSE,
  completed_at TIMESTAMPTZ,
  expires_at   TIMESTAMPTZ  DEFAULT (NOW() + INTERVAL '24 hours'),
  created_at   TIMESTAMPTZ  DEFAULT NOW()
);

-- ── Notifications ────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS notifications (
  id         UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id    UUID REFERENCES users(id) ON DELETE CASCADE,
  type       VARCHAR(50)  NOT NULL,
  title      VARCHAR(255),
  content    TEXT,
  data       JSONB        DEFAULT '{}',
  is_read    BOOLEAN      DEFAULT FALSE,
  created_at TIMESTAMPTZ  DEFAULT NOW()
);

-- ── Push Subscriptions ───────────────────────────────────────
CREATE TABLE IF NOT EXISTS push_subscriptions (
  id         UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id    UUID REFERENCES users(id) ON DELETE CASCADE,
  endpoint   TEXT UNIQUE NOT NULL,
  p256dh     TEXT NOT NULL,
  auth       TEXT NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- ── Indexes ──────────────────────────────────────────────────
CREATE INDEX IF NOT EXISTS idx_messages_sender     ON messages(sender_id);
CREATE INDEX IF NOT EXISTS idx_messages_recipient  ON messages(recipient_id);
CREATE INDEX IF NOT EXISTS idx_messages_community  ON messages(community_id);
CREATE INDEX IF NOT EXISTS idx_messages_timestamp  ON messages(timestamp DESC);
CREATE INDEX IF NOT EXISTS idx_notes_user          ON notes(user_id);
CREATE INDEX IF NOT EXISTS idx_notes_expires       ON notes(expires_at);
CREATE INDEX IF NOT EXISTS idx_flares_user         ON flares(user_id);
CREATE INDEX IF NOT EXISTS idx_flares_expires      ON flares(expires_at);
CREATE INDEX IF NOT EXISTS idx_quests_user         ON quests(user_id);
CREATE INDEX IF NOT EXISTS idx_notifications_user  ON notifications(user_id);
CREATE INDEX IF NOT EXISTS idx_notifications_read  ON notifications(user_id, is_read);
`;

export const tableNames = [
  'users',
  'communities',
  'community_members',
  'messages',
  'notes',
  'flares',
  'quests',
  'notifications',
  'push_subscriptions',
] as const;

export type TableName = (typeof tableNames)[number];
