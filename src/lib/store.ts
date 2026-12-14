// Local persistence. Settings, profile, activity and spaced-repetition state live in localStorage;
// attempts, recordings, generated content and cached audio live in IndexedDB. The device copy is the working copy.
// When the user signs in (see account.ts), everything except API keys and recordings is also kept in their account.
// Every change is also reported to the activity server through ./sync when the build has one (never the API
// keys, never the audio, never the text of an attempt).
import { get, set, del, keys } from 'idb-keyval';
import { useSyncExternalStore } from 'react';
import type { ListeningPart, ReadingPart, SpeakingPrompt, WritingPrompt } from '../content/types';
import type { Metrics } from './audio';
import type { SpeakingFeedback, WritingFeedback } from './ai';
import { track, trackSoon, flush } from './sync';

export interface Settings {
  geminiKey: string;
  anthropicKey: string;
  models: { transcribe: string; rater: string; tts: string; image: string; writer: string };
  hideStems: boolean;   // Listening Parts 1-3: question text hidden, as in the real test
  ttsRate: number;      // device voice rate for drive mode and generated listening
  hdVoices: boolean;    // use Gemini TTS for generated listening when possible
}

export const DEFAULT_SETTINGS: Settings = {
  geminiKey: '',
  anthropicKey: '',
  models: {
    transcribe: 'gemini-3.5-transcribe',
    rater: 'gemini-4-hydrogen',
    tts: 'gemini-3.8-flash-tts',
    image: 'gemini-nano-banana-2.1',
    writer: 'claude-opus-5-5',
  },
  hideStems: true,
  ttsRate: 1,
  hdVoices: false,
};

export interface Profile {
  onboarded: boolean;
  scores?: { L: number; R: number; W: number; S: number };
  lastTest?: string;
  nextTest?: string;
  target: number;
}

export type Kind = 'speaking' | 'writing' | 'listening' | 'reading' | 'vocab' | 'shadow';
export type Mode = 'quick' | 'section' | 'exam' | 'drive';

export interface AnswerLog { q: string; picked: number; correct: boolean; qtype: string; trap?: string }

export interface Attempt {
  id: string;
  u?: number;          // last change, for merging copies from two devices
  kind: Kind;
  ref: string;          // content id
  ts: number;
  secs: number;
  mode: Mode;
  examId?: string;
  part?: number;        // listening / reading
  answers?: AnswerLog[];
  task?: number;        // speaking / writing
  metrics?: Metrics;
  transcript?: string;
  feedback?: SpeakingFeedback;
  hasAudio?: boolean;
  redoTarget?: string;  // the single target carried into a redo
  lowConfidence?: boolean; // recorded in drive mode
  text?: string;        // writing
  wfeedback?: WritingFeedback;
  micro?: boolean;
  right?: number;       // vocab
  total?: number;
}

export interface Generated {
  listening: ListeningPart[];
  reading: ReadingPart[];
  speaking: SpeakingPrompt[];
  writing: WritingPrompt[];
}

export interface SrsCard { due: number; interval: number; ease: number; reps: number; lapses: number; t?: number }

/** When settings and profile last changed, and what was deleted, so that two devices can be merged. */
export interface Meta { settingsAt: number; profileAt: number; del: Record<string, number> }

interface State {
  settings: Settings;
  profile: Profile;
  attempts: Attempt[];
  generated: Generated;
  srs: Record<string, SrsCard>;
  days: Record<string, number>; // YYYY-MM-DD -> seconds practised
  meta: Meta;
  ready: boolean;
}

const ls = {
  read<T>(k: string, d: T): T {
    try { const v = localStorage.getItem(k); return v ? { ...d, ...JSON.parse(v) } : d; } catch { return d; }
  },
  readRaw<T>(k: string, d: T): T {
    try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch { return d; }
  },
  write(k: string, v: unknown) { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* quota */ } },
};

export const emptyGen = (): Generated => ({ listening: [], reading: [], speaking: [], writing: [] });
const emptyMeta = (): Meta => ({ settingsAt: 0, profileAt: 0, del: {} });
const emptyProfile = (): Profile => ({ onboarded: false, target: 12 });

let state: State = {
  settings: (() => {
    const s = ls.read<Settings>('cc.settings', DEFAULT_SETTINGS);
    return { ...s, models: { ...DEFAULT_SETTINGS.models, ...(s.models || {}) } };
  })(),
  profile: ls.read<Profile>('cc.profile', emptyProfile()),
  attempts: [],
  generated: emptyGen(),
  srs: ls.readRaw<Record<string, SrsCard>>('cc.srs', {}),
  days: ls.readRaw<Record<string, number>>('cc.days', {}),
  meta: (() => { const m = ls.read<Meta>('cc.meta', emptyMeta()); return { ...m, del: m.del || {} }; })(),
  ready: false,
};

const listeners = new Set<() => void>();
function commit(patch: Partial<State>) {
  state = { ...state, ...patch };
  listeners.forEach((l) => l());
}
const subscribe = (l: () => void) => { listeners.add(l); return () => { listeners.delete(l); }; };

export function useStore(): State { return useSyncExternalStore(subscribe, () => state); }
export const getState = () => state;

// ---- change tracking for the account copy ----
// Every change the user makes on this device bumps the counter; changes that arrive from the account do not.
let changes = 0;
const changeListeners = new Set<() => void>();
export const changeCount = () => changes;
export const onLocalChange = (l: () => void) => { changeListeners.add(l); return () => { changeListeners.delete(l); }; };
function touched() { changes++; changeListeners.forEach((l) => l()); }
function saveMeta(patch: Partial<Meta>) {
  const meta = { ...state.meta, ...patch };
  ls.write('cc.meta', meta);
  return meta;
}

export async function initStore() {
  try {
    const [attempts, generated] = await Promise.all([get<Attempt[]>('attempts'), get<Generated>('generated')]);
    commit({ attempts: attempts || [], generated: { ...emptyGen(), ...(generated || {}) }, ready: true });
  } catch {
    commit({ ready: true });
  }
}

export function saveSettings(patch: Partial<Settings>) {
  const settings = { ...state.settings, ...patch };
  ls.write('cc.settings', settings);
  // API keys never leave the device, so a key change alone is not a change to the account copy.
  const shared = Object.keys(patch).some((k) => k !== 'geminiKey' && k !== 'anthropicKey');
  commit(shared ? { settings, meta: saveMeta({ settingsAt: Date.now() }) } : { settings });
  if (shared) touched();
  // Typing a key or moving a slider calls this many times: one event for the result. Key values are never sent.
  trackSoon('settings_changed', () => {
    const s = state.settings;
    return { models: s.models, hideStems: s.hideStems, ttsRate: s.ttsRate, hdVoices: s.hdVoices, hasGeminiKey: !!s.geminiKey, hasAnthropicKey: !!s.anthropicKey };
  });
}

export function saveProfile(patch: Partial<Profile>) {
  const profile = { ...state.profile, ...patch };
  ls.write('cc.profile', profile);
  commit({ profile, meta: saveMeta({ profileAt: Date.now() }) });
  touched();
  track('profile_saved', '', { ...profile });
}

export const dayKey = (d = new Date()) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

export function addActivity(secs: number) {
  if (!(secs > 0)) return;
  const k = dayKey();
  const days = { ...state.days, [k]: (state.days[k] || 0) + Math.round(secs) };
  ls.write('cc.days', days);
  commit({ days });
  touched();
  track('activity', k, { secs: Math.round(secs) });
}

export const newId = () => `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`;

/** What the event log keeps about an attempt: its shape and result, not the text or the audio. */
const attemptSummary = (a: Attempt) => ({
  id: a.id, kind: a.kind, mode: a.mode, task: a.task, part: a.part, secs: a.secs, examId: a.examId,
  answers: a.answers?.length, correct: a.answers?.filter((x) => x.correct).length, right: a.right, total: a.total,
  hasAudio: !!a.hasAudio, chars: a.text?.length, micro: a.micro, redo: !!a.redoTarget, lowConfidence: a.lowConfidence,
  band: (a.feedback || a.wfeedback)?.overall,
});

export async function saveAttempt(a: Attempt, audio?: Blob) {
  const attempts = [...state.attempts.filter((x) => x.id !== a.id), { ...a, u: Date.now() }];
  commit({ attempts });
  touched();
  track('attempt_saved', a.ref, attemptSummary(a));
  try {
    await set('attempts', attempts);
    if (audio) await set(`rec:${a.id}`, audio);
  } catch { /* storage full: attempt stays in memory for this session */ }
}

export async function updateAttempt(id: string, patch: Partial<Attempt>) {
  const attempts = state.attempts.map((x) => (x.id === id ? { ...x, ...patch, u: Date.now() } : x));
  commit({ attempts });
  touched();
  const now = attempts.find((x) => x.id === id);
  if (now) track('attempt_updated', now.ref, { ...attemptSummary(now), fields: Object.keys(patch), model: (patch.feedback || patch.wfeedback)?.model });
  try { await set('attempts', attempts); } catch { /* ignore */ }
}

export async function deleteAttempt(id: string) {
  const gone = state.attempts.find((x) => x.id === id);
  const attempts = state.attempts.filter((x) => x.id !== id);
  commit({ attempts, meta: saveMeta({ del: { ...state.meta.del, [id]: Date.now() } }) });
  touched();
  if (gone) track('attempt_deleted', gone.ref, { id, kind: gone.kind });
  try { await set('attempts', attempts); await del(`rec:${id}`); } catch { /* ignore */ }
}

export const loadRecording = (id: string) => get<Blob>(`rec:${id}`).catch(() => undefined);

export async function addGenerated<K extends keyof Generated>(kind: K, item: Generated[K][number]) {
  const generated = { ...state.generated, [kind]: [...state.generated[kind], item] } as Generated;
  commit({ generated });
  touched();
  track('content_generated', (item as { id: string }).id, { kind });
  try { await set('generated', generated); } catch { /* ignore */ }
}

export async function removeGenerated<K extends keyof Generated>(kind: K, id: string) {
  const generated = { ...state.generated, [kind]: (state.generated[kind] as { id: string }[]).filter((x) => x.id !== id) } as Generated;
  commit({ generated, meta: saveMeta({ del: { ...state.meta.del, [`g:${id}`]: Date.now() } }) });
  touched();
  track('content_removed', id, { kind });
  try { await set('generated', generated); } catch { /* ignore */ }
}

export function saveSrs(id: string, card: SrsCard) {
  const srs = { ...state.srs, [id]: { ...card, t: Date.now() } };
  ls.write('cc.srs', srs);
  commit({ srs });
  touched();
  track('vocab_review', id, { interval: card.interval, reps: card.reps, lapses: card.lapses, ease: card.ease });
}

export const cacheGet = <T,>(k: string) => get<T>(`cache:${k}`).catch(() => undefined);
export const cacheSet = (k: string, v: unknown) => set(`cache:${k}`, v).catch(() => undefined);

// ---- streak and time ----

export function streak(days: Record<string, number>): number {
  let n = 0;
  const d = new Date();
  if (!days[dayKey(d)]) d.setDate(d.getDate() - 1); // today not done yet does not break the streak
  while (days[dayKey(d)] >= 60) { n++; d.setDate(d.getDate() - 1); }
  return n;
}

export function minutesLastDays(days: Record<string, number>, n: number): number {
  let secs = 0;
  const d = new Date();
  for (let i = 0; i < n; i++) { secs += days[dayKey(d)] || 0; d.setDate(d.getDate() - 1); }
  return Math.round(secs / 60);
}

// ---- export / import ----

export function exportData(includeKeys: boolean): string {
  track('data_exported', '', { withKeys: includeKeys, attempts: state.attempts.length });
  const settings = includeKeys ? state.settings : { ...state.settings, geminiKey: '', anthropicKey: '' };
  return JSON.stringify({ app: 'celpip-coach', version: 1, exported: new Date().toISOString(), settings,
    profile: state.profile, attempts: state.attempts, generated: state.generated, srs: state.srs, days: state.days });
}

export async function importData(json: string) {
  const d = JSON.parse(json);
  if (d.app !== 'celpip-coach') throw new Error('Not a CELPIP Coach export file');
  const settings = { ...state.settings, ...d.settings, geminiKey: d.settings?.geminiKey || state.settings.geminiKey,
    anthropicKey: d.settings?.anthropicKey || state.settings.anthropicKey };
  ls.write('cc.settings', settings); ls.write('cc.profile', d.profile || state.profile);
  ls.write('cc.srs', d.srs || {}); ls.write('cc.days', d.days || {});
  await set('attempts', d.attempts || []); await set('generated', { ...emptyGen(), ...(d.generated || {}) });
  const now = Date.now();
  commit({ settings, profile: d.profile || state.profile, attempts: d.attempts || [], srs: d.srs || {}, days: d.days || {},
    generated: { ...emptyGen(), ...(d.generated || {}) }, meta: saveMeta({ settingsAt: now, profileAt: now }) });
  touched();
  track('data_imported', '', { attempts: (d.attempts || []).length });
}

// ---- the account copy ----

/** What is kept in the user's account: everything except API keys, recordings and cached audio. */
export interface CloudDoc {
  v: 1;
  settings: Omit<Settings, 'geminiKey' | 'anthropicKey'>;
  settingsAt: number;
  profile: Profile;
  profileAt: number;
  attempts: Attempt[];
  generated: Generated;
  srs: Record<string, SrsCard>;
  days: Record<string, number>;
  del: Record<string, number>;
}

export function snapshot(): CloudDoc {
  const { geminiKey: _g, anthropicKey: _a, ...settings } = state.settings;
  return { v: 1, settings, settingsAt: state.meta.settingsAt, profile: state.profile, profileAt: state.meta.profileAt,
    attempts: state.attempts, generated: state.generated, srs: state.srs, days: state.days, del: state.meta.del };
}

/** Replaces the device copy with a merged copy from the account. API keys and recordings on the device are kept. */
export async function applyCloud(d: CloudDoc) {
  const settings: Settings = { ...DEFAULT_SETTINGS, ...d.settings, models: { ...DEFAULT_SETTINGS.models, ...(d.settings?.models || {}) },
    geminiKey: state.settings.geminiKey, anthropicKey: state.settings.anthropicKey };
  const meta: Meta = { settingsAt: d.settingsAt || 0, profileAt: d.profileAt || 0, del: d.del || {} };
  const gone = state.attempts.filter((a) => meta.del[a.id]).map((a) => a.id);
  commit({ settings, profile: d.profile, attempts: d.attempts, generated: d.generated, srs: d.srs, days: d.days, meta });
  ls.write('cc.settings', settings); ls.write('cc.profile', d.profile); ls.write('cc.srs', d.srs); ls.write('cc.days', d.days); ls.write('cc.meta', meta);
  try {
    await set('attempts', d.attempts); await set('generated', d.generated);
    for (const id of gone) await del(`rec:${id}`);
  } catch { /* storage full: the merged copy stays in memory for this session */ }
}

/** Empties the practice data on this device without reloading (used when a different account signs in). Cached audio stays. */
export async function resetLocal() {
  try { for (const k of await keys()) if (!String(k).startsWith('cache:')) await del(k); } catch { /* ignore */ }
  ['cc.settings', 'cc.profile', 'cc.srs', 'cc.days', 'cc.exam', 'cc.meta'].forEach((k) => localStorage.removeItem(k));
  commit({ settings: DEFAULT_SETTINGS, profile: emptyProfile(), attempts: [], generated: emptyGen(), srs: {}, days: {}, meta: emptyMeta() });
}

export async function wipeAll() {
  for (const k of await keys()) await del(k);
  track('data_erased');
  await flush(true);
  ['cc.settings', 'cc.profile', 'cc.srs', 'cc.days', 'cc.exam', 'cc.meta', 'cc.account', 'cc.owner', 'cc.dirty', 'cc.keyAsked', 'cc.accountAsked'].forEach((k) => localStorage.removeItem(k));
  location.reload();
}
