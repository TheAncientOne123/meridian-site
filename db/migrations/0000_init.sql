-- Meridyan DM OS - Initial Schema
-- Run with: psql $DATABASE_URL -f db/migrations/0000_init.sql

CREATE TABLE IF NOT EXISTS "users" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  "email" text NOT NULL UNIQUE,
  "password_hash" text NOT NULL,
  "role" text NOT NULL,
  "name" text,
  "created_at" timestamp DEFAULT now() NOT NULL,
  "updated_at" timestamp DEFAULT now() NOT NULL
);

CREATE TABLE IF NOT EXISTS "campaigns" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  "dm_user_id" uuid NOT NULL REFERENCES "users"("id") ON DELETE CASCADE,
  "name" text NOT NULL,
  "invite_code" text UNIQUE,
  "settings" jsonb DEFAULT '{}',
  "created_at" timestamp DEFAULT now() NOT NULL,
  "updated_at" timestamp DEFAULT now() NOT NULL
);

CREATE TABLE IF NOT EXISTS "campaign_members" (
  "campaign_id" uuid NOT NULL REFERENCES "campaigns"("id") ON DELETE CASCADE,
  "user_id" uuid NOT NULL REFERENCES "users"("id") ON DELETE CASCADE,
  "joined_at" timestamp DEFAULT now() NOT NULL,
  PRIMARY KEY ("campaign_id", "user_id")
);

CREATE TABLE IF NOT EXISTS "entities" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  "dm_user_id" uuid NOT NULL REFERENCES "users"("id") ON DELETE CASCADE,
  "type" text NOT NULL,
  "title" text NOT NULL,
  "content" jsonb DEFAULT '{}',
  "visibility" text DEFAULT 'dm_only',
  "tags" jsonb DEFAULT '[]',
  "created_at" timestamp DEFAULT now() NOT NULL,
  "updated_at" timestamp DEFAULT now() NOT NULL
);

CREATE TABLE IF NOT EXISTS "entity_relations" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  "from_entity_id" uuid NOT NULL REFERENCES "entities"("id") ON DELETE CASCADE,
  "to_entity_id" uuid NOT NULL REFERENCES "entities"("id") ON DELETE CASCADE,
  "relation_type" text NOT NULL
);

CREATE TABLE IF NOT EXISTS "media_assets" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  "entity_id" uuid NOT NULL REFERENCES "entities"("id") ON DELETE CASCADE,
  "url" text NOT NULL,
  "meta" jsonb DEFAULT '{}',
  "created_at" timestamp DEFAULT now() NOT NULL
);

CREATE TABLE IF NOT EXISTS "characters" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  "campaign_id" uuid NOT NULL REFERENCES "campaigns"("id") ON DELETE CASCADE,
  "user_id" uuid NOT NULL REFERENCES "users"("id") ON DELETE CASCADE,
  "sheet" jsonb NOT NULL,
  "audit_version" integer DEFAULT 0 NOT NULL,
  "created_at" timestamp DEFAULT now() NOT NULL,
  "updated_at" timestamp DEFAULT now() NOT NULL
);

CREATE TABLE IF NOT EXISTS "rolls" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  "campaign_id" uuid NOT NULL REFERENCES "campaigns"("id") ON DELETE CASCADE,
  "user_id" uuid NOT NULL REFERENCES "users"("id") ON DELETE CASCADE,
  "character_id" uuid REFERENCES "characters"("id") ON DELETE SET NULL,
  "session_id" uuid,
  "context" text DEFAULT 'other',
  "roll_data" jsonb NOT NULL,
  "target_id" uuid,
  "status" text DEFAULT 'valid',
  "created_at" timestamp DEFAULT now() NOT NULL
);

CREATE TABLE IF NOT EXISTS "combats" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  "campaign_id" uuid NOT NULL REFERENCES "campaigns"("id") ON DELETE CASCADE,
  "session_id" uuid,
  "status" text DEFAULT 'active' NOT NULL,
  "summary" jsonb,
  "created_at" timestamp DEFAULT now() NOT NULL,
  "updated_at" timestamp DEFAULT now() NOT NULL
);

CREATE TABLE IF NOT EXISTS "combat_participants" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  "combat_id" uuid NOT NULL REFERENCES "combats"("id") ON DELETE CASCADE,
  "character_id" uuid REFERENCES "characters"("id") ON DELETE SET NULL,
  "entity_id" uuid REFERENCES "entities"("id") ON DELETE SET NULL,
  "name" text NOT NULL,
  "type" text NOT NULL,
  "statblock" jsonb NOT NULL,
  "order_index" integer NOT NULL,
  "created_at" timestamp DEFAULT now() NOT NULL
);

CREATE TABLE IF NOT EXISTS "combat_events" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  "combat_id" uuid NOT NULL REFERENCES "combats"("id") ON DELETE CASCADE,
  "actor_participant_id" uuid REFERENCES "combat_participants"("id") ON DELETE SET NULL,
  "target_participant_id" uuid REFERENCES "combat_participants"("id") ON DELETE SET NULL,
  "event_type" text NOT NULL,
  "payload" jsonb NOT NULL,
  "undone_at" timestamp,
  "undone_by" uuid,
  "created_at" timestamp DEFAULT now() NOT NULL
);

CREATE TABLE IF NOT EXISTS "sessions" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  "campaign_id" uuid NOT NULL REFERENCES "campaigns"("id") ON DELETE CASCADE,
  "title" text NOT NULL,
  "notes_dm" text,
  "notes_public" text,
  "created_at" timestamp DEFAULT now() NOT NULL,
  "updated_at" timestamp DEFAULT now() NOT NULL
);

CREATE TABLE IF NOT EXISTS "reference_races" (
  "id" text PRIMARY KEY,
  "name" text NOT NULL,
  "description" text,
  "modifiers" jsonb DEFAULT '{}',
  "talentos" jsonb DEFAULT '[]',
  "dado_aguante" text NOT NULL,
  "created_at" timestamp DEFAULT now() NOT NULL
);

CREATE TABLE IF NOT EXISTS "reference_classes" (
  "id" text PRIMARY KEY,
  "name" text NOT NULL,
  "description" text,
  "mov_bonus" integer DEFAULT 0,
  "talentos" jsonb DEFAULT '[]',
  "allowed_races" jsonb DEFAULT '[]',
  "special_rules" text,
  "created_at" timestamp DEFAULT now() NOT NULL
);

CREATE TABLE IF NOT EXISTS "reference_equipment" (
  "id" text PRIMARY KEY,
  "name" text NOT NULL,
  "category" text DEFAULT 'item',
  "created_at" timestamp DEFAULT now() NOT NULL
);
