// Analytics over the attempt log: weakest cells, accuracy by question type and trap, speaking trends,
// reused sentences, the writing error log, spaced repetition, and the "next best action".
import type { Attempt, SrsCard, Profile } from './store';
import type { VocabItem } from '../content/types';
import { DIMENSIONS_S, DIMENSIONS_W, SPEAKING_TASKS, WRITING_TASKS, LISTENING_PARTS, READING_PARTS } from './exam';

const mid = (b: { low: number; high: number }) => (b.low + b.high) / 2;
const avg = (xs: number[]) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : NaN);

export interface Cell { key: string; label: string; value: number; n: number }

/** Mean estimated level per task and dimension over the most recent rated attempts (up to five per task). */
export function speakingGrid(attempts: Attempt[]): { task: number; dims: (number | null)[]; n: number; overall: number | null }[] {
  return Object.keys(SPEAKING_TASKS).map(Number).map((task) => {
    const rated = attempts.filter((a) => a.kind === 'speaking' && a.task === task && a.feedback).slice(-5);
    const dims = DIMENSIONS_S.map((d) => {
      const v = avg(rated.map((a) => a.feedback!.dimensions.find((x) => x.name === d)).filter(Boolean).map((x) => mid(x!)));
      return Number.isNaN(v) ? null : v;
    });
    const o = avg(rated.map((a) => mid(a.feedback!.overall)));
    return { task, dims, n: rated.length, overall: Number.isNaN(o) ? null : o };
  });
}

export function writingGrid(attempts: Attempt[]): { task: number; dims: (number | null)[]; n: number; overall: number | null }[] {
  return [1, 2].map((task) => {
    const rated = attempts.filter((a) => a.kind === 'writing' && a.task === task && a.wfeedback && !a.micro).slice(-5);
    const dims = DIMENSIONS_W.map((d) => {
      const v = avg(rated.map((a) => a.wfeedback!.dimensions.find((x) => x.name === d)).filter(Boolean).map((x) => mid(x!)));
      return Number.isNaN(v) ? null : v;
    });
    const o = avg(rated.map((a) => mid(a.wfeedback!.overall)));
    return { task, dims, n: rated.length, overall: Number.isNaN(o) ? null : o };
  });
}

export interface Acc { key: string; right: number; total: number }
const tally = (rows: { key: string; ok: boolean }[]): Acc[] => {
  const m = new Map<string, Acc>();
  for (const r of rows) {
    const a = m.get(r.key) || { key: r.key, right: 0, total: 0 };
    a.total++; if (r.ok) a.right++;
    m.set(r.key, a);
  }
  return [...m.values()];
};

export function accuracy(attempts: Attempt[], kind: 'listening' | 'reading') {
  const as = attempts.filter((a) => a.kind === kind && a.answers);
  const all = as.flatMap((a) => a.answers!.map((x) => ({ ...x, part: a.part! })));
  const byPart = tally(all.map((x) => ({ key: String(x.part), ok: x.correct }))).sort((a, b) => +a.key - +b.key);
  const byType = tally(all.map((x) => ({ key: x.qtype, ok: x.correct }))).sort((a, b) => a.right / a.total - b.right / b.total);
  // trap type only tells us something on the items that were missed
  const traps = tally(all.filter((x) => !x.correct && x.trap).map((x) => ({ key: x.trap!, ok: false }))).sort((a, b) => b.total - a.total);
  const right = all.filter((x) => x.correct).length;
  return { byPart, byType, traps, right, total: all.length };
}

/** Sentences (6+ words) that recur across different speaking prompts: the sign of a memorised frame. */
export function reusedSentences(attempts: Attempt[]): { text: string; count: number }[] {
  const seen = new Map<string, Set<string>>();
  for (const a of attempts) {
    if (a.kind !== 'speaking' || !a.transcript) continue;
    const words = a.transcript.toLowerCase().replace(/[^a-z'\s]/g, ' ').split(/\s+/).filter(Boolean);
    const grams = new Set<string>();
    for (let i = 0; i + 6 <= words.length; i++) grams.add(words.slice(i, i + 6).join(' '));
    for (const g of grams) {
      if (!seen.has(g)) seen.set(g, new Set());
      seen.get(g)!.add(a.ref);
    }
  }
  const hits = [...seen.entries()].filter(([, refs]) => refs.size >= 3).map(([text, refs]) => ({ text, count: refs.size }));
  hits.sort((a, b) => b.count - a.count);
  // collapse overlapping 6-grams from the same sentence
  const out: { text: string; count: number }[] = [];
  for (const h of hits) {
    const w = h.text.split(' ');
    if (!out.some((o) => o.text.includes(w.slice(1).join(' ')) || o.text.includes(w.slice(0, 5).join(' ')))) out.push(h);
    if (out.length >= 8) break;
  }
  return out;
}

export function writingErrors(attempts: Attempt[]): { category: string; count: number; examples: { original: string; revised: string; reason: string }[] }[] {
  const m = new Map<string, { original: string; revised: string; reason: string }[]>();
  for (const a of attempts) {
    for (const e of a.wfeedback?.edits || []) {
      if (!m.has(e.category)) m.set(e.category, []);
      m.get(e.category)!.push({ original: e.original, revised: e.revised, reason: e.reason });
    }
  }
  return [...m.entries()].map(([category, ex]) => ({ category, count: ex.length, examples: ex.slice(-4).reverse() })).sort((a, b) => b.count - a.count);
}

export function speakingTrend(attempts: Attempt[]) {
  return attempts.filter((a) => a.kind === 'speaking' && a.metrics).slice(-20).map((a) => ({
    ts: a.ts, task: a.task!, wpm: a.metrics!.wpm || 0, pausesPerMin: a.metrics!.pausesPerMin, longPauses: a.metrics!.longPauses,
    pitch: a.metrics!.pitchRangeSt, fillers: a.metrics!.fillers ?? null, level: a.feedback ? mid(a.feedback.overall) : null,
  }));
}

// ---------- spaced repetition (SM-2, simplified to right / wrong) ----------

const DAY = 86400000;

export function review(card: SrsCard | undefined, correct: boolean, now = Date.now()): SrsCard {
  const c = card || { due: 0, interval: 0, ease: 2.3, reps: 0, lapses: 0 };
  if (!correct) return { ...c, reps: 0, lapses: c.lapses + 1, interval: 0, ease: Math.max(1.5, c.ease - 0.2), due: now + 10 * 60000 };
  const interval = c.reps === 0 ? 1 : c.reps === 1 ? 3 : Math.round(c.interval * c.ease);
  return { ...c, reps: c.reps + 1, interval, ease: Math.min(2.8, c.ease + 0.05), due: now + interval * DAY };
}

export function vocabQueue(items: VocabItem[], srs: Record<string, SrsCard>, size: number, deck?: string): VocabItem[] {
  const pool = deck ? items.filter((i) => i.deck === deck) : items;
  const now = Date.now();
  const due = pool.filter((i) => srs[i.id] && srs[i.id].due <= now).sort((a, b) => srs[a.id].due - srs[b.id].due);
  const fresh = pool.filter((i) => !srs[i.id]).sort(() => Math.random() - 0.5);
  const out = [...due.slice(0, size)];
  // interleave new cards so a round is never only review
  const wantNew = Math.max(size - out.length, Math.min(5, Math.floor(size / 3)));
  out.push(...fresh.slice(0, wantNew));
  if (out.length < size) out.push(...pool.filter((i) => !out.includes(i)).sort((a, b) => (srs[a.id]?.due || 0) - (srs[b.id]?.due || 0)).slice(0, size - out.length));
  return out.slice(0, size).sort(() => Math.random() - 0.5);
}

export function vocabStats(items: VocabItem[], srs: Record<string, SrsCard>) {
  const now = Date.now();
  const seen = items.filter((i) => srs[i.id]);
  return { total: items.length, seen: seen.length, due: seen.filter((i) => srs[i.id].due <= now).length,
    mature: seen.filter((i) => srs[i.id].interval >= 21).length };
}

// ---------- next best action ----------

export interface Action { route: string; title: string; why: string; minutes: number }

export function readiness(attempts: Attempt[], profile: Profile) {
  const L = accuracy(attempts, 'listening'), R = accuracy(attempts, 'reading');
  const S = speakingGrid(attempts).map((r) => r.overall).filter((v): v is number => v !== null);
  const W = writingGrid(attempts).map((r) => r.overall).filter((v): v is number => v !== null);
  return {
    L: L.total >= 10 ? Math.round((L.right / L.total) * 100) : null,
    R: R.total >= 10 ? Math.round((R.right / R.total) * 100) : null,
    S: S.length ? +avg(S).toFixed(1) : null,
    W: W.length ? +avg(W).toFixed(1) : null,
    last: profile.scores,
  };
}

export function nextActions(attempts: Attempt[], profile: Profile, hasKey: boolean): Action[] {
  const out: Action[] = [];
  const last = [...attempts].sort((a, b) => b.ts - a.ts);

  // 1. an unfinished redo loop is the most valuable five minutes
  const lastSpeak = last.find((a) => a.kind === 'speaking' && a.feedback);
  if (lastSpeak && Date.now() - lastSpeak.ts < 3 * DAY) {
    const sameRef = attempts.filter((a) => a.kind === 'speaking' && a.ref === lastSpeak.ref).length;
    if (sameRef < 3) out.push({ route: `/speaking/${lastSpeak.ref}?redo=1`, title: `Redo your last Task ${lastSpeak.task} prompt`, minutes: 3,
      why: `Attempt ${sameRef + 1} of the same prompt. Target: ${lastSpeak.feedback!.redoTarget}` });
  }

  // 2. weakest speaking cell
  const sg = speakingGrid(attempts);
  const untried = sg.filter((r) => r.n === 0);
  const cells = sg.flatMap((r) => r.dims.map((v, i) => ({ task: r.task, dim: DIMENSIONS_S[i], v }))).filter((c) => c.v !== null) as { task: number; dim: string; v: number }[];
  if (cells.length) {
    const w = cells.sort((a, b) => a.v - b.v)[0];
    out.push({ route: `/speaking/task/${w.task}`, title: `Speaking Task ${w.task}: ${SPEAKING_TASKS[w.task].short}`, minutes: 4,
      why: `Your lowest cell is ${w.dim} on this task (about ${w.v.toFixed(1)}).` });
  }
  if (untried.length) {
    const t = untried[0].task;
    out.push({ route: `/speaking/task/${t}`, title: `Speaking Task ${t}: ${SPEAKING_TASKS[t].short}`, minutes: 4,
      why: hasKey ? 'No rated attempt yet on this task. A 12 has no weak task.' : 'Not practised yet. Record it and review against the checklist.' });
  }

  // 3. listening / reading by weakest part
  for (const kind of ['listening', 'reading'] as const) {
    const acc = accuracy(attempts, kind);
    const names = kind === 'listening' ? LISTENING_PARTS : READING_PARTS;
    const parts = Object.keys(names).map(Number);
    const never = parts.find((p) => !acc.byPart.some((b) => +b.key === p));
    if (never) out.push({ route: `/${kind}?part=${never}`, title: `${kind === 'listening' ? 'Listening' : 'Reading'} Part ${never}`, minutes: kind === 'listening' ? 6 : 11, why: 'Not attempted yet.' });
    else {
      const w = [...acc.byPart].sort((a, b) => a.right / a.total - b.right / b.total)[0];
      if (w && w.right / w.total < 0.95) out.push({ route: `/${kind}?part=${w.key}`, title: `${kind === 'listening' ? 'Listening' : 'Reading'} Part ${w.key}`, minutes: kind === 'listening' ? 6 : 11,
        why: `${w.right}/${w.total} correct here so far. Level 12 needs 37-38 of 38.` });
    }
  }

  // 4. writing
  const wg = writingGrid(attempts);
  const wt = wg.find((r) => r.n === 0) || [...wg].sort((a, b) => (a.overall || 0) - (b.overall || 0))[0];
  out.push({ route: `/writing/task/${wt.task}`, title: `Writing Task ${wt.task}: ${WRITING_TASKS[wt.task].short}`, minutes: 27,
    why: wt.n === 0 ? 'No rated response yet.' : `Estimated about ${wt.overall!.toFixed(1)}. Rewrite with one target.` });

  // 5. previous official scores steer the order
  if (profile.scores) {
    const order = (Object.entries(profile.scores) as [string, number][]).sort((a, b) => a[1] - b[1]).map(([k]) => k);
    const rank = (a: Action) => {
      const k = a.route.startsWith('/speaking') ? 'S' : a.route.startsWith('/writing') ? 'W' : a.route.startsWith('/listening') ? 'L' : 'R';
      return order.indexOf(k);
    };
    const [first, ...rest] = out;
    if (first?.route.includes('redo=1')) return [first, ...rest.sort((a, b) => rank(a) - rank(b))];
    out.sort((a, b) => rank(a) - rank(b));
  }
  return out;
}

/** Picks what a five-minute session should be. */
export function quickPick(attempts: Attempt[], profile: Profile, hasKey: boolean, vocabDue: number): Action {
  const acts = nextActions(attempts, profile, hasKey);
  const redo = acts.find((a) => a.route.includes('redo=1'));
  if (redo) return redo;
  const today = attempts.filter((a) => Date.now() - a.ts < 20 * 3600000);
  const did = (k: string) => today.some((a) => a.kind === k);
  if (vocabDue >= 8 && !did('vocab')) return { route: '/vocab/run', title: 'Vocabulary round', minutes: 4, why: `${vocabDue} cards are due for review.` };
  const speak = acts.find((a) => a.route.startsWith('/speaking'));
  if (speak && !did('speaking')) return speak;
  if (!did('listening')) return { route: '/listening?part=4&quick=1', title: 'Listening Part 4: News Item', minutes: 5, why: 'The shortest part: about one minute of audio and five items.' };
  if (!did('vocab')) return { route: '/vocab/run', title: 'Vocabulary round', minutes: 4, why: 'Paraphrase recognition is where the last Listening and Reading marks go.' };
  return speak || { route: '/vocab/run', title: 'Vocabulary round', minutes: 4, why: 'Keep the review queue short.' };
}
