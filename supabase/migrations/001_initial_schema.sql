-- 5C NutritionPal: Initial Schema (no-auth version)
-- Run via: node scripts/setup-db.mjs
-- Or paste into the Supabase SQL Editor

-- Dining halls
CREATE TABLE IF NOT EXISTS dining_halls (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  college TEXT NOT NULL,
  provider TEXT NOT NULL,
  provider_cafe_id TEXT,
  source_url TEXT NOT NULL,
  timezone TEXT NOT NULL DEFAULT 'America/Los_Angeles',
  created_at TIMESTAMPTZ DEFAULT now()
);

-- Menu items
CREATE TABLE IF NOT EXISTS menu_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  dining_hall_id UUID NOT NULL REFERENCES dining_halls(id),
  name TEXT NOT NULL,
  description TEXT,
  station TEXT,
  dietary_flags TEXT[],
  external_id TEXT,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now(),
  UNIQUE(dining_hall_id, name, station)
);

-- Menu instances (which items are served on which dates)
CREATE TABLE IF NOT EXISTS menu_instances (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  menu_item_id UUID NOT NULL REFERENCES menu_items(id),
  dining_hall_id UUID NOT NULL REFERENCES dining_halls(id),
  date DATE NOT NULL,
  meal_period TEXT NOT NULL,
  created_at TIMESTAMPTZ DEFAULT now(),
  UNIQUE(menu_item_id, dining_hall_id, date, meal_period)
);

-- Nutrition facts
CREATE TABLE IF NOT EXISTS nutrition_facts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  menu_item_id UUID NOT NULL REFERENCES menu_items(id) UNIQUE,
  serving_label TEXT NOT NULL DEFAULT '1 serving',
  calories NUMERIC,
  protein_g NUMERIC,
  carbs_g NUMERIC,
  fat_g NUMERIC,
  fiber_g NUMERIC,
  sodium_mg NUMERIC,
  source_type TEXT NOT NULL DEFAULT 'unavailable',
  source_url TEXT,
  last_updated_at TIMESTAMPTZ DEFAULT now()
);

-- Profiles (standalone, no auth.users FK)
CREATE TABLE IF NOT EXISTS profiles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  display_name TEXT,
  default_dining_hall_id UUID REFERENCES dining_halls(id),
  created_at TIMESTAMPTZ DEFAULT now()
);

-- User goals
CREATE TABLE IF NOT EXISTS user_goals (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  calorie_target NUMERIC,
  protein_g_target NUMERIC,
  carbs_g_target NUMERIC,
  fat_g_target NUMERIC,
  effective_from DATE NOT NULL DEFAULT CURRENT_DATE,
  created_at TIMESTAMPTZ DEFAULT now(),
  UNIQUE(user_id, effective_from)
);

-- Meal logs
CREATE TABLE IF NOT EXISTS meal_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  date DATE NOT NULL,
  created_at TIMESTAMPTZ DEFAULT now(),
  UNIQUE(user_id, date)
);

-- Meal log items
CREATE TABLE IF NOT EXISTS meal_log_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  meal_log_id UUID NOT NULL REFERENCES meal_logs(id) ON DELETE CASCADE,
  menu_item_id UUID REFERENCES menu_items(id),
  meal_period TEXT NOT NULL,
  item_name TEXT NOT NULL,
  serving_label TEXT NOT NULL,
  serving_qty NUMERIC NOT NULL DEFAULT 1,
  calories NUMERIC,
  protein_g NUMERIC,
  carbs_g NUMERIC,
  fat_g NUMERIC,
  source_type TEXT NOT NULL DEFAULT 'unavailable',
  logged_at TIMESTAMPTZ DEFAULT now()
);

-- Indexes
CREATE INDEX IF NOT EXISTS idx_menu_instances_date ON menu_instances(date, dining_hall_id);
CREATE INDEX IF NOT EXISTS idx_menu_instances_item ON menu_instances(menu_item_id);
CREATE INDEX IF NOT EXISTS idx_meal_logs_user_date ON meal_logs(user_id, date);
CREATE INDEX IF NOT EXISTS idx_meal_log_items_log ON meal_log_items(meal_log_id);
CREATE INDEX IF NOT EXISTS idx_user_goals_user ON user_goals(user_id, effective_from DESC);

-- RLS: enable but allow all access (no auth for now)
ALTER TABLE dining_halls ENABLE ROW LEVEL SECURITY;
ALTER TABLE menu_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE menu_instances ENABLE ROW LEVEL SECURITY;
ALTER TABLE nutrition_facts ENABLE ROW LEVEL SECURITY;
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_goals ENABLE ROW LEVEL SECURITY;
ALTER TABLE meal_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE meal_log_items ENABLE ROW LEVEL SECURITY;

-- Open read/write policies for all tables (auth disabled)
DO $$ BEGIN
  -- Dining halls
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE policyname = 'open_dining_halls') THEN
    CREATE POLICY "open_dining_halls" ON dining_halls FOR ALL USING (true) WITH CHECK (true);
  END IF;
  -- Menu items
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE policyname = 'open_menu_items') THEN
    CREATE POLICY "open_menu_items" ON menu_items FOR ALL USING (true) WITH CHECK (true);
  END IF;
  -- Menu instances
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE policyname = 'open_menu_instances') THEN
    CREATE POLICY "open_menu_instances" ON menu_instances FOR ALL USING (true) WITH CHECK (true);
  END IF;
  -- Nutrition facts
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE policyname = 'open_nutrition_facts') THEN
    CREATE POLICY "open_nutrition_facts" ON nutrition_facts FOR ALL USING (true) WITH CHECK (true);
  END IF;
  -- Profiles
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE policyname = 'open_profiles') THEN
    CREATE POLICY "open_profiles" ON profiles FOR ALL USING (true) WITH CHECK (true);
  END IF;
  -- User goals
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE policyname = 'open_user_goals') THEN
    CREATE POLICY "open_user_goals" ON user_goals FOR ALL USING (true) WITH CHECK (true);
  END IF;
  -- Meal logs
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE policyname = 'open_meal_logs') THEN
    CREATE POLICY "open_meal_logs" ON meal_logs FOR ALL USING (true) WITH CHECK (true);
  END IF;
  -- Meal log items
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE policyname = 'open_meal_log_items') THEN
    CREATE POLICY "open_meal_log_items" ON meal_log_items FOR ALL USING (true) WITH CHECK (true);
  END IF;
END $$;
