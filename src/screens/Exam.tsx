import { useEffect, useMemo, useRef, useState } from 'react';
import type { ListeningPart, ReadingPart, SpeakingPrompt, WritingPrompt } from '../content/types';
import { allListening, allReading, allSpeaking, allWriting, pickFresh, setLabel, speakingById, writingById } from '../lib/content';
import { useStore, newId, getState, type Attempt } from '../lib/store';
import { levelFromRaw, SPEAKING_TASKS, WRITING_TASKS } from '../lib/exam';
import { evaluateSpeaking, evaluateWriting } from '../lib/evaluate';
import { hasGemini, hasTextModel } from '../lib/ai';
import { Head, Link, navigate, Busy, BandPill, useFocusMode, bandText } from '../ui/common';
import { ListeningRunner } from './Listening';
import { ReadingRunner } from './Reading';
import { WritingRunner } from './Writing';
import { SpeakingRunner } from './Speaking';

type Scope = 'full' | 'listening' | 'reading' | 'writing' | 'speaking';
type Step =
  | { kind: 'intro'; title: string; text: string }
  | { kind: 'listening'; part: ListeningPart }
  | { kind: 'reading'; part: ReadingPart }
  | { kind: 'writing'; prompt: WritingPrompt }
  | { kind: 'speaking'; prompt: SpeakingPrompt };

function countsFor(kind: string): Record<string, number> {
  const c: Record<string, number> = {};
  for (const a of getState().attempts) if (a.kind === kind) c[a.ref] = (c[a.ref] || 0) + 1;
  return c;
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
  const examId = useRef('');
  useFocusMode(!!steps);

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
    setI(0);
    setSteps(build(scope, set));
    window.scrollTo(0, 0);
  };
  const next = () => {
    window.scrollTo(0, 0);
    if (steps && i + 1 >= steps.length) { const id = examId.current; setSteps(null); navigate(`/exam/result/${id}`); }
    else setI(i + 1);
  };

  const past = useMemo(() => {
    const m = new Map<string, Attempt[]>();
    for (const a of attempts) if (a.examId) m.set(a.examId, [...(m.get(a.examId) || []), a]);
    return [...m.entries()].sort((a, b) => b[1][0].ts - a[1][0].ts);
  }, [attempts]);

  if (steps) {
    const s = steps[i];
    const key = `${examId.current}-${i}`;
    return (
      <>
        <div className="row between small muted" style={{ marginBottom: 4 }}>
          <span>Exam · step {i + 1} of {steps.length}</span>
          <button className="link" onClick={() => { if (confirm('Abandon this exam? Finished parts stay in your history.')) { const id = examId.current; setSteps(null); navigate(`/exam/result/${id}`); } }}>Abandon</button>
        </div>
        {s.kind === 'intro' && (
          <div className="card center">
            <h1>{s.title}</h1>
            <p style={{ margin: '12px 0' }}>{s.text}</p>
            <button className="btn primary big" onClick={next}>Begin {s.title}</button>
          </div>
        )}
        {s.kind === 'listening' && <ListeningRunner key={key} part={s.part} mode="exam" examId={examId.current} exam onDone={next} />}
        {s.kind === 'reading' && <ReadingRunner key={key} part={s.part} mode="exam" examId={examId.current} exam onDone={next} />}
        {s.kind === 'writing' && <WritingRunner key={key} prompt={s.prompt} mode="exam" examId={examId.current} exam onDone={next} />}
        {s.kind === 'speaking' && <SpeakingRunner key={key} prompt={s.prompt} mode="exam" examId={examId.current} exam onDone={next} />}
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
  return (
    <>
      <Head title="Exam mode" sub="Test order, real timers, no pause, no replay, no going back. Feedback comes at the end." />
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
        <p className="muted small">Writing and Speaking prompts are drawn from the ones you have used least. Keep this screen open: closing the app ends the exam. The unscored extra part of the real test is not simulated.</p>
        {err && <div className="err">{err}</div>}
        <button className="btn primary big" onClick={start}>Start</button>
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
  if (!mine.length) return <Head title="No results" back="/exam" sub="Nothing was completed in this exam." />;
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
      <Head title="Exam result" back="/exam" sub={new Date(mine[0].ts).toLocaleString()} />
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
      </div>
    </>
  );
}
