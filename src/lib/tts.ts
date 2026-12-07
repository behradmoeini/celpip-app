// Audio output: recorded files, and the device voice (Web Speech in a browser, native TTS in the Android app).
import { Capacitor } from '@capacitor/core';
import { TextToSpeech } from '@capacitor-community/text-to-speech';
import { KeepAwake } from '@capacitor-community/keep-awake';
import { audioStarted, audioEnded } from './activity';

export const isNative = Capacitor.isNativePlatform();

export class Aborted extends Error { constructor() { super('aborted'); this.name = 'AbortError'; } }
export const isAbort = (e: unknown) => e instanceof Error && e.name === 'AbortError';

export function sleep(ms: number, signal?: AbortSignal): Promise<void> {
  return new Promise((resolve, reject) => {
    if (signal?.aborted) return reject(new Aborted());
    const t = setTimeout(() => { signal?.removeEventListener('abort', onAbort); resolve(); }, ms);
    const onAbort = () => { clearTimeout(t); reject(new Aborted()); };
    signal?.addEventListener('abort', onAbort, { once: true });
  });
}

/** Plays a URL or blob to the end. Rejects with AbortError when the signal fires. */
export function playAudio(src: string | Blob, signal?: AbortSignal, onTime?: (t: number) => void, rate = 1): Promise<void> {
  return new Promise((resolve, reject) => {
    if (signal?.aborted) return reject(new Aborted());
    const url = typeof src === 'string' ? src : URL.createObjectURL(src);
    const a = new Audio(url);
    a.preload = 'auto';
    a.playbackRate = rate;
    audioStarted();
    let ended = false;
    const done = (err?: Error) => {
      if (!ended) { ended = true; audioEnded(); }
      a.ontimeupdate = null; a.onended = null; a.onerror = null;
      signal?.removeEventListener('abort', onAbort);
      if (typeof src !== 'string') URL.revokeObjectURL(url);
      err ? reject(err) : resolve();
    };
    const onAbort = () => { a.pause(); done(new Aborted()); };
    signal?.addEventListener('abort', onAbort, { once: true });
    a.ontimeupdate = () => onTime?.(a.currentTime);
    a.onended = () => done();
    a.onerror = () => done(new Error('Audio could not be played'));
    a.play().catch((e) => done(e instanceof Error ? e : new Error(String(e))));
  });
}

export interface VoiceOpt { gender?: 'm' | 'f'; variant?: number; rate?: number }

const hasWebSpeech = typeof window !== 'undefined' && 'speechSynthesis' in window;
export const hasTts = () => isNative || hasWebSpeech;

let webVoices: SpeechSynthesisVoice[] = [];
function loadVoices() {
  if (!hasWebSpeech) return;
  webVoices = speechSynthesis.getVoices().filter((v) => /^en[-_]/i.test(v.lang));
}
if (hasWebSpeech) { loadVoices(); speechSynthesis.addEventListener?.('voiceschanged', loadVoices); }

const FEMALE = /female|samantha|zira|aria|jenny|ava|allison|susan|karen|victoria|linda|heather|clara|emma|libby|sonia|michelle|joanna|salli|kendra|kimberly|google us english/i;
const MALE = /\bmale|david|mark|guy|alex|daniel|fred|tom|liam|ryan|george|matthew|joey|justin|eric|roger|christopher|brian/i;

function pickWebVoice(o: VoiceOpt): SpeechSynthesisVoice | undefined {
  if (!webVoices.length) loadVoices();
  const na = webVoices.filter((v) => /en[-_](US|CA)/i.test(v.lang));
  const pool = na.length ? na : webVoices;
  const byGender = pool.filter((v) => (o.gender === 'm' ? MALE.test(v.name) && !/female/i.test(v.name) : o.gender === 'f' ? FEMALE.test(v.name) : true));
  const list = byGender.length ? byGender : pool;
  return list[(o.variant || 0) % Math.max(1, list.length)];
}

function chunks(text: string): string[] {
  const parts = text.replace(/\s+/g, ' ').match(/[^.!?;]+[.!?;]*\s*/g) || [text];
  const out: string[] = [];
  for (const p of parts) {
    if (out.length && (out[out.length - 1] + p).length < 180) out[out.length - 1] += p; else out.push(p);
  }
  return out.map((s) => s.trim()).filter(Boolean);
}

/** Speaks with the device voice. Resolves when finished; resolves immediately when no voice is available. */
export async function say(text: string, o: VoiceOpt = {}, signal?: AbortSignal): Promise<void> {
  if (signal?.aborted) throw new Aborted();
  if (!text.trim()) return;
  const rate = o.rate || 1;
  const pitch = o.gender === 'm' ? 0.82 - (o.variant || 0) * 0.08 : o.gender === 'f' ? 1.12 + (o.variant || 0) * 0.1 : 1;
  if (isNative) {
    const onAbort = () => { TextToSpeech.stop().catch(() => undefined); };
    signal?.addEventListener('abort', onAbort, { once: true });
    audioStarted();
    try {
      for (const c of chunks(text)) {
        if (signal?.aborted) throw new Aborted();
        await TextToSpeech.speak({ text: c, lang: 'en-US', rate, pitch, volume: 1, category: 'playback' });
      }
    } catch (e) {
      if (signal?.aborted) throw new Aborted();
      throw e;
    } finally { signal?.removeEventListener('abort', onAbort); audioEnded(); }
    if (signal?.aborted) throw new Aborted();
    return;
  }
  if (!hasWebSpeech) return;
  const voice = pickWebVoice(o);
  for (const c of chunks(text)) {
    await new Promise<void>((resolve, reject) => {
      if (signal?.aborted) return reject(new Aborted());
      const u = new SpeechSynthesisUtterance(c);
      if (voice) u.voice = voice;
      u.lang = voice?.lang || 'en-US';
      u.rate = rate; u.pitch = pitch;
      // Some engines never fire onend (no voices installed): fall back to a time estimate.
      const guard = setTimeout(() => finish(), 1500 + c.length * 110);
      const finish = (err?: Error) => {
        clearTimeout(guard);
        signal?.removeEventListener('abort', onAbort);
        err ? reject(err) : resolve();
      };
      const onAbort = () => { speechSynthesis.cancel(); finish(new Aborted()); };
      signal?.addEventListener('abort', onAbort, { once: true });
      u.onend = () => finish();
      u.onerror = () => finish();
      speechSynthesis.speak(u);
    });
  }
}

export function stopSpeech() {
  if (isNative) TextToSpeech.stop().catch(() => undefined);
  else if (hasWebSpeech) speechSynthesis.cancel();
}

let wake: { release: () => Promise<void> } | null = null;
export async function keepAwake(on: boolean) {
  try {
    if (isNative) { on ? await KeepAwake.keepAwake() : await KeepAwake.allowSleep(); return; }
    if (on && 'wakeLock' in navigator) wake = await (navigator as Navigator & { wakeLock: { request: (t: string) => Promise<{ release: () => Promise<void> }> } }).wakeLock.request('screen');
    if (!on && wake) { await wake.release(); wake = null; }
  } catch { /* not supported */ }
}
