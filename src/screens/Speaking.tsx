import { useEffect, useMemo, useRef, useState } from 'react';
import type { SpeakingPrompt } from '../content/types';
import { SPEAKING_TASKS, TASK5_CHOOSE } from '../lib/exam';
import { allSpeaking, speakingById, pickFresh, isGenerated } from '../lib/content';
import { useStore, saveAttempt, newId, addActivity, cacheGet, cacheSet, removeGenerated, type Attempt, type Mode } from '../lib/store';
import { startRecorder, analyse, beep, type Recorder, type Metrics } from '../lib/audio';
import { hasGemini, generateImage, TASK_MOVES, AiError } from '../lib/ai';
import { evaluateSpeaking } from '../lib/evaluate';
import { generateSpeaking, canGenerate } from '../lib/generate';
import { Head, Link, navigate, useCountdown, useFocusMode, NextButton, Instruction, Points, StatusBox, SceneView, Card, Busy, BandPill, useRoute } from '../ui/common';
import { useGate } from '../ui/gate';
import { MetricsView, SpeakingFeedbackView, Recording } from '../ui/feedback';

const counts = (attempts: Attempt[]) => {
  const c: Record<string, number> = {};
  for (const a of attempts) if (a.kind === 'speaking') c[a.ref] = (c[a.ref] || 0) + 1;
  return c;
};

// ---------- task list ----------

export function SpeakingHome() {
  const { attempts } = useStore();
  const prompts = allSpeaking();
  return (
    <>
      <Head title="Speaking" sub="Eight tasks. Each attempt is timed, recorded, measured on your device, and rated from the audio when a Gemini key is set." />
      <div className="grid g2 stack">
        {Object.entries(SPEAKING_TASKS).map(([n, t]) => {
          const mine = attempts.filter((a) => a.kind === 'speaking' && a.task === +n);
          const last = [...mine].reverse().find((a) => a.feedback);
          return (
            <Link key={n} to={`/speaking/task/${n}`} className="tile">
              <div className="row between"><span className="t">Task {n}: {t.name}</span>{last && <BandPill band={last.feedback!.overall} />}</div>
              <div className="s">{t.prep} s prep · {t.speak} s response · {prompts.filter((p) => p.task === +n).length} prompts · {mine.length} attempts</div>
            </Link>
          );
        })}
      </div>
      <div className="card">
        <h3>Shadowing</h3>
        <div className="muted small">Ten minutes a day helps intonation and rhythm. It does not raise Content or Vocabulary.</div>
        <Link to="/shadow" className="btn" >Open shadowing drill</Link>
      </div>
    </>
  );
}

export function SpeakingTask({ task }: { task: number }) {
  const { attempts } = useStore();
  const t = SPEAKING_TASKS[task];
  const [busy, setBusy] = useState('');
  const [err, setErr] = useState('');
  const prompts = allSpeaking().filter((p) => p.task === task);
  const c = counts(attempts);
  if (!t) return <Head title="Unknown task" back="/speaking" />;
  const next = pickFresh(prompts, c);
  // Picture tasks all share one instruction line, so the list names the picture instead.
  const label = (p: SpeakingPrompt) => {
    const x = p.scene && (p.task === 3 || p.task === 4) ? `Picture: ${p.scene.description.split(/(?<=[.!?])\s/)[0]}` : p.compare ? p.compare.intro : p.prompt;
    return x.length > 150 ? `${x.slice(0, 150)}…` : x;
  };
  const gen = async () => {
    setErr('');
    try { const p = await generateSpeaking(task, setBusy); navigate(`/speaking/${p.id}`); }
    catch (e) { setErr((e as Error).message); } finally { setBusy(''); }
  };
  return (
    <>
      <Head title={`Task ${task}: ${t.name}`} back="/speaking" sub={`${t.prep} s preparation, ${t.speak} s response.`} />
      <div className="card">
        <h3>What a strong response does</h3>
        <div>{TASK_MOVES[task]}</div>
        <div className="muted small" style={{ marginTop: 6 }}>Moves, not sentences. A memorised sentence earns nothing.</div>
      </div>
      <div className="row">
        {next && <Link to={`/speaking/${next.id}`} className="btn primary">Start a fresh prompt</Link>}
        <button className="btn" disabled={!canGenerate() || !!busy} onClick={gen}>Generate a new prompt</button>
      </div>
      {!canGenerate() && <div className="muted small" style={{ marginTop: 6 }}>Generating new prompts needs an API key (Settings).</div>}
      {busy && <Busy text={busy} />}
      {err && <div className="err">{err}</div>}
      <h2>All prompts ({prompts.length})</h2>
      <div className="grid">
        {prompts.map((p) => {
          const last = [...attempts].reverse().find((a) => a.ref === p.id && a.feedback);
          return (
            <Link key={p.id} to={`/speaking/${p.id}`} className="tile">
              <div className="row between">
                <span className="s" style={{ color: 'var(--text)' }}>{label(p)}</span>
                <span className="row">{isGenerated(p.id) && <span className="pill info">generated</span>}{c[p.id] ? <span className="pill">{c[p.id]}×</span> : null}{last && <BandPill band={last.feedback!.overall} />}</span>
              </div>
            </Link>
          );
        })}
      </div>
    </>
  );
}

// ---------- prompt display ----------

function useSceneImage(id: string) {
  const [url, setUrl] = useState<string>();
  useEffect(() => {
    let u: string | undefined;
    setUrl(undefined);
    cacheGet<Blob>(`img:${id}`).then((b) => { if (b) { u = URL.createObjectURL(b); setUrl(u); } });
    return () => { if (u) URL.revokeObjectURL(u); };
  }, [id]);
  return [url, (b: Blob) => setUrl(URL.createObjectURL(b))] as const;
}

export function PromptView({ p, stage, pick, onPick, tools }: {
  p: SpeakingPrompt; stage?: 'choose' | 'persuade'; pick?: 'a' | 'b'; onPick?: (x: 'a' | 'b') => void; tools?: boolean;
}) {
  const [img, setImg] = useSceneImage(p.id);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const illustrate = async () => {
    setBusy(true); setErr('');
    try { const b = await generateImage(p.scene!.description, p.task); await cacheSet(`img:${p.id}`, b); setImg(b); }
    catch (e) { setErr((e as Error).message); } finally { setBusy(false); }
  };
  return (
    <div>
      {p.compare ? (
        <>
          {stage !== 'persuade' ? (
            <>
              <Instruction>{p.compare.intro}</Instruction>
              <div className="grid g2">
                <Card card={p.compare.a} label="Option A" picked={pick === 'a'} onPick={onPick && (() => onPick('a'))} image={isGenerated(p.id) ? undefined : `scenes/${p.id}-a.webp`} />
                <Card card={p.compare.b} label="Option B" picked={pick === 'b'} onPick={onPick && (() => onPick('b'))} image={isGenerated(p.id) ? undefined : `scenes/${p.id}-b.webp`} />
              </div>
              {onPick && <div className="muted small" style={{ marginTop: 6 }}>Click the option you choose. You do not speak yet.</div>}
            </>
          ) : (
            <>
              <Instruction>{p.compare.twist}</Instruction>
              <div className="grid g2">
                <Card card={pick === 'b' ? p.compare.b : p.compare.a} label="Your choice" picked image={isGenerated(p.id) ? undefined : `scenes/${p.id}-${pick === 'b' ? 'b' : 'a'}.webp`} />
                <Card card={p.compare.c} label="Their suggestion" image={isGenerated(p.id) ? undefined : `scenes/${p.id}-c.webp`} />
              </div>
            </>
          )}
        </>
      ) : (
        <Instruction>{p.prompt}</Instruction>
      )}
      {p.choices && (
        <div className="grid" style={{ gap: 8 }}>
          <div className="muted small">Choose ONE:</div>
          {p.choices.map((c, i) => <div key={i} className="optcard"><b>Option {i + 1}.</b> {c}</div>)}
        </div>
      )}
      {p.scene && (
        <>
          <SceneView scene={p.scene} image={img} id={isGenerated(p.id) ? undefined : p.id} />
          {tools && hasGemini() && !img && (
            <div className="row" style={{ marginTop: 8 }}>
              <button className="btn small" disabled={busy} onClick={illustrate}>{busy ? 'Drawing…' : 'Draw this as an illustration'}</button>
              {err && <span className="err small">{err}</span>}
            </div>
          )}
        </>
      )}
    </div>
  );
}

// ---------- runner ----------

type Phase = 'ready' | 'choose' | 'prep' | 'speak' | 'saving' | 'error';

const emptyMetrics = (duration: number): Metrics => ({ duration, speechTime: 0, phonation: 0, latency: 0, tail: 0, pauses: 0, longPauses: 0,
  longestPause: 0, pausesPerMin: 0, pitchMedian: 0, pitchRangeSt: 0, loudnessVar: 0, clipped: false, quiet: true });

export function SpeakingRunner({ prompt, mode, examId, redoTarget, exam, onDone }: {
  prompt: SpeakingPrompt; mode: Mode; examId?: string; redoTarget?: string; exam?: boolean; onDone: (a: Attempt) => void;
}) {
  const t = SPEAKING_TASKS[prompt.task];
  const { guard, gate, asking } = useGate();
  const [phase, setPhase] = useState<Phase>(exam ? (prompt.compare ? 'choose' : 'prep') : 'ready');
  const [pick, setPick] = useState<'a' | 'b'>();
  const [err, setErr] = useState('');
  const [level, setLevel] = useState(0);
  const rec = useRef<Recorder | null>(null);
  const started = useRef(0);
  const finishing = useRef(false);

  useEffect(() => () => { rec.current?.cancel(); }, []);
  useFocusMode(phase !== 'ready' && phase !== 'error');

  const begin = async () => {
    setErr('');
    try {
      // ask for the microphone now so the permission prompt does not eat response time
      const s = await navigator.mediaDevices.getUserMedia({ audio: true });
      s.getTracks().forEach((x) => x.stop());
      setPhase(prompt.compare ? 'choose' : 'prep');
    } catch {
      setErr('Microphone access was refused. Allow the microphone for this app and try again.');
    }
  };

  const startSpeak = async () => {
    try {
      rec.current = await startRecorder();
      started.current = Date.now();
      beep(880, 160);
      setPhase('speak');
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'Recording could not start.');
      setPhase('error');
    }
  };

  const finish = async () => {
    if (finishing.current || !rec.current) return;
    finishing.current = true;
    setPhase('saving');
    beep(520, 220);
    const secs = Math.round((Date.now() - started.current) / 1000);
    const blob = await rec.current.stop();
    rec.current = null;
    let metrics: Metrics;
    try { metrics = await analyse(blob); } catch { metrics = emptyMetrics(secs); }
    const a: Attempt = { id: newId(), kind: 'speaking', ref: prompt.id, ts: Date.now(), secs: secs + t.prep, mode, examId, task: prompt.task, metrics, hasAudio: true, redoTarget };
    await saveAttempt(a, blob);
    addActivity(a.secs);
    onDone(a);
  };

  const chooseLeft = useCountdown(TASK5_CHOOSE, phase === 'choose', () => { setPick((p) => p || 'a'); setPhase('prep'); });
  const prepLeft = useCountdown(t.prep, phase === 'prep', startSpeak);
  const speakLeft = useCountdown(t.speak, phase === 'speak', finish);

  useEffect(() => {
    if (phase !== 'speak') return;
    const id = setInterval(() => setLevel(rec.current?.level() || 0), 90);
    return () => clearInterval(id);
  }, [phase]);

  useEffect(() => { if (exam && phase !== 'ready') { /* exam starts without a tap; microphone was granted at exam start */ } }, [exam, phase]);

  const stage = phase === 'choose' || phase === 'ready' ? 'choose' : 'persuade';
  const waiting = phase === 'ready' || phase === 'error';
  const secs = (n: number) => `${n} seconds`;
  if (asking) {
    return (
      <>
        <Head title={`Speaking Task ${prompt.task}: ${t.name}`} />
        {gate(<><PromptView p={prompt} stage={prompt.compare ? 'choose' : undefined} /><hr /><StatusBox icon="clock" title="Preparation Time" value={t.prep} /></>)}
      </>
    );
  }
  return (
    <>
      <Head title={`Speaking Task ${prompt.task}: ${t.name}`} right={<>
        <span className="timeleft">Preparation: <b>{secs(t.prep)}</b> Recording: <b>{secs(t.speak)}</b></span>
        {waiting && <NextButton onClick={() => guard(begin)} />}
        {phase === 'choose' && !exam && <NextButton onClick={() => setPhase('prep')} disabled={!pick} />}
        {phase === 'prep' && !exam && <NextButton onClick={startSpeak} />}
        {phase === 'speak' && !exam && <NextButton onClick={finish} />}
      </>} />

      {waiting && !exam ? (
        <>
          <Instruction>Speaking Task {prompt.task} Instructions</Instruction>
          <Points items={[
            `The task appears when you start. ${prompt.compare ? `You have ${TASK5_CHOOSE} seconds to choose an option, then ` : 'You have '}${t.prep} seconds to prepare and ${t.speak} seconds to speak.`,
            'Recording starts by itself when the preparation time ends, and stops when the recording time ends.',
            'Click NEXT to begin. Your browser may ask to use the microphone.',
            redoTarget ? <>This attempt, change one thing: {redoTarget}</> : null,
          ]} />
        </>
      ) : (
        <>
          <PromptView p={prompt} stage={prompt.compare ? stage : undefined} pick={pick} onPick={phase === 'choose' ? setPick : undefined} tools={!exam} />
          <hr />
          {phase === 'choose' && <StatusBox icon="clock" title="Selection Time" value={Math.ceil(chooseLeft)} />}
          {phase === 'prep' && <StatusBox icon="clock" title="Preparation Time" value={Math.ceil(prepLeft)} />}
          {phase === 'speak' && (
            <StatusBox icon="mic" title="Recording..." progress={1 - speakLeft / t.speak}>
              <div className="meter"><i style={{ width: `${level * 100}%` }} /></div>
            </StatusBox>
          )}
          {phase === 'saving' && <Busy text="Measuring pauses, rate and pitch…" />}
          {redoTarget && phase !== 'saving' && <p className="center"><b>This attempt, change one thing:</b> {redoTarget}</p>}
          {phase === 'prep' && <p className="muted small center">Keywords only. A written sentence gets read aloud.</p>}
        </>
      )}

      {err && <div className="err" style={{ margin: '8px 0' }}>{err}</div>}
    </>
  );
}

// ---------- result ----------

export function SpeakingResult({ id, autoEval }: { id: string; autoEval?: boolean }) {
  const { attempts } = useStore();
  const a = attempts.find((x) => x.id === id);
  const [busy, setBusy] = useState('');
  const [err, setErr] = useState('');
  const [showT, setShowT] = useState(false);
  const ran = useRef(false);
  const run = async () => {
    setErr('');
    try { await evaluateSpeaking(id, setBusy); } catch (e) { setErr(e instanceof AiError ? e.message : `Evaluation failed: ${(e as Error).message}`); }
    finally { setBusy(''); }
  };
  useEffect(() => {
    if (autoEval && a && !a.feedback && hasGemini() && !ran.current) { ran.current = true; run(); }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);
  if (!a) return <div className="muted">Attempt not found.</div>;
  const p = speakingById(a.ref);
  const t = SPEAKING_TASKS[a.task!];
  return (
    <>
      <div className="card">
        <div className="row between"><h3 style={{ margin: 0 }}>Your recording</h3>{a.lowConfidence && <span className="pill warn">recorded in drive mode</span>}</div>
        <div style={{ marginTop: 8 }}><Recording id={a.id} /></div>
        <div className="muted small" style={{ marginTop: 6 }}>Listen once without reading anything. What would a stranger miss?</div>
      </div>
      {busy && <Busy text={busy} />}
      {err && <div className="card" style={{ borderColor: 'var(--bad)' }}><div className="err">{err}</div><button className="btn small" style={{ marginTop: 8 }} onClick={run}>Try again</button></div>}
      {a.feedback && <SpeakingFeedbackView f={a.feedback} />}
      {a.metrics && <MetricsView m={a.metrics} speak={t.speak} />}
      {a.transcript && (
        <div className="card">
          <div className="row between"><h3 style={{ margin: 0 }}>Transcript (word for word)</h3><button className="btn small" onClick={() => setShowT(!showT)}>{showT ? 'Hide' : 'Show'}</button></div>
          {showT && <p style={{ marginTop: 8 }}>{a.transcript}</p>}
        </div>
      )}
      {!a.feedback && !busy && (
        hasGemini() ? (!err && <button className="btn primary" onClick={run}>Get feedback on this recording</button>) : (
          <div className="card">
            <h3>Self-review (no API key set)</h3>
            <div className="muted small">Replay the recording and mark each line honestly. With a Gemini key in Settings, the recording itself is rated and explained.</div>
            {[...(p?.checks || []), 'Main point in the first ten seconds', 'Each idea has a reason and a specific detail', 'No pause between a subject and its verb', 'No sentence that would fit any other prompt'].map((c) => (
              <label className="check" key={c} style={{ margin: '8px 0' }}><input type="checkbox" /> {c}</label>
            ))}
            <div className="small" style={{ marginTop: 6 }}><b>Moves for this task:</b> {TASK_MOVES[a.task!]}</div>
          </div>
        )
      )}
    </>
  );
}

// ---------- page ----------

export function SpeakingPage({ id }: { id: string }) {
  const { attempts } = useStore();
  const { query } = useRoute();
  const prompt = speakingById(id);
  const mine = useMemo(() => attempts.filter((a) => a.kind === 'speaking' && a.ref === id), [attempts, id]);
  const lastRated = [...mine].reverse().find((a) => a.feedback);
  const wantRedo = query.get('redo') === '1';
  const [current, setCurrent] = useState<string | null>(null);
  const [run, setRun] = useState(0);
  const [target, setTarget] = useState<string | undefined>(wantRedo ? lastRated?.feedback?.redoTarget : undefined);
  useEffect(() => { setCurrent(null); setRun(0); }, [id]);
  if (!prompt) return <Head title="Prompt not found" back="/speaking" />;
  const done = current ? attempts.find((a) => a.id === current) : undefined;
  const next = pickFresh(allSpeaking().filter((p) => p.task === prompt.task && p.id !== id), counts(attempts));
  const redo = () => { setTarget(done?.feedback?.redoTarget || lastRated?.feedback?.redoTarget); setCurrent(null); setRun((r) => r + 1); window.scrollTo(0, 0); };
  return (
    <div>
      {!current ? (
        <>
          <SpeakingRunner key={`${id}-${run}`} prompt={prompt} mode="section" redoTarget={target} onDone={(a) => setCurrent(a.id)} />
          {mine.length > 0 && (
            <div className="card">
              <h3>Earlier attempts at this prompt</h3>
              {mine.map((a, i) => (
                <div key={a.id} className="row between" style={{ padding: '4px 0' }}>
                  <Link to={`/history/${a.id}`}>Attempt {i + 1} · {new Date(a.ts).toLocaleDateString()}</Link>
                  {a.feedback ? <BandPill band={a.feedback.overall} /> : <span className="pill">not rated</span>}
                </div>
              ))}
            </div>
          )}
          {isGenerated(id) && mine.length === 0 && <button className="btn small danger" onClick={() => { removeGenerated('speaking', id); navigate(`/speaking/task/${prompt.task}`); }}>Delete this generated prompt</button>}
        </>
      ) : (
        <>
          <Head title={`Speaking Task ${prompt.task}: ${SPEAKING_TASKS[prompt.task].name} - Attempt ${mine.length}`} sub="Same-prompt repetition is where fluency gains hold. Two to four passes, one change per pass." right={<>
            <button className="btn small" onClick={redo}>Redo this prompt{done?.feedback ? ' with the target' : ''}</button>
            {next && <Link className="btn small" to={`/speaking/${next.id}`}>Next prompt</Link>}
            <Link className="btn primary next" to={`/speaking/task/${prompt.task}`}>Done</Link>
          </>} />
          <PromptView p={prompt} stage="persuade" />
          <SpeakingResult id={current} autoEval />
        </>
      )}
    </div>
  );
}
