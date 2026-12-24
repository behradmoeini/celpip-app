// Self-update.
//
// The website (Vercel project celpip-coach) publishes version.json with every build: the build id of the app files, the Android
// versionCode they were built with, and the SHA-256 of every file.
//
// Android app:
//   - same versionCode, different build id: the changed files are downloaded in the background (unchanged files,
//     including the bundled audio, are reused) and the new build starts the next time the app is opened, or at once
//     with "Restart now". A build that fails to start rolls back to the previous one by itself.
//   - newer versionCode: native code changed, so a new APK is needed. "Update" downloads it inside the app and opens
//     the Android installer; Android requires the user to confirm an install, so this step cannot be silent.
// Web: the service worker fetches the new files; "Reload" switches to them.

import { useSyncExternalStore } from 'react';
import { isNative } from './tts';
import { PLAY } from './build';

// The Google Play build (PLAY) never updates itself: every entry point below returns at once.

// Until 14 December 2026 the site was on GitHub Pages (behradmoeini.github.io/celpip-app). Apps installed before then
// still look there, so that address has to keep serving a build with this constant until they have updated.
export const SITE = 'https://celpipcoach.vercel.app/';
const AUTO_EVERY = 20 * 60 * 1000;

interface FileEntry { file_name: string; file_hash: string }
interface Index { web: string; native: number; nativeName: string; apk: string; built: string; files: FileEntry[]; notes?: string[] }

export type UpdateStatus = 'idle' | 'checking' | 'current' | 'downloading' | 'ready' | 'native' | 'installing' | 'error';
export interface UpdateState {
  status: UpdateStatus;
  current?: string;      // build id running now
  latest?: string;       // build id on the website
  nativeInstalled?: string;
  nativeLatest?: string;
  checkedAt?: number;
  notes?: string[];      // what the build on the website changes (release-notes.md)
  progress?: number;     // 0..1 while downloading an APK
  error?: string;
  dismissed?: boolean;
}

let state: UpdateState = { status: 'idle' };
const subs = new Set<() => void>();
const set = (patch: Partial<UpdateState>) => { state = { ...state, ...patch }; subs.forEach((f) => f()); };
export const useUpdate = () => useSyncExternalStore((f) => { subs.add(f); return () => subs.delete(f); }, () => state);
export const dismissUpdate = () => set({ dismissed: true });

let bundleId: string | null = null;
let remote: Index | null = null;
let busy = false;

async function localBuild(): Promise<string> {
  try { const r = await fetch('./build.json', { cache: 'no-store' }); return ((await r.json()) as { web: string }).web || ''; } catch { return ''; }
}
async function remoteIndex(): Promise<Index> {
  const r = await fetch(`${SITE}version.json?t=${Date.now()}`, { cache: 'no-store' });
  if (!r.ok) throw new Error(`update index: HTTP ${r.status}`);
  return (await r.json()) as Index;
}

/** Called once at start-up inside the Android app. Confirms that the running build works, so it is not rolled back. */
export async function confirmBuildWorks(): Promise<void> {
  if (PLAY) return;
  if (!isNative) return;
  try { const { CapacitorUpdater } = await import('@capgo/capacitor-updater'); await CapacitorUpdater.notifyAppReady(); } catch { /* not fatal */ }
}

export async function checkForUpdate(manual = false): Promise<void> {
  if (PLAY) return;
  if (busy) return;
  if (!manual && state.checkedAt && Date.now() - state.checkedAt < AUTO_EVERY) return;
  if (!manual && (state.status === 'ready' || state.status === 'native')) return;
  busy = true;
  set({ status: 'checking', error: undefined, ...(manual ? { dismissed: false } : {}) });
  try {
    const [current, idx] = await Promise.all([localBuild(), remoteIndex()]);
    remote = idx;
    set({ current, latest: idx.web, nativeLatest: idx.nativeName, notes: Array.isArray(idx.notes) ? idx.notes.slice(0, 5).map(String) : undefined, checkedAt: Date.now() });
    if (!isNative) {
      if (!current || idx.web === current) { set({ status: 'current' }); return; }
      const reg = await navigator.serviceWorker?.getRegistration();
      await reg?.update();
      set({ status: 'ready' });
      return;
    }
    const { App } = await import('@capacitor/app');
    const info = await App.getInfo();
    const installed = Number(info.build) || 0;
    set({ nativeInstalled: info.version });
    if (idx.native > installed) { set({ status: 'native' }); return; }
    // the website is behind this app (it is built before the website updates): nothing to do
    if (idx.native < installed || !current || idx.web === current) { set({ status: 'current' }); return; }
    set({ status: 'downloading' });
    const { CapacitorUpdater } = await import('@capgo/capacitor-updater');
    const b = await CapacitorUpdater.download({
      url: `${SITE}version.json`,
      version: idx.web,
      manifest: idx.files.map((f) => ({ file_name: f.file_name, file_hash: f.file_hash, download_url: `${SITE}${f.file_name.split('/').map(encodeURIComponent).join('/')}?v=${idx.web}` })),
    });
    await CapacitorUpdater.next({ id: b.id });
    bundleId = b.id;
    set({ status: 'ready' });
  } catch (e) {
    set({ status: 'error', error: (e as Error).message || String(e), checkedAt: Date.now() });
  } finally { busy = false; }
}

/** Switches to the downloaded build now. */
export async function restartNow(): Promise<void> {
  if (PLAY) return;
  if (!isNative) { window.location.reload(); return; }
  if (!bundleId) return;
  const { CapacitorUpdater } = await import('@capgo/capacitor-updater');
  await CapacitorUpdater.set({ id: bundleId });
}

/** Downloads the new APK and opens the Android installer; falls back to the browser download. */
export async function installApk(): Promise<void> {
  if (PLAY) return;
  const url = `${SITE}${remote?.apk || 'CELPIP-Coach.apk'}?v=${remote?.native ?? Date.now()}`;
  set({ status: 'installing', progress: 0, error: undefined });
  try {
    const { Filesystem, Directory } = await import('@capacitor/filesystem');
    const { FileOpener } = await import('@capawesome-team/capacitor-file-opener');
    const h = await Filesystem.addListener('progress', (p) => { if (p.contentLength) set({ progress: p.bytes / p.contentLength }); });
    try {
      const r = await Filesystem.downloadFile({ url, path: 'CELPIP-Coach-update.apk', directory: Directory.Cache, progress: true });
      const path = r.path || (await Filesystem.getUri({ path: 'CELPIP-Coach-update.apk', directory: Directory.Cache })).uri;
      await FileOpener.openFile({ path, mimeType: 'application/vnd.android.package-archive' });
    } finally { h.remove(); }
    set({ status: 'native' });
  } catch (e) {
    set({ status: 'native', error: `In-app install failed (${(e as Error).message || e}). Opening the download in the browser instead.` });
    try { const { Browser } = await import('@capacitor/browser'); await Browser.open({ url }); } catch { window.open(url, '_blank'); }
  }
}

/** Checks at start-up and whenever the app comes back to the foreground. */
export function startUpdateChecks(): void {
  if (PLAY) return;
  const run = () => { void checkForUpdate(false); };
  setTimeout(run, 4000);
  if (isNative) {
    import('@capacitor/app').then(({ App }) => App.addListener('resume', run)).catch(() => undefined);
  } else {
    document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') run(); });
  }
}
