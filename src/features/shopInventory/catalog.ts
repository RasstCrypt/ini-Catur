import type {
  BoardSkinPalette,
  PieceSkinPalette,
  ThemeSkinPalette,
} from './types';

export const VIP_PRICE_IDR_LABEL = 'Rp 19.000 / 30 hari';
export const VIP_DURATION_MS = 30 * 24 * 60 * 60 * 1000;
export const VIP_BONUS_COINS = 200;

export const SUPPORTER_PRICE_IDR_LABEL = 'Rp 49.000 / selamanya';
export const SUPPORTER_BONUS_COINS = 1000;

export const SHOP_AD_REWARD_COINS = 100;
export const SHOP_AD_MAX_PER_DAY = 5;

export const BOARD_SKINS: readonly BoardSkinPalette[] = [
  {
    id: 'classic_green',
    name: 'Papan Klasik Hijau',
    description: 'Standar turnamen hijau nyaman di mata.',
    priceCoins: 0,
    lightHex: '#EAE4D7',
    darkHex: '#5B7A67',
    frameHex: '#2A332D',
  },
  {
    id: 'wood_mahogany',
    name: 'Kayu Mahoni',
    description: 'Nuansa papan kayu hangat bergaya klasik.',
    priceCoins: 150,
    lightHex: '#EAD7BE',
    darkHex: '#8B5A3C',
    frameHex: '#3B2619',
  },
  {
    id: 'slate_obsidian',
    name: 'Batu Sabak',
    description: 'Kontras tegas abu terang dan biru sabak.',
    priceCoins: 250,
    lightHex: '#D8E0E8',
    darkHex: '#3F4F64',
    frameHex: '#1F2733',
  },
  {
    id: 'marble_ocean',
    name: 'Marmer Samudra',
    description: 'Biru tenang dengan petak terang bersih.',
    priceCoins: 400,
    lightHex: '#E4EFF6',
    darkHex: '#3A6B8C',
    frameHex: '#1C3546',
  },
  {
    id: 'vip_gold',
    name: 'Papan VIP Emas',
    description: 'Papan eksklusif aktif selama langganan VIP.',
    priceCoins: 0,
    lightHex: '#F7E9C6',
    darkHex: '#A87928',
    frameHex: '#3D2B0D',
    exclusiveKind: 'vip',
  },
  {
    id: 'supporter_royal',
    name: 'Papan Supporter Ungu',
    description: 'Papan permanen eksklusif paket Supporter.',
    priceCoins: 0,
    lightHex: '#EDE7F6',
    darkHex: '#63468F',
    frameHex: '#2B1D42',
    exclusiveKind: 'supporter',
  },
];

export const PIECE_SKINS: readonly PieceSkinPalette[] = [
  {
    id: 'classic_ivory',
    name: 'Bidak Klasik',
    description: 'Bidak gading & grafit tajam berstandar turnamen.',
    priceCoins: 0,
    whiteFill: '#F9F6F0',
    whiteStroke: '#1D2127',
    whiteDetail: '#1D2127',
    blackFill: '#21252B',
    blackStroke: '#111418',
    blackDetail: '#D5DAE0',
  },
  {
    id: 'piece_sandalwood',
    name: 'Kayu Cendana',
    description: 'Bidak kayu cokelat hangat kontras tinggi.',
    priceCoins: 200,
    whiteFill: '#F5E1C3',
    whiteStroke: '#3D2514',
    whiteDetail: '#4E2F1A',
    blackFill: '#4A2C19',
    blackStroke: '#1D0F07',
    blackDetail: '#E5C49E',
  },
  {
    id: 'piece_frost',
    name: 'Kristal Es',
    description: 'Bidak putih biru dingin dengan biru tua tegas.',
    priceCoins: 350,
    whiteFill: '#EFF6FF',
    whiteStroke: '#1E3A5F',
    whiteDetail: '#1E3A5F',
    blackFill: '#1B3654',
    blackStroke: '#0A1624',
    blackDetail: '#BAE6FD',
  },
  {
    id: 'piece_obsidian_gold',
    name: 'Emas Obsidian',
    description: 'Bidak putih keemasan dan hitam beraksen emas.',
    priceCoins: 600,
    whiteFill: '#FEF0C7',
    whiteStroke: '#452C08',
    whiteDetail: '#5C3B0C',
    blackFill: '#18181B',
    blackStroke: '#09090B',
    blackDetail: '#FBBF24',
  },
];

export const THEME_SKINS: readonly ThemeSkinPalette[] = [
  {
    id: 'theme_dark',
    name: 'Tema Gelap Standar',
    description: 'Latar gelap tenang fokus penuh ke papan.',
    priceCoins: 0,
    arenaBgHex: '#14171A',
    panelBgHex: '#1A1E24',
    accentBorderClass: 'border-white/10',
  },
  {
    id: 'theme_forest',
    name: 'Tema Hutan Malam',
    description: 'Nuansa hijau gelap lembut nyaman di layar HP.',
    priceCoins: 250,
    arenaBgHex: '#0F1914',
    panelBgHex: '#16241D',
    accentBorderClass: 'border-emerald-500/20',
  },
  {
    id: 'theme_midnight',
    name: 'Tema Tengah Malam',
    description: 'Latar biru gelap kontras rendah tanpa silau.',
    priceCoins: 350,
    arenaBgHex: '#0E1420',
    panelBgHex: '#151E2E',
    accentBorderClass: 'border-sky-400/20',
  },
  {
    id: 'theme_supporter',
    name: 'Tema Eksklusif Supporter',
    description: 'Tema ungu gelap permanen khusus Supporter.',
    priceCoins: 0,
    arenaBgHex: '#161022',
    panelBgHex: '#201831',
    accentBorderClass: 'border-purple-400/30',
    exclusiveKind: 'supporter',
  },
  {
    id: 'theme_legend',
    name: 'Tema LEGEND',
    description: 'Tema kehormatan khusus pemain berstatus LEGEND.',
    priceCoins: 999999,
    arenaBgHex: '#111116',
    panelBgHex: '#1B1B24',
    accentBorderClass: 'border-amber-400/45',
    requiresLegend: true,
  },
];
