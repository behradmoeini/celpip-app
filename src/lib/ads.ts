// AdMob ads, Google Play build only (see build.ts). The web build and the sideload APK never load this file.
//
// - Consent first: Google's User Messaging Platform (UMP) decides whether a consent form is needed; ads are requested
//   only when it says they may be. Settings shows "Privacy options" when UMP requires that entry point.
// - Banner: adaptive, at the bottom, on home and menu screens only.
// - Interstitial: at most once every 4 minutes, only at a natural break: going back to a menu screen after a practice
//   attempt was saved. Never in exam mode or drive mode, never during a timed part, while audio plays or while recording.
// - Ads must never block the app: every call is guarded and failures (offline, no fill) are ignored.

import { AdMob, AdmobConsentStatus, BannerAdPluginEvents, BannerAdPosition, BannerAdSize, InterstitialAdPluginEvents } from '@capacitor-community/admob';
import { getState } from './store';
import { inTask } from '../ui/common';
import { mediaIdle } from './activity';
import { adsState, setAdsState } from './ads-state';

// Google's official test IDs are the defaults. Real IDs go in .env.play.local (see README, "Google Play build").
const BANNER_ID = import.meta.env.VITE_ADMOB_BANNER_ID || 'ca-app-pub-3940256099942544/6300978111';
const INTERSTITIAL_ID = import.meta.env.VITE_ADMOB_INTERSTITIAL_ID || 'ca-app-pub-3940256099942544/1033173712';

const INTERSTITIAL_GAP = 4 * 60 * 1000;
/** Home and menu screens: the only places a banner shows and an interstitial may appear. */
const MENU = new Set(['/', '/speaking', '/writing', '/listening', '/reading', '/vocab', '/coach', '/more']);

const ready = () => adsState().ready;

const route = () => (window.location.hash.slice(1) || '/').split('?')[0].replace(/\/+$/, '') || '/';
const isMenu = () => MENU.has(route());
/** Practice attempts outside exam and drive mode. */
const practiceCount = () => getState().attempts.filter((a) => a.mode !== 'exam' && a.mode !== 'drive').length;

let banner: 'none' | 'loading' | 'shown' | 'hidden' | 'failed' = 'none';
let bannerFailedAt = 0;
let bannerHeight = 0;
let interstitialLoaded = false;
let interstitialLoading = false;
let fullScreen = false;
let lastInterstitial = Date.now(); // none in the first 4 minutes either
let seenAttempts = 0;
let breakPending = false;

const setAdHeight = (h: number) => {
  document.documentElement.style.setProperty('--ad-h', `${Math.max(0, Math.round(h))}px`);
  document.documentElement.classList.toggle('ad', h > 0);
};

async function syncBanner(): Promise<void> {
  if (!ready()) return;
  const want = isMenu() && !inTask() && !fullScreen;
  try {
    if (want) {
      if (banner === 'hidden') { banner = 'shown'; await AdMob.resumeBanner(); setAdHeight(bannerHeight); return; }
      if (banner === 'failed' && Date.now() - bannerFailedAt < 60_000) return;
      if (banner === 'none' || banner === 'failed') {
        if (banner === 'failed') await AdMob.removeBanner().catch(() => undefined);
        banner = 'loading';
        await AdMob.showBanner({ adId: BANNER_ID, adSize: BannerAdSize.ADAPTIVE_BANNER, position: BannerAdPosition.BOTTOM_CENTER, margin: 0 });
        if (banner === 'loading') banner = 'shown';
        if (!isMenu() || inTask()) void syncBanner(); // the route changed while it loaded
      }
    } else if (banner === 'shown' || banner === 'loading') {
      banner = 'hidden';
      setAdHeight(0);
      await AdMob.hideBanner();
    }
  } catch {
    banner = 'failed'; bannerFailedAt = Date.now(); setAdHeight(0);
  }
}

function prepareInterstitial(): void {
  if (!ready() || interstitialLoaded || interstitialLoading) return;
  interstitialLoading = true;
  AdMob.prepareInterstitial({ adId: INTERSTITIAL_ID })
    .then(() => { interstitialLoaded = true; })
    .catch(() => { interstitialLoaded = false; })
    .finally(() => { interstitialLoading = false; });
}

/** Shows the interstitial when every condition for a natural break holds. Otherwise does nothing. */
async function maybeInterstitial(): Promise<void> {
  if (!ready() || !breakPending || fullScreen) return;
  if (Date.now() - lastInterstitial < INTERSTITIAL_GAP) return;
  if (!isMenu() || inTask() || !mediaIdle() || document.visibilityState !== 'visible') return;
  if (!interstitialLoaded) { prepareInterstitial(); return; }
  breakPending = false;
  interstitialLoaded = false;
  lastInterstitial = Date.now();
  fullScreen = true;
  try { await AdMob.showInterstitial(); } catch { fullScreen = false; prepareInterstitial(); }
}

function onRoute(): void {
  const n = practiceCount();
  if (n > seenAttempts) { seenAttempts = n; breakPending = true; }
  if (/^\/(exam|drive)(\/|$)/.test(route())) breakPending = false;
  void syncBanner();
  // a short delay lets the menu screen render first, and lets a task that starts at once mark itself
  setTimeout(() => { void maybeInterstitial(); }, 600);
}

/** Opens Google's privacy options form (Settings). */
export async function showPrivacyOptions(): Promise<void> {
  try { await AdMob.showPrivacyOptionsForm(); } catch { /* not available */ }
  try {
    const info = await AdMob.requestConsentInfo();
    setAdsState({ privacyOptions: String(info.privacyOptionsRequirementStatus) === 'REQUIRED' });
    if (info.canRequestAds && !ready()) await start();
  } catch { /* offline */ }
}

let started = false;
async function start(): Promise<void> {
  if (started) return;
  started = true;
  await AdMob.initialize();
  AdMob.addListener(BannerAdPluginEvents.SizeChanged, (s) => { if (s.height > 0) bannerHeight = s.height; if (banner === 'shown' || banner === 'loading') setAdHeight(s.height); }).catch(() => undefined);
  AdMob.addListener(BannerAdPluginEvents.FailedToLoad, () => { banner = 'failed'; bannerFailedAt = Date.now(); setAdHeight(0); }).catch(() => undefined);
  AdMob.addListener(InterstitialAdPluginEvents.Dismissed, () => { fullScreen = false; prepareInterstitial(); void syncBanner(); }).catch(() => undefined);
  AdMob.addListener(InterstitialAdPluginEvents.FailedToShow, () => { fullScreen = false; prepareInterstitial(); void syncBanner(); }).catch(() => undefined);
  seenAttempts = practiceCount();
  setAdsState({ ready: true });
  window.addEventListener('hashchange', onRoute);
  // timed parts toggle the "focus" class without a route change: keep the banner in step
  new MutationObserver(() => { void syncBanner(); }).observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
  void syncBanner();
  prepareInterstitial();
}

/** Called once at start-up in the Play build. Never throws and never waits on the network for the UI. */
export async function initAds(): Promise<void> {
  try {
    let info = await AdMob.requestConsentInfo();
    if (info.status === AdmobConsentStatus.REQUIRED && info.isConsentFormAvailable) info = await AdMob.showConsentForm();
    setAdsState({ privacyOptions: String(info.privacyOptionsRequirementStatus) === 'REQUIRED' });
    if (info.canRequestAds) await start();
  } catch {
    // offline or the consent service failed: no ads this session, the app works as usual
  }
}
