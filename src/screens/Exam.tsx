import { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import type { ListeningPart, ReadingPart, SpeakingPrompt, WritingPrompt } from '../content/types';
import { allListening, allReading, allSpeaking, allWriting, pickFresh, setLabel, speakingById, writingById, listeningById, readingById } from '../lib/content';
import { useStore, newId, getState, type Attempt } from '../lib/store';
import { track } from '../lib/sync';
import { levelFromRaw, SPEAKING_TASKS, WRITING_TASKS } from '../lib/exam';
import { evaluateSpeaking, evaluateWriting } from '../lib/evaluate';
import { hasGemini, hasTextModel } from '../lib/ai';
import { Head, Link, navigate, Busy, BandPill, useFocusMode, bandText, NextButton, Instruction, Points } from '../ui/common';
import { useGate } from '../ui/gate';
import { ListeningRunner } from './Listening';
import { ReadingRunner } from './Reading';
import { WritingRunner } from './Writing';
import { SpeakingRunner } from './Speaking';

type Scope = 'full' | 'listening' | 'reading' | 'writing' | 'speaking';
type Step =
  | { kind: 'intro'; title: string; text: string }
  | { kind: 'listening'; part: ListeningPart; unscored?: boolean }
  | { kind: 'reading'; part: ReadingPart; unscored?: boolean }
  | { kind: 'writing'; prompt: WritingPrompt }
  | { kind: 'speaking'; prompt: SpeakingPrompt };

function countsFor(kind: string): Record<string, number> {
  const c: Record<string, number> = {};
  for (const a of getState().attempts) if (a.kind === kind) c[a.ref] = (c[a.ref] || 0) + 1;
  return c;
}

/** Attempts on the unscored extra part are filed under this id so they stay out of the exam score. */
const unscoredId = (examId: string) => `${examId}~u`;

// ---- an exam in progress survives closing the app: the step list and position are kept, the open part restarts ----
const SAVE_KEY = 'cc.exam';
type SavedStep = { k: 'intro'; title: string; text: string } | { k: 'listening' | 'reading' | 'writing' | 'speaking'; id: string; u?: boolean };
type Saved = { examId: string; i: number; steps: SavedStep[]; ts: number };
const pack = (st: Step): SavedStep => st.kind === 'intro' ? { k: 'intro', title: st.title, text: st.text }
  : st.kind === 'listening' || st.kind === 'reading' ? { k: st.kind, id: st.part.id, u: st.unscored } : { k: st.kind, id: st.prompt.id };
function unpack(sv: SavedStep): Step | null {
  if (sv.k === 'intro') return { kind: 'intro', title: sv.title, text: sv.text };
  if (sv.k === 'listening') { const part = listeningById(sv.id); return part ? { kind: 'listening', part, unscored: sv.u } : null; }
  if (sv.k === 'reading') { const part = readingById(sv.id); return part ? { kind: 'reading', part, unscored: sv.u } : null; }
  if (sv.k === 'writing') { const prompt = writingById(sv.id); return prompt ? { kind: 'writing', prompt } : null; }
  const prompt = speakingById(sv.id); return prompt ? { kind: 'speaking', prompt } : null;
}
function loadSaved(): Saved | null {
  try {
    const v = JSON.parse(localStorage.getItem(SAVE_KEY) || 'null') as Saved | null;
    return v && v.examId && Array.isArray(v.steps) && v.i < v.steps.length ? v : null;
  } catch { return null; }
}
const store = (examId: string, steps: Step[], i: number) => localStorage.setItem(SAVE_KEY, JSON.stringify({ examId, i, steps: steps.map(pack), ts: Date.now() } satisfies Saved));
const clearSaved = () => localStorage.removeItem(SAVE_KEY);

/** The real test hides one unscored part in Listening or Reading. This inserts one from another test, at a random place. */
function addUnscored(steps: Step[], scope: Scope, set: string): void {
  const kinds = (['listening', 'reading'] as const).filter((k) => scope === 'full' || scope === k);
  if (!kinds.length) return;
  const kind = kinds[Math.floor(Math.random() * kinds.length)];
  const c = countsFor(kind);
  const pool = (kind === 'listening' ? allListening() : allReading()).filter((p) => p.set !== set);
  const extra = pickFresh(pool as (ListeningPart | ReadingPart)[], c);
  if (!extra) return;
  const idx = steps.map((st, n) => (st.kind === kind ? n : -1)).filter((n) => n >= 0);
  const at = idx[Math.floor(Math.random() * idx.length)] + 1;
  steps.splice(at, 0, kind === 'listening' ? { kind, part: extra as ListeningPart, unscored: true } : { kind: 'reading', part: extra as ReadingPart, unscored: true });
}

function build(scope: Scope, set: string): Step[] {
  const steps: Step[] = [];
  const want = (s: Scope) => scope === 'full' || scope === s;
  if (want('listening')) {
    steps.push({ kind: 'intro', title: 'Listening', text: 'Six parts, 38 questions, about 47 minutes. Each clip plays once. Questions come after the audio. You cannot go back.' });
    allListening().filter((p) => p.set === set).forEach((part) => steps.push({ kind: 'listening', part }));
  }
  if (want('reading')) {
    steps.push({ kind: 'intro', title: 'Reading', text: 'Four parts, 38 questions, on separate timers: 11, 9, 10 and 13 minutes. Unused time does not carry over.' });
    allReading().filter((p) => p.set === set).forEach((part) => steps.push({ kind: 'reading', part }));
  }
  if (want('writing')) {
    steps.push({ kind: 'intro', title: 'Writing', text: 'Two tasks: an email (27 minutes) and a survey response (26 minutes), 150–200 words each.' });
    const c = countsFor('writing');
    for (const t of [1, 2]) { const p = pickFresh(allWriting().filter((x) => x.task === t), c); if (p) steps.push({ kind: 'writing', prompt: p }); }
  }
  if (want('speaking')) {
    steps.push({ kind: 'intro', title: 'Speaking', text: 'Eight tasks back to back, about 20 minutes. Each starts its preparation timer as soon as it appears, and recording starts by itself.' });
    const c = countsFor('speaking');
    for (let t = 1; t <= 8; t++) { const p = pickFresh(allSpeaking().filter((x) => x.task === t), c); if (p) steps.push({ kind: 'speaking', prompt: p }); }
  }
  return steps;
}

export function Exam() {
  const { attempts } = useStore();
  const [scope, setScope] = useState<Scope>('full');
  const sets = [...new Set(allListening().filter((p) => p.set !== 'gen').map((p) => p.set))];
  const usedSets = new Set(attempts.filter((a) => a.mode === 'exam' && (a.kind === 'listening' || a.kind === 'reading')).map((a) => a.ref.split('-')[1]));
  const [set, setSet] = useState(sets.find((s) => !usedSets.has(s)) || sets[0]);
  const [steps, setSteps] = useState<Step[] | null>(null);
  const [i, setI] = useState(0);
  const [err, setErr] = useState('');
  const [extra, setExtra] = useState(false);
  const [saved, setSaved] = useState<Saved | null>(loadSaved);
  const examId = useRef('');
  const { guard, gate, asking } = useGate();
  useFocusMode(!!steps);
  // No BACK during an exam: the real test does not let you return to a page.
  useEffect(() => {
    document.documentElement.classList.toggle('exam', !!steps);
    return () => document.documentElement.classList.remove('exam');
  }, [steps]);

  useEffect(() => {
    if (!steps) return;
    const warn = (e: BeforeUnloadEvent) => { e.preventDefault(); };
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [steps]);

  const start = async () => {
    setErr('');
    if (scope === 'full' || scope === 'speaking') {
      try { const s = await navigator.mediaDevices.getUserMedia({ audio: true }); s.getTracks().forEach((t) => t.stop()); }
      catch { setErr('The Speaking section needs the microphone. Allow it and start again.'); return; }
    }
    examId.current = `X${newId()}`;
    const built = build(scope, set);
    if (extra) addUnscored(built, scope, set);
    store(examId.current, built, 0);
    track('exam_started', examId.current, { scope, steps: built.length, extra: !!extra });
    setSaved(null);
    setI(0);
    setSteps(built);
    window.scrollTo(0, 0);
  };
  const resume = () => {
    if (!saved) return;
    const built = saved.steps.map(unpack);
    if (built.some((x) => !x)) { clearSaved(); setSaved(null); setErr('That exam used content that is no longer on this device, so it cannot be resumed.'); return; }
    examId.current = saved.examId;
    track('exam_resumed', saved.examId, { at: saved.i, steps: built.length });
    setI(saved.i);
    setSteps(built as Step[]);
    setSaved(null);
    window.scrollTo(0, 0);
  };
  const end = () => { const id = examId.current; track('exam_finished', id, { steps: steps?.length, reached: i + 1 }); clearSaved(); setSteps(null); navigate(`/exam/result/${id}`); };
  const next = () => {
    window.scrollTo(0, 0);
    if (steps && i + 1 >= steps.length) end();
    else if (steps) { store(examId.current, steps, i + 1); setI(i + 1); }
  };

  const past = useMemo(() => {
    const m = new Map<string, Attempt[]>();
    for (const a of attempts) if (a.examId && !a.examId.endsWith('~u')) m.set(a.examId, [...(m.get(a.examId) || []), a]);
    return [...m.entries()].sort((a, b) => b[1][0].ts - a[1][0].ts);
  }, [attempts]);

  if (steps) {
    const s = steps[i];
    const key = `${examId.current}-${i}`;
    // The step count and the way out sit in the bottom strip, where the test keeps its controls.
    const slot = document.getElementById('foot-note');
    const examRow = (
      <span className="row small">
        <span>Exam · step {i + 1} of {steps.length}</span>
        <button className="link" onClick={() => { if (confirm('Abandon this exam? Finished parts stay in your history.')) end(); }}>Abandon</button>
      </span>
    );
    return (
      <>
        {s.kind === 'intro' && (
          <>
            <Head title={`${s.title} Test`} right={<NextButton onClick={next} />} />
            <Instruction>{s.title} Test Instructions</Instruction>
            <Points items={[s.text, 'You cannot go back to a page after you leave it.', 'Click NEXT to begin.']} />
          </>
        )}
        {s.kind === 'listening' && <ListeningRunner key={key} part={s.part} mode="exam" examId={s.unscored ? unscoredId(examId.current) : examId.current} exam onDone={next} />}
        {s.kind === 'reading' && <ReadingRunner key={key} part={s.part} mode="exam" examId={s.unscored ? unscoredId(examId.current) : examId.current} exam onDone={next} />}
        {s.kind === 'writing' && <WritingRunner key={key} prompt={s.prompt} mode="exam" examId={examId.current} exam onDone={next} />}
        {s.kind === 'speaking' && <SpeakingRunner key={key} prompt={s.prompt} mode="exam" examId={examId.current} exam onDone={next} />}
        {slot ? createPortal(examRow, slot) : examRow}
      </>
    );
  }

  const SCOPES: [Scope, string, string][] = [
    ['full', 'Full test', 'about 2 h 40 min, in test order'],
    ['listening', 'Listening only', '6 parts, about 47 min'],
    ['reading', 'Reading only', '4 parts, up to 43 min'],
    ['writing', 'Writing only', '2 tasks, 53 min'],
    ['speaking', 'Speaking only', '8 tasks, about 20 min'],
  ];
  if (asking) {
    return (
      <>
        <Head title="Exam mode" />
        {gate(<><Instruction>{SCOPES.find((x) => x[0] === scope)![1]}</Instruction><Points items={build(scope, set).map((x) => (x.kind === 'intro' ? `${x.title}: ${x.text}` : null))} /></>)}
      </>
    );
  }
  return (
    <>
      <Head title="Exam mode" back="/more" backNarrow sub="Test order, real timers, no pause, no replay, no going back. Feedback comes at the end." />
      {saved && (
        <div className="card" style={{ borderColor: 'var(--accent)' }}>
          <h3>Unfinished exam</h3>
          <div className="muted small">Started {new Date(saved.ts).toLocaleString()}. Step {saved.i + 1} of {saved.steps.length}. The part that was open starts again from its beginning.</div>
          <div className="row" style={{ marginTop: 8 }}>
            <button className="btn primary" onClick={() => guard(resume)}>Resume</button>
            <button className="btn" onClick={() => { const id = saved.examId; track('exam_finished', id, { steps: saved.steps.length, reached: saved.i, early: true }); clearSaved(); setSaved(null); navigate(`/exam/result/${id}`); }}>End it and see results</button>
          </div>
        </div>
      )}
      <div className="card">
        <h3>What to sit</h3>
        <div className="opts">
          {SCOPES.map(([id, name, sub]) => (
            <button key={id} className={`opt${scope === id ? ' sel' : ''}`} onClick={() => setScope(id)}><b>{name}</b> <span className="muted small">· {sub}</span></button>
          ))}
        </div>
        {scope !== 'writing' && scope !== 'speaking' && (
          <>
            <h3>Listening and Reading test</h3>
            <div className="opts">
              {sets.map((s) => (
                <button key={s} className={`opt${set === s ? ' sel' : ''}`} onClick={() => setSet(s)}>{setLabel(s)} {usedSets.has(s) && <span className="pill warn">sat before</span>}</button>
              ))}
            </div>
          </>
        )}
        {scope !== 'writing' && scope !== 'speaking' && (
          <label className="row" style={{ gap: 8, margin: '10px 0', cursor: 'pointer' }}>
            <input type="checkbox" checked={extra} onChange={(e) => setExtra(e.target.checked)} style={{ width: 'auto' }} />
            <span>Add an unscored extra part, as the real test does <span className="muted small">· one more Listening or Reading part from another test, placed at random, not counted</span></span>
          </label>
        )}
        <p className="muted small">Writing and Speaking prompts are drawn from the ones you have used least. Progress is kept if the app closes: you resume at the part that was open, from its beginning.</p>
        {err && <div className="err">{err}</div>}
        <button className="btn primary big" onClick={() => guard(start)}>Start</button>
      </div>
      {past.length > 0 && (
        <div className="card">
          <h3>Past exams</h3>
          {past.map(([id, as]) => (
            <div key={id} className="row between" style={{ padding: '5px 0' }}>
              <Link to={`/exam/result/${id}`}>{new Date(as[0].ts).toLocaleString()}</Link>
              <span className="muted small">{as.length} parts</span>
            </div>
          ))}
        </div>
      )}
    </>
  );
}

export function ExamResult({ id }: { id: string }) {
  const { attempts } = useStore();
  const [busy, setBusy] = useState('');
  const [err, setErr] = useState('');
  const mine = attempts.filter((a) => a.examId === id).sort((a, b) => a.ts - b.ts);
  const unscored = attempts.filter((a) => a.examId === unscoredId(id));
  const ran = useRef(false);
  const of = (k: string) => mine.filter((a) => a.kind === k);
  const pendingW = of('writing').filter((a) => !a.wfeedback && (a.text || '').trim().length > 0);
  const pendingS = of('speaking').filter((a) => !a.feedback && a.hasAudio);
  const rate = async () => {
    setErr('');
    try {
      const todoW = hasTextModel() ? pendingW : [], todoS = hasGemini() ? pendingS : [];
      const n = todoW.length + todoS.length;
      let k = 0;
      for (const a of todoW) await evaluateWriting(a.id, (m) => setBusy(`Response ${++k} of ${n}: ${m}`));
      for (const a of todoS) { k++; await evaluateSpeaking(a.id, (m) => setBusy(`Response ${k} of ${n}: ${m}`)); }
    } catch (e) { setErr((e as Error).message); } finally { setBusy(''); }
  };
  useEffect(() => {
    if (!ran.current && ((pendingW.length && hasTextModel()) || (pendingS.length && hasGemini()))) { ran.current = true; rate(); }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);
  if (!mine.length && !unscored.length) return <Head title="No results" back="/exam" sub="Nothing was completed in this exam." />;
  const raw = (k: 'listening' | 'reading') => {
    const as = of(k).flatMap((a) => a.answers || []);
    return { right: as.filter((x) => x.correct).length, total: as.length };
  };
  const L = raw('listening'), R = raw('reading');
  const bandOf = (as: Attempt[], f: (a: Attempt) => { low: number; high: number } | undefined) => {
    const bs = as.map(f).filter(Boolean) as { low: number; high: number }[];
    if (!bs.length) return null;
    return { low: Math.round(bs.reduce((s, b) => s + b.low, 0) / bs.length), high: Math.round(bs.reduce((s, b) => s + b.high, 0) / bs.length) };
  };
  const W = bandOf(of('writing'), (a) => a.wfeedback?.overall), S = bandOf(of('speaking'), (a) => a.feedback?.overall);
  return (
    <>
      <Head title="Exam result" back="/exam" sub={new Date((mine[0] || unscored[0]).ts).toLocaleString()} />
      <div className="grid g4">
        <div className="tile" style={{ cursor: 'default' }}><div className="s">Listening</div><div className="big">{L.total ? `${L.right}/${L.total}` : '—'}</div><div className="s">{L.total ? `level ${levelFromRaw('L', L.right, L.total)}` : 'not sat'}</div></div>
        <div className="tile" style={{ cursor: 'default' }}><div className="s">Reading</div><div className="big">{R.total ? `${R.right}/${R.total}` : '—'}</div><div className="s">{R.total ? `level ${levelFromRaw('R', R.right, R.total)}` : 'not sat'}</div></div>
        <div className="tile" style={{ cursor: 'default' }}><div className="s">Writing</div><div className="big">{W ? bandText(W) : '—'}</div><div className="s">{of('writing').length ? (W ? 'AI estimate' : 'not rated') : 'not sat'}</div></div>
        <div className="tile" style={{ cursor: 'default' }}><div className="s">Speaking</div><div className="big">{S ? bandText(S) : '—'}</div><div className="s">{of('speaking').length ? (S ? 'AI estimate' : 'not rated') : 'not sat'}</div></div>
      </div>
      <p className="muted small" style={{ marginTop: 8 }}>
        Listening and Reading levels use the published score chart, where 35–38 (Listening) and 33–38 (Reading) are reported together as 10–12. For a 12, plan on 37–38.
        These tests are original practice material; real test forms vary in difficulty.
      </p>
      {busy && <Busy text={busy} />}
      {err && <div className="err">{err}</div>}
      {!busy && (pendingW.length > 0 || pendingS.length > 0) && (
        <div className="card">
          {pendingW.length + pendingS.length} response{pendingW.length + pendingS.length === 1 ? '' : 's'} not rated.{' '}
          {(pendingS.length && !hasGemini()) || (pendingW.length && !hasTextModel()) ? 'Add an API key in Settings, then come back here.' : <button className="btn small primary" onClick={rate}>Rate now</button>}
        </div>
      )}
      <div className="card">
        <h3>Review each part</h3>
        {mine.map((a) => {
          const name = a.kind === 'listening' ? `Listening Part ${a.part}` : a.kind === 'reading' ? `Reading Part ${a.part}`
            : a.kind === 'writing' ? `Writing Task ${a.task}: ${WRITING_TASKS[a.task!].short}` : `Speaking Task ${a.task}: ${SPEAKING_TASKS[a.task!].short}`;
          const exists = a.kind === 'speaking' ? speakingById(a.ref) : a.kind === 'writing' ? writingById(a.ref) : true;
          return (
            <div key={a.id} className="row between" style={{ padding: '5px 0', borderBottom: '1px solid var(--line)' }}>
              {exists ? <Link to={`/history/${a.id}`}>{name}</Link> : <span>{name}</span>}
              {a.answers ? <span className="pill">{a.answers.filter((x) => x.correct).length}/{a.answers.length}</span>
                : a.feedback ? <BandPill band={a.feedback.overall} /> : a.wfeedback ? <BandPill band={a.wfeedback.overall} /> : <span className="pill">not rated</span>}
            </div>
          );
        })}
        {unscored.map((a) => (
          <div key={a.id} className="row between" style={{ padding: '5px 0', borderBottom: '1px solid var(--line)' }}>
            <Link to={`/history/${a.id}`}>{a.kind === 'listening' ? 'Listening' : 'Reading'} Part {a.part} <span className="muted small">· unscored extra part, not counted above</span></Link>
            {a.answers && <span className="pill">{a.answers.filter((x) => x.correct).length}/{a.answers.length}</span>}
          </div>
        ))}
      </div>
    </>
  );
}
