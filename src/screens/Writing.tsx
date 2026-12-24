import { useEffect, useMemo, useRef, useState } from 'react';
import type { WritingPrompt } from '../content/types';
import { WRITING_TASKS, WRITING_WORDS } from '../lib/exam';
import { allWriting, writingById, pickFresh, isGenerated } from '../lib/content';
import { useStore, saveAttempt, newId, addActivity, type Attempt, type Mode } from '../lib/store';
import { hasTextModel, AiError } from '../lib/ai';
import { evaluateWriting } from '../lib/evaluate';
import { generateWriting, canGenerate } from '../lib/generate';
import { Head, Link, navigate, useCountdown, useFocusMode, TimerBadge, NextButton, Instruction, Points, Busy, BandPill, useRoute } from '../ui/common';
import { WritingFeedbackView } from '../ui/feedback';
import { useGate } from '../ui/gate';

const wc = (s: string) => s.trim().split(/\s+/).filter(Boolean).length;
const counts = (attempts: Attempt[]) => {
  const c: Record<string, number> = {};
  for (const a of attempts) if (a.kind === 'writing') c[a.ref] = (c[a.ref] || 0) + 1;
  return c;
};

export function WritingHome() {
  const { attempts } = useStore();
  const prompts = allWriting();
  const c = counts(attempts);
  return (
    <>
      <Head title="Writing" sub="Two tasks, 150–200 words each, on the real timers. Feedback covers the four dimensions with line edits." />
      <div className="grid g2 stack">
        {[1, 2].map((n) => {
          const mine = attempts.filter((a) => a.kind === 'writing' && a.task === n && !a.micro);
          const last = [...mine].reverse().find((a) => a.wfeedback);
          const next = pickFresh(prompts.filter((p) => p.task === n), c);
          return (
            <div className="card" key={n}>
              <div className="row between"><h3 style={{ margin: 0 }}>Task {n}: {WRITING_TASKS[n].name}</h3>{last && <BandPill band={last.wfeedback!.overall} />}</div>
              <div className="muted small">{WRITING_TASKS[n].minutes} minutes · {prompts.filter((p) => p.task === n).length} prompts · {mine.length} responses</div>
              <div className="row" style={{ marginTop: 10 }}>
                {next && <Link to={`/writing/${next.id}`} className="btn primary">Full task</Link>}
                {next && <Link to={`/writing/${next.id}?micro=1`} className="btn">5-minute opening</Link>}
                <Link to={`/writing/task/${n}`} className="btn">All prompts</Link>
              </div>
            </div>
          );
        })}
      </div>
      <div className="card">
        <h3>What moves a 9 to a 12</h3>
        <ol style={{ margin: 0, paddingLeft: 20 }}>
          <li>Develop every bullet evenly with concrete, invented detail: a name, a number, a date, a consequence.</li>
          <li>The exact word. No content word more than twice.</li>
          <li>A fresh opening and closing for this reader. No stock sentences.</li>
          <li>One register from greeting to sign-off.</li>
          <li>Sentence boundaries first when proofreading.</li>
        </ol>
        <div className="muted small" style={{ marginTop: 6 }}>Time plan: decode 1 min, plan to 5:00, write to 20:00 (180–200 words), then check task, precision, mechanics.</div>
      </div>
    </>
  );
}

export function WritingTask({ task }: { task: number }) {
  const { attempts } = useStore();
  const [busy, setBusy] = useState('');
  const [err, setErr] = useState('');
  const prompts = allWriting().filter((p) => p.task === task);
  const c = counts(attempts);
  const gen = async () => {
    setErr('');
    try { const p = await generateWriting(task as 1 | 2, setBusy); navigate(`/writing/${p.id}`); }
    catch (e) { setErr((e as Error).message); } finally { setBusy(''); }
  };
  return (
    <>
      <Head title={`Task ${task}: ${WRITING_TASKS[task]?.name}`} back="/writing" />
      <button className="btn" disabled={!canGenerate() || !!busy} onClick={gen}>Generate a new prompt</button>
      {busy && <Busy text={busy} />}{err && <div className="err">{err}</div>}
      <div className="grid" style={{ marginTop: 12 }}>
        {prompts.map((p) => {
          const last = [...attempts].reverse().find((a) => a.ref === p.id && a.wfeedback);
          return (
            <Link key={p.id} to={`/writing/${p.id}`} className="tile">
              <div className="row between">
                <span className="t">{p.task === 1 ? `Email to ${p.recipient}` : p.surveyTitle}</span>
                <span className="row">{p.register && <span className="pill">{p.register}</span>}{isGenerated(p.id) && <span className="pill info">generated</span>}{c[p.id] ? <span className="pill">{c[p.id]}×</span> : null}{last && <BandPill band={last.wfeedback!.overall} />}</span>
              </div>
              <div className="s">{p.scenario.length > 140 ? `${p.scenario.slice(0, 140)}…` : p.scenario}</div>
            </Link>
          );
        })}
      </div>
    </>
  );
}

/** What the task asks for: the instruction line, then the points to cover or the two options. */
function WritingAsk({ p }: { p: WritingPrompt }) {
  return p.task === 1 ? (
    <>
      <Instruction>Write an email of about 150–200 words to {p.recipient}. In your email:</Instruction>
      <ul style={{ margin: '0 0 16px', paddingLeft: 26 }}>{p.bullets!.map((b) => <li key={b}>{b}</li>)}</ul>
    </>
  ) : (
    <>
      <Instruction>Pick the option you prefer and explain why, in about 150–200 words.</Instruction>
      <div className="optcard"><b>Option A:</b> {p.optionA}</div>
      <div className="optcard" style={{ marginBottom: 16 }}><b>Option B:</b> {p.optionB}</div>
    </>
  );
}

export function WritingPromptView({ p }: { p: WritingPrompt }) {
  return (
    <div className="card">
      <div className="muted small">Writing Task {p.task}: {WRITING_TASKS[p.task].name}</div>
      <p style={{ marginTop: 6 }}>{p.scenario}</p>
      {p.task === 2 && <p><b>{p.surveyTitle}</b></p>}
      <WritingAsk p={p} />
    </div>
  );
}

export function WritingRunner({ prompt, mode, examId, micro, redoTarget, exam, onDone }: {
  prompt: WritingPrompt; mode: Mode; examId?: string; micro?: boolean; redoTarget?: string; exam?: boolean; onDone: (a: Attempt) => void;
}) {
  const total = micro ? 300 : WRITING_TASKS[prompt.task].minutes * 60;
  const [started, setStarted] = useState(!!exam);
  const { guard, gate, asking } = useGate();
  const [text, setText] = useState('');
  const textRef = useRef('');
  textRef.current = text;
  const t0 = useRef(Date.now());
  const sent = useRef(false);
  useFocusMode(started);
  const submit = async () => {
    if (sent.current) return;
    sent.current = true;
    const secs = Math.round((Date.now() - t0.current) / 1000);
    const a: Attempt = { id: newId(), kind: 'writing', ref: prompt.id, ts: Date.now(), secs, mode, examId, task: prompt.task, text: textRef.current, micro, redoTarget };
    await saveAttempt(a);
    addActivity(secs);
    onDone(a);
  };
  const left = useCountdown(total, started, submit);
  const words = wc(text);
  const range = micro ? [60, 90] : WRITING_WORDS;
  const title = `Writing Task ${prompt.task}: ${WRITING_TASKS[prompt.task].name}`;
  const screen = (
    <div className="split third fit">
      <div className="pane">
        <Instruction>Read this information.</Instruction>
        <p>{prompt.scenario}</p>
        {prompt.task === 2 && <p><b>{prompt.surveyTitle}</b></p>}
        {redoTarget && <p><b>Change one thing:</b> {redoTarget}</p>}
      </div>
      <div className="pane blue">
        <WritingAsk p={prompt} />
        <textarea value={text} onChange={(e) => setText(e.target.value)} spellCheck autoCorrect="off" autoCapitalize="sentences" autoFocus
          aria-label="Your response" style={{ minHeight: 330 }} />
        <div className="row between small" style={{ marginTop: 6 }}>
          <span>Number of words: <b>{words}</b>{(words < range[0] || words > range[1]) && words > 0 ? <span className="muted"> · aim for {range[0]}–{range[1]}</span> : null}</span>
          <span className="muted">Spell check underlines only, as in the test.</span>
        </div>
      </div>
    </div>
  );
  if (asking) return <><Head title={title} />{gate(screen)}</>;
  if (!started) {
    return (
      <>
        <Head title={title} right={<NextButton onClick={() => guard(() => { t0.current = Date.now(); setStarted(true); })} />} />
        <Instruction>Writing Task {prompt.task} Instructions</Instruction>
        <Points items={micro ? [
          'You have 5 minutes. Write only the opening: the greeting, your purpose, and your first point with one concrete detail (60–90 words).',
          'The task appears when you start. Click NEXT to begin.',
        ] : [
          `You have ${WRITING_TASKS[prompt.task].minutes} minutes to write about 150–200 words.`,
          'Watch the timer in the top right corner. When the time is up, your response is submitted as it is.',
          'The task appears when you start. Click NEXT to begin.',
          redoTarget ? <>This rewrite, change one thing: {redoTarget}</> : null,
        ]} />
      </>
    );
  }
  return (
    <>
      <Head title={title} right={<><TimerBadge left={left} /><NextButton onClick={submit} disabled={words < 20} /></>} />
      {screen}
    </>
  );
}

export function WritingResult({ id, autoEval }: { id: string; autoEval?: boolean }) {
  const { attempts } = useStore();
  const a = attempts.find((x) => x.id === id);
  const [busy, setBusy] = useState('');
  const [err, setErr] = useState('');
  const ran = useRef(false);
  const run = async () => {
    setErr('');
    try { await evaluateWriting(id, setBusy); } catch (e) { setErr(e instanceof AiError ? e.message : `Evaluation failed: ${(e as Error).message}`); }
    finally { setBusy(''); }
  };
  useEffect(() => {
    if (autoEval && a && !a.wfeedback && hasTextModel() && !ran.current) { ran.current = true; run(); }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);
  if (!a) return <div className="muted">Attempt not found.</div>;
  const p = writingById(a.ref);
  const words = wc(a.text || '');
  return (
    <>
      <div className="card">
        <div className="row between"><h3 style={{ margin: 0 }}>Your response</h3><span className="pill">{words} words · {Math.round(a.secs / 60)} min</span></div>
        <p className="passage" style={{ marginTop: 8 }}>{a.text}</p>
      </div>
      {busy && <Busy text={busy} />}
      {err && <div className="card" style={{ borderColor: 'var(--bad)' }}><div className="err">{err}</div><button className="btn small" style={{ marginTop: 8 }} onClick={run}>Try again</button></div>}
      {a.wfeedback && <WritingFeedbackView f={a.wfeedback} />}
      {!a.wfeedback && !busy && (hasTextModel() ? (!err && <button className="btn primary" onClick={run}>Get feedback</button>) : (
        <div className="card">
          <h3>Self-review (no API key set)</h3>
          <div className="muted small">With an Anthropic or Gemini key in Settings, the response is rated with line edits.</div>
          {[...(p?.task === 1 ? (p.bullets || []).map((b) => `Developed, not just mentioned: ${b}`) : ['The choice is stated in the first sentence, in my own words', 'Reasons, not suggestions; the other option is compared briefly']),
            'Every paragraph has a specific detail: a name, a number, a date or a consequence', 'No content word used more than twice', 'Opening and closing written for this reader',
            'No comma splice, run-on or fragment', `Between 150 and 200 words (now ${words})`].map((c) => (
            <label className="check" key={c} style={{ margin: '8px 0' }}><input type="checkbox" /> {c}</label>
          ))}
        </div>
      ))}
    </>
  );
}

export function WritingPage({ id }: { id: string }) {
  const { attempts } = useStore();
  const { query } = useRoute();
  const prompt = writingById(id);
  const micro = query.get('micro') === '1';
  const mine = useMemo(() => attempts.filter((a) => a.kind === 'writing' && a.ref === id), [attempts, id]);
  const [current, setCurrent] = useState<string | null>(null);
  const [run, setRun] = useState(0);
  const [target, setTarget] = useState<string>();
  useEffect(() => { setCurrent(null); setRun(0); setTarget(undefined); }, [id, micro]);
  if (!prompt) return <Head title="Prompt not found" back="/writing" />;
  const done = current ? attempts.find((a) => a.id === current) : undefined;
  return !current ? (
    <>
      <WritingRunner key={`${id}-${run}-${micro}`} prompt={prompt} mode={micro ? 'quick' : 'section'} micro={micro} redoTarget={target} onDone={(a) => setCurrent(a.id)} />
      {mine.length > 0 && (
        <div className="card">
          <h3>Earlier responses to this prompt</h3>
          {mine.map((a, i) => (
            <div key={a.id} className="row between" style={{ padding: '4px 0' }}>
              <Link to={`/history/${a.id}`}>Version {i + 1}{a.micro ? ' (opening only)' : ''} · {new Date(a.ts).toLocaleDateString()}</Link>
              {a.wfeedback ? <BandPill band={a.wfeedback.overall} /> : <span className="pill">not rated</span>}
            </div>
          ))}
        </div>
      )}
    </>
  ) : (
    <>
      <Head title={`Writing Task ${prompt.task}: ${WRITING_TASKS[prompt.task].name} - Your response`} right={<>
        <button className="btn small" onClick={() => { setTarget(done?.wfeedback?.redoTarget); setCurrent(null); setRun((r) => r + 1); window.scrollTo(0, 0); }}>Rewrite this task{done?.wfeedback ? ' with the target' : ''}</button>
        <Link className="btn primary next" to="/writing">Done</Link>
      </>} />
      <WritingPromptView p={prompt} />
      <WritingResult id={current} autoEval />
    </>
  );
}
