export type EventIconType = 'gift' | 'sparkle' | 'crown' | 'fire';

export interface EventConfigItem {
  id: string;
  title: string;
  description: string;
  iconType: EventIconType;
  badge: string | null;
  isActive: boolean;
}

export const EVENTS_LIST: EventConfigItem[] = [
  {
    id: 'daily_checkin_streak',
    title: 'Check-in Beruntun 7 Hari',
    description: 'Reset 00:00 WIB · Hari 7 berhadiah 50 Koin',
    iconType: 'gift',
    badge: 'Tersedia',
    isActive: true,
  },
  {
    id: 'vip_double_checkin',
    title: 'Bonus VIP Member: Check-in 2x Lipat',
    description:
      'Aktifkan VIP di Shop untuk menggandakan seluruh hadiah Check-in Harian hingga +100 Koin di Hari ke-7 serta bonus langsung +200 Koin.',
    iconType: 'sparkle',
    badge: null,
    isActive: true,
  },
  {
    id: 'legend_ranked_challenge',
    title: 'Tantangan LEGEND Ranked',
    description:
      'Capai Rating 2700 atau raih 50 kemenangan Ranked beruntun untuk membuka Title LEGEND & warna nama RGB eksklusif.',
    iconType: 'crown',
    badge: null,
    isActive: true,
  },
  {
    id: 'wni_bot_challenge',
    title: 'Tantang Bot Si Paling WNI',
    description:
      'Gratis di mode Play vs AI! Hadapi gaya main agresif penuh jebakan khas warganet Indonesia lengkap dengan celetukan WNI.',
    iconType: 'fire',
    badge: null,
    isActive: true,
  },
];
