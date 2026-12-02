-- Hardens players & online_matches against client-side rating/stats/outcome spoofing.
-- Apply in Supabase SQL Editor or via `supabase db push`.

-- 1. Idempotency column on online_matches to guarantee at-most-once settlement
ALTER TABLE public.online_matches
  ADD COLUMN IF NOT EXISTS settled_at timestamptz;

-- 2. Internal atomic settlement helper (not directly callable by clients)
CREATE OR REPLACE FUNCTION public._settle_online_match_players(p_match_id uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_match public.online_matches%ROWTYPE;
  v_is_ranked boolean;
  v_is_rated boolean;
  v_first_id text;
  v_second_id text;
  v_winner_id text;
  v_loser_id text;
  v_next_streak integer;
BEGIN
  SELECT *
  INTO v_match
  FROM public.online_matches
  WHERE id = p_match_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RETURN;
  END IF;

  IF v_match.white_player_id IS NULL OR v_match.black_player_id IS NULL THEN
    RETURN;
  END IF;

  v_is_ranked := (v_match.mode = 'ranked');
  v_is_rated := (v_match.mode IN ('casual', 'ranked'));

  -- Lock both player rows in deterministic order to avoid deadlocks
  IF v_match.white_player_id <= v_match.black_player_id THEN
    v_first_id := v_match.white_player_id;
    v_second_id := v_match.black_player_id;
  ELSE
    v_first_id := v_match.black_player_id;
    v_second_id := v_match.white_player_id;
  END IF;

  PERFORM 1 FROM public.players WHERE player_id = v_first_id FOR UPDATE;
  IF v_second_id <> v_first_id THEN
    PERFORM 1 FROM public.players WHERE player_id = v_second_id FOR UPDATE;
  END IF;

  IF v_match.winner_color IS NULL THEN
    -- Draw settlement
    UPDATE public.players
    SET
      draws = draws + 1,
      ranked_win_streak = CASE WHEN v_is_ranked THEN 0 ELSE ranked_win_streak END,
      updated_at = now()
    WHERE player_id IN (v_match.white_player_id, v_match.black_player_id);
    RETURN;
  END IF;

  IF v_match.winner_color = 'w' THEN
    v_winner_id := v_match.white_player_id;
    v_loser_id := v_match.black_player_id;
  ELSE
    v_winner_id := v_match.black_player_id;
    v_loser_id := v_match.white_player_id;
  END IF;

  -- Winner update
  UPDATE public.players
  SET
    rating = CASE WHEN v_is_rated THEN GREATEST(100, rating + 10) ELSE rating END,
    wins = wins + 1,
    ranked_win_streak = CASE WHEN v_is_ranked THEN ranked_win_streak + 1 ELSE ranked_win_streak END,
    best_ranked_win_streak = CASE
      WHEN v_is_ranked THEN GREATEST(best_ranked_win_streak, ranked_win_streak + 1)
      ELSE best_ranked_win_streak
    END,
    legend_permanent = CASE
      WHEN v_is_ranked AND (ranked_win_streak + 1) >= 50 THEN true
      ELSE legend_permanent
    END,
    updated_at = now()
  WHERE player_id = v_winner_id
  RETURNING ranked_win_streak INTO v_next_streak;

  -- Loser update
  UPDATE public.players
  SET
    rating = CASE WHEN v_is_rated THEN GREATEST(100, rating - 10) ELSE rating END,
    losses = losses + 1,
    ranked_win_streak = CASE WHEN v_is_ranked THEN 0 ELSE ranked_win_streak END,
    updated_at = now()
  WHERE player_id = v_loser_id;
END;
$$;

REVOKE ALL ON FUNCTION public._settle_online_match_players(uuid) FROM PUBLIC, anon, authenticated;

-- 3. Player profile sync RPC: clients can only create their initial profile or update username/active_title
CREATE OR REPLACE FUNCTION public.sync_player_profile(
  p_player_id text,
  p_username text,
  p_active_title text DEFAULT 'NEWBIE'
)
RETURNS public.players
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_username text;
  v_title text;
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
    updated_at = now()
  WHERE player_id = p_player_id
  RETURNING * INTO v_result;

  RETURN v_result;
END;
$$;

REVOKE ALL ON FUNCTION public.sync_player_profile(text, text, text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.sync_player_profile(text, text, text) TO anon, authenticated;

-- 4. Authoritative move submission RPC (validates active turn, participant, FEN, and terminal checkmate/draw)
CREATE OR REPLACE FUNCTION public.submit_online_match_move(
  p_match_id uuid,
  p_player_id text,
  p_fen text,
  p_last_move jsonb,
  p_next_turn text,
  p_result_status text DEFAULT 'playing',
  p_winner_color text DEFAULT NULL,
  p_end_reason text DEFAULT NULL
)
RETURNS public.online_matches
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_match public.online_matches%ROWTYPE;
  v_fen_trimmed text;
  v_fen_board text;
  v_fen_turn text;
  v_updated public.online_matches%ROWTYPE;
BEGIN
  IF p_player_id IS NULL OR p_player_id !~ '^USR-[A-Z0-9]{8}$' THEN
    RAISE EXCEPTION 'Invalid player_id';
  END IF;

  IF p_next_turn NOT IN ('w', 'b') THEN
    RAISE EXCEPTION 'Invalid next_turn';
  END IF;

  v_fen_trimmed := btrim(COALESCE(p_fen, ''));
  v_fen_board := split_part(v_fen_trimmed, ' ', 1);
  v_fen_turn := split_part(v_fen_trimmed, ' ', 2);

  IF v_fen_trimmed = ''
     OR array_length(regexp_split_to_array(v_fen_trimmed, '\s+'), 1) <> 6
     OR array_length(string_to_array(v_fen_board, '/'), 1) <> 8
     OR v_fen_turn <> p_next_turn THEN
    RAISE EXCEPTION 'Malformed FEN payload';
  END IF;

  IF p_last_move IS NULL OR NOT (p_last_move ? 'from' AND p_last_move ? 'to') THEN
    RAISE EXCEPTION 'Malformed last_move payload';
  END IF;

  SELECT *
  INTO v_match
  FROM public.online_matches
  WHERE id = p_match_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Match not found';
  END IF;

  IF v_match.status <> 'active' OR v_match.settled_at IS NOT NULL THEN
    RAISE EXCEPTION 'Match is not active';
  END IF;

  IF (v_match.turn = 'w' AND v_match.white_player_id IS DISTINCT FROM p_player_id)
     OR (v_match.turn = 'b' AND v_match.black_player_id IS DISTINCT FROM p_player_id) THEN
    RAISE EXCEPTION 'Not your turn or not a match participant';
  END IF;

  IF p_next_turn = v_match.turn THEN
    RAISE EXCEPTION 'Turn must alternate after a move';
  END IF;

  IF p_result_status = 'checkmate' THEN
    IF p_winner_color IS DISTINCT FROM v_match.turn OR p_end_reason IS DISTINCT FROM 'checkmate' THEN
      RAISE EXCEPTION 'Invalid checkmate outcome';
    END IF;

    UPDATE public.online_matches
    SET
      fen = v_fen_trimmed,
      last_move = p_last_move,
      turn = p_next_turn,
      status = 'finished',
      winner_color = v_match.turn,
      end_reason = 'checkmate',
      white_last_seen = CASE WHEN v_match.turn = 'w' THEN now() ELSE white_last_seen END,
      black_last_seen = CASE WHEN v_match.turn = 'b' THEN now() ELSE black_last_seen END,
      updated_at = now(),
      settled_at = now()
    WHERE id = p_match_id
    RETURNING * INTO v_updated;

    PERFORM public._settle_online_match_players(p_match_id);
    RETURN v_updated;
  ELSIF p_result_status = 'draw' THEN
    IF p_winner_color IS NOT NULL OR p_end_reason NOT IN (
      'stalemate',
      'insufficient_material',
      'fifty_move',
      'threefold_repetition'
    ) THEN
      RAISE EXCEPTION 'Invalid draw outcome';
    END IF;

    UPDATE public.online_matches
    SET
      fen = v_fen_trimmed,
      last_move = p_last_move,
      turn = p_next_turn,
      status = 'finished',
      winner_color = NULL,
      end_reason = p_end_reason,
      white_last_seen = CASE WHEN v_match.turn = 'w' THEN now() ELSE white_last_seen END,
      black_last_seen = CASE WHEN v_match.turn = 'b' THEN now() ELSE black_last_seen END,
      updated_at = now(),
      settled_at = now()
    WHERE id = p_match_id
    RETURNING * INTO v_updated;

    PERFORM public._settle_online_match_players(p_match_id);
    RETURN v_updated;
  ELSIF p_result_status = 'playing' THEN
    UPDATE public.online_matches
    SET
      fen = v_fen_trimmed,
      last_move = p_last_move,
      turn = p_next_turn,
      white_last_seen = CASE WHEN v_match.turn = 'w' THEN now() ELSE white_last_seen END,
      black_last_seen = CASE WHEN v_match.turn = 'b' THEN now() ELSE black_last_seen END,
      updated_at = now()
    WHERE id = p_match_id
    RETURNING * INTO v_updated;

    RETURN v_updated;
  ELSE
    RAISE EXCEPTION 'Unsupported result_status';
  END IF;
END;
$$;

REVOKE ALL ON FUNCTION public.submit_online_match_move(uuid, text, text, jsonb, text, text, text, text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.submit_online_match_move(uuid, text, text, jsonb, text, text, text, text) TO anon, authenticated;

-- 5. Authoritative match finish RPC (resign, draw_agreement, timeout, disconnect_forfeit)
CREATE OR REPLACE FUNCTION public.finish_online_match(
  p_match_id uuid,
  p_player_id text,
  p_end_reason text
)
RETURNS public.online_matches
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_match public.online_matches%ROWTYPE;
  v_caller_color text;
  v_winner_color text;
  v_opp_last_seen timestamptz;
  v_updated public.online_matches%ROWTYPE;
BEGIN
  IF p_player_id IS NULL OR p_player_id !~ '^USR-[A-Z0-9]{8}$' THEN
    RAISE EXCEPTION 'Invalid player_id';
  END IF;

  SELECT *
  INTO v_match
  FROM public.online_matches
  WHERE id = p_match_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Match not found';
  END IF;

  IF v_match.white_player_id = p_player_id THEN
    v_caller_color := 'w';
  ELSIF v_match.black_player_id = p_player_id THEN
    v_caller_color := 'b';
  ELSE
    RAISE EXCEPTION 'Player is not a participant in this match';
  END IF;

  -- Idempotency: return existing finished match without re-settling
  IF v_match.status = 'finished' OR v_match.settled_at IS NOT NULL THEN
    RETURN v_match;
  END IF;

  IF v_match.status <> 'active' THEN
    RAISE EXCEPTION 'Only active matches can be finished';
  END IF;

  IF p_end_reason = 'resign' THEN
    v_winner_color := CASE WHEN v_caller_color = 'w' THEN 'b' ELSE 'w' END;
  ELSIF p_end_reason IN ('draw_agreement', 'timeout_insufficient_material') THEN
    v_winner_color := NULL;
  ELSIF p_end_reason = 'timeout' THEN
    v_winner_color := CASE WHEN v_match.turn = 'w' THEN 'b' ELSE 'w' END;
  ELSIF p_end_reason = 'disconnect_forfeit' THEN
    v_opp_last_seen := CASE
      WHEN v_caller_color = 'w' THEN v_match.black_last_seen
      ELSE v_match.white_last_seen
    END;
    IF COALESCE(v_opp_last_seen, v_match.updated_at, v_match.created_at) > now() - interval '25 seconds' THEN
      RAISE EXCEPTION 'Opponent has not been disconnected long enough for forfeit';
    END IF;
    v_winner_color := v_caller_color;
  ELSE
    RAISE EXCEPTION 'Invalid end_reason';
  END IF;

  UPDATE public.online_matches
  SET
    status = 'finished',
    winner_color = v_winner_color,
    end_reason = p_end_reason,
    updated_at = now(),
    settled_at = now()
  WHERE id = p_match_id
  RETURNING * INTO v_updated;

  PERFORM public._settle_online_match_players(p_match_id);
  RETURN v_updated;
END;
$$;

REVOKE ALL ON FUNCTION public.finish_online_match(uuid, text, text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.finish_online_match(uuid, text, text) TO anon, authenticated;

-- 6. Friend room rematch RPC (auto-swaps White/Black only for finished friend rooms)
CREATE OR REPLACE FUNCTION public.rematch_friend_online_room(
  p_match_id uuid,
  p_player_id text
)
RETURNS public.online_matches
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_match public.online_matches%ROWTYPE;
  v_updated public.online_matches%ROWTYPE;
BEGIN
  IF p_player_id IS NULL OR p_player_id !~ '^USR-[A-Z0-9]{8}$' THEN
    RAISE EXCEPTION 'Invalid player_id';
  END IF;

  SELECT *
  INTO v_match
  FROM public.online_matches
  WHERE id = p_match_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Match not found';
  END IF;

  IF v_match.mode <> 'friend' THEN
    RAISE EXCEPTION 'Rematch is only supported for friend rooms';
  END IF;

  IF p_player_id NOT IN (v_match.white_player_id, v_match.black_player_id) THEN
    RAISE EXCEPTION 'Player is not a participant in this friend room';
  END IF;

  IF v_match.status <> 'finished' THEN
    RAISE EXCEPTION 'Friend room is not finished yet';
  END IF;

  UPDATE public.online_matches
  SET
    white_player_id = v_match.black_player_id,
    black_player_id = v_match.white_player_id,
    status = 'active',
    fen = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1',
    last_move = NULL,
    turn = 'w',
    winner_color = NULL,
    end_reason = NULL,
    white_last_seen = now(),
    black_last_seen = now(),
    updated_at = now(),
    settled_at = NULL
  WHERE id = p_match_id
  RETURNING * INTO v_updated;

  RETURN v_updated;
END;
$$;

REVOKE ALL ON FUNCTION public.rematch_friend_online_room(uuid, text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.rematch_friend_online_room(uuid, text) TO anon, authenticated;

-- 7. Row-Level Security & Column Privilege Hardening
ALTER TABLE public.players ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.online_matches ENABLE ROW LEVEL SECURITY;

-- Drop permissive legacy policies if present
DROP POLICY IF EXISTS "players_select_all" ON public.players;
DROP POLICY IF EXISTS "players_insert_all" ON public.players;
DROP POLICY IF EXISTS "players_update_all" ON public.players;
DROP POLICY IF EXISTS "Allow all on players" ON public.players;
DROP POLICY IF EXISTS "Enable all access for all users" ON public.players;

-- Players: read-only from client; all writes must go through sync_player_profile / match RPCs
REVOKE INSERT, UPDATE, DELETE ON public.players FROM anon, authenticated;
GRANT SELECT ON public.players TO anon, authenticated;

CREATE POLICY "players_public_read"
  ON public.players
  FOR SELECT
  TO anon, authenticated
  USING (true);

-- Online matches: restrict direct UPDATE to non-outcome/non-board columns while waiting/active
DROP POLICY IF EXISTS "online_matches_select_all" ON public.online_matches;
DROP POLICY IF EXISTS "online_matches_insert_all" ON public.online_matches;
DROP POLICY IF EXISTS "online_matches_update_all" ON public.online_matches;
DROP POLICY IF EXISTS "online_matches_delete_all" ON public.online_matches;
DROP POLICY IF EXISTS "Allow all on online_matches" ON public.online_matches;
DROP POLICY IF EXISTS "Enable all access for all users" ON public.online_matches;

REVOKE UPDATE ON public.online_matches FROM anon, authenticated;
GRANT SELECT, INSERT, DELETE ON public.online_matches TO anon, authenticated;
GRANT UPDATE (
  black_player_id,
  time_control,
  status,
  end_reason,
  white_last_seen,
  black_last_seen,
  updated_at
) ON public.online_matches TO anon, authenticated;

CREATE POLICY "online_matches_public_read"
  ON public.online_matches
  FOR SELECT
  TO anon, authenticated
  USING (true);

CREATE POLICY "online_matches_safe_insert"
  ON public.online_matches
  FOR INSERT
  TO anon, authenticated
  WITH CHECK (
    status IN ('waiting_friend', 'active')
    AND winner_color IS NULL
    AND end_reason IS NULL
    AND settled_at IS NULL
  );

CREATE POLICY "online_matches_safe_update"
  ON public.online_matches
  FOR UPDATE
  TO anon, authenticated
  USING (status IN ('waiting_friend', 'active') AND settled_at IS NULL)
  WITH CHECK (
    status IN ('waiting_friend', 'active', 'cancelled')
    AND winner_color IS NULL
    AND settled_at IS NULL
    AND (status <> 'cancelled' OR end_reason = 'host_cancelled')
  );

CREATE POLICY "online_matches_safe_delete_unplayed"
  ON public.online_matches
  FOR DELETE
  TO anon, authenticated
  USING (
    status = 'active'
    AND fen = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1'
    AND settled_at IS NULL
  );
