export type TitleId =
  | 'NEWBIE'
  | 'MASTER CATUR'
  | 'GRANDMASTER'
  | 'LEGEND'
  | 'SI TAK TERKALAHKAN'
  | 'VETERAN PAPAN'
  | 'RAJIN CHECK-IN';

export interface TitleDefinition {
  id: TitleId;
  label: string;
  requirementText: string;
  category: 'rating' | 'achievement';
}

export type NameColorChoice = 'vip_gold' | 'supporter_purple';

export interface ProfileStats {
  wins: number;
  losses: number;
  draws: number;
  generalWinStreak: number;
  bestGeneralWinStreak: number;
  rankedWinStreak: number;
  bestRankedWinStreak: number;
  peakRating: number;
  totalCheckIns: number;
}

export interface MembershipState {
  vipExpiresAtMs: number | null;
  vipExpiredPendingNotice: boolean;
  supporterOwned: boolean;
}

export interface ProfileDisplaySettings {
  useLegendRgb: boolean;
  preferredNameColor: NameColorChoice;
  disableOpponentRgb: boolean;
}

export interface ProfileProgressionState {
  playerName: string;
  stats: ProfileStats;
  activeTitleId: TitleId;
  legendPermanent: boolean;
  membership: MembershipState;
  displaySettings: ProfileDisplaySettings;
}

export type ResolvedNameStyleKind =
  | 'legend_rgb'
  | 'supporter_purple'
  | 'vip_gold'
  | 'plain';

export interface ResolvedNameDisplay {
  kind: ResolvedNameStyleKind;
  badgeIcon: string | null;
  textClassName: string;
}
