// What Settings needs to know about ads, without loading the AdMob plugin outside the Play build.
import { useSyncExternalStore } from 'react';
import { showPrivacyOptions } from '@ads';

export interface AdsState { ready: boolean; privacyOptions: boolean }
let st: AdsState = { ready: false, privacyOptions: false };
const subs = new Set<() => void>();
export const adsState = () => st;
export const setAdsState = (p: Partial<AdsState>) => { st = { ...st, ...p }; subs.forEach((f) => f()); };
export const useAds = () => useSyncExternalStore((f) => { subs.add(f); return () => subs.delete(f); }, () => st);

/** Opens Google's privacy options form (Play build only). */
export async function openPrivacyOptions(): Promise<void> {
  try { await showPrivacyOptions(); } catch { /* not available */ }
}
