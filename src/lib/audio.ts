// Recording and on-device delivery metrics. Everything here runs locally; no audio leaves the device.
import { recStarted, recEnded } from './activity';

export interface Metrics {
  duration: number;        // seconds recorded
  speechTime: number;      // seconds of detected speech
  phonation: number;       // speechTime / (duration - leading silence)
  latency: number;         // seconds before the first speech
  tail: number;            // trailing silence in seconds
  pauses: number;          // silent gaps >= 0.3 s between speech
  longPauses: number;      // gaps >= 1.0 s
  longestPause: number;
  pausesPerMin: number;
  pitchMedian: number;     // Hz, 0 if not measurable
  pitchRangeSt: number;    // semitones between the 10th and 90th percentile of F0
  loudnessVar: number;     // dB spread (p10..p90) of speech frames
  clipped: boolean;
  quiet: boolean;
  // filled after transcription
  words?: number;
  wpm?: number;            // words per minute of speaking time (articulation rate)
  fillers?: number;
  fillerList?: string[];
  repeats?: number;        // immediate word repetitions ("I I", "the the")
}

export interface Recorder { stop: () => Promise<Blob>; cancel: () => void; level: () => number; mime: string }

export function pickMime(): string {
  const c = ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4', 'audio/ogg;codecs=opus'];
  for (const m of c) if (typeof MediaRecorder !== 'undefined' && MediaRecorder.isTypeSupported(m)) return m;
  return '';
}

export async function startRecorder(): Promise<Recorder> {
  if (!navigator.mediaDevices?.getUserMedia) throw new Error('This browser cannot record audio.');
  const stream = await navigator.mediaDevices.getUserMedia({
    audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true, channelCount: 1 },
  });
  const mime = pickMime();
  const rec = new MediaRecorder(stream, mime ? { mimeType: mime, audioBitsPerSecond: 48000 } : undefined);
  const chunks: Blob[] = [];
  rec.ondataavailable = (e) => { if (e.data.size) chunks.push(e.data); };

  let ctx: AudioContext | undefined;
  let analyser: AnalyserNode | undefined;
  const buf = new Uint8Array(1024);
  try {
    ctx = new AudioContext();
    analyser = ctx.createAnalyser();
    analyser.fftSize = 1024;
    ctx.createMediaStreamSource(stream).connect(analyser);
  } catch { /* level meter is optional */ }

  let open = true;
  const cleanup = () => {
    if (open) { open = false; recEnded(); }
    stream.getTracks().forEach((t) => t.stop()); ctx?.close().catch(() => undefined);
  };
  rec.start(1000);
  recStarted();

  return {
    mime: rec.mimeType || mime || 'audio/webm',
    level: () => {
      if (!analyser) return 0;
      analyser.getByteTimeDomainData(buf);
      let s = 0;
      for (let i = 0; i < buf.length; i++) { const v = (buf[i] - 128) / 128; s += v * v; }
      return Math.min(1, Math.sqrt(s / buf.length) * 4);
    },
    stop: () => new Promise<Blob>((resolve) => {
      rec.onstop = () => { cleanup(); resolve(new Blob(chunks, { type: rec.mimeType || mime || 'audio/webm' })); };
      if (rec.state !== 'inactive') rec.stop(); else { cleanup(); resolve(new Blob(chunks, { type: rec.mimeType })); }
    }),
    cancel: () => { try { if (rec.state !== 'inactive') rec.stop(); } catch { /* ignore */ } cleanup(); },
  };
}

export async function blobToBase64(blob: Blob): Promise<string> {
  const buf = new Uint8Array(await blob.arrayBuffer());
  let s = '';
  for (let i = 0; i < buf.length; i += 0x8000) s += String.fromCharCode(...buf.subarray(i, i + 0x8000));
  return btoa(s);
}

export function base64ToBlob(b64: string, type: string): Blob {
  const bin = atob(b64);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return new Blob([out], { type });
}

async function decode(blob: Blob): Promise<{ data: Float32Array; rate: number }> {
  const ctx = new AudioContext();
  try {
    const ab = await ctx.decodeAudioData(await blob.arrayBuffer());
    const ch0 = ab.getChannelData(0);
    let data = ch0;
    if (ab.numberOfChannels > 1) {
      const ch1 = ab.getChannelData(1);
      data = new Float32Array(ch0.length);
      for (let i = 0; i < ch0.length; i++) data[i] = (ch0[i] + ch1[i]) / 2;
    }
    return { data, rate: ab.sampleRate };
  } finally { ctx.close().catch(() => undefined); }
}

const pct = (sorted: number[], p: number) => sorted.length ? sorted[Math.min(sorted.length - 1, Math.floor(p * sorted.length))] : 0;

/** Autocorrelation pitch estimate for one frame; returns 0 when the frame is not clearly voiced. */
function framePitch(x: Float32Array, start: number, len: number, rate: number): number {
  const minLag = Math.floor(rate / 400), maxLag = Math.floor(rate / 70);
  if (start + len + maxLag >= x.length) return 0;
  let e0 = 0;
  for (let i = 0; i < len; i++) e0 += x[start + i] * x[start + i];
  if (e0 < 1e-6) return 0;
  let best = 0, bestLag = 0;
  for (let lag = minLag; lag <= maxLag; lag++) {
    let c = 0, e1 = 0;
    for (let i = 0; i < len; i++) { const a = x[start + i], b = x[start + i + lag]; c += a * b; e1 += b * b; }
    const r = c / Math.sqrt(e0 * e1 + 1e-12);
    if (r > best) { best = r; bestLag = lag; }
  }
  return best > 0.6 && bestLag ? rate / bestLag : 0;
}

/** Downsample by integer factor with a simple moving average (enough for F0 and energy work). */
function downsample(x: Float32Array, factor: number): Float32Array {
  if (factor <= 1) return x;
  const out = new Float32Array(Math.floor(x.length / factor));
  for (let i = 0; i < out.length; i++) {
    let s = 0;
    for (let j = 0; j < factor; j++) s += x[i * factor + j];
    out[i] = s / factor;
  }
  return out;
}

export async function analyse(blob: Blob): Promise<Metrics> {
  const { data: raw, rate: rawRate } = await decode(blob);
  const factor = Math.max(1, Math.floor(rawRate / 8000));
  const x = downsample(raw, factor);
  const rate = rawRate / factor;
  const duration = raw.length / rawRate;

  // frame energy in dB, 20 ms frames
  const fl = Math.floor(rate * 0.02);
  const n = Math.floor(x.length / fl);
  const db = new Array<number>(n);
  let peak = 0;
  for (let i = 0; i < raw.length; i += 7) { const a = Math.abs(raw[i]); if (a > peak) peak = a; }
  for (let f = 0; f < n; f++) {
    let s = 0;
    for (let i = 0; i < fl; i++) { const v = x[f * fl + i]; s += v * v; }
    db[f] = 10 * Math.log10(s / fl + 1e-10);
  }
  const sorted = [...db].sort((a, b) => a - b);
  const floor = pct(sorted, 0.1), top = pct(sorted, 0.95);
  const span = top - floor;
  const thr = floor + Math.max(6, span * 0.35);
  const quiet = top < -45 || span < 8;

  // speech mask with hangover smoothing: gaps shorter than 0.2 s are bridged, bursts shorter than 0.1 s dropped
  const mask = db.map((v) => v > thr);
  const runs = (m: boolean[]) => {
    const r: { v: boolean; a: number; b: number }[] = [];
    for (let i = 0; i < m.length; i++) {
      if (r.length && r[r.length - 1].v === m[i]) r[r.length - 1].b = i + 1; else r.push({ v: m[i], a: i, b: i + 1 });
    }
    return r;
  };
  for (const r of runs(mask)) if (!r.v && (r.b - r.a) * 0.02 < 0.2 && r.a > 0 && r.b < n) for (let i = r.a; i < r.b; i++) mask[i] = true;
  for (const r of runs(mask)) if (r.v && (r.b - r.a) * 0.02 < 0.1) for (let i = r.a; i < r.b; i++) mask[i] = false;

  const rs = runs(mask);
  const speechRuns = rs.filter((r) => r.v);
  const speechTime = speechRuns.reduce((s, r) => s + (r.b - r.a) * 0.02, 0);
  const first = speechRuns.length ? speechRuns[0].a * 0.02 : duration;
  const last = speechRuns.length ? speechRuns[speechRuns.length - 1].b * 0.02 : 0;
  const gaps = rs.filter((r, i) => !r.v && i > 0 && i < rs.length - 1).map((r) => (r.b - r.a) * 0.02);
  const pauses = gaps.filter((g) => g >= 0.3);
  const spoken = Math.max(1, last - first);

  // pitch on voiced frames every 30 ms
  const win = Math.floor(rate * 0.04), hop = Math.floor(rate * 0.03);
  const f0: number[] = [];
  for (let s = 0; s + win < x.length; s += hop) {
    if (!mask[Math.min(n - 1, Math.floor(s / fl))]) continue;
    const p = framePitch(x, s, win, rate);
    if (p) f0.push(p);
  }
  f0.sort((a, b) => a - b);
  const lo = pct(f0, 0.1), hi = pct(f0, 0.9), med = pct(f0, 0.5);
  const speechDb = db.filter((_, i) => mask[i]).sort((a, b) => a - b);

  return {
    duration: +duration.toFixed(1),
    speechTime: +speechTime.toFixed(1),
    phonation: +(speechTime / spoken).toFixed(2),
    latency: +Math.min(first, duration).toFixed(1),
    tail: +Math.max(0, duration - last).toFixed(1),
    pauses: pauses.length,
    longPauses: pauses.filter((g) => g >= 1).length,
    longestPause: +(pauses.length ? Math.max(...pauses) : 0).toFixed(1),
    pausesPerMin: +((pauses.length / spoken) * 60).toFixed(1),
    pitchMedian: f0.length > 20 ? Math.round(med) : 0,
    pitchRangeSt: f0.length > 20 && lo > 0 ? +(12 * Math.log2(hi / lo)).toFixed(1) : 0,
    loudnessVar: +(pct(speechDb, 0.9) - pct(speechDb, 0.1)).toFixed(1),
    clipped: peak > 0.985,
    quiet,
  };
}

const FILLERS = ['um', 'uh', 'uhm', 'er', 'erm', 'ah', 'hmm', 'mm', 'you know', 'i mean', 'kind of', 'sort of', 'basically', 'actually', 'like'];

/** Adds transcript-based numbers to the metrics. "like" is only counted when it is set off as a filler. */
export function withTranscript(m: Metrics, transcript: string): Metrics {
  const text = transcript.toLowerCase();
  const tokens = text.replace(/[^a-z0-9'\s-]/g, ' ').split(/\s+/).filter(Boolean);
  const found: string[] = [];
  for (const f of FILLERS) {
    const re = f === 'like'
      ? /(?:,|^|\.\.\.)\s*like\s*(?:,|\.\.\.)/g
      : new RegExp(`\\b${f.replace(' ', '\\s+')}\\b`, 'g');
    const c = (text.match(re) || []).length;
    for (let i = 0; i < c; i++) found.push(f);
  }
  let repeats = 0;
  for (let i = 1; i < tokens.length; i++) if (tokens[i] === tokens[i - 1] && tokens[i].length < 6) repeats++;
  const words = tokens.filter((t) => !['um', 'uh', 'uhm', 'er', 'erm', 'ah', 'hmm', 'mm'].includes(t)).length;
  return { ...m, words, wpm: m.speechTime > 3 ? Math.round((words / m.speechTime) * 60) : 0, fillers: found.length,
    fillerList: [...new Set(found)], repeats };
}

/** Plain-language reading of the numbers, used on screen and passed to the rater. */
export function metricNotes(m: Metrics, speakSeconds: number): { label: string; value: string; note: string; tone: 'good' | 'warn' | 'bad' }[] {
  const out: { label: string; value: string; note: string; tone: 'good' | 'warn' | 'bad' }[] = [];
  const used = m.duration - m.tail;
  const fill = used / Math.max(1, speakSeconds);
  out.push({ label: 'Time used', value: `${Math.round(used)} of ${speakSeconds} s`,
    note: fill >= 0.9 ? 'Filled the response time.' : fill >= 0.75 ? 'Stopped early; one more supported point fits.' : 'Stopped well before time; content will look thin.',
    tone: fill >= 0.9 ? 'good' : fill >= 0.75 ? 'warn' : 'bad' });
  out.push({ label: 'Start delay', value: `${m.latency} s`,
    note: m.latency <= 1.2 ? 'Started promptly.' : 'Slow start; have the first sentence ready during prep.',
    tone: m.latency <= 1.2 ? 'good' : m.latency <= 2.5 ? 'warn' : 'bad' });
  out.push({ label: 'Pauses', value: `${m.pauses} (${m.pausesPerMin}/min), ${m.longPauses} over 1 s, longest ${m.longestPause} s`,
    note: m.longPauses === 0 && m.pausesPerMin <= 14 ? 'Pausing is within the range of fluent speech.'
      : m.longPauses <= 2 ? 'A few long pauses; check whether they fall inside clauses.' : 'Frequent long pauses; plan the next idea before finishing the current sentence.',
    tone: m.longPauses === 0 && m.pausesPerMin <= 14 ? 'good' : m.longPauses <= 2 ? 'warn' : 'bad' });
  out.push({ label: 'Speaking share', value: `${Math.round(m.phonation * 100)}%`,
    note: m.phonation >= 0.72 ? 'Mostly continuous speech.' : m.phonation >= 0.6 ? 'Noticeable silence between phrases.' : 'A lot of silence relative to speech.',
    tone: m.phonation >= 0.72 ? 'good' : m.phonation >= 0.6 ? 'warn' : 'bad' });
  if (m.wpm) out.push({ label: 'Rate', value: `${m.wpm} words/min`,
    note: m.wpm >= 140 && m.wpm <= 190 ? 'Natural conversational rate.' : m.wpm < 140 ? 'Slow; can sound hesitant.' : 'Fast; clarity and stress can suffer.',
    tone: m.wpm >= 140 && m.wpm <= 190 ? 'good' : 'warn' });
  if (m.pitchRangeSt) out.push({ label: 'Pitch range', value: `${m.pitchRangeSt} semitones`,
    note: m.pitchRangeSt >= 6 ? 'Varied intonation.' : m.pitchRangeSt >= 4 ? 'Somewhat flat; stress the key word of each clause.' : 'Monotone; raters hear this as weak intonation.',
    tone: m.pitchRangeSt >= 6 ? 'good' : m.pitchRangeSt >= 4 ? 'warn' : 'bad' });
  if (m.fillers !== undefined) out.push({ label: 'Fillers', value: `${m.fillers}${m.fillerList?.length ? ` (${m.fillerList.join(', ')})` : ''}`,
    note: m.fillers <= 2 ? 'Few fillers.' : m.fillers <= 5 ? 'Replace fillers with a silent beat at clause ends.' : 'Fillers are frequent enough to distract.',
    tone: m.fillers <= 2 ? 'good' : m.fillers <= 5 ? 'warn' : 'bad' });
  if (m.quiet) out.push({ label: 'Signal', value: 'low', note: 'Recording is quiet or noisy; the numbers above are less reliable.', tone: 'warn' });
  if (m.clipped) out.push({ label: 'Signal', value: 'clipping', note: 'Microphone is overloaded; move it away from your mouth.', tone: 'warn' });
  return out;
}

export function beep(freq = 880, ms = 180): Promise<void> {
  return new Promise((resolve) => {
    try {
      const ctx = new AudioContext();
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.frequency.value = freq; g.gain.value = 0.15;
      o.connect(g); g.connect(ctx.destination);
      o.start();
      setTimeout(() => { o.stop(); ctx.close().catch(() => undefined); resolve(); }, ms);
    } catch { resolve(); }
  });
}
