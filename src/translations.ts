export type AppLanguage = 'id' | 'en';

export interface LeaderboardTranslations {
  title: string;
  subtitleRating: string;
  subtitleCoins: string;
  refreshAria: string;
  refreshTitle: string;
  closeAria: string;
  tabs: {
    rating: string;
    coins: string;
  };
  yourRankTitle: string;
  yourRankRating: string;
  yourRankCoins: string;
  youTag: string;
  ratingLabel: string;
  coinsUnit: string;
  winShort: string;
  lossShort: string;
  drawShort: string;
  loading: string;
  empty: string;
  retry: string;
  offlineError: string;
  loadErrorPrefix: string;
  networkErrorPrefix: string;
  defaultTitle: string;
  copyright: string;
}

export interface CheckInTranslations {
  modalAria: string;
  modalTitle: string;
  closeAria: string;
  tabs: {
    dailyCheckIn: string;
    events: string;
  };
  availableAria: string;
  illustrationAria: string;
  illustrationSubtitle: string;
  vipBadge: string;
  resetNotice: string;
  alreadyClaimedNotice: string;
  dayLabel: string;
  claimedBadge: string;
  claimButton: string;
  claimingButton: string;
  openDailyCheckInButton: string;
  popupBadge: string;
  popupVipTag: string;
  popupDayPrefix: string;
  popupResetInfo: string;
  popupLater: string;
  popupClaimPrefix: string;
  coinsLabel: string;
  claimSuccessPrefix: string;
  errors: {
    offline: string;
    cooldown24h: string;
    notEligible: string;
    generic: string;
  };
  copyright: string;
}

export interface ShopTranslations {
  modalAria: string;
  modalTitle: string;
  closeAria: string;
  availableBalanceLabel: string;
  tabsLabel: string;
  tabs: {
    board: string;
    piece: string;
    theme: string;
    membership: string;
    free_coins: string;
  };
  ownedBadge: string;
  exclusiveVip: string;
  exclusiveSupporter: string;
  legendLocked: string;
  needMoreCoinsPrefix: string;
  needMoreCoinsSuffix: string;
  buyButtonPrefix: string;
  buyingButton: string;
  adQuotaPrefix: string;
  adQuotaSuffix: string;
  alreadyOwnedNotice: string;
  purchaseSuccessPrefix: string;
  errors: {
    insufficientCoins: string;
    itemUnavailable: string;
    offline: string;
    generic: string;
  };
  copyright: string;
}

export interface MatchResultTranslations {
  kickerGameOver: string;
  kickerAgreedDraw: string;
  kickerAutoDraw: string;
  kickerNeutral: string;
  whiteLabel: string;
  blackLabel: string;
  winSuffix: string;
  checkmateDetail: string;
  timeoutDetail: string;
  resignDetailSuffix: string;
  disconnectDetailSuffix: string;
  drawTitle: string;
  drawFallbackDetail: string;
  drawReasons: {
    stalemate: string;
    insufficient_material: string;
    fifty_move: string;
    threefold_repetition: string;
    timeout_insufficient_material: string;
    draw_agreement: string;
  };
  cancelledTitle: string;
  cancelledDetail: string;
  backToMenuAria: string;
  backToMenuTitle: string;
  casualModeLabel: string;
  casualModeValue: string;
  casualNote: string;
  stakeLabel: string;
  coinRewardLabel: string;
  settlingCoins: string;
  alreadyClaimedBadge: string;
  alreadyClaimedNotice: string;
  ratingChangeLabel: string;
  finalBalanceLabel: string;
  retrySettleButton: string;
  friendsRematchTitle: string;
  friendsNextColorPrefix: string;
  friendsNextColorSuffix: string;
  friendsRematchButton: string;
  friendsNewRoomButton: string;
  findRankedAgainButton: string;
  findCasualAgainButton: string;
  playAgainButton: string;
  errors: {
    offline: string;
    notEligible: string;
    generic: string;
  };
  copyright: string;
}

export interface AppTranslationSet {
  leaderboard: LeaderboardTranslations;
  checkIn: CheckInTranslations;
  shop: ShopTranslations;
  matchResult: MatchResultTranslations;
}

export const translations: Record<AppLanguage, AppTranslationSet> = {
  id: {
    leaderboard: {
      title: 'Leaderboard Global',
      subtitleRating: 'Top 50 Pemain Rating Tertinggi',
      subtitleCoins: 'Top 50 Pemain Koin Terbanyak',
      refreshAria: 'Muat ulang leaderboard',
      refreshTitle: 'Muat ulang',
      closeAria: 'Tutup leaderboard',
      tabs: {
        rating: 'Rating',
        coins: 'Koin',
      },
      yourRankTitle: 'Peringkat Kamu',
      yourRankRating: 'Rating Kamu',
      yourRankCoins: 'Koin Kamu',
      youTag: '(Kamu)',
      ratingLabel: 'Rating',
      coinsUnit: 'Koin',
      winShort: 'M',
      lossShort: 'K',
      drawShort: 'S',
      loading: 'Memuat peringkat global...',
      empty: 'Belum ada pemain terdaftar di Leaderboard.',
      retry: 'Coba Lagi',
      offlineError: 'Leaderboard membutuhkan koneksi internet dan konfigurasi Supabase aktif.',
      loadErrorPrefix: 'Gagal memuat Leaderboard',
      networkErrorPrefix: 'Terjadi gangguan jaringan saat memuat Leaderboard',
      defaultTitle: 'NEWBIE',
      copyright: '© 2026 RastCrypt™',
    },
    checkIn: {
      modalAria: 'Event dan Hadiah',
      modalTitle: 'EVENT & HADIAH',
      closeAria: 'Tutup Event & Hadiah',
      tabs: {
        dailyCheckIn: 'Daily Check-in',
        events: 'Events',
      },
      availableAria: 'Hadiah hari ini tersedia',
      illustrationAria: 'Ilustrasi papan catur emas dan kotak hadiah koin',
      illustrationSubtitle: 'Klaim Hadiah Harianmu! (Reset 00:00 WIB)',
      vipBadge: 'Bonus VIP 2x Aktif',
      resetNotice: 'Melewati lebih dari 1 hari — progres dimulai ulang dari Hari 1.',
      alreadyClaimedNotice: 'Hadiah hari ini sudah diambil. Kembali lagi besok pukul 00:00 WIB!',
      dayLabel: 'Hari',
      claimedBadge: 'Sudah Ambil',
      claimButton: 'AMBIL',
      claimingButton: 'MEMPROSES...',
      openDailyCheckInButton: 'BUKA DAILY CHECK-IN',
      popupBadge: 'Check-in Harian',
      popupVipTag: '· VIP 2X AKTIF',
      popupDayPrefix: 'Hari ke-',
      popupResetInfo: 'Reset tiap 00:00 WIB · Hari 7:',
      popupLater: 'NANTI',
      popupClaimPrefix: 'KLAIM',
      coinsLabel: 'Koin',
      claimSuccessPrefix: 'Check-in berhasil! Hadiah diterima:',
      errors: {
        offline: 'Klaim check-in membutuhkan koneksi internet aktif.',
        cooldown24h: 'Belum genap 24 jam sejak check-in terakhir. Coba lagi nanti ya!',
        notEligible: 'Check-in hari ini sudah diklaim atau belum memenuhi syarat.',
        generic: 'Gagal mengklaim hadiah check-in. Silakan coba lagi.',
      },
      copyright: '© 2026 RastCrypt™',
    },
    shop: {
      modalAria: 'Shop Kosmetik dan Paket',
      modalTitle: 'Shop',
      closeAria: 'Tutup shop',
      availableBalanceLabel: 'Saldo Tersedia:',
      tabsLabel: 'Kategori Shop',
      tabs: {
        board: 'Papan',
        piece: 'Bidak',
        theme: 'Tema',
        membership: 'VIP & 💜',
        free_coins: 'Iklan',
      },
      ownedBadge: 'Sudah Dimiliki',
      exclusiveVip: 'Khusus VIP 💎 Aktif',
      exclusiveSupporter: 'Khusus Supporter 💜',
      legendLocked: 'Butuh LEGEND: Rating 2700 / Streak 50x Ranked',
      needMoreCoinsPrefix: 'Butuh',
      needMoreCoinsSuffix: 'koin lagi',
      buyButtonPrefix: 'Beli',
      buyingButton: 'Memproses...',
      adQuotaPrefix: 'Kuota hari ini:',
      adQuotaSuffix: 'tersisa · Reset 00:00 WIB',
      alreadyOwnedNotice: 'Item ini sudah kamu miliki. Saldo dan inventaris telah disinkronkan.',
      purchaseSuccessPrefix: 'Berhasil membeli',
      errors: {
        insufficientCoins: 'Koin kamu tidak cukup untuk membeli item ini.',
        itemUnavailable: 'Item ini sedang tidak tersedia di toko.',
        offline: 'Pembelian item membutuhkan koneksi internet aktif.',
        generic: 'Gagal memproses pembelian item. Silakan coba lagi.',
      },
      copyright: '© 2026 RastCrypt™',
    },
    matchResult: {
      kickerGameOver: 'Permainan Selesai',
      kickerAgreedDraw: 'Kesepakatan Bersama',
      kickerAutoDraw: 'Hasil Seri Otomatis',
      kickerNeutral: 'Hasil Netral',
      whiteLabel: 'Putih',
      blackLabel: 'Hitam',
      winSuffix: 'Menang',
      checkmateDetail: 'Skakmat tercapai.',
      timeoutDetail: 'Lawan kehabisan waktu pada jam permainan.',
      resignDetailSuffix: 'menyatakan menyerah.',
      disconnectDetailSuffix: 'terputus melewati batas 30 detik.',
      drawTitle: 'Permainan Remis',
      drawFallbackDetail: 'Permainan berakhir remis.',
      drawReasons: {
        stalemate: 'Stalemate (tidak ada langkah legal dan Raja tidak dalam posisi skak).',
        insufficient_material: 'Materi tidak cukup untuk melakukan skakmat.',
        fifty_move: 'Aturan 50 langkah (100 ply tanpa langkah pion maupun tangkapan bidak).',
        threefold_repetition: 'Pengulangan posisi papan yang sama persis sebanyak 3 kali.',
        timeout_insufficient_material:
          'Waktu habis, tetapi lawan tidak memiliki materi cukup untuk skakmat.',
        draw_agreement: 'Kedua pemain menyepakati tawaran remis.',
      },
      cancelledTitle: 'Pertandingan Dibatalkan',
      cancelledDetail: 'Kedua pemain terputus lebih dari 30 detik.',
      backToMenuAria: 'Kembali ke menu utama',
      backToMenuTitle: 'Menu Utama',
      casualModeLabel: 'Mode / Taruhan',
      casualModeValue: 'Casual · 0 🪙 (Gratis)',
      casualNote: 'Statistik umum diperbarui · Streak Ranked tidak dihitung.',
      stakeLabel: 'Taruhan',
      coinRewardLabel: 'Hadiah Koin',
      settlingCoins: 'Memproses hadiah...',
      alreadyClaimedBadge: 'Sudah Diklaim',
      alreadyClaimedNotice: 'Hadiah koin untuk pertandingan ini sudah pernah diklaim.',
      ratingChangeLabel: 'Perubahan Rating',
      finalBalanceLabel: 'Saldo Akhir',
      retrySettleButton: 'Coba Lagi',
      friendsRematchTitle: 'Rematch? Warna Ditukar Otomatis',
      friendsNextColorPrefix: 'Kamu Jadi',
      friendsNextColorSuffix: 'di Game Berikutnya (0 🪙 · Tanpa Rating).',
      friendsRematchButton: 'Rematch (Tukar Otomatis)',
      friendsNewRoomButton: 'Buat Room Baru',
      findRankedAgainButton: 'Cari Lawan Ranked Lagi',
      findCasualAgainButton: 'Cari Lawan Casual Lagi',
      playAgainButton: 'Main Lagi',
      errors: {
        offline: 'Klaim hadiah koin membutuhkan koneksi internet aktif.',
        notEligible: 'Pertandingan ini tidak memenuhi syarat untuk hadiah koin.',
        generic: 'Gagal memproses hadiah koin dari server. Silakan coba lagi.',
      },
      copyright: '© 2026 RastCrypt™',
    },
  },
  en: {
    leaderboard: {
      title: 'Global Leaderboard',
      subtitleRating: 'Top 50 Highest Rated Players',
      subtitleCoins: 'Top 50 Richest Players by Coins',
      refreshAria: 'Refresh leaderboard',
      refreshTitle: 'Refresh',
      closeAria: 'Close leaderboard',
      tabs: {
        rating: 'Rating',
        coins: 'Coins',
      },
      yourRankTitle: 'Your Rank',
      yourRankRating: 'Your Rating',
      yourRankCoins: 'Your Coins',
      youTag: '(You)',
      ratingLabel: 'Rating',
      coinsUnit: 'Coins',
      winShort: 'W',
      lossShort: 'L',
      drawShort: 'D',
      loading: 'Loading global rankings...',
      empty: 'No players registered on the Leaderboard yet.',
      retry: 'Try Again',
      offlineError: 'Leaderboard requires an active internet connection and Supabase configuration.',
      loadErrorPrefix: 'Failed to load Leaderboard',
      networkErrorPrefix: 'Network error while loading Leaderboard',
      defaultTitle: 'NEWBIE',
      copyright: '© 2026 RastCrypt™',
    },
    checkIn: {
      modalAria: 'Events and Rewards',
      modalTitle: 'EVENTS & REWARDS',
      closeAria: 'Close Events & Rewards',
      tabs: {
        dailyCheckIn: 'Daily Check-in',
        events: 'Events',
      },
      availableAria: "Today's reward available",
      illustrationAria: 'Gold chessboard and coin gift box illustration',
      illustrationSubtitle: 'Claim Your Daily Reward! (Resets 00:00 WIB)',
      vipBadge: '2x VIP Bonus Active',
      resetNotice: 'Missed more than 1 day — progress restarted from Day 1.',
      alreadyClaimedNotice: "Today's reward has been claimed. Come back tomorrow at 00:00 WIB!",
      dayLabel: 'Day',
      claimedBadge: 'Claimed',
      claimButton: 'CLAIM',
      claimingButton: 'CLAIMING...',
      openDailyCheckInButton: 'OPEN DAILY CHECK-IN',
      popupBadge: 'Daily Check-in',
      popupVipTag: '· 2X VIP ACTIVE',
      popupDayPrefix: 'Day ',
      popupResetInfo: 'Resets at 00:00 WIB · Day 7:',
      popupLater: 'LATER',
      popupClaimPrefix: 'CLAIM',
      coinsLabel: 'Coins',
      claimSuccessPrefix: 'Check-in claimed! Reward received:',
      errors: {
        offline: 'Daily check-in requires an active internet connection.',
        cooldown24h: '24 hours have not passed since your last check-in. Please try again later.',
        notEligible: 'Daily check-in was already claimed or is not eligible yet.',
        generic: 'Failed to claim daily check-in reward. Please try again.',
      },
      copyright: '© 2026 RastCrypt™',
    },
    shop: {
      modalAria: 'Cosmetics and Bundles Shop',
      modalTitle: 'Shop',
      closeAria: 'Close shop',
      availableBalanceLabel: 'Available Balance:',
      tabsLabel: 'Shop Categories',
      tabs: {
        board: 'Board',
        piece: 'Pieces',
        theme: 'Themes',
        membership: 'VIP & 💜',
        free_coins: 'Ads',
      },
      ownedBadge: 'Owned',
      exclusiveVip: 'Active VIP 💎 Only',
      exclusiveSupporter: 'Supporter 💜 Only',
      legendLocked: 'Requires LEGEND: 2700 Rating / 50x Ranked Streak',
      needMoreCoinsPrefix: 'Need',
      needMoreCoinsSuffix: 'more coins',
      buyButtonPrefix: 'Buy',
      buyingButton: 'Processing...',
      adQuotaPrefix: 'Today quota:',
      adQuotaSuffix: 'left · Resets 00:00 WIB',
      alreadyOwnedNotice: 'You already own this item. Balance and inventory have been synced.',
      purchaseSuccessPrefix: 'Successfully purchased',
      errors: {
        insufficientCoins: 'You do not have enough coins to purchase this item.',
        itemUnavailable: 'This item is currently unavailable in the shop.',
        offline: 'Purchasing items requires an active internet connection.',
        generic: 'Failed to process item purchase. Please try again.',
      },
      copyright: '© 2026 RastCrypt™',
    },
    matchResult: {
      kickerGameOver: 'Game Over',
      kickerAgreedDraw: 'Mutual Agreement',
      kickerAutoDraw: 'Automatic Draw',
      kickerNeutral: 'Neutral Result',
      whiteLabel: 'White',
      blackLabel: 'Black',
      winSuffix: 'Wins',
      checkmateDetail: 'Checkmate achieved.',
      timeoutDetail: 'Opponent ran out of time on the clock.',
      resignDetailSuffix: 'resigned.',
      disconnectDetailSuffix: 'disconnected beyond the 30-second limit.',
      drawTitle: 'Draw',
      drawFallbackDetail: 'The game ended in a draw.',
      drawReasons: {
        stalemate: 'Stalemate (no legal moves and King is not in check).',
        insufficient_material: 'Insufficient material to deliver checkmate.',
        fifty_move: '50-move rule (100 plies without pawn moves or captures).',
        threefold_repetition: 'Threefold repetition of the exact same board position.',
        timeout_insufficient_material:
          'Time expired, but opponent lacks sufficient material to checkmate.',
        draw_agreement: 'Both players agreed to a draw.',
      },
      cancelledTitle: 'Match Cancelled',
      cancelledDetail: 'Both players disconnected for more than 30 seconds.',
      backToMenuAria: 'Back to main menu',
      backToMenuTitle: 'Main Menu',
      casualModeLabel: 'Mode / Stake',
      casualModeValue: 'Casual · 0 🪙 (Free)',
      casualNote: 'General stats updated · Ranked Streak is not counted.',
      stakeLabel: 'Stake',
      coinRewardLabel: 'Coin Reward',
      settlingCoins: 'Settling reward...',
      alreadyClaimedBadge: 'Already Claimed',
      alreadyClaimedNotice: 'The coin reward for this match has already been claimed.',
      ratingChangeLabel: 'Rating Change',
      finalBalanceLabel: 'Final Balance',
      retrySettleButton: 'Try Again',
      friendsRematchTitle: 'Rematch? Colors Swap Automatically',
      friendsNextColorPrefix: 'You Play as',
      friendsNextColorSuffix: 'in the Next Game (0 🪙 · Unrated).',
      friendsRematchButton: 'Rematch (Auto Swap)',
      friendsNewRoomButton: 'Create New Room',
      findRankedAgainButton: 'Find Ranked Match Again',
      findCasualAgainButton: 'Find Casual Match Again',
      playAgainButton: 'Play Again',
      errors: {
        offline: 'Settling match coin rewards requires an active internet connection.',
        notEligible: 'This match is not eligible for a coin reward.',
        generic: 'Failed to settle match coins from server. Please try again.',
      },
      copyright: '© 2026 RastCrypt™',
    },
  },
};

export function getTranslations(language: AppLanguage = 'id'): AppTranslationSet {
  return translations[language] ?? translations.id;
}
