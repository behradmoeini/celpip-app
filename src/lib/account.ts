// Accounts and sync. The app keeps working from the device copy; when the user is signed in, that copy is merged
// with the copy in their account: at start-up, when the app comes back to the foreground, and shortly after a change.
// API keys and recordings never leave the device.
import { useSyncExternalStore } from 'react';
import { applyCloud, changeCount, emptyGen, onLocalChange, resetLocal, snapshot, type CloudDoc } from './store';
import { mergeDocs, normalize, stable } from './merge';

export const ACCOUNT_API: string = (import.meta.env.VITE_ACCOUNT_API as string | undefined) || 'https://celpip-coach-api.vercel.app';

interface Session {
  email: string;
  token: string;
  rev: number | null;   // version of the account copy this device last merged with
  lastSync: number;
  hasPassword: boolean;
  slim?: boolean;       // generated content is too large for the account copy and stays on the device
}

export interface AccountState {
  session: Session | null;
  status: 'idle' | 'syncing' | 'offline' | 'error';
  error?: string;
  notice?: string;
}

const read = <T,>(k: string): T | null => { try { return JSON.parse(localStorage.getItem(k) || 'null'); } catch { return null; } };
const write = (k: string, v: unknown) => { try { if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, JSON.stringify(v)); } catch { /* quota */ } };

let state: AccountState = { session: read<Session>('cc.account'), status: 'idle' };
const listeners = new Set<() => void>();
function set(patch: Partial<AccountState>) {
  state = { ...state, ...patch };
  if ('session' in patch) write('cc.account', state.session);
  listeners.forEach((l) => l());
}
const subscribe = (l: () => void) => { listeners.add(l); return () => { listeners.delete(l); }; };
export function useAccount(): AccountState { return useSyncExternalStore(subscribe, () => state); }
export const getAccount = () => state;

/** The account whose practice data is on this device (kept after signing out), or null if nobody has signed in here. */
export const dataOwner = () => read<string>('cc.owner');

const isDirty = () => localStorage.getItem('cc.dirty') === '1';
const setDirty = (on: boolean) => { try { if (on) localStorage.setItem('cc.dirty', '1'); else localStorage.removeItem('cc.dirty'); } catch { /* ignore */ } };

// ---- calls to the account service ----

export class ApiError extends Error {
  constructor(public status: number, message: string, public body: Record<string, unknown> = {}) { super(message); }
}

async function rpc<T>(op: string, body: Record<string, unknown> = {}, token?: string): Promise<T> {
  let r: Response;
  try {
    r = await fetch(`${ACCOUNT_API}/api/rpc`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
      body: JSON.stringify({ op, ...body }),
    });
  } catch {
    throw new ApiError(0, 'No connection to the account service. Check the internet connection and try again.');
  }
  let j: Record<string, unknown> = {};
  try { j = await r.json(); } catch { /* not JSON */ }
  if (!r.ok) throw new ApiError(r.status, typeof j.error === 'string' ? j.error : `The account service answered ${r.status}.`, j);
  return j as T;
}

let config: Promise<{ googleClientId: string | null }> | null = null;
/** Whether the service has Google sign-in set up. */
export function serviceConfig(): Promise<{ googleClientId: string | null }> {
  config ||= fetch(`${ACCOUNT_API}/api/rpc`).then((r) => r.json()).then((j) => ({ googleClientId: j.googleClientId || null }))
    .catch(() => { config = null; return { googleClientId: null }; });
  return config;
}

// ---- sync ----

let running = false;
let again = false;
let timer: ReturnType<typeof setTimeout> | undefined;
let firstChangeAt = 0;
const QUIET_MS = Number(import.meta.env.VITE_SYNC_QUIET_MS) || 30000;

const cloudForm = (d: CloudDoc, slim?: boolean): CloudDoc => (slim ? { ...d, generated: emptyGen() } : d);

export async function syncNow(): Promise<void> {
  if (!state.session) return;
  if (running) { again = true; return; }
  running = true; again = false;
  clearTimeout(timer); firstChangeAt = 0;
  const who = state.session.token;
  set({ status: 'syncing', error: undefined });
  try {
    const mark = changeCount();
    const dirty = isDirty() || state.session.rev === null;
    let remote = await rpc<{ rev: number; same?: boolean; data?: unknown }>('pull', dirty ? {} : { rev: state.session.rev }, who);
    let rev = remote.rev;
    let slim = state.session.slim;
    if (!remote.same) {
      for (let attempt = 0; ; attempt++) {
        const local = snapshot();
        const merged = remote.data ? mergeDocs(normalize(local), normalize(remote.data)) : normalize(local);
        if (state.session?.token !== who) return; // signed out or switched account while waiting
        if (stable(merged) !== stable(normalize(local))) await applyCloud(merged);
        const out = cloudForm(merged, slim);
        if (remote.data && stable(out) === stable(cloudForm(normalize(remote.data), slim))) { rev = remote.rev; break; }
        try {
          rev = (await rpc<{ rev: number }>('push', { base: remote.rev, data: out }, who)).rev;
          break;
        } catch (e) {
          if (!(e instanceof ApiError) || attempt >= 4) throw e;
          if (e.status === 409 && typeof e.body.rev === 'number') { remote = { rev: e.body.rev, data: e.body.data }; continue; }
          if (e.status === 413 && !slim) { slim = true; continue; }
          throw e;
        }
      }
    }
    if (state.session?.token !== who) return;
    const clean = changeCount() === mark;
    if (clean) setDirty(false);
    set({ session: { ...state.session, rev, lastSync: Date.now(), slim }, status: 'idle',
      notice: slim ? 'Generated practice content is too large for the account copy, so it stays on this device only.' : undefined });
    if (!clean) again = true;
  } catch (e) {
    if (state.session?.token !== who) return;
    const err = e as ApiError;
    if (err.status === 401) {
      // The session ended (password changed elsewhere, or the account was deleted). The practice data stays on the device.
      set({ session: null, status: 'idle', notice: 'You were signed out. Sign in again to keep syncing.' });
    } else if (err.status === 0) set({ status: 'offline' });
    else set({ status: 'error', error: err.message || 'Sync failed.' });
  } finally {
    running = false;
    if (again && state.session) schedule(2000);
  }
}

function schedule(ms: number) {
  clearTimeout(timer);
  timer = setTimeout(() => { void syncNow(); }, ms);
}

/** Wires sync to the app: call once at start-up. */
export function startSync(): void {
  onLocalChange(() => {
    if (!state.session) return;
    setDirty(true);
    // Wait for a quiet half minute, but never longer than four minutes after the first unsent change.
    // Leaving the app sends at once (see below), so this only matters while the app stays open.
    const now = Date.now();
    firstChangeAt ||= now;
    schedule(Math.max(1000, Math.min(QUIET_MS, firstChangeAt + 8 * QUIET_MS - now)));
  });
  document.addEventListener('visibilitychange', () => {
    if (!state.session) return;
    if (document.visibilityState === 'hidden') { if (isDirty()) void syncNow(); }
    else if (isDirty() || Date.now() - state.session.lastSync > 3 * 60000) void syncNow();
  });
  window.addEventListener('online', () => { if (state.session) void syncNow(); });
  if (state.session) schedule(1500);
}

// ---- signing in and out ----

interface AuthReply { token: string; user: { email: string; hasPassword: boolean }; recovery?: string }

async function adopt(r: AuthReply): Promise<void> {
  const owner = dataOwner();
  if (owner && owner !== r.user.email) await resetLocal(); // another account's practice data must not be mixed into this one
  write('cc.owner', r.user.email);
  setDirty(true);
  set({ session: { email: r.user.email, token: r.token, rev: null, lastSync: 0, hasPassword: r.user.hasPassword }, status: 'idle', error: undefined, notice: undefined });
  await syncNow();
}

/** Creates the account and returns the recovery code, which is shown to the user once. */
export async function signUp(email: string, password: string): Promise<string> {
  const r = await rpc<AuthReply>('signup', { email, password });
  await adopt(r);
  return r.recovery || '';
}

export async function signIn(email: string, password: string): Promise<void> {
  await adopt(await rpc<AuthReply>('login', { email, password }));
}

export async function signInWithGoogle(credential: string): Promise<void> {
  await adopt(await rpc<AuthReply>('google', { credential }));
}

/** Sets a new password with the recovery code and signs in. Returns the new recovery code. */
export async function resetPassword(email: string, recovery: string, password: string): Promise<string> {
  const r = await rpc<AuthReply>('reset', { email, recovery, password });
  await adopt(r);
  return r.recovery || '';
}

/** Changes the password; other devices are signed out. Returns the new recovery code. */
export async function changePassword(current: string, password: string): Promise<string> {
  if (!state.session) throw new ApiError(401, 'Sign in first.');
  const r = await rpc<AuthReply>('password', { current, password }, state.session.token);
  set({ session: { ...state.session, token: r.token, hasPassword: true } });
  return r.recovery || '';
}

/** Sends any unsent changes, then signs out. The practice data stays on this device. */
export async function signOut(): Promise<void> {
  if (state.session && isDirty()) await syncNow();
  clearTimeout(timer);
  set({ session: null, status: 'idle', error: undefined, notice: undefined });
}

/** Deletes the account and its copy on the server. The practice data on this device stays. */
export async function deleteAccount(password: string): Promise<void> {
  if (!state.session) return;
  await rpc('delete', { password }, state.session.token);
  clearTimeout(timer);
  write('cc.owner', null);
  setDirty(false);
  set({ session: null, status: 'idle', error: undefined, notice: undefined });
}

// ---- Google button (web only; shown when the service has a Google client ID) ----

interface GoogleId {
  initialize(o: { client_id: string; callback: (r: { credential: string }) => void }): void;
  renderButton(el: HTMLElement, o: Record<string, unknown>): void;
}
let gsi: Promise<GoogleId> | null = null;
export function googleButton(el: HTMLElement, clientId: string, onCredential: (credential: string) => void, onFail: () => void): void {
  gsi ||= new Promise<GoogleId>((ok, no) => {
    const s = document.createElement('script');
    s.src = 'https://accounts.google.com/gsi/client'; s.async = true;
    s.onload = () => ok((window as unknown as { google: { accounts: { id: GoogleId } } }).google.accounts.id);
    s.onerror = () => { gsi = null; no(new Error('Google sign-in could not be loaded.')); };
    document.head.appendChild(s);
  });
  gsi.then((id) => {
    id.initialize({ client_id: clientId, callback: (r) => onCredential(r.credential) });
    id.renderButton(el, { theme: 'outline', size: 'large', text: 'continue_with', shape: 'rectangular', logo_alignment: 'center', width: Math.max(200, Math.min(360, el.offsetWidth || 320)) });
  }).catch(onFail);
}
