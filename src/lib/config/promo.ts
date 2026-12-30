/**
 * Build-time commercial promotion switch.
 * When PROMO_ENABLED=false (e.g., npm run build:no-promo), ALL affiliate links
 * and promotional pitches are physically omitted while objective data, tools,
 * pricing medians, and sorting remain 100% identical.
 */
export function isPromoEnabled(): boolean {
  const proc = (globalThis as { process?: { env?: Record<string, string | undefined> } }).process;
  return proc?.env?.PROMO_ENABLED !== 'false';
}
