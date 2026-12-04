import type { RealtimeChannel } from '@supabase/supabase-js';
import type { OnlineMatchMode } from '../engine/ai';
import type { MatchResult } from '../engine/matchState';
import type { Color, Square, TimeControlId } from '../engine/rules';
import { START_FEN } from '../engine/rules';
import { getEffectiveActiveTitle } from '../features/profileProgression';
import type { ProfileProgressionState } from '../features/profileProgression';
import { getTranslations } from '../translations';
import type {
  AppLanguage,
  CheckInTranslations,
  MatchResultTranslations,
  ShopTranslations,
} from '../translations';
import {
  APP_VERSION_CODE,
  isSupabaseAvailable,
  supabase,
} from './supabase';
import type {
  AppReleaseRow,
  LastMovePayload,
  LeaderboardEntryRow,
  LeaderboardSortBy,
  MatchmakingQueueRow,
  OnlineMatchRow,
  PlayerRow,
} from './supabase';

const FRIEND_CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

function generateSixCharRoomCode(): string {
  const len = FRIEND_CODE_ALPHABET.length;
  const cryptoApi = typeof globalThis !== 'undefined' ? globalThis.crypto : undefined;
  let code = '';

  if (cryptoApi && typeof cryptoApi.getRandomValues === 'function') {
    const bytes = new Uint8Array(6);
    cryptoApi.getRandomValues(bytes);
    for (let i = 0; i < 6; i += 1) {
      code += FRIEND_CODE_ALPHABET[bytes[i] % len];
    }
    return code;
  }

  for (let i = 0; i < 6; i += 1) {
    code += FRIEND_CODE_ALPHABET[Math.floor(Math.random() * len)];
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

function getProfileSyncSignature(
  profile: ProfileProgressionState,
  rating: number
): string {
  const activeTitle = getEffectiveActiveTitle(rating, profile);
  return `${profile.playerId}\0${profile.playerName.trim()}\0${activeTitle}`;
}

let lastSyncedProfileSignature: string | null = null;

export function hasUnsyncedProfileChanges(
  profile: ProfileProgressionState,
  rating: number
): boolean {
  return getProfileSyncSignature(profile, rating) !== lastSyncedProfileSignature;
}

async function upsertPlayerWithError(
  profile: ProfileProgressionState,
  rating: number,
  options?: { force?: boolean }
): Promise<{ ok: boolean; error?: string; player?: PlayerRow }> {
  if (!isSupabaseAvailable() || !supabase) {
    return { ok: false, error: 'Supabase belum aktif atau perangkat offline.' };
  }

  const syncSignature = getProfileSyncSignature(profile, rating);
  if (!options?.force && syncSignature === lastSyncedProfileSignature) {
    return { ok: true };
  }

  try {
    const { data, error } = await supabase.rpc('sync_player_profile', {
      p_player_id: profile.playerId,
      p_username: profile.playerName,
      p_active_title: getEffectiveActiveTitle(rating, profile),
    });

    if (error) {
      console.error('[Supabase:rpc.sync_player_profile]', error.message, error);
      return { ok: false, error: error.message };
    }

    lastSyncedProfileSignature = syncSignature;
    const rawPlayer = data ? (data as PlayerRow) : undefined;
    const player: PlayerRow | undefined = rawPlayer
      ? {
          ...rawPlayer,
          ...(typeof rawPlayer.coins === 'number' && Number.isFinite(rawPlayer.coins)
            ? { coins: rawPlayer.coins }
            : {}),
        }
      : undefined;

    return {
      ok: true,
      player,
    };
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    console.error('[Supabase:rpc.sync_player_profile]', msg, err);
    return { ok: false, error: msg };
  }
}

export async function syncPlayerProfile(
  profile: ProfileProgressionState,
  rating: number,
  options?: { force?: boolean }
): Promise<PlayerRow | null> {
  const res = await upsertPlayerWithError(profile, rating, options);
  return res.player ?? null;
}

export async function syncPlayerToSupabase(
  profile: ProfileProgressionState,
  rating: number,
  options?: { force?: boolean }
): Promise<boolean> {
  const res = await upsertPlayerWithError(profile, rating, options);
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
  topPlayers: LeaderboardEntryRow[];
  currentPlayerEntry: LeaderboardEntryRow | null;
  currentPlayerRank: number | null;
}

export async function fetchLeaderboardData(params: {
  sortBy: LeaderboardSortBy;
  currentPlayerId: string;
  limit?: number;
  language?: AppLanguage;
}): Promise<LeaderboardResponse> {
  const t = getTranslations(params.language).leaderboard;

  if (!isSupabaseAvailable() || !supabase) {
    return {
      ok: false,
      offlineOrUnconfigured: true,
      error: t.offlineError,
      topPlayers: [],
      currentPlayerEntry: null,
      currentPlayerRank: null,
    };
  }

  const limit = params.limit ?? 50;

  try {
    const { data, error } = await supabase.rpc('get_leaderboard', {
      p_sort_by: params.sortBy,
      p_limit: limit,
      p_player_id: params.currentPlayerId,
    });

    if (error) {
      console.error('[Supabase:rpc.get_leaderboard]', error.message, error);
      return {
        ok: false,
        error: `${t.loadErrorPrefix}: ${error.message}`,
        topPlayers: [],
        currentPlayerEntry: null,
        currentPlayerRank: null,
      };
    }

    const rows = (Array.isArray(data) ? data : []) as LeaderboardEntryRow[];
    const topPlayers = rows.filter((row) => row.rank <= limit).slice(0, limit);
    const currentPlayerEntry =
      rows.find(
        (row) => row.is_current_user || row.player_id === params.currentPlayerId
      ) ?? null;

    return {
      ok: true,
      topPlayers,
      currentPlayerEntry,
      currentPlayerRank: currentPlayerEntry ? currentPlayerEntry.rank : null,
    };
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    console.error('[Supabase:rpc.get_leaderboard]', msg, err);
    return {
      ok: false,
      error: `${t.networkErrorPrefix}: ${msg}`,
      topPlayers: [],
      currentPlayerEntry: null,
      currentPlayerRank: null,
    };
  }
}

export type ClaimCheckInErrorCode =
  | 'cooldown_24h'
  | 'not_eligible'
  | 'offline'
  | 'unknown';

export interface ClaimCheckInResponse {
  ok: boolean;
  offlineOrUnconfigured?: boolean;
  error?: string;
  errorCode?: ClaimCheckInErrorCode;
  coins?: number;
  reward?: number;
  claimedAt?: string;
  day?: number;
}

interface RawClaimCheckInRow {
  ok?: boolean;
  success?: boolean;
  error?: string;
  message?: string;
  coins?: number;
  reward?: number;
  reward_coins?: number;
  claimed_at?: string;
  last_checkin_at?: string;
  day?: number;
  checkin_day?: number;
}

function classifyCheckInError(
  rawMessage: string,
  t: CheckInTranslations
): { errorCode: ClaimCheckInErrorCode; error: string } {
  const msg = rawMessage.trim();
  if (
    /24\s*(jam|hours?|hrs?)|cooldown|belum\s*24|wait|tunggu|terlalu\s*cepat|too\s*soon|not\s*yet/i.test(
      msg
    )
  ) {
    return { errorCode: 'cooldown_24h', error: t.errors.cooldown24h };
  }
  if (
    /already\s*claim|sudah\s*(di)?(klaim|ambil)|not\s*eligib|tidak\s*memenuhi\s*syarat|belum\s*memenuhi\s*syarat|ineligib/i.test(
      msg
    )
  ) {
    return { errorCode: 'not_eligible', error: t.errors.notEligible };
  }
  return { errorCode: 'unknown', error: t.errors.generic };
}

export async function claimCheckInReward(params: {
  profile: ProfileProgressionState;
  rating: number;
  language?: AppLanguage;
}): Promise<ClaimCheckInResponse> {
  const t = getTranslations(params.language).checkIn;

  if (!isSupabaseAvailable() || !supabase) {
    return {
      ok: false,
      offlineOrUnconfigured: true,
      errorCode: 'offline',
      error: t.errors.offline,
    };
  }

  try {
    if (hasUnsyncedProfileChanges(params.profile, params.rating)) {
      await syncPlayerProfile(params.profile, params.rating);
    }

    const { data, error } = await supabase.rpc('claim_checkin', {
      p_player_id: params.profile.playerId,
    });

    if (error) {
      console.error('[Supabase:rpc.claim_checkin]', error.message, error);
      const classified = classifyCheckInError(error.message ?? '', t);
      return {
        ok: false,
        errorCode: classified.errorCode,
        error: classified.error,
      };
    }

    const row = (Array.isArray(data) ? data[0] : data) as
      | RawClaimCheckInRow
      | null
      | undefined;

    if (!row) {
      return {
        ok: false,
        errorCode: 'unknown',
        error: t.errors.generic,
      };
    }

    if (row.ok === false || row.success === false) {
      const classified = classifyCheckInError(
        row.error ?? row.message ?? '',
        t
      );
      return {
        ok: false,
        errorCode: classified.errorCode,
        error: classified.error,
      };
    }

    const coins =
      typeof row.coins === 'number' && Number.isFinite(row.coins)
        ? Math.max(0, Math.floor(row.coins))
        : undefined;
    const rawReward =
      typeof row.reward === 'number' && Number.isFinite(row.reward)
        ? row.reward
        : row.reward_coins;
    const reward =
      typeof rawReward === 'number' && Number.isFinite(rawReward)
        ? Math.max(0, Math.floor(rawReward))
        : undefined;
    const claimedAt =
      typeof row.claimed_at === 'string' && row.claimed_at.trim().length > 0
        ? row.claimed_at
        : typeof row.last_checkin_at === 'string' &&
          row.last_checkin_at.trim().length > 0
        ? row.last_checkin_at
        : undefined;
    const rawDay =
      typeof row.day === 'number' && Number.isFinite(row.day)
        ? row.day
        : row.checkin_day;
    const day =
      typeof rawDay === 'number' && Number.isFinite(rawDay)
        ? Math.max(1, Math.min(7, Math.floor(rawDay)))
        : undefined;

    if (coins === undefined) {
      return {
        ok: false,
        errorCode: 'unknown',
        error: t.errors.generic,
      };
    }

    return {
      ok: true,
      coins,
      reward: reward ?? 0,
      claimedAt: claimedAt ?? new Date().toISOString(),
      day,
    };
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    console.error('[Supabase:rpc.claim_checkin]', msg, err);
    const classified = classifyCheckInError(msg, t);
    return {
      ok: false,
      errorCode: classified.errorCode,
      error: classified.error,
    };
  }
}

export type BuyItemErrorCode =
  | 'insufficient_coins'
  | 'item_unavailable'
  | 'offline'
  | 'unknown';

export interface BuyItemResponse {
  ok: boolean;
  offlineOrUnconfigured?: boolean;
  error?: string;
  errorCode?: BuyItemErrorCode;
  coins?: number;
  itemId?: string;
  alreadyOwned?: boolean;
  ownedSkins?: string[];
}

interface RawBuyItemRow {
  ok?: boolean;
  success?: boolean;
  error?: string;
  message?: string;
  coins?: number;
  item_id?: string;
  already_owned?: boolean;
  owned_skins?: unknown;
}

function classifyBuyItemError(
  rawMessage: string,
  t: ShopTranslations
): { errorCode: BuyItemErrorCode; error: string } {
  const msg = rawMessage.trim();
  if (
    /insufficient|not\s*enough|balance\s*too\s*low|koin\s*tidak\s*cukup|saldo\s*tidak\s*cukup|kurang/i.test(
      msg
    )
  ) {
    return { errorCode: 'insufficient_coins', error: t.errors.insufficientCoins };
  }
  if (
    /not\s*found|unavailable|inactive|disabled|not\s*for\s*sale|invalid\s*item|unknown\s*item|tidak\s*(tersedia|ditemukan|aktif)/i.test(
      msg
    )
  ) {
    return { errorCode: 'item_unavailable', error: t.errors.itemUnavailable };
  }
  if (/failed\s*to\s*fetch|network\s*error|offline|timeout/i.test(msg)) {
    return { errorCode: 'offline', error: t.errors.offline };
  }
  return { errorCode: 'unknown', error: t.errors.generic };
}

export async function buyShopItem(params: {
  profile: ProfileProgressionState;
  rating: number;
  itemId: string;
  language?: AppLanguage;
}): Promise<BuyItemResponse> {
  const t = getTranslations(params.language).shop;

  if (!isSupabaseAvailable() || !supabase) {
    return {
      ok: false,
      offlineOrUnconfigured: true,
      errorCode: 'offline',
      error: t.errors.offline,
    };
  }

  try {
    if (hasUnsyncedProfileChanges(params.profile, params.rating)) {
      await syncPlayerProfile(params.profile, params.rating);
    }

    const { data, error } = await supabase.rpc('buy_item', {
      p_player_id: params.profile.playerId,
      p_item_id: params.itemId,
    });

    if (error) {
      console.error('[Supabase:rpc.buy_item]', error.message, error);
      const classified = classifyBuyItemError(error.message ?? '', t);
      return {
        ok: false,
        errorCode: classified.errorCode,
        error: classified.error,
      };
    }

    const row = (Array.isArray(data) ? data[0] : data) as
      | RawBuyItemRow
      | null
      | undefined;

    if (!row) {
      return {
        ok: false,
        errorCode: 'unknown',
        error: t.errors.generic,
      };
    }

    if (row.ok === false || row.success === false) {
      const classified = classifyBuyItemError(
        row.error ?? row.message ?? '',
        t
      );
      return {
        ok: false,
        errorCode: classified.errorCode,
        error: classified.error,
      };
    }

    const coins =
      typeof row.coins === 'number' && Number.isFinite(row.coins)
        ? Math.max(0, Math.floor(row.coins))
        : undefined;
    const itemId =
      typeof row.item_id === 'string' && row.item_id.trim().length > 0
        ? row.item_id.trim()
        : params.itemId;
    const alreadyOwned = Boolean(row.already_owned);
    const ownedSkins = Array.isArray(row.owned_skins)
      ? row.owned_skins.filter(
          (entry): entry is string =>
            typeof entry === 'string' && entry.trim().length > 0
        )
      : undefined;

    if (coins === undefined) {
      return {
        ok: false,
        errorCode: 'unknown',
        error: t.errors.generic,
      };
    }

    return {
      ok: true,
      coins,
      itemId,
      alreadyOwned,
      ownedSkins,
    };
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    console.error('[Supabase:rpc.buy_item]', msg, err);
    const classified = classifyBuyItemError(msg, t);
    return {
      ok: false,
      errorCode: classified.errorCode,
      error: classified.error,
    };
  }
}

export type SettleMatchOutcome = 'win' | 'draw' | 'loss';

export type SettleMatchCoinsErrorCode =
  | 'offline'
  | 'not_eligible'
  | 'unknown';

export interface SettleMatchCoinsResponse {
  ok: boolean;
  offlineOrUnconfigured?: boolean;
  error?: string;
  errorCode?: SettleMatchCoinsErrorCode;
  coins?: number;
  reward?: number;
  alreadyClaimed?: boolean;
}

interface RawSettleMatchCoinsRow {
  ok?: boolean;
  success?: boolean;
  error?: string;
  message?: string;
  coins?: number;
  reward?: number;
  reward_coins?: number;
  already_claimed?: boolean;
}

function classifySettleMatchError(
  rawMessage: string,
  t: MatchResultTranslations
): { errorCode: SettleMatchCoinsErrorCode; error: string } {
  const msg = rawMessage.trim();
  if (/failed\s*to\s*fetch|network\s*error|offline|timeout/i.test(msg)) {
    return { errorCode: 'offline', error: t.errors.offline };
  }
  if (
    /not\s*eligib|tidak\s*memenuhi\s*syarat|invalid\s*(outcome|match)|match\s*not\s*found|not\s*a\s*participant|bukan\s*peserta/i.test(
      msg
    )
  ) {
    return { errorCode: 'not_eligible', error: t.errors.notEligible };
  }
  return { errorCode: 'unknown', error: t.errors.generic };
}

export async function settleMatchCoins(params: {
  profile: ProfileProgressionState;
  rating: number;
  matchId: string;
  outcome: SettleMatchOutcome;
  language?: AppLanguage;
}): Promise<SettleMatchCoinsResponse> {
  const t = getTranslations(params.language).matchResult;

  if (!isSupabaseAvailable() || !supabase) {
    return {
      ok: false,
      offlineOrUnconfigured: true,
      errorCode: 'offline',
      error: t.errors.offline,
    };
  }

  const trimmedMatchId = params.matchId.trim();
  if (!trimmedMatchId) {
    return {
      ok: false,
      errorCode: 'not_eligible',
      error: t.errors.notEligible,
    };
  }

  try {
    if (hasUnsyncedProfileChanges(params.profile, params.rating)) {
      await syncPlayerProfile(params.profile, params.rating);
    }

    const { data, error } = await supabase.rpc('settle_match_coins', {
      p_player_id: params.profile.playerId,
      p_match_id: trimmedMatchId,
      p_outcome: params.outcome,
    });

    if (error) {
      console.error('[Supabase:rpc.settle_match_coins]', error.message, error);
      const classified = classifySettleMatchError(error.message ?? '', t);
      return {
        ok: false,
        errorCode: classified.errorCode,
        error: classified.error,
      };
    }

    const row = (Array.isArray(data) ? data[0] : data) as
      | RawSettleMatchCoinsRow
      | null
      | undefined;

    if (!row) {
      return {
        ok: false,
        errorCode: 'unknown',
        error: t.errors.generic,
      };
    }

    if (row.ok === false || row.success === false) {
      const classified = classifySettleMatchError(
        row.error ?? row.message ?? '',
        t
      );
      return {
        ok: false,
        errorCode: classified.errorCode,
        error: classified.error,
      };
    }

    const coins =
      typeof row.coins === 'number' && Number.isFinite(row.coins)
        ? Math.max(0, Math.floor(row.coins))
        : undefined;
    const rawReward =
      typeof row.reward === 'number' && Number.isFinite(row.reward)
        ? row.reward
        : row.reward_coins;
    const reward =
      typeof rawReward === 'number' && Number.isFinite(rawReward)
        ? Math.max(0, Math.floor(rawReward))
        : 0;
    const alreadyClaimed = Boolean(row.already_claimed);

    if (coins === undefined) {
      return {
        ok: false,
        errorCode: 'unknown',
        error: t.errors.generic,
      };
    }

    return {
      ok: true,
      coins,
      reward,
      alreadyClaimed,
    };
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    console.error('[Supabase:rpc.settle_match_coins]', msg, err);
    const classified = classifySettleMatchError(msg, t);
    return {
      ok: false,
      errorCode: classified.errorCode,
      error: classified.error,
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
    // a. Ensure profile is synced (no-op if unchanged since last sync) in parallel with searching waiting opponents
    const [syncRes, waitingResult] = await Promise.all([
      upsertPlayerWithError(profile, rating),
      supabase
        .from('matchmaking_queue')
        .select('*')
        .eq('status', 'waiting')
        .eq('mode', mode)
        .eq('coin_stake', stake)
        .neq('player_id', profile.playerId)
        .order('created_at', { ascending: true })
        .limit(5),
    ]);

    if (!syncRes.ok) {
      return {
        kind: 'error',
        error: `Gagal sinkronisasi profil ke players: ${syncRes.error ?? 'Unknown error'}`,
      };
    }

    const { data: waitingList, error: queryError } = waitingResult;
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
      // b. Randomize White/Black fairly and create online_matches row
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

      // Atomically claim the waiting opponent row while fetching their profile & clearing any stale self queue entry
      const [claimRes, opponentProfile, selfCleanRes] = await Promise.all([
        supabase
          .from('matchmaking_queue')
          .update({
            status: 'matched',
            match_id: matchRow.id,
            updated_at: nowIso,
          })
          .eq('player_id', opponentRow.player_id)
          .eq('status', 'waiting')
          .select('*')
          .maybeSingle(),
        fetchPlayerById(opponentRow.player_id),
        supabase
          .from('matchmaking_queue')
          .delete()
          .eq('player_id', profile.playerId),
      ]);

      if (selfCleanRes.error) {
        console.error(
          '[Supabase:matchmaking_queue.delete]',
          selfCleanRes.error.message,
          selfCleanRes.error
        );
      }

      const { data: claimedQueue, error: claimErr } = claimRes;
      if (claimErr) {
        console.error('[Supabase:matchmaking_queue.update]', claimErr.message, claimErr);
      }

      if (!claimErr && claimedQueue) {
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

    // c. No opponent found -> upsert self into matchmaking_queue with status = 'waiting'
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

    // Retry only when random 6-char room_code hits unique_violation (23505)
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
        if (error.code === '23505') {
          continue;
        }
        break;
      }

      if (data) {
        created = data as OnlineMatchRow;
      }
      break;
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
  previousMatch: OnlineMatchRow,
  playerId: string
): Promise<OnlineMatchRow | null> {
  if (!isSupabaseAvailable() || !supabase) return null;

  try {
    // Auto-swap Putih <-> Hitam for rematch on the server
    const { data, error } = await supabase.rpc('rematch_friend_online_room', {
      p_match_id: previousMatch.id,
      p_player_id: playerId,
    });

    if (error) {
      console.error('[Supabase:rpc.rematch_friend_online_room]', error.message, error);
      return null;
    }
    if (!data) return null;
    return data as OnlineMatchRow;
  } catch (err) {
    console.error('[Supabase:rpc.rematch_friend_online_room]', err);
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
  playerId: string;
  onRowUpdate: (row: OnlineMatchRow) => void;
  onBroadcastEvent?: (event: OnlineBroadcastEvent) => void;
  onOpponentPresenceChange?: (isPresent: boolean) => void;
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

  const channel: RealtimeChannel = supabase.channel(`online_match:${params.matchId}`, {
    config: {
      presence: {
        key: params.playerId,
      },
    },
  });

  const syncOpponentPresence = () => {
    if (!params.onOpponentPresenceChange) return;
    const state = channel.presenceState();
    const hasOpponent = Object.keys(state).some((key) => key !== params.playerId);
    params.onOpponentPresenceChange(hasOpponent);
  };

  channel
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
    .on('presence', { event: 'sync' }, syncOpponentPresence)
    .on('presence', { event: 'join' }, syncOpponentPresence)
    .on('presence', { event: 'leave' }, syncOpponentPresence)
    .subscribe((status) => {
      if (status === 'SUBSCRIBED') {
        void channel
          .track({
            player_id: params.playerId,
            online_at: new Date().toISOString(),
          })
          .catch(() => {});
      }
    });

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
      void channel.untrack().catch(() => {});
      supabase?.removeChannel(channel).catch(() => {});
    },
  };
}

export async function pushOnlineMatchMove(params: {
  matchId: string;
  playerId: string;
  fen: string;
  lastMove: LastMovePayload;
  turn: Color;
  result: MatchResult;
}): Promise<boolean> {
  if (!isSupabaseAvailable() || !supabase) return false;

  try {
    let resultStatus: 'playing' | 'checkmate' | 'draw' = 'playing';
    let winnerColor: Color | null = null;
    let endReason: string | null = null;

    if (params.result.status === 'checkmate') {
      resultStatus = 'checkmate';
      winnerColor = params.result.winner;
      endReason = 'checkmate';
    } else if (params.result.status === 'draw') {
      resultStatus = 'draw';
      winnerColor = null;
      endReason = params.result.reason;
    }

    const { error } = await supabase.rpc('submit_online_match_move', {
      p_match_id: params.matchId,
      p_player_id: params.playerId,
      p_fen: params.fen,
      p_last_move: params.lastMove,
      p_next_turn: params.turn,
      p_result_status: resultStatus,
      p_winner_color: winnerColor,
      p_end_reason: endReason,
    });

    if (error) {
      console.error('[Supabase:rpc.submit_online_match_move]', error.message, error);
      return false;
    }
    return true;
  } catch (err) {
    console.error('[Supabase:rpc.submit_online_match_move]', err);
    return false;
  }
}

export async function pushOnlineMatchFinish(params: {
  matchId: string;
  playerId: string;
  /** Derived authoritatively by server RPC; kept optional for caller clarity */
  winnerColor?: Color | null;
  endReason: string;
}): Promise<boolean> {
  if (!isSupabaseAvailable() || !supabase) return false;

  try {
    const { error } = await supabase.rpc('finish_online_match', {
      p_match_id: params.matchId,
      p_player_id: params.playerId,
      p_end_reason: params.endReason,
    });

    if (error) {
      console.error('[Supabase:rpc.finish_online_match]', error.message, error);
      return false;
    }
    return true;
  } catch (err) {
    console.error('[Supabase:rpc.finish_online_match]', err);
    return false;
  }
}
