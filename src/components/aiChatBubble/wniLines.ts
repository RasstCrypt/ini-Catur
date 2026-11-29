import type { MatchResult } from '../../engine/matchState';
import type { Color } from '../../engine/rules';

const WNI_PLAYING_GENERAL_LINES = [
  'Wah, langkahmu berani juga ngab!',
  'Main aman mulu, sini adu taktik! 🔥',
  'Waduh, jebakan Batman siap meluncur nih!',
  'Mikirnya lama amat, lagi nyari contekan ya? 😏',
  'Yakin mau jalan ke situ? Nyesel lho ntar 🤔',
  'Cuma segitu doang nih? Gas lagi dong!',
  'Awas kepleset taktik pinggiran wkwk',
  'Santai bosku, jurus rahasia belum keluar!',
];

const WNI_CHECK_LINES = [
  'Hati-hati, Rajamu udah diincer tuh! 👀',
  'Skak bosku! Mau lari ke mana lagi?',
  'Cek ombak dulu, Raja aman kan? 😅',
];

const WNI_CAPTURE_LINES = [
  'Lumayan lah, dapat gratisan! Makasih ngab 😎',
  'Eh ketinggalan tuh bidaknya, saya amankan ya!',
  'Panen dulu bosku, jangan kasih kendor! 🔥',
];

export function pickWniPlayingLine(context: {
  humanInCheck: boolean;
  botJustCaptured: boolean;
}): string {
  if (context.humanInCheck) {
    return WNI_CHECK_LINES[Math.floor(Math.random() * WNI_CHECK_LINES.length)];
  }
  if (context.botJustCaptured && Math.random() < 0.8) {
    return WNI_CAPTURE_LINES[Math.floor(Math.random() * WNI_CAPTURE_LINES.length)];
  }
  return WNI_PLAYING_GENERAL_LINES[
    Math.floor(Math.random() * WNI_PLAYING_GENERAL_LINES.length)
  ];
}

export function pickWniClosingLine(result: MatchResult, botColor: Color): string {
  if (result.status === 'draw') {
    return 'Wah seri? Hoki lu masih ketolong tuh, rematch sini! 🤝';
  }
  if (result.status === 'resign') {
    return result.resignedBy !== botColor
      ? 'Lah nyerah? Padahal baru mau ngeluarin jurus rahasia 😜'
      : 'Oke deh, lu jago hari ini! GG ngab 👏';
  }
  if (
    result.status === 'checkmate' ||
    result.status === 'timeout' ||
    result.status === 'disconnect_forfeit'
  ) {
    if (result.winner === botColor) {
      return 'GGWP ngab! Raja lu langsung kena mental! 🔥';
    }
    return 'Anjir jago juga lu! Rematch kalau berani 😂';
  }
  return 'Main yang seru ngab! 👍';
}
