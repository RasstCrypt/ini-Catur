import type { BotLevel, GameMode, OnlineMatchMode } from '../../engine/ai';
import type {
  PlayerEconomyState,
  RankedStake,
  RankedTimeControlId,
} from '../../engine/economyRating';
import type { DrawOfferState, MatchResult, ResignConfirmState } from '../../engine/matchState';
import type { Color, TimeControlId } from '../../engine/rules';
import type { FriendsRoom } from '../../features/friendsLobby';
import type { HomePopupType, SimulatedAdPurpose } from '../../features/homeQueueEconomy';
import { SAFETY_NET_REWARD_COINS } from '../../features/homeQueueEconomy';
import { AdWatchModal } from '../../features/homeQueueEconomy/AdWatchModal';
import { AppUpdateModal } from '../../features/homeQueueEconomy/AppUpdateModal';
import { EventModal } from '../../features/homeQueueEconomy/EventModal';
import { HomePopupQueueModal } from '../../features/homeQueueEconomy/HomePopupQueueModal';
import type { ResolvedNameDisplay, ProfileProgressionState } from '../../features/profileProgression';
import { LeaderboardModal } from '../../features/profileProgression/LeaderboardModal';
import { ProfileModal } from '../../features/profileProgression/ProfileModal';
import type { RankedMatchSession } from '../../features/rankedMatchmaking';
import { MatchmakingModal } from '../../features/rankedMatchmaking/MatchmakingModal';
import { OnlineModeSelectModal } from '../../features/rankedMatchmaking/OnlineModeSelectModal';
import { VsScreenOverlay } from '../../features/rankedMatchmaking/VsScreenOverlay';
import type {
  CosmeticSlot,
  InventoryState,
  PieceSkinPalette,
  ShopAdsState,
} from '../../features/shopInventory';
import { SHOP_AD_REWARD_COINS } from '../../features/shopInventory';
import { InventoryModal } from '../../features/shopInventory/InventoryModal';
import { ShopModal } from '../../features/shopInventory/ShopModal';
import { FriendsLobbyModal } from '../../features/friendsLobby/FriendsLobbyModal';
import type { LeaderboardEntryRow, LeaderboardSortBy } from '../../lib/supabase';
import type { AppUpdateInfo } from '../../lib/supabaseService';
import { VsAiSetupModal } from '../match/VsAiSetupModal';
import { QuickChatPanel } from '../quickChat/QuickChatPanel';
import { DrawOfferModal } from './DrawOfferModal';
import { GameResultModal } from './GameResultModal';
import type { OnlineMatchSummary } from './GameResultModal';
import { RankedExitModal } from './RankedExitModal';
import { ResignModal } from './ResignModal';

interface AppModalsProps {
  activeScreen: 'home' | 'game';
  gameMode: GameMode;
  isPlaying: boolean;
  isOnlineMode: boolean;
  isOnlineRealtimeMatch: boolean;
  localPlayer: Color;
  botLevel: BotLevel;
  humanColor: Color;
  timeMode: TimeControlId;
  easyAutoPromoteQueen: boolean;
  wniChatEnabled: boolean;
  economy: PlayerEconomyState;
  profile: ProfileProgressionState;
  inventory: InventoryState;
  shopAds: ShopAdsState;
  todayWibDate: string;
  effectiveNowMs: number;
  vipActive: boolean;
  legendActive: boolean;
  effectiveActiveTitle: string;
  localNameDisplay: ResolvedNameDisplay;
  rankedOpponentDisplay: ResolvedNameDisplay | undefined;
  equippedPiece: PieceSkinPalette;
  checkInStatus: {
    canClaimToday: boolean;
    nextDayIndex: number;
    rewardCoins: number;
    wasResetForMissedDay: boolean;
  };
  isClaimingCheckIn: boolean;
  checkInError: string | null;
  lastClaimedCheckInReward: number | null;
  activeHomePopup: HomePopupType | null;
  homePopupQueueLength: number;
  adWatchPurpose: SimulatedAdPurpose | null;
  isShopOpen: boolean;
  buyingItemId: string | null;
  shopError: string | null;
  shopNotice: string | null;
  isInventoryOpen: boolean;
  isProfileOpen: boolean;
  isLeaderboardOpen: boolean;
  leaderboardSortBy: LeaderboardSortBy;
  leaderboardLoading: boolean;
  leaderboardError: string | null;
  leaderboardTopPlayers: LeaderboardEntryRow[];
  leaderboardSelfEntry: LeaderboardEntryRow | null;
  leaderboardSelfRank: number | null;
  appUpdateInfo: AppUpdateInfo | null;
  isEventModalOpen: boolean;
  isSetupOpen: boolean;
  isFriendsModalOpen: boolean;
  friendsRoom: FriendsRoom | null;
  friendsNotice: string | null;
  isFriendsBusy: boolean;
  nextFriendsColor: Color | undefined;
  isOnlineModeSelectOpen: boolean;
  isMatchmakingOpen: boolean;
  rankedSession: RankedMatchSession;
  rankedSummary: OnlineMatchSummary | null;
  drawOffer: DrawOfferState | null;
  resignConfirm: ResignConfirmState | null;
  isRankedExitConfirmOpen: boolean;
  isChatOpen: boolean;
  chatSentCount: number;
  chatCooldownSec: number;
  resultModalDelayed: boolean;
  effectiveResult: MatchResult;
  onSafetyNetWatchAd: () => void;
  onSafetyNetLater: () => void;
  onVipExtend: () => void;
  onVipLater: () => void;
  onClaimWelcome: () => void;
  onClaimDailyCheckIn: () => void;
  onCheckInLater: () => void;
  onCompleteAdWatch: () => void;
  onBuyCosmetic: (slot: CosmeticSlot, itemId: string) => void;
  onBuySupporter: () => void;
  onWatchShopAd: () => void;
  onCloseShop: () => void;
  onEquipCosmetic: (slot: CosmeticSlot, itemId: string) => void;
  onCloseInventory: () => void;
  onUpdateUsername: (nextUsername: string) => void;
  onSelectTitle: (titleId: ProfileProgressionState['activeTitleId']) => void;
  onToggleLegendRgb: () => void;
  onSelectPreferredNameColor: (
    color: ProfileProgressionState['displaySettings']['preferredNameColor']
  ) => void;
  onToggleDisableOpponentRgb: () => void;
  onCloseProfile: () => void;
  onChangeLeaderboardSort: (sortBy: LeaderboardSortBy) => void;
  onRefreshLeaderboard: () => void;
  onCloseLeaderboard: () => void;
  onDismissAppUpdate: () => void;
  onCloseEvent: () => void;
  onToggleWniChat: (nextValue: boolean) => void;
  onStartVsAiMatch: (cfg: {
    botLevel: BotLevel;
    humanColor: Color;
    timeMode: TimeControlId;
    easyAutoPromoteQueen: boolean;
    wniChatEnabled: boolean;
  }) => void;
  onCloseSetup: () => void;
  onCreateFriendsRoom: (selectedTime: TimeControlId) => void;
  onJoinFriendsRoomByCode: (code: string) => void;
  onUpdateFriendsLobbySettings: (nextTime: TimeControlId) => void;
  onLeaveFriendsLobby: () => void;
  onBackToMenu: () => void;
  onCloseFriendsModal: () => void;
  onSelectOnlineStake: (stake: RankedStake) => void;
  onSelectOnlineTime: (rt: RankedTimeControlId) => void;
  onChooseCasual: () => void;
  onChooseRanked: () => void;
  onCloseOnlineModeSelect: () => void;
  onCancelOnlineSearch: () => void;
  onContinueExpandedSearch: () => void;
  onAcceptDraw: () => void;
  onRejectDraw: () => void;
  onCancelResign: () => void;
  onConfirmResign: () => void;
  onCancelRankedExit: () => void;
  onConfirmRankedExit: () => void;
  onSendQuickChat: (text: string) => void;
  onCloseQuickChat: () => void;
  onRetrySettleCoins: () => void;
  onRestartFromResult: () => void;
  onFriendsRematch: () => void;
  onFriendsNewRoom: () => void;
}

export function AppModals({
  activeScreen,
  gameMode,
  isPlaying,
  isOnlineMode,
  isOnlineRealtimeMatch,
  localPlayer,
  botLevel,
  humanColor,
  timeMode,
  easyAutoPromoteQueen,
  wniChatEnabled,
  economy,
  profile,
  inventory,
  shopAds,
  todayWibDate,
  effectiveNowMs,
  vipActive,
  legendActive,
  effectiveActiveTitle,
  localNameDisplay,
  rankedOpponentDisplay,
  equippedPiece,
  checkInStatus,
  isClaimingCheckIn,
  checkInError,
  lastClaimedCheckInReward,
  activeHomePopup,
  homePopupQueueLength,
  adWatchPurpose,
  isShopOpen,
  buyingItemId,
  shopError,
  shopNotice,
  isInventoryOpen,
  isProfileOpen,
  isLeaderboardOpen,
  leaderboardSortBy,
  leaderboardLoading,
  leaderboardError,
  leaderboardTopPlayers,
  leaderboardSelfEntry,
  leaderboardSelfRank,
  appUpdateInfo,
  isEventModalOpen,
  isSetupOpen,
  isFriendsModalOpen,
  friendsRoom,
  friendsNotice,
  isFriendsBusy,
  nextFriendsColor,
  isOnlineModeSelectOpen,
  isMatchmakingOpen,
  rankedSession,
  rankedSummary,
  drawOffer,
  resignConfirm,
  isRankedExitConfirmOpen,
  isChatOpen,
  chatSentCount,
  chatCooldownSec,
  resultModalDelayed,
  effectiveResult,
  onSafetyNetWatchAd,
  onSafetyNetLater,
  onVipExtend,
  onVipLater,
  onClaimWelcome,
  onClaimDailyCheckIn,
  onCheckInLater,
  onCompleteAdWatch,
  onBuyCosmetic,
  onBuySupporter,
  onWatchShopAd,
  onCloseShop,
  onEquipCosmetic,
  onCloseInventory,
  onUpdateUsername,
  onSelectTitle,
  onToggleLegendRgb,
  onSelectPreferredNameColor,
  onToggleDisableOpponentRgb,
  onCloseProfile,
  onChangeLeaderboardSort,
  onRefreshLeaderboard,
  onCloseLeaderboard,
  onDismissAppUpdate,
  onCloseEvent,
  onToggleWniChat,
  onStartVsAiMatch,
  onCloseSetup,
  onCreateFriendsRoom,
  onJoinFriendsRoomByCode,
  onUpdateFriendsLobbySettings,
  onLeaveFriendsLobby,
  onBackToMenu,
  onCloseFriendsModal,
  onSelectOnlineStake,
  onSelectOnlineTime,
  onChooseCasual,
  onChooseRanked,
  onCloseOnlineModeSelect,
  onCancelOnlineSearch,
  onContinueExpandedSearch,
  onAcceptDraw,
  onRejectDraw,
  onCancelResign,
  onConfirmResign,
  onCancelRankedExit,
  onConfirmRankedExit,
  onSendQuickChat,
  onCloseQuickChat,
  onRetrySettleCoins,
  onRestartFromResult,
  onFriendsRematch,
  onFriendsNewRoom,
}: AppModalsProps) {
  return (
    <>
      {/* Tahap 5: Sequential Home Popup Queue (1 -> 2 -> 3 -> 4) */}
      <HomePopupQueueModal
        activePopup={activeHomePopup}
        queueLength={homePopupQueueLength}
        availableBalance={economy.balance}
        vipActive={vipActive}
        checkInNextDay={checkInStatus.nextDayIndex}
        checkInRewardCoins={checkInStatus.rewardCoins}
        checkInWasReset={checkInStatus.wasResetForMissedDay}
        isClaimingCheckIn={isClaimingCheckIn}
        checkInError={checkInError}
        onSafetyNetWatchAd={onSafetyNetWatchAd}
        onSafetyNetLater={onSafetyNetLater}
        onVipExtend={onVipExtend}
        onVipLater={onVipLater}
        onClaimWelcome={onClaimWelcome}
        onClaimDailyCheckIn={onClaimDailyCheckIn}
        onCheckInLater={onCheckInLater}
      />

      {/* Tahap 5: Simulated Full-Ad Watcher (Safety Net +20 / Shop Ad +100) */}
      {adWatchPurpose && (
        <AdWatchModal
          purpose={adWatchPurpose}
          rewardCoins={
            adWatchPurpose === 'safety_net'
              ? SAFETY_NET_REWARD_COINS
              : SHOP_AD_REWARD_COINS
          }
          onCompleteClaim={onCompleteAdWatch}
        />
      )}

      {/* Tahap 5: Shop (Khusus Beli & Iklan Shop) */}
      {isShopOpen && (
        <ShopModal
          balance={economy.balance}
          lockedAmount={economy.lockedAmount}
          inventory={inventory}
          shopAds={shopAds}
          todayWibDate={todayWibDate}
          hasLegendAccess={legendActive}
          vipActive={vipActive}
          supporterOwned={profile.membership.supporterOwned}
          buyingItemId={buyingItemId}
          shopError={shopError}
          shopNotice={shopNotice}
          onBuyCosmetic={onBuyCosmetic}
          onBuyVip={onVipExtend}
          onBuySupporter={onBuySupporter}
          onWatchShopAd={onWatchShopAd}
          onClose={onCloseShop}
        />
      )}

      {/* Tahap 5: Inventory (Khusus Pasang) */}
      {isInventoryOpen && (
        <InventoryModal
          inventory={inventory}
          vipActive={vipActive}
          supporterOwned={profile.membership.supporterOwned}
          onEquipCosmetic={onEquipCosmetic}
          onClose={onCloseInventory}
        />
      )}

      {/* Tahap 5: Profil, Title & LEGEND */}
      {isProfileOpen && (
        <ProfileModal
          profile={profile}
          rating={economy.rating}
          nowMs={effectiveNowMs}
          onUpdateUsername={onUpdateUsername}
          onSelectTitle={onSelectTitle}
          onToggleLegendRgb={onToggleLegendRgb}
          onSelectPreferredNameColor={onSelectPreferredNameColor}
          onToggleDisableOpponentRgb={onToggleDisableOpponentRgb}
          onClose={onCloseProfile}
        />
      )}

      {/* Leaderboard Global Modal */}
      {isLeaderboardOpen && (
        <LeaderboardModal
          sortBy={leaderboardSortBy}
          loading={leaderboardLoading}
          error={leaderboardError}
          topPlayers={leaderboardTopPlayers}
          currentPlayerEntry={leaderboardSelfEntry}
          currentPlayerRank={leaderboardSelfRank}
          profile={profile}
          rating={economy.rating}
          nowMs={effectiveNowMs}
          onChangeSortBy={onChangeLeaderboardSort}
          onRefresh={onRefreshLeaderboard}
          onClose={onCloseLeaderboard}
        />
      )}

      {/* APK Auto-Update Notification Modal */}
      {appUpdateInfo && (
        <AppUpdateModal
          updateInfo={appUpdateInfo}
          onDismiss={onDismissAppUpdate}
        />
      )}

      {/* Event & Hadiah (Daily Check-in & Events) */}
      {isEventModalOpen && (
        <EventModal
          vipActive={vipActive}
          checkInStatus={checkInStatus}
          isClaimingCheckIn={isClaimingCheckIn}
          checkInError={checkInError}
          lastClaimedReward={lastClaimedCheckInReward}
          onClaimCheckIn={onClaimDailyCheckIn}
          onClose={onCloseEvent}
        />
      )}

      {/* Setup Play vs AI Modal */}
      {isSetupOpen && (
        <VsAiSetupModal
          currentBotLevel={botLevel}
          currentHumanColor={humanColor}
          currentTimeMode={timeMode}
          easyAutoPromoteQueen={easyAutoPromoteQueen}
          wniChatEnabled={wniChatEnabled}
          onToggleWniChat={onToggleWniChat}
          onStartMatch={onStartVsAiMatch}
          onClose={onCloseSetup}
        />
      )}

      {/* Real-Time Play vs Friend Lobby Modal */}
      {isFriendsModalOpen && (
        <FriendsLobbyModal
          room={friendsRoom}
          noticeMessage={friendsNotice}
          isBusy={isFriendsBusy}
          onCreateRoom={onCreateFriendsRoom}
          onJoinRoomByCode={onJoinFriendsRoomByCode}
          onUpdateLobbySettings={onUpdateFriendsLobbySettings}
          onLeaveRoom={onLeaveFriendsLobby}
          onBackToMenu={onBackToMenu}
          onClose={onCloseFriendsModal}
        />
      )}

      {/* Play Online: Modal Pilih Casual vs Ranked */}
      {isOnlineModeSelectOpen && (
        <OnlineModeSelectModal
          economy={economy}
          selectedStake={rankedSession.stake}
          selectedTimeMode={rankedSession.timeMode}
          onSelectStake={onSelectOnlineStake}
          onSelectTime={onSelectOnlineTime}
          onChooseCasual={onChooseCasual}
          onChooseRanked={onChooseRanked}
          onClose={onCloseOnlineModeSelect}
        />
      )}

      {/* Play Online: Modal Pencarian Lawan (Casual / Ranked) */}
      {isMatchmakingOpen &&
        (rankedSession.phase === 'searching' ||
          rankedSession.phase === 'timeout_options' ||
          rankedSession.phase === 'disconnected_aborted') && (
          <MatchmakingModal
            economy={economy}
            session={rankedSession}
            onCancelSearch={onCancelOnlineSearch}
            onContinueExpandedSearch={onContinueExpandedSearch}
            onBackToMenu={onBackToMenu}
          />
        )}

      {/* Non-Skippable 3-Second Online VS Screen */}
      {rankedSession.phase === 'vs_screen' && rankedSession.opponent && (
        <VsScreenOverlay
          onlineMode={rankedSession.onlineMode}
          playerName={profile.playerName}
          playerRating={economy.rating}
          playerTitle={effectiveActiveTitle}
          playerNameDisplay={localNameDisplay}
          opponentNameDisplay={rankedOpponentDisplay}
          pieceSkin={equippedPiece}
          localColor={rankedSession.localColor}
          opponent={rankedSession.opponent}
          stake={rankedSession.stake}
          timeMode={rankedSession.timeMode}
          countdownSec={rankedSession.vsCountdownSec}
        />
      )}

      {/* Draw Offer Popup (non-blocking clock) */}
      {activeScreen === 'game' &&
        isPlaying &&
        gameMode !== 'vs_ai' &&
        drawOffer &&
        (!isOnlineRealtimeMatch || drawOffer.from !== localPlayer) && (
          <DrawOfferModal
            offer={drawOffer}
            onAccept={onAcceptDraw}
            onReject={onRejectDraw}
          />
        )}

      {/* Resign Confirmation Popup (clock keeps running) */}
      {activeScreen === 'game' && isPlaying && resignConfirm && (
        <ResignModal
          side={resignConfirm.side}
          onCancel={onCancelResign}
          onConfirmResign={onConfirmResign}
        />
      )}

      {/* Active Online (Ranked / Casual) Exit-to-Menu Confirmation Modal */}
      {activeScreen === 'game' && isPlaying && isOnlineMode && isRankedExitConfirmOpen && (
        <RankedExitModal
          stake={rankedSession.stake}
          isCasual={gameMode === 'casual'}
          onCancel={onCancelRankedExit}
          onConfirmExit={onConfirmRankedExit}
        />
      )}

      {/* Quick Chat Preset Drawer */}
      {activeScreen === 'game' && isPlaying && isChatOpen && (
        <QuickChatPanel
          senderSide={localPlayer}
          sentCount={chatSentCount}
          cooldownRemainingSec={chatCooldownSec}
          onSend={onSendQuickChat}
          onClose={onCloseQuickChat}
        />
      )}

      {/* Result Modal (Friends auto-swap rematch / Casual / Ranked 5% fee + rating breakdown / AI / 1v1) */}
      {activeScreen === 'game' &&
        !resultModalDelayed &&
        !isOnlineModeSelectOpen &&
        !isMatchmakingOpen &&
        !isFriendsModalOpen &&
        !isSetupOpen &&
        rankedSession.phase !== 'vs_screen' && (
          <GameResultModal
            result={effectiveResult}
            gameMode={gameMode}
            nextFriendsColor={nextFriendsColor}
            rankedSummary={isOnlineMode ? rankedSummary : null}
            onRetrySettleCoins={onRetrySettleCoins}
            onRestart={onRestartFromResult}
            onFriendsRematch={onFriendsRematch}
            onFriendsNewRoom={onFriendsNewRoom}
            onBackToMenu={onBackToMenu}
          />
        )}
    </>
  );
}
