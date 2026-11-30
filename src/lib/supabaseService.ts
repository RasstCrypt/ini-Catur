import type { RealtimeChannel } from '@supabase/supabase-js';
import type { OnlineMatchMode } from '../engine/ai';
import type { MatchResult } from '../engine/matchState';
import type { Color, Square, TimeControlId } from '../engine/rules';
import { START_FEN } from '../engine/rules';
import { getEffectiveActiveTitle } from '../features/profileProgression';
import type { ProfileProgressionState } from '../features/profileProgression';
import {
  APP_VERSION_CODE,
  isSupabaseAvailable,
  supabase,
} from './supabase';
import type {
  AppReleaseRow,
  LastMovePayload,
  MatchmakingQueueRow,
  OnlineMatchRow,
  PlayerRow,
} from './supabase';

const FRIEND_CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

function generateSixCharRoomCode(): string {
  let code = '';
  for (let i = 0; i < 6; i += 1) {
    code += FRIEND_CODE_ALPHABET[Math.floor(Math.random() * FRIEND_CODE_ALPHABET.length)];
  }
  return code;
}

function isSafeDownloadUrl(url: string): boolean {
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

async function upsertPlayerWithError(
  profile: ProfileProgressionState,
  rating: number
): Promise<{ ok: boolean; error?: string }> {
  if (!isSupabaseAvailable() || !supabase) {
    return { ok: false, error: 'Supabase belum aktif atau perangkat offline.' };
  }

  try {
    const payload: PlayerRow = {
      player_id: profile.playerId,
      username: profile.playerName,
      rating,
      wins: profile.stats.wins,
      losses: profile.stats.losses,
      draws: profile.stats.draws,
      ranked_win_streak: profile.stats.rankedWinStreak,
      best_ranked_win_streak: profile.stats.bestRankedWinStreak,
      active_title: getEffectiveActiveTitle(rating, profile),
      legend_permanent: profile.legendPermanent,
      updated_at: new Date().toISOString(),
    };

    const { error } = await supabase
      .from('players')
      .upsert(payload, { onConflict: 'player_id' });

    if (error) {
      console.error('[Supabase:players.upsert]', error.message, error);
      return { ok: false, error: error.message };
    }
    return { ok: true };
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    console.error('[Supabase:players.upsert]', msg, err);
    return { ok: false, error: msg };
  }
}

export async function syncPlayerToSupabase(
  profile: ProfileProgressionState,
  rating: number
): Promise<boolean> {
  const res = await upsertPlayerWithError(profile, rating);
  return res.ok;
}

export async function fetchPlayerById(playerId: string): Promise<PlayerRow | null> {
  if (!isSupabaseAvailable() || !supabase) return null;

  try {
    const { data, error } = await supabase
      .from('players')
      .select('*')
      .eq('player_id', playerId)
      .maybeSingle();

    if (error) {
      console.error('[Supabase:players.select]', error.message, error);
      return null;
    }
    if (!data) return null;
    return data as PlayerRow;
  } catch (err) {
    console.error('[Supabase:players.select]', err);
    return null;
  }
}

export interface LeaderboardResponse {
  ok: boolean;
  offlineOrUnconfigured?: boolean;
  error?: string;
  topPlayers: PlayerRow[];
  currentPlayerEntry: PlayerRow | null;
  currentPlayerRank: number | null;
}

export async function fetchLeaderboardData(
  currentPlayerId: string
): Promise<LeaderboardResponse> {
  if (!isSupabaseAvailable() || !supabase) {
    return {
      ok: false,
      offlineOrUnconfigured: true,
      error: 'Leaderboard membutuhkan koneksi internet dan konfigurasi Supabase aktif.',
      topPlayers: [],
      currentPlayerEntry: null,
      currentPlayerRank: null,
    };
  }

  try {
    const { data, error } = await supabase
      .from('players')
      .select('*')
      .order('rating', { ascending: false })
      .order('wins', { ascending: false })
      .limit(50);

    if (error) {
      console.error('[Supabase:players.leaderboard]', error.message, error);
      return {
        ok: false,
        error: `Gagal memuat Leaderboard: ${error.message}`,
        topPlayers: [],
        currentPlayerEntry: null,
        currentPlayerRank: null,
      };
    }

    const topPlayers = (data ?? []) as PlayerRow[];
    const idxInTop = topPlayers.findIndex((p) => p.player_id === currentPlayerId);
    if (idxInTop !== -1) {
      return {
        ok: true,
        topPlayers,
        currentPlayerEntry: topPlayers[idxInTop],
        currentPlayerRank: idxInTop + 1,
      };
    }

    const myRow = await fetchPlayerById(currentPlayerId);
    let rank: number | null = null;
    if (myRow) {
      const { count, error: countErr } = await supabase
        .from('players')
        .select('player_id', { count: 'exact', head: true })
        .gt('rating', myRow.rating);
      if (countErr) {
        console.error('[Supabase:players.rankCount]', countErr.message, countErr);
      }
      rank = (count ?? 50) + 1;
    }

    return {
      ok: true,
      topPlayers,
      currentPlayerEntry: myRow,
      currentPlayerRank: rank,
    };
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    console.error('[Supabase:players.leaderboard]', msg, err);
    return {
      ok: false,
      error: `Terjadi gangguan jaringan saat memuat Leaderboard: ${msg}`,
      topPlayers: [],
      currentPlayerEntry: null,
      currentPlayerRank: null,
    };
  }
}

export interface AppUpdateInfo {
  latestVersionCode: number;
  versionName: string;
  apkDownloadUrl: string;
  releaseNotes: string;
  forceUpdate: boolean;
}

export async function checkAppReleaseUpdate(): Promise<AppUpdateInfo | null> {
  if (!isSupabaseAvailable() || !supabase) return null;

  try {
    const { data, error } = await supabase
      .from('app_releases')
      .select('latest_version_code, latest_version_name, apk_download_url, release_notes, force_update')
      .eq('id', 1)
      .maybeSingle();

    if (error) {
      console.error('[Supabase:app_releases.select]', error.message, error);
      return null;
    }
    if (!data) return null;
    const row = data as AppReleaseRow;
    if (
      typeof row.latest_version_code === 'number' &&
      row.latest_version_code > APP_VERSION_CODE &&
      typeof row.apk_download_url === 'string' &&
      isSafeDownloadUrl(row.apk_download_url)
    ) {
      return {
        latestVersionCode: row.latest_version_code,
        versionName: row.latest_version_name || `v${row.latest_version_code}`,
        apkDownloadUrl: row.apk_download_url,
        releaseNotes:
          row.release_notes || 'Pembaruan aplikasi tersedia untuk diunduh.',
        forceUpdate: Boolean(row.force_update),
      };
    }

    return null;
  } catch (err) {
    console.error('[Supabase:app_releases.select]', err);
    return null;
  }
}

export type MatchmakingSearchResult =
  | {
      kind: 'matched';
      match: OnlineMatchRow;
      opponent: PlayerRow | null;
      localColor: Color;
    }
  | {
      kind: 'waiting';
    }
  | {
      kind: 'error';
      error: string;
    };

export async function searchOrJoinOnlineMatch(params: {
  mode: OnlineMatchMode;
  coinStake: number;
  timeControl: TimeControlId;
  profile: ProfileProgressionState;
  rating: number;
}): Promise<MatchmakingSearchResult> {
  if (!isSupabaseAvailable() || !supabase) {
    return {
      kind: 'error',
      error:
        'Koneksi Supabase belum aktif atau perangkat sedang offline. Gunakan Play vs AI / Play PvP (1 Perangkat).',
    };
  }

  const { mode, coinStake, timeControl, profile, rating } = params;
  const stake = mode === 'casual' ? 0 : coinStake;

  try {
    // a. Upsert player profile into players table first
    const syncRes = await upsertPlayerWithError(profile, rating);
    if (!syncRes.ok) {
      return {
        kind: 'error',
        error: `Gagal sinkronisasi profil ke players: ${syncRes.error ?? 'Unknown error'}`,
      };
    }

    // Clean any stale previous queue entry for this player before searching
    const { error: cleanErr } = await supabase
      .from('matchmaking_queue')
      .delete()
      .eq('player_id', profile.playerId);

    if (cleanErr) {
      console.error('[Supabase:matchmaking_queue.delete]', cleanErr.message, cleanErr);
    }

    // b. Look for waiting opponent in matchmaking_queue with same mode, same stake, different player_id
    const { data: waitingList, error: queryError } = await supabase
      .from('matchmaking_queue')
      .select('*')
      .eq('status', 'waiting')
      .eq('mode', mode)
      .eq('coin_stake', stake)
      .neq('player_id', profile.playerId)
      .order('created_at', { ascending: true })
      .limit(5);

    if (queryError) {
      console.error('[Supabase:matchmaking_queue.select]', queryError.message, queryError);
      return {
        kind: 'error',
        error: `Gagal mencari antrean matchmaking: ${queryError.message}`,
      };
    }

    const candidates = (waitingList ?? []) as MatchmakingQueueRow[];
    // Prefer matching same time_control first, otherwise first available opponent
    const opponentRow =
      candidates.find((c) => c.time_control === timeControl) ?? candidates[0];

    if (opponentRow) {
      // c. Randomize White/Black fairly, create online_matches row, then update opponent's queue row
      const localIsWhite = Math.random() < 0.5;
      const whitePlayerId = localIsWhite ? profile.playerId : opponentRow.player_id;
      const blackPlayerId = localIsWhite ? opponentRow.player_id : profile.playerId;
      const matchTimeControl = opponentRow.time_control || timeControl;
      const nowIso = new Date().toISOString();

      const { data: createdMatch, error: insertMatchErr } = await supabase
        .from('online_matches')
        .insert({
          mode,
          coin_stake: stake,
          time_control: matchTimeControl,
          room_code: null,
          status: 'active',
          white_player_id: whitePlayerId,
          black_player_id: blackPlayerId,
          fen: START_FEN,
          last_move: null,
          turn: 'w',
          winner_color: null,
          end_reason: null,
          white_last_seen: nowIso,
          black_last_seen: nowIso,
        })
        .select('*')
        .single();

      if (insertMatchErr || !createdMatch) {
        const errMsg = insertMatchErr?.message ?? 'Data match tidak dikembalikan.';
        console.error('[Supabase:online_matches.insert]', errMsg, insertMatchErr);
        return {
          kind: 'error',
          error: `Gagal membuat ruang pertandingan online: ${errMsg}`,
        };
      }

      const matchRow = createdMatch as OnlineMatchRow;

      // Atomically claim the waiting opponent row
      const { data: claimedQueue, error: claimErr } = await supabase
        .from('matchmaking_queue')
        .update({
          status: 'matched',
          match_id: matchRow.id,
          updated_at: nowIso,
        })
        .eq('player_id', opponentRow.player_id)
        .eq('status', 'waiting')
        .select('*')
        .maybeSingle();

      if (claimErr) {
        console.error('[Supabase:matchmaking_queue.update]', claimErr.message, claimErr);
      }

      if (!claimErr && claimedQueue) {
        const opponentProfile = await fetchPlayerById(opponentRow.player_id);
        return {
          kind: 'matched',
          match: matchRow,
          opponent: opponentProfile,
          localColor: localIsWhite ? 'w' : 'b',
        };
      }

      // Race condition: someone else claimed that opponent first -> cancel unused match and fall through to queue
      await supabase.from('online_matches').delete().eq('id', matchRow.id);
    }

    // d. No opponent found -> insert self into matchmaking_queue with status = 'waiting'
    const { error: insertQueueErr } = await supabase
      .from('matchmaking_queue')
      .upsert(
        {
          player_id: profile.playerId,
          mode,
          coin_stake: stake,
          time_control: timeControl,
          status: 'waiting',
          match_id: null,
          updated_at: new Date().toISOString(),
        },
        { onConflict: 'player_id' }
      );

    if (insertQueueErr) {
      console.error('[Supabase:matchmaking_queue.upsert]', insertQueueErr.message, insertQueueErr);
      return {
        kind: 'error',
        error: `Gagal mendaftar ke antrean matchmaking: ${insertQueueErr.message}`,
      };
    }

    return { kind: 'waiting' };
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    console.error('[Supabase:searchOrJoinOnlineMatch]', msg, err);
    return {
      kind: 'error',
      error: `Terjadi kesalahan jaringan saat memulai pencarian lawan: ${msg}`,
    };
  }
}

export async function fetchOnlineMatchById(
  matchId: string
): Promise<OnlineMatchRow | null> {
  if (!isSupabaseAvailable() || !supabase) return null;

  try {
    const { data, error } = await supabase
      .from('online_matches')
      .select('*')
      .eq('id', matchId)
      .maybeSingle();

    if (error) {
      console.error('[Supabase:online_matches.select]', error.message, error);
      return null;
    }
    if (!data) return null;
    return data as OnlineMatchRow;
  } catch (err) {
    console.error('[Supabase:online_matches.select]', err);
    return null;
  }
}

export async function fetchMyQueueStatus(
  playerId: string
): Promise<MatchmakingQueueRow | null> {
  if (!isSupabaseAvailable() || !supabase) return null;

  try {
    const { data, error } = await supabase
      .from('matchmaking_queue')
      .select('*')
      .eq('player_id', playerId)
      .maybeSingle();

    if (error) {
      console.error('[Supabase:matchmaking_queue.poll]', error.message, error);
      return null;
    }
    if (!data) return null;
    return data as MatchmakingQueueRow;
  } catch (err) {
    console.error('[Supabase:matchmaking_queue.poll]', err);
    return null;
  }
}

export function subscribeToMatchmakingQueue(
  playerId: string,
  onMatched: (matchId: string) => void
): () => void {
  if (!supabase) return () => {};

  const channel: RealtimeChannel = supabase
    .channel(`queue:${playerId}`)
    .on(
      'postgres_changes',
      {
        event: '*',
        schema: 'public',
        table: 'matchmaking_queue',
        filter: `player_id=eq.${playerId}`,
      },
      (payload) => {
        const row = payload.new as Partial<MatchmakingQueueRow> | undefined;
        if (row && row.status === 'matched' && row.match_id) {
          onMatched(row.match_id);
        }
      }
    )
    .subscribe();

  return () => {
    supabase?.removeChannel(channel).catch(() => {});
  };
}

export async function cancelMatchmakingQueue(playerId: string): Promise<void> {
  if (!isSupabaseAvailable() || !supabase) return;

  try {
    await supabase.from('matchmaking_queue').delete().eq('player_id', playerId);
  } catch {
    // Ignore cleanup errors gracefully
  }
}

export async function createFriendOnlineRoom(params: {
  profile: ProfileProgressionState;
  rating: number;
  timeControl: TimeControlId;
}): Promise<
  | { ok: true; match: OnlineMatchRow }
  | { ok: false; error: string }
> {
  if (!isSupabaseAvailable() || !supabase) {
    return {
      ok: false,
      error:
        'Room online Play vs Friend membutuhkan koneksi internet dan konfigurasi Supabase aktif.',
    };
  }

  try {
    const syncRes = await upsertPlayerWithError(params.profile, params.rating);
    if (!syncRes.ok) {
      return {
        ok: false,
        error: `Gagal sinkronisasi profil ke players: ${syncRes.error ?? 'Unknown error'}`,
      };
    }

    const nowIso = new Date().toISOString();
    let created: OnlineMatchRow | null = null;
    let lastErrorMessage = 'Unknown error';

    // Retry once if random 6-char code collides
    for (let attempt = 0; attempt < 3; attempt += 1) {
      const roomCode = generateSixCharRoomCode();
      const { data, error } = await supabase
        .from('online_matches')
        .insert({
          mode: 'friend',
          coin_stake: 0,
          time_control: params.timeControl,
          room_code: roomCode,
          status: 'waiting_friend',
          white_player_id: params.profile.playerId,
          black_player_id: null,
          fen: START_FEN,
          last_move: null,
          turn: 'w',
          winner_color: null,
          end_reason: null,
          white_last_seen: nowIso,
          black_last_seen: null,
        })
        .select('*')
        .single();

      if (error) {
        lastErrorMessage = error.message;
        console.error('[Supabase:online_matches.createFriendRoom]', error.message, error);
      } else if (data) {
        created = data as OnlineMatchRow;
        break;
      }
    }

    if (!created) {
      return {
        ok: false,
        error: `Gagal membuat room kode teman: ${lastErrorMessage}`,
      };
    }

    return { ok: true, match: created };
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    console.error('[Supabase:online_matches.createFriendRoom]', msg, err);
    return {
      ok: false,
      error: `Terjadi gangguan jaringan saat membuat room: ${msg}`,
    };
  }
}

export async function joinFriendOnlineRoom(params: {
  roomCode: string;
  profile: ProfileProgressionState;
  rating: number;
}): Promise<
  | { ok: true; match: OnlineMatchRow; hostPlayer: PlayerRow | null }
  | { ok: false; error: string }
> {
  if (!isSupabaseAvailable() || !supabase) {
    return {
      ok: false,
      error:
        'Gabung room Play vs Friend membutuhkan koneksi internet dan konfigurasi Supabase aktif.',
    };
  }

  const normalized = params.roomCode.trim().toUpperCase();
  if (normalized.length !== 6) {
    return { ok: false, error: 'Masukkan kode room 6 karakter yang valid.' };
  }

  try {
    const syncRes = await upsertPlayerWithError(params.profile, params.rating);
    if (!syncRes.ok) {
      return {
        ok: false,
        error: `Gagal sinkronisasi profil ke players: ${syncRes.error ?? 'Unknown error'}`,
      };
    }

    const { data: roomData, error: findErr } = await supabase
      .from('online_matches')
      .select('*')
      .eq('room_code', normalized)
      .eq('mode', 'friend')
      .eq('status', 'waiting_friend')
      .maybeSingle();

    if (findErr) {
      console.error('[Supabase:online_matches.findFriendRoom]', findErr.message, findErr);
      return {
        ok: false,
        error: `Gagal mencari room: ${findErr.message}`,
      };
    }

    if (!roomData) {
      return {
        ok: false,
        error: 'Kode room tidak ditemukan, sudah penuh, atau sudah dimulai.',
      };
    }

    const target = roomData as OnlineMatchRow;
    if (target.white_player_id === params.profile.playerId) {
      return {
        ok: false,
        error: 'Tidak dapat bergabung ke room yang kamu buat sendiri.',
      };
    }

    const nowIso = new Date().toISOString();
    const { data: updated, error: updateErr } = await supabase
      .from('online_matches')
      .update({
        black_player_id: params.profile.playerId,
        black_last_seen: nowIso,
        status: 'active',
        updated_at: nowIso,
      })
      .eq('id', target.id)
      .eq('status', 'waiting_friend')
      .select('*')
      .maybeSingle();

    if (updateErr) {
      console.error('[Supabase:online_matches.joinFriendRoom]', updateErr.message, updateErr);
      return {
        ok: false,
        error: `Gagal bergabung ke room: ${updateErr.message}`,
      };
    }

    if (!updated) {
      return {
        ok: false,
        error: 'Room sudah diambil pemain lain atau dibatalkan host.',
      };
    }

    const matchRow = updated as OnlineMatchRow;
    const hostPlayer = matchRow.white_player_id
      ? await fetchPlayerById(matchRow.white_player_id)
      : null;

    return { ok: true, match: matchRow, hostPlayer };
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    console.error('[Supabase:online_matches.joinFriendRoom]', msg, err);
    return {
      ok: false,
      error: `Terjadi gangguan jaringan saat gabung room: ${msg}`,
    };
  }
}

export async function updateFriendRoomTimeControl(
  matchId: string,
  timeControl: TimeControlId
): Promise<boolean> {
  if (!isSupabaseAvailable() || !supabase) return false;

  try {
    const { error } = await supabase
      .from('online_matches')
      .update({
        time_control: timeControl,
        updated_at: new Date().toISOString(),
      })
      .eq('id', matchId)
      .eq('status', 'waiting_friend');

    if (error) {
      console.error('[Supabase:online_matches.updateTimeControl]', error.message, error);
      return false;
    }
    return true;
  } catch (err) {
    console.error('[Supabase:online_matches.updateTimeControl]', err);
    return false;
  }
}

export async function cancelFriendOnlineRoom(matchId: string): Promise<void> {
  if (!isSupabaseAvailable() || !supabase) return;

  try {
    const { error } = await supabase
      .from('online_matches')
      .update({
        status: 'cancelled',
        end_reason: 'host_cancelled',
        updated_at: new Date().toISOString(),
      })
      .eq('id', matchId)
      .eq('status', 'waiting_friend');

    if (error) {
      console.error('[Supabase:online_matches.cancelFriendRoom]', error.message, error);
    }
  } catch (err) {
    console.error('[Supabase:online_matches.cancelFriendRoom]', err);
  }
}

export async function rematchFriendOnlineRoom(
  previousMatch: OnlineMatchRow
): Promise<OnlineMatchRow | null> {
  if (!isSupabaseAvailable() || !supabase) return null;

  try {
    const nowIso = new Date().toISOString();
    // Auto-swap Putih <-> Hitam for rematch on the same room
    const { data, error } = await supabase
      .from('online_matches')
      .update({
        white_player_id: previousMatch.black_player_id,
        black_player_id: previousMatch.white_player_id,
        status: 'active',
        fen: START_FEN,
        last_move: null,
        turn: 'w',
        winner_color: null,
        end_reason: null,
        white_last_seen: nowIso,
        black_last_seen: nowIso,
        updated_at: nowIso,
      })
      .eq('id', previousMatch.id)
      .select('*')
      .maybeSingle();

    if (error) {
      console.error('[Supabase:online_matches.rematchFriendRoom]', error.message, error);
      return null;
    }
    if (!data) return null;
    return data as OnlineMatchRow;
  } catch (err) {
    console.error('[Supabase:online_matches.rematchFriendRoom]', err);
    return null;
  }
}

export type OnlineBroadcastEvent =
  | { type: 'chat'; sender: Color; text: string }
  | { type: 'draw_offer'; from: Color }
  | { type: 'draw_accept'; by: Color }
  | { type: 'draw_reject'; by: Color };

export function subscribeOnlineMatch(params: {
  matchId: string;
  onRowUpdate: (row: OnlineMatchRow) => void;
  onBroadcastEvent?: (event: OnlineBroadcastEvent) => void;
}): {
  sendBroadcast: (event: OnlineBroadcastEvent) => void;
  unsubscribe: () => void;
} {
  if (!supabase) {
    return {
      sendBroadcast: () => {},
      unsubscribe: () => {},
    };
  }

  const channel: RealtimeChannel = supabase
    .channel(`online_match:${params.matchId}`)
    .on(
      'postgres_changes',
      {
        event: 'UPDATE',
        schema: 'public',
        table: 'online_matches',
        filter: `id=eq.${params.matchId}`,
      },
      (payload) => {
        if (payload.new) {
          params.onRowUpdate(payload.new as OnlineMatchRow);
        }
      }
    )
    .on('broadcast', { event: 'match_event' }, (payload) => {
      if (params.onBroadcastEvent && payload.payload) {
        params.onBroadcastEvent(payload.payload as OnlineBroadcastEvent);
      }
    })
    .subscribe();

  return {
    sendBroadcast: (event: OnlineBroadcastEvent) => {
      channel
        .send({
          type: 'broadcast',
          event: 'match_event',
          payload: event,
        })
        .catch(() => {});
    },
    unsubscribe: () => {
      supabase?.removeChannel(channel).catch(() => {});
    },
  };
}

export async function pushOnlineMatchMove(params: {
  matchId: string;
  fen: string;
  lastMove: LastMovePayload;
  turn: Color;
  result: MatchResult;
}): Promise<boolean> {
  if (!isSupabaseAvailable() || !supabase) return false;

  try {
    const updatePayload: Partial<OnlineMatchRow> = {
      fen: params.fen,
      last_move: params.lastMove,
      turn: params.turn,
      updated_at: new Date().toISOString(),
    };

    if (params.result.status === 'checkmate') {
      updatePayload.status = 'finished';
      updatePayload.winner_color = params.result.winner;
      updatePayload.end_reason = 'checkmate';
    } else if (params.result.status === 'draw') {
      updatePayload.status = 'finished';
      updatePayload.winner_color = null;
      updatePayload.end_reason = params.result.reason;
    }

    const { error } = await supabase
      .from('online_matches')
      .update(updatePayload)
      .eq('id', params.matchId);

    if (error) {
      console.error('[Supabase:online_matches.pushMove]', error.message, error);
      return false;
    }
    return true;
  } catch (err) {
    console.error('[Supabase:online_matches.pushMove]', err);
    return false;
  }
}

export async function pushOnlineMatchFinish(params: {
  matchId: string;
  winnerColor: Color | null;
  endReason: string;
}): Promise<boolean> {
  if (!isSupabaseAvailable() || !supabase) return false;

  try {
    const { error } = await supabase
      .from('online_matches')
      .update({
        status: 'finished',
        winner_color: params.winnerColor,
        end_reason: params.endReason,
        updated_at: new Date().toISOString(),
      })
      .eq('id', params.matchId)
      .neq('status', 'finished');

    if (error) {
      console.error('[Supabase:online_matches.pushFinish]', error.message, error);
      return false;
    }
    return true;
  } catch (err) {
    console.error('[Supabase:online_matches.pushFinish]', err);
    return false;
  }
}

export async function sendOnlineMatchHeartbeat(params: {
  matchId: string;
  color: Color;
}): Promise<void> {
  if (!isSupabaseAvailable() || !supabase) return;

  try {
    const nowIso = new Date().toISOString();
    const payload =
      params.color === 'w'
        ? { white_last_seen: nowIso }
        : { black_last_seen: nowIso };

    const { error } = await supabase
      .from('online_matches')
      .update(payload)
      .eq('id', params.matchId)
      .eq('status', 'active');

    if (error) {
      console.error('[Supabase:online_matches.heartbeat]', error.message, error);
    }
  } catch (err) {
    console.error('[Supabase:online_matches.heartbeat]', err);
  }
}
