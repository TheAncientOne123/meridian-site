-- Add reference_factions table
CREATE TABLE IF NOT EXISTS "reference_factions" (
  "id" text PRIMARY KEY,
  "name" text NOT NULL,
  "description" text,
  "created_at" timestamp DEFAULT now() NOT NULL
);

-- Add mov_base to reference_races
ALTER TABLE "reference_races" ADD COLUMN IF NOT EXISTS "mov_base" integer DEFAULT 50;

-- Add meta and update category for reference_equipment
ALTER TABLE "reference_equipment" ADD COLUMN IF NOT EXISTS "meta" jsonb DEFAULT '{}';
ALTER TABLE "reference_equipment" DROP CONSTRAINT IF EXISTS "reference_equipment_category_check";
-- category remains text, no enum constraint in SQL
