-- Syncs public.shop_items catalog IDs and prices with src/features/shopInventory/shopConfig.ts
-- Apply in Supabase SQL Editor or via `supabase db push`.

CREATE TABLE IF NOT EXISTS public.shop_items (
  id text PRIMARY KEY,
  name text NOT NULL,
  category text NOT NULL CHECK (category IN ('board', 'piece', 'theme')),
  price integer NOT NULL DEFAULT 0 CHECK (price >= 0),
  is_active boolean NOT NULL DEFAULT true,
  updated_at timestamptz NOT NULL DEFAULT now()
);

INSERT INTO public.shop_items (id, name, category, price, is_active)
VALUES
  -- Board Skins (BOARD_SKINS)
  ('rainbow', 'Rainbow', 'board', 0, true),
  ('violet_eclipse', 'Violet Eclipse', 'board', 0, true),
  ('iris_pulse', 'Iris Pulse', 'board', 0, true),
  ('frost_mist', 'Frost Mist', 'board', 0, true),
  ('cyber_moss', 'Cyber Moss', 'board', 0, true),
  ('classic_green', 'Papan Klasik Hijau', 'board', 0, true),
  ('wood_mahogany', 'Kayu Mahoni', 'board', 150, true),
  ('slate_obsidian', 'Batu Sabak', 'board', 250, true),
  ('marble_ocean', 'Marmer Samudra', 'board', 400, true),
  ('vip_gold', 'Papan VIP Emas', 'board', 0, false),
  ('supporter_royal', 'Papan Supporter Ungu', 'board', 0, false),

  -- Piece Skins (PIECE_SKINS)
  ('classic_ivory', 'Bidak Klasik', 'piece', 0, true),
  ('piece_sandalwood', 'Kayu Cendana', 'piece', 200, true),
  ('piece_frost', 'Kristal Es', 'piece', 350, true),
  ('piece_obsidian_gold', 'Emas Obsidian', 'piece', 600, true),

  -- Theme Skins (THEME_SKINS)
  ('theme_dark', 'Tema Gelap Standar', 'theme', 0, true),
  ('theme_forest', 'Tema Hutan Malam', 'theme', 250, true),
  ('theme_midnight', 'Tema Tengah Malam', 'theme', 350, true),
  ('theme_supporter', 'Tema Eksklusif Supporter', 'theme', 0, false),
  ('theme_legend', 'Tema LEGEND', 'theme', 999999, true)
ON CONFLICT (id) DO UPDATE
SET
  name = EXCLUDED.name,
  category = EXCLUDED.category,
  price = EXCLUDED.price,
  is_active = EXCLUDED.is_active,
  updated_at = now();
