-- Adds players.coins column, updates sync_player_profile RPC to sync coins safely,
-- and provides single-RPC get_leaderboard(p_sort_by, p_limit, p_player_id) without N+1 queries.
-- Apply in Supabase SQL Editor or via `supabase db push`.

-- 1. Ensure coins column exists on public.players and add sorting indexes
ALTER TABLE public.players
  ADD COLUMN IF NOT EXISTS coins integer NOT NULL DEFAULT 0;

CREATE INDEX IF NOT EXISTS idx_players_leaderboard_rating
  ON public.players (rating DESC, coins DESC, wins DESC, player_id ASC);

CREATE INDEX IF NOT EXISTS idx_players_leaderboard_coins
  ON public.players (coins DESC, rating DESC, wins DESC, player_id ASC);

-- 2. Replace 3-arg sync_player_profile with 4-arg version supporting p_coins
DROP FUNCTION IF EXISTS public.sync_player_profile(text, text, text);

CREATE OR REPLACE FUNCTION public.sync_player_profile(
  p_player_id text,
  p_username text,
  p_active_title text DEFAULT 'NEWBIE',
  p_coins integer DEFAULT NULL
)
RETURNS public.players
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_username text;
  v_title text;
  v_coins integer;
  v_existing public.players%ROWTYPE;
  v_result public.players%ROWTYPE;
BEGIN
  IF p_player_id IS NULL OR p_player_id !~ '^USR-[A-Z0-9]{8}$' THEN
    RAISE EXCEPTION 'Invalid player_id format';
  END IF;

  v_username := regexp_replace(btrim(COALESCE(p_username, '')), '\s+', ' ', 'g');
  IF char_length(v_username) < 3 OR char_length(v_username) > 16 THEN
    RAISE EXCEPTION 'Username must be between 3 and 16 characters';
  END IF;

  IF p_coins IS NOT NULL THEN
    IF p_coins < 0 OR p_coins > 100000000 THEN
      RAISE EXCEPTION 'Invalid coins value';
    END IF;
    v_coins := p_coins;
  ELSE
    v_coins := NULL;
  END IF;

  v_title := COALESCE(NULLIF(btrim(p_active_title), ''), 'NEWBIE');
  IF v_title NOT IN (
    'NEWBIE',
    'MASTER CATUR',
    'GRANDMASTER',
    'LEGEND',
    'SI TAK TERKALAHKAN',
    'VETERAN PAPAN',
    'RAJIN CHECK-IN'
  ) THEN
    v_title := 'NEWBIE';
  END IF;

  SELECT *
  INTO v_existing
  FROM public.players
  WHERE player_id = p_player_id
  FOR UPDATE;

  IF NOT FOUND THEN
    IF v_title IN ('MASTER CATUR', 'GRANDMASTER', 'LEGEND') THEN
      v_title := 'NEWBIE';
    END IF;

    INSERT INTO public.players (
      player_id,
      username,
      rating,
      coins,
      wins,
      losses,
      draws,
      ranked_win_streak,
      best_ranked_win_streak,
      active_title,
      legend_permanent,
      updated_at
    )
    VALUES (
      p_player_id,
      v_username,
      1000,
      COALESCE(v_coins, 0),
      0,
      0,
      0,
      0,
      0,
      v_title,
      false,
      now()
    )
    RETURNING * INTO v_result;

    RETURN v_result;
  END IF;

  IF v_title = 'LEGEND' AND NOT (v_existing.legend_permanent OR v_existing.rating >= 2700) THEN
    v_title := 'NEWBIE';
  END IF;

  UPDATE public.players
  SET
    username = v_username,
    active_title = v_title,
    coins = COALESCE(v_coins, coins),
    updated_at = now()
  WHERE player_id = p_player_id
  RETURNING * INTO v_result;

  RETURN v_result;
END;
$$;

REVOKE ALL ON FUNCTION public.sync_player_profile(text, text, text, integer) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.sync_player_profile(text, text, text, integer) TO anon, authenticated;

-- 3. Single-RPC Leaderboard query returning Top N + active player's row & rank
CREATE OR REPLACE FUNCTION public.get_leaderboard(
  p_sort_by text DEFAULT 'rating',
  p_limit integer DEFAULT 50,
  p_player_id text DEFAULT NULL
)
RETURNS TABLE (
  rank integer,
  player_id text,
  username text,
  rating integer,
  coins integer,
  wins integer,
  losses integer,
  draws integer,
  active_title text,
  is_current_user boolean
)
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_sort_by text;
  v_limit integer;
  v_player_id text;
BEGIN
  v_sort_by := CASE WHEN lower(btrim(COALESCE(p_sort_by, 'rating'))) = 'coins' THEN 'coins' ELSE 'rating' END;
  v_limit := LEAST(GREATEST(COALESCE(p_limit, 50), 1), 100);
  v_player_id := NULLIF(btrim(COALESCE(p_player_id, '')), '');

  RETURN QUERY
  WITH ranked AS (
    SELECT
      ROW_NUMBER() OVER (
        ORDER BY
          CASE WHEN v_sort_by = 'coins' THEN p.coins ELSE p.rating END DESC,
          CASE WHEN v_sort_by = 'coins' THEN p.rating ELSE p.coins END DESC,
          p.wins DESC,
          p.player_id ASC
      )::integer AS rank,
      p.player_id,
      p.username,
      p.rating,
      COALESCE(p.coins, 0)::integer AS coins,
      p.wins,
      p.losses,
      p.draws,
      p.active_title,
      (v_player_id IS NOT NULL AND p.player_id = v_player_id) AS is_current_user
    FROM public.players p
  )
  SELECT
    r.rank,
    r.player_id,
    r.username,
    r.rating,
    r.coins,
    r.wins,
    r.losses,
    r.draws,
    r.active_title,
    r.is_current_user
  FROM ranked r
  WHERE r.rank <= v_limit
     OR r.is_current_user
  ORDER BY r.rank ASC;
END;
$$;

REVOKE ALL ON FUNCTION public.get_leaderboard(text, integer, text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_leaderboard(text, integer, text) TO anon, authenticated;
