import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import type { ReadingPart, MCQ, Diagram } from '../content/types';
import { READING_PARTS, levelFromRaw } from '../lib/exam';
import { allReading, readingById, pickFresh, readingQuestionCount, setLabel, isGenerated } from '../lib/content';
import { useStore, saveAttempt, newId, addActivity, removeGenerated, type Attempt, type Mode, type AnswerLog } from '../lib/store';
import { generateReading, canGenerate } from '../lib/generate';
import { Head, Link, navigate, useCountdown, useFocusMode, TimerBadge, NextButton, Instruction, Points, Busy, useRoute } from '../ui/common';
import { useGate } from '../ui/gate';
import { QuestionReview } from './Listening';

const scoreOf = (a: Attempt) => `${a.answers!.filter((x) => x.correct).length}/${a.answers!.length}`;

export function ReadingHome() {
  const { attempts } = useStore();
  const { query } = useRoute();
  const want = Number(query.get('part')) || 0;
  const parts = allReading();
  const [gp, setGp] = useState(want || 3);
  const [tier, setTier] = useState(2);
  const [busy, setBusy] = useState('');
  const [err, setErr] = useState('');
  const c: Record<string, number> = {};
  for (const a of attempts) if (a.kind === 'reading') c[a.ref] = (c[a.ref] || 0) + 1;
  const fresh = want ? pickFresh(parts.filter((p) => p.part === want), c) : undefined;
  const gen = async () => {
    setErr('');
    try { const p = await generateReading(gp as 1, tier as 1, setBusy); navigate(`/reading/${p.id}`); }
    catch (e) { setErr((e as Error).message); } finally { setBusy(''); }
  };
  return (
    <>
      <Head title="Reading" sub="Four parts on separate timers: 11, 9, 10 and 13 minutes. Unused time does not carry over." />
      {fresh && (
        <div className="card" style={{ borderColor: 'var(--accent)' }}>
          <h3>Part {want}: {READING_PARTS[want].name}</h3>
          <Link to={`/reading/${fresh.id}`} className="btn primary">Start</Link>
        </div>
      )}
      {[...new Set(parts.map((p) => p.set))].map((set) => (
        <div key={set}>
          <h2>{setLabel(set)}</h2>
          <div className="grid g2 stack">
            {parts.filter((p) => p.set === set).map((p) => {
              const last = [...attempts].reverse().find((a) => a.kind === 'reading' && a.ref === p.id);
              return (
                <Link key={p.id} to={`/reading/${p.id}`} className="tile">
                  <div className="row between"><span className="t">Part {p.part}: {READING_PARTS[p.part].name}</span>{last && <span className="pill">{scoreOf(last)}</span>}</div>
                  <div className="s">{readingQuestionCount(p)} items · {Math.round(READING_PARTS[p.part].seconds / 60)} min{set === 'gen' ? ` · ${p.title}` : ''}</div>
                </Link>
              );
            })}
          </div>
        </div>
      ))}
      <div className="card">
        <h3>Generate a new part</h3>
        <div className="muted small">Kept only if a second model, reading the text without the key, reproduces every answer.</div>
        <div className="row" style={{ marginTop: 8 }}>
          <select value={gp} onChange={(e) => setGp(+e.target.value)}>{[1, 2, 3, 4].map((n) => <option key={n} value={n}>Part {n}</option>)}</select>
          <select value={tier} onChange={(e) => setTier(+e.target.value)}><option value={1}>Sample level</option><option value={2}>Harder</option><option value={3}>Hardest</option></select>
          <button className="btn" disabled={!canGenerate() || !!busy} onClick={gen}>Generate</button>
        </div>
        {!canGenerate() && <div className="muted small" style={{ marginTop: 6 }}>Needs an API key (Settings).</div>}
        {busy && <Busy text={busy} />}{err && <div className="err">{err}</div>}
      </div>
    </>
  );
}

function DiagramView({ d }: { d: Diagram }) {
  return (
    <div className="card tight">
      <b>{d.title}</b>
      {d.header && <div className="muted small">{d.header}</div>}
      <div className="tablewrap" style={{ marginTop: 6 }}>
        <table>
          <thead><tr>{d.columns.map((c) => <th key={c}>{c}</th>)}</tr></thead>
          <tbody>{d.rows.map((r, i) => <tr key={i}>{r.map((c, j) => (j === 0 ? <th key={j}>{c}</th> : <td key={j}>{c}</td>))}</tr>)}</tbody>
        </table>
      </div>
      {d.footer && <div className="small" style={{ marginTop: 6 }}>{d.footer}</div>}
    </div>
  );
}

/** Renders text with {{n}} placeholders replaced by whatever `slot` returns for blank n. */
function ClozeText({ text, slot }: { text: string; slot: (n: number) => ReactNode }) {
  const parts = text.split(/(\{\{\d+\}\})/g);
  return (
    <div className="passage cloze">
      {parts.map((p, i) => {
        const m = /\{\{(\d+)\}\}/.exec(p);
        return m ? <span key={i}>{slot(+m[1])}</span> : <span key={i}>{p}</span>;
      })}
    </div>
  );
}

const itemsOf = (part: ReadingPart): MCQ[] => [...part.questions, ...(part.cloze?.blanks || [])];

function Source({ part }: { part: ReadingPart }) {
  return (
    <>
      {part.diagram && <DiagramView d={part.diagram} />}
      {part.passage && <div className="card"><div className="passage">{part.passage}</div></div>}
    </>
  );
}

export function ReadingRunner({ part, mode, examId, exam, onDone }: {
  part: ReadingPart; mode: Mode; examId?: string; exam?: boolean; onDone: (a: Attempt) => void;
}) {
  const spec = READING_PARTS[part.part];
  const [started, setStarted] = useState(!!exam);
  const { guard, gate, asking } = useGate();
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const ans = useRef(answers);
  ans.current = answers;
  const t0 = useRef(Date.now());
  const sent = useRef(false);
  useFocusMode(started);
  const items = useMemo(() => itemsOf(part), [part]);
  const finish = async () => {
    if (sent.current) return;
    sent.current = true;
    const log: AnswerLog[] = items.map((q) => ({ q: q.id, picked: ans.current[q.id] ?? -1, correct: ans.current[q.id] === q.answer, qtype: q.qtype, trap: q.trap }));
    const secs = Math.round((Date.now() - t0.current) / 1000);
    const a: Attempt = { id: newId(), kind: 'reading', ref: part.id, ts: Date.now(), secs, mode, examId, part: part.part, answers: log };
    await saveAttempt(a);
    addActivity(secs);
    onDone(a);
  };
  const left = useCountdown(spec.seconds, started, finish);
  const set = (id: string, v: number) => setAnswers({ ...answers, [id]: v });
  const title = `Reading Part ${part.part}: ${spec.name}`;
  // The answer menu sits in the line it completes, as in the test.
  const select = (q: MCQ) => (
    <select className={answers[q.id] === undefined ? 'empty' : ''} value={answers[q.id] ?? ''} onChange={(e) => set(q.id, +e.target.value)} aria-label="Choose an answer">
      <option value="" disabled />
      {q.options.map((o, j) => <option key={j} value={j}>{o}</option>)}
    </select>
  );
  const what = part.part === 1 ? 'message' : part.part === 2 ? 'diagram' : part.part === 3 ? 'passage' : 'article';
  // Part 2 puts the email (blanks) before the three questions, as in the test; Parts 1 and 4 put questions first.
  const questions = (
    <>
      <Instruction>{part.part === 3
        ? 'Decide which paragraph, A to D, has the information given in each statement. Choose E if the information is not given in any paragraph.'
        : <>Choose the best option from each drop-down menu (▾), based on the {what}.</>}</Instruction>
      <div className="well">
        {part.questions.map((q, i) => (
          <div className="q" key={q.id}><span className="stem">{(part.part === 2 ? 5 : 0) + i + 1}. {q.stem}</span> {select(q)}</div>
        ))}
      </div>
    </>
  );
  const cloze = part.cloze && (
    <>
      <Instruction>{part.cloze.intro || 'Fill in each blank with the best choice from its drop-down menu (▾).'}</Instruction>
      <div className="well">
        <ClozeText text={part.cloze.text} slot={(n) => select(part.cloze!.blanks[n - 1])} />
      </div>
    </>
  );
  const screen = (
    <div className="split fit">
      <div className="pane">
        <Instruction>Read the {what} below.</Instruction>
        <Source part={part} />
      </div>
      <div className="pane blue">
        {part.part === 2 ? <>{cloze}{questions}</> : <>{questions}{cloze}</>}
      </div>
    </div>
  );
  if (asking) return <><Head title={title} />{gate(screen)}</>;
  if (!started) {
    const mins = Math.round(spec.seconds / 60);
    return (
      <>
        <Head title={title} right={<NextButton onClick={() => guard(() => { t0.current = Date.now(); setStarted(true); })} />} />
        <Instruction>Reading Part {part.part} Instructions</Instruction>
        <Points items={[
          `This part has ${items.length} questions and a time limit of ${mins} minutes. Unused time does not carry over to the next part.`,
          'Watch the timer in the top right corner. When the time is up, your answers are submitted as they are.',
          'The text appears when the part starts. Click NEXT to begin.',
        ]} />
      </>
    );
  }
  return (
    <>
      <Head title={title} right={<><TimerBadge left={left} /><NextButton onClick={finish} /></>} />
      {screen}
    </>
  );
}

export function ReadingReview({ part, attempt }: { part: ReadingPart; attempt: Attempt }) {
  const picked = Object.fromEntries((attempt.answers || []).map((a) => [a.q, a.picked]));
  const right = (attempt.answers || []).filter((a) => a.correct).length;
  const total = attempt.answers?.length || 0;
  const mins = Math.round(attempt.secs / 60);
  return (
    <>
      <div className="card">
        <div className="row between">
          <div><div className="muted small">Part {part.part}: {part.title} · {mins} of {Math.round(READING_PARTS[part.part].seconds / 60)} min used</div><div className="huge">{right}/{total}</div></div>
          <div className="muted small" style={{ maxWidth: 260, textAlign: 'right' }}>At this rate over 38 items: about level {levelFromRaw('R', right, total)}. Level 12 needs 37–38.</div>
        </div>
      </div>
      <div className="split">
        <div className="pane">
          <Source part={part} />
          {part.cloze && (
            <div className="card">
              <ClozeText text={part.cloze.text} slot={(n) => {
                const b = part.cloze!.blanks[n - 1];
                const ok = picked[b.id] === b.answer;
                return <span className={`filled ${ok ? 'ok' : 'no'}`}>[{n}] {b.options[b.answer]}</span>;
              }} />
            </div>
          )}
        </div>
        <div className="card">
          {part.questions.map((q, i) => <QuestionReview key={q.id} q={q} picked={picked[q.id] ?? -1} n={i + 1} />)}
          {part.cloze?.blanks.map((q, i) => <QuestionReview key={q.id} q={{ ...q, stem: `Blank ${i + 1}` }} picked={picked[q.id] ?? -1} n={part.questions.length + i + 1} />)}
        </div>
      </div>
    </>
  );
}

export function ReadingPage({ id }: { id: string }) {
  const { attempts } = useStore();
  const part = readingById(id);
  const [current, setCurrent] = useState<string | null>(null);
  useEffect(() => setCurrent(null), [id]);
  if (!part) return <Head title="Part not found" back="/reading" />;
  const done = current ? attempts.find((a) => a.id === current) : undefined;
  const c: Record<string, number> = {};
  for (const a of attempts) if (a.kind === 'reading') c[a.ref] = (c[a.ref] || 0) + 1;
  const next = pickFresh(allReading().filter((p) => p.part === part.part && p.id !== id), c);
  return !done ? (
    <>
      <ReadingRunner key={id} part={part} mode="section" onDone={(a) => setCurrent(a.id)} />
      {isGenerated(id) && !document.documentElement.classList.contains('focus') && <button className="btn small danger" style={{ marginTop: 10 }} onClick={() => { removeGenerated('reading', id); navigate('/reading'); }}>Delete this generated part</button>}
    </>
  ) : (
    <>
      <Head title={`Reading Part ${part.part}: ${READING_PARTS[part.part].name} - Answer Key`} right={<>
        {next && <Link className="btn small" to={`/reading/${next.id}`}>Another Part {part.part}</Link>}
        <Link className="btn primary next" to="/reading">Done</Link>
      </>} />
      <ReadingReview part={part} attempt={done} />
    </>
  );
}
