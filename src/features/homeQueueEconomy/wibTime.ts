const WIB_OFFSET_MS = 7 * 60 * 60 * 1000;
const DAY_MS = 24 * 60 * 60 * 1000;

/**
 * Returns YYYY-MM-DD in Asia/Jakarta (WIB, UTC+7).
 */
export function getWibDateKey(timestampMs: number): string {
  const wibDate = new Date(timestampMs + WIB_OFFSET_MS);
  const year = wibDate.getUTCFullYear();
  const month = String(wibDate.getUTCMonth() + 1).padStart(2, '0');
  const day = String(wibDate.getUTCDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function wibDateKeyToDayNumber(dateKey: string): number {
  const [y, m, d] = dateKey.split('-').map(Number);
  return Math.floor(Date.UTC(y, m - 1, d) / DAY_MS);
}

/**
 * Whole calendar-day difference between two YYYY-MM-DD WIB keys.
 */
export function diffWibDays(fromKey: string, toKey: string): number {
  return wibDateKeyToDayNumber(toKey) - wibDateKeyToDayNumber(fromKey);
}
