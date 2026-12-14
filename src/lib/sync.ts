// Sends what the user does to the server (docs/SERVER-SYNC.md, step 1: the event log).
// Every event is first written to an outbox in IndexedDB and sent in batches, so nothing is lost offline.
// Off unless the build has VITE_SYNC_URL, and off in the Android app until that step is done.
// Never sent: the user's API keys and audio recordings.
import { set, delMany, getMany, keys } from 'idb-keyval';
import { Capacitor } from '@capacitor/core';

const URL_BASE = String(import.meta.env?.VITE_SYNC_URL || '').replace(/\/+$/, '');
export const syncOn = !!URL_BASE && !Capacitor.isNativePlatform();

const PREFIX = 'ob:';
const BATCH = 50;
const OUTBOX_MAX = 2000;       // oldest events are dropped past this, so a device that is never online cannot fill its storage
const SEND_AFTER = 4000;       // ms after an event before sending, so that several go in one request
const RETRY_MIN = 30_000;
const RETRY_MAX = 10 * 60_000;

export interface SyncEvent { id: string; ts: number; type: string; ref: string; data: Record<string, unknown> }

const rand = () => Math.random().toString(36).slice(2, 10);

export function deviceId(): string {
  try {
    let id = localStorage.getItem('cc.device');
    if (!id) { id = `d${Date.now().toString(36)}${rand()}${rand()}`; localStorage.setItem('cc.device', id); }
    return id;
  } catch { return `dtemp${rand()}${rand()}`; }
}

let version = '';
async function buildId(): Promise<string> {
  if (version) return version;
  try { const r = await fetch('./build.json', { cache: 'no-store' }); version = ((await r.json()) as { web?: string }).web || 'dev'; }
  catch { version = 'dev'; }
  return version;
}

let timer: ReturnType<typeof setTimeout> | undefined;
let sending = false;
let retry = RETRY_MIN;

/** Records one thing the user did. Returns at once; the event is stored and sent in the background. */
export function track(type: string, ref = '', data: Record<string, unknown> = {}): void {
  if (!syncOn) return;
  const ts = Date.now();
  const ev: SyncEvent = { id: `e${ts.toString(36)}${rand()}${rand()}`, ts, type, ref, data };
  // The key sorts by time, so the outbox is sent oldest first.
  void set(`${PREFIX}${String(ts).padStart(14, '0')}:${ev.id}`, ev).then(() => schedule(SEND_AFTER)).catch(() => undefined);
}

const debounced = new Map<string, ReturnType<typeof setTimeout>>();
/** For changes that arrive many times a second (typing, a slider): only the last one within `ms` is recorded. */
export function trackSoon(type: string, make: () => Record<string, unknown>, ms = 3000): void {
  if (!syncOn) return;
  clearTimeout(debounced.get(type));
  debounced.set(type, setTimeout(() => { debounced.delete(type); track(type, '', make()); }, ms));
}

function schedule(ms: number) {
  clearTimeout(timer);
  timer = setTimeout(() => { void flush(); }, ms);
}

async function outboxKeys(): Promise<string[]> {
  const all = (await keys()).filter((k): k is string => typeof k === 'string' && k.startsWith(PREFIX)).sort();
  if (all.length > OUTBOX_MAX) {
    const drop = all.splice(0, all.length - OUTBOX_MAX);
    await delMany(drop).catch(() => undefined);
  }
  return all;
}

/** Sends the outbox. `leaving` marks the request to outlive the page (tab hidden or closed). */
export async function flush(leaving = false): Promise<void> {
  if (!syncOn || sending) return;
  if (typeof navigator !== 'undefined' && navigator.onLine === false) return;
  sending = true;
  try {
    for (;;) {
      const ks = (await outboxKeys()).slice(0, BATCH);
      if (!ks.length) { retry = RETRY_MIN; return; }
      const events = (await getMany<SyncEvent>(ks)).filter(Boolean);
      // text/plain keeps this a "simple" cross-origin request: no extra preflight request for every batch.
      const r = await fetch(`${URL_BASE}/v1/events`, {
        method: 'POST',
        headers: { 'Content-Type': 'text/plain;charset=UTF-8' },
        body: JSON.stringify({ device: { id: deviceId(), platform: 'web', version: await buildId() }, events }),
        keepalive: leaving,
      });
      if (r.ok || (r.status >= 400 && r.status < 500 && r.status !== 429)) {
        // Stored, or refused as invalid: either way these must not be sent again.
        await delMany(ks);
        retry = RETRY_MIN;
        if (leaving) return;
        continue;
      }
      throw new Error(`HTTP ${r.status}`);
    }
  } catch {
    schedule(retry);
    retry = Math.min(retry * 2, RETRY_MAX);
  } finally {
    sending = false;
  }
}

/** Removes this device and everything it sent from the server, and empties the outbox. */
export async function forgetOnServer(): Promise<boolean> {
  if (!syncOn) return false;
  try {
    const ks = await outboxKeys();
    await delMany(ks);
    const r = await fetch(`${URL_BASE}/v1/forget`, {
      method: 'POST', headers: { 'Content-Type': 'text/plain;charset=UTF-8' }, body: JSON.stringify({ device: deviceId() }),
    });
    return r.ok;
  } catch { return false; }
}

let errors = 0;
function reportError(msg: string, where: string) {
  if (++errors > 20) return; // a loop of errors must not flood the log
  track('app_error', '', { msg: msg.slice(0, 200), where: where.slice(0, 120), screen: (window.location.hash.slice(1) || '/').split('?')[0] });
}

/** Called once at start-up. */
export function startSync(): void {
  if (!syncOn) return;
  const standalone = typeof matchMedia === 'function' && matchMedia('(display-mode: standalone)').matches;
  track('app_open', '', {
    lang: navigator.language, tz: Intl.DateTimeFormat().resolvedOptions().timeZone || '',
    w: window.innerWidth, h: window.innerHeight, installed: standalone,
  });
  window.addEventListener('error', (e) => reportError(String(e.message || 'error'), `${String(e.filename || '').split('/').pop() || ''}:${e.lineno || 0}`));
  window.addEventListener('unhandledrejection', (e) => reportError(String((e.reason && (e.reason.message || e.reason)) || 'rejection'), 'promise'));
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') void flush(true); });
  window.addEventListener('pagehide', () => { void flush(true); });
  window.addEventListener('online', () => { void flush(); });
  schedule(SEND_AFTER);
}
