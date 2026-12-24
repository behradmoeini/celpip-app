import { useEffect, useMemo, useRef, useState } from 'react';
import type { ListeningPart, MCQ } from '../content/types';
import { LISTENING_PARTS, levelFromRaw } from '../lib/exam';
import { allListening, listeningById, pickFresh, questionCount, setLabel, isGenerated } from '../lib/content';
import { useStore, saveAttempt, newId, addActivity, getState, cacheGet, cacheSet, removeGenerated, type Attempt, type Mode, type AnswerLog } from '../lib/store';
import { playAudio, say, sleep, isAbort, stopSpeech } from '../lib/tts';
import { geminiSpeech, hasGemini } from '../lib/ai';
import { generateListening, canGenerate } from '../lib/generate';
import { Head, Link, navigate, useCountdown, useFocusMode, TimerBadge, NextButton, Instruction, Points, StatusBox, Busy, useRoute } from '../ui/common';
import { useGate } from '../ui/gate';
import { UserRound } from 'lucide-react';

// ---------- audio ----------

export async function playSection(part: ListeningPart, si: number, signal: AbortSignal, onTurn: (i: number) => void, rate = 1) {
  const url = part.audio?.sections[si];
  const turns = part.sections[si].turns;
  if (url) {
    const cues = part.audio?.cues?.[si];
    await playAudio(url, signal, (t) => {
      if (!cues) return;
      let i = 0;
      while (i + 1 < cues.length && cues[i + 1] <= t + 0.05) i++;
      onTurn(i);
    }, rate);
    return;
  }
  const s = getState().settings;
  const sp = (id: string) => part.speakers.find((x) => x.id === id)!;
  if (s.hdVoices && hasGemini() && part.speakers.length <= 2) {
    try {
      const key = `tts:${part.id}:${si}`;
      let blob = await cacheGet<Blob>(key);
      if (!blob) {
        blob = await geminiSpeech(turns.map((t) => ({ speaker: sp(t.s).name, gender: sp(t.s).gender, text: t.text })));
        await cacheSet(key, blob);
      }
      await playAudio(blob, signal, undefined, rate);
      return;
    } catch (e) { if (isAbort(e)) throw e; /* fall back to the device voice */ }
  }
  const variant = (id: string) => part.speakers.filter((x) => x.gender === sp(id).gender).findIndex((x) => x.id === id);
  for (let i = 0; i < turns.length; i++) {
    onTurn(i);
    await say(turns[i].text, { gender: sp(turns[i].s).gender, variant: variant(turns[i].s), rate: s.ttsRate * rate }, signal);
    await sleep(part.speakers.length > 1 ? 250 : 400, signal);
  }
}

export async function playQuestion(part: ListeningPart, si: number, qi: number, signal: AbortSignal) {
  const url = part.audio?.questions?.[si]?.[qi];
  if (url) return playAudio(url, signal);
  return say(part.sections[si].questions[qi].stem, { gender: 'f', variant: 1, rate: getState().settings.ttsRate }, signal);
}

// ---------- home ----------

const scoreOf = (a: Attempt) => `${a.answers!.filter((x) => x.correct).length}/${a.answers!.length}`;

export function ListeningHome() {
  const { attempts } = useStore();
  const { query } = useRoute();
  const want = Number(query.get('part')) || 0;
  const parts = allListening();
  const [gp, setGp] = useState(want || 4);
  const [tier, setTier] = useState(2);
  const [busy, setBusy] = useState('');
  const [err, setErr] = useState('');
  const c: Record<string, number> = {};
  for (const a of attempts) if (a.kind === 'listening') c[a.ref] = (c[a.ref] || 0) + 1;
  const fresh = want ? pickFresh(parts.filter((p) => p.part === want), c) : undefined;
  const setsList = [...new Set(parts.map((p) => p.set))];
  const gen = async () => {
    setErr('');
    try { const p = await generateListening(gp as 1, tier as 1, setBusy); navigate(`/listening/${p.id}`); }
    catch (e) { setErr((e as Error).message); } finally { setBusy(''); }
  };
  return (
    <>
      <Head title="Listening" sub="One play, questions after the audio, real timers. Parts 1–3: each question is spoken once and its text is hidden." />
      {fresh && (
        <div className="card" style={{ borderColor: 'var(--accent)' }}>
          <h3>Part {want}: {LISTENING_PARTS[want].name}</h3>
          <div className="muted small">{c[fresh.id] ? 'You have done every Part ' + want + ' once; this is the least repeated one.' : 'Not attempted yet.'}</div>
          <Link to={`/listening/${fresh.id}`} className="btn primary" >Start</Link>
        </div>
      )}
      {setsList.map((set) => (
        <div key={set}>
          <h2>{setLabel(set)}</h2>
          <div className="grid g2 stack">
            {parts.filter((p) => p.set === set).map((p) => {
              const last = [...attempts].reverse().find((a) => a.kind === 'listening' && a.ref === p.id);
              return (
                <Link key={p.id} to={`/listening/${p.id}`} className="tile">
                  <div className="row between"><span className="t">Part {p.part}: {LISTENING_PARTS[p.part].name}</span>{last && <span className="pill">{scoreOf(last)}</span>}</div>
                  <div className="s">{questionCount(p)} questions{set === 'gen' ? ` · ${p.title}` : ''}{!p.audio ? ' · device voice' : ''}</div>
                </Link>
              );
            })}
          </div>
        </div>
      ))}
      <div className="card">
        <h3>Generate a new part</h3>
        <div className="muted small">Written to the same specifications, then answered by a second model that sees only the script. A part is kept only if that solver reproduces the whole answer key.</div>
        <div className="row" style={{ marginTop: 8 }}>
          <select value={gp} onChange={(e) => setGp(+e.target.value)}>{[1, 2, 3, 4, 5, 6].map((n) => <option key={n} value={n}>Part {n}</option>)}</select>
          <select value={tier} onChange={(e) => setTier(+e.target.value)}><option value={1}>Sample level</option><option value={2}>Harder</option><option value={3}>Hardest</option></select>
          <button className="btn" disabled={!canGenerate() || !!busy} onClick={gen}>Generate</button>
        </div>
        {!canGenerate() && <div className="muted small" style={{ marginTop: 6 }}>Needs an API key (Settings).</div>}
        {busy && <Busy text={busy} />}{err && <div className="err">{err}</div>}
      </div>
    </>
  );
}

// ---------- runner ----------

type Phase = 'ready' | 'audio' | 'q' | 'all' | 'saving';

function Avatars({ part, speaking }: { part: ListeningPart; speaking?: string }) {
  if (part.part !== 5) return null;
  return (
    <div className="avatars">
      {part.speakers.map((s) => (
        <div key={s.id} className={`avatar${speaking === s.id ? ' on' : ''}`}>
          <div className="e">{s.emoji || <UserRound aria-hidden size={38} />}</div>
          <div className="n">{s.tag}</div>
        </div>
      ))}
    </div>
  );
}

export function ListeningRunner({ part, mode, examId, exam, onDone }: {
  part: ListeningPart; mode: Mode; examId?: string; exam?: boolean; onDone: (a: Attempt) => void;
}) {
  const spec = LISTENING_PARTS[part.part];
  const hide = getState().settings.hideStems;
  const { guard, gate, asking } = useGate();
  const [phase, setPhase] = useState<Phase>(exam ? 'audio' : 'ready');
  const [si, setSi] = useState(0);
  const [qi, setQi] = useState(0);
  const [turn, setTurn] = useState(-1);
  const [rate, setRate] = useState(1);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [err, setErr] = useState('');
  const [noteText, setNoteText] = useState('');
  const ans = useRef(answers);
  ans.current = answers;
  const ctl = useRef<AbortController | null>(null);
  const t0 = useRef(Date.now());
  const all = useMemo(() => part.sections.flatMap((s) => s.questions), [part]);
  const single = !!spec.perQuestion;

  useEffect(() => () => { ctl.current?.abort(); stopSpeech(); }, []);
  useFocusMode(phase !== 'ready');

  // play the section audio whenever we enter the audio phase
  useEffect(() => {
    if (phase !== 'audio') return;
    const c = new AbortController();
    ctl.current = c;
    setTurn(-1);
    (async () => {
      try {
        await sleep(600, c.signal);
        await playSection(part, si, c.signal, setTurn, rate);
        await sleep(500, c.signal);
        setQi(0);
        setPhase(single ? 'q' : 'all');
      } catch (e) {
        if (!isAbort(e)) setErr('The audio could not be played. Check the connection, or that a voice is installed on this device.');
      }
    })();
    return () => c.abort();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase, si]);

  // speak the question (Parts 1-3)
  useEffect(() => {
    if (phase !== 'q') return;
    const c = new AbortController();
    ctl.current = c;
    playQuestion(part, si, qi, c.signal).catch(() => undefined);
    return () => c.abort();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase, si, qi]);

  const finish = async () => {
    setPhase('saving');
    const log: AnswerLog[] = all.map((q) => ({ q: q.id, picked: ans.current[q.id] ?? -1, correct: ans.current[q.id] === q.answer, qtype: q.qtype, trap: q.trap }));
    const secs = Math.round((Date.now() - t0.current) / 1000);
    const a: Attempt = { id: newId(), kind: 'listening', ref: part.id, ts: Date.now(), secs, mode, examId, part: part.part, answers: log };
    await saveAttempt(a);
    addActivity(secs);
    onDone(a);
  };

  const nextQ = () => {
    const qs = part.sections[si].questions;
    if (qi + 1 < qs.length) setQi(qi + 1);
    else if (si + 1 < part.sections.length) { setSi(si + 1); setPhase('audio'); }
    else finish();
  };

  const qLeft = useCountdown(spec.perQuestion || 30, phase === 'q', nextQ, `${si}-${qi}`);
  const allLeft = useCountdown(spec.shared || 240, phase === 'all', finish);
  const q = part.sections[si]?.questions[qi];
  const qNumber = part.sections.slice(0, si).reduce((n, s) => n + s.questions.length, 0) + qi + 1;
  const speaking = turn >= 0 ? part.sections[si].turns[turn]?.s : undefined;

  const title = `Listening Part ${part.part}: ${spec.name}`;
  const turns = part.sections[si]?.turns.length || 1;
  const notes = (
    <div style={{ marginTop: 18 }}>
      <label style={{ marginTop: 0 }}>Notes (not saved). In the test you get paper: set up your layout before the clip, one column per speaker.</label>
      <textarea style={{ minHeight: 90 }} spellCheck={false} value={noteText} onChange={(e) => setNoteText(e.target.value)} />
    </div>
  );
  const start = () => { t0.current = Date.now(); setPhase('audio'); };

  if (asking) {
    return (
      <>
        <Head title={title} />
        {gate(
          <>
            <Instruction>Listen to the {part.speakers.length > 1 ? 'conversation' : 'recording'}. You will hear it only once.</Instruction>
            <p>{part.context}</p>
            <StatusBox icon="speaker" title="Playing..." progress={0.4} />
            <div className="well">
              {all.slice(0, 3).map((x, i) => (
                <div className="q" key={x.id}>
                  <div className="stem">{i + 1}. {x.stem}</div>
                  <div className="opts">{x.options.map((o) => <div key={o} className="opt">{o}</div>)}</div>
                </div>
              ))}
            </div>
          </>,
        )}
      </>
    );
  }
  return (
    <>
      <Head title={title} right={<>
        {phase === 'q' && <TimerBadge left={qLeft} />}
        {phase === 'all' && <TimerBadge left={allLeft} />}
        {phase === 'ready' && <NextButton onClick={() => guard(start)} />}
        {phase === 'q' && q && answers[q.id] !== undefined && <NextButton onClick={nextQ} />}
        {phase === 'all' && <NextButton onClick={finish} />}
      </>} />
      {err && <div className="card" style={{ borderColor: 'var(--bad)' }}><div className="err">{err}</div></div>}

      {phase === 'ready' && (
        <>
          <Instruction>Listening Part {part.part} Instructions</Instruction>
          <Points items={[
            part.context,
            single
              ? `You will hear ${part.sections.length > 1 ? `${part.sections.length} sections, each followed by its questions` : 'a conversation, then the questions'}. Everything plays only once.`
              : `You will hear it only once. Then all ${all.length} questions appear together with one timer.`,
            single ? `Each question is spoken once${hide ? ' and its text is not shown' : ''}. You have 30 seconds to answer it.` : null,
            'Choose the best answer to each question. Click NEXT to begin.',
          ]} />
          <div className="row small">
            <span className="muted">Playback speed (training only{!part.audio ? '; this part is read by the device voice' : ''}):</span>
            <select value={rate} onChange={(e) => setRate(+e.target.value)}>
              <option value={1}>1× (test speed)</option><option value={1.1}>1.1×</option><option value={1.25}>1.25×</option>
            </select>
          </div>
        </>
      )}

      {phase === 'audio' && (
        <>
          <Instruction>Listen to the {part.speakers.length > 1 ? 'conversation' : 'recording'}{part.sections.length > 1 ? ` (section ${si + 1} of ${part.sections.length})` : ''}. You will hear it only once.</Instruction>
          {si === 0 && <p>{part.context}</p>}
          <Avatars part={part} speaking={speaking} />
          <StatusBox icon="speaker" title="Playing..." progress={turn < 0 ? 0.02 : (turn + 0.5) / turns} />
          {notes}
        </>
      )}

      {phase === 'q' && q && (
        <div className="split fit">
          <div className="pane">
            <Instruction>Listen to the question. It plays only once.</Instruction>
            <StatusBox icon="speaker" title="Playing..." />
            {notes}
          </div>
          <div className="pane blue">
            <p>Question {qNumber} of {all.length}</p>
            <Instruction>Choose the best answer.</Instruction>
            {!hide && <p><b>{q.stem}</b></p>}
            <div className="opts">
              {q.options.map((o, i) => (
                <button key={i} className={`opt${answers[q.id] === i ? ' sel' : ''}`} onClick={() => setAnswers({ ...answers, [q.id]: i })}>{o}</button>
              ))}
            </div>
          </div>
        </div>
      )}

      {phase === 'all' && (
        <div className="split fit">
          <div className="pane">
            <Instruction>Answer the questions about what you heard. The recording does not play again.</Instruction>
            <Avatars part={part} />
            {notes}
          </div>
          <div className="pane blue">
            <Instruction>Complete each statement with the best choice from its drop-down menu (▾).</Instruction>
            <div className="well">
              {all.map((x, i) => (
                <div className="q" key={x.id}>
                  <span className="stem">{i + 1}. {x.stem}</span>{' '}
                  <select className={answers[x.id] === undefined ? 'empty' : ''} value={answers[x.id] ?? ''} onChange={(e) => setAnswers({ ...answers, [x.id]: +e.target.value })} aria-label="Choose an answer">
                    <option value="" disabled />
                    {x.options.map((o, j) => <option key={j} value={j}>{o}</option>)}
                  </select>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {phase === 'saving' && <Busy text="Saving…" />}
    </>
  );
}

// ---------- review ----------

const TRAP_LABEL: Record<string, string> = {
  echo: 'repeats the audio wording but is wrong', 'wrong-speaker': 'true of someone else', rejected: 'proposed, then rejected',
  'too-strong': 'overstates strength or scope', 'partly-true': 'only partly true', 'attribute-swap': 'right property, wrong item',
  merged: 'merges facts from two places', 'added-cause': 'adds a cause or purpose never stated', opposite: 'the opposite of what was said',
};

export function QuestionReview({ q, picked, n }: { q: MCQ; picked: number; n: number }) {
  const ok = picked === q.answer;
  return (
    <div className="q">
      <div className="row between">
        <div className="stem">{n}. {q.stem || 'Blank'}</div>
        <span className="row"><span className="pill">{q.qtype}</span><span className={`pill ${ok ? 'good' : 'bad'}`}>{ok ? 'correct' : picked < 0 ? 'no answer' : 'missed'}</span></span>
      </div>
      <div className="opts">
        {q.options.map((o, i) => <div key={i} className={`opt${i === q.answer ? ' right' : i === picked ? ' wrong' : ''}`}>{o}</div>)}
      </div>
      <div className="explain">{q.explain}{!ok && q.trap && <div className="muted small" style={{ marginTop: 4 }}>Trap type: <b>{q.trap}</b> ({TRAP_LABEL[q.trap]}).</div>}</div>
    </div>
  );
}

export function ListeningReview({ part, attempt }: { part: ListeningPart; attempt: Attempt }) {
  const [show, setShow] = useState(false);
  const picked = Object.fromEntries((attempt.answers || []).map((a) => [a.q, a.picked]));
  const right = (attempt.answers || []).filter((a) => a.correct).length;
  const total = attempt.answers?.length || 0;
  const name = (id: string) => part.speakers.find((s) => s.id === id)?.name || id;
  let n = 0;
  return (
    <>
      <div className="card">
        <div className="row between">
          <div><div className="muted small">Part {part.part}: {part.title}</div><div className="huge">{right}/{total}</div></div>
          <div className="muted small" style={{ maxWidth: 260, textAlign: 'right' }}>At this rate over 38 items: about level {levelFromRaw('L', right, total)}. Level 12 needs 37–38.</div>
        </div>
      </div>
      <div className="card">
        <div className="row between"><h3 style={{ margin: 0 }}>Audio and transcript</h3><button className="btn small" onClick={() => setShow(!show)}>{show ? 'Hide' : 'Show'}</button></div>
        {show && part.sections.map((s, i) => (
          <div key={i} style={{ marginTop: 10 }}>
            {part.sections.length > 1 && <b>Section {i + 1}</b>}
            {part.audio?.sections[i] && <audio controls src={part.audio.sections[i]} style={{ width: '100%', margin: '6px 0' }} />}
            {s.turns.map((t, j) => <p key={j} style={{ margin: '4px 0' }}><b>{name(t.s)}:</b> {t.text}</p>)}
          </div>
        ))}
        {!show && <div className="muted small">Read the explanations first, then replay to hear where each answer was.</div>}
      </div>
      <div className="card">
        {part.sections.map((s) => s.questions.map((q) => <QuestionReview key={q.id} q={q} picked={picked[q.id] ?? -1} n={++n} />))}
      </div>
    </>
  );
}

export function ListeningPage({ id }: { id: string }) {
  const { attempts } = useStore();
  const part = listeningById(id);
  const [current, setCurrent] = useState<string | null>(null);
  useEffect(() => setCurrent(null), [id]);
  if (!part) return <Head title="Part not found" back="/listening" />;
  const done = current ? attempts.find((a) => a.id === current) : undefined;
  const c: Record<string, number> = {};
  for (const a of attempts) if (a.kind === 'listening') c[a.ref] = (c[a.ref] || 0) + 1;
  const next = pickFresh(allListening().filter((p) => p.part === part.part && p.id !== id), c);
  return !done ? (
    <>
      <ListeningRunner key={id} part={part} mode="section" onDone={(a) => setCurrent(a.id)} />
      {isGenerated(id) && !document.documentElement.classList.contains('focus') && <button className="btn small danger" style={{ marginTop: 10 }} onClick={() => { removeGenerated('listening', id); navigate('/listening'); }}>Delete this generated part</button>}
    </>
  ) : (
    <>
      <Head title={`Listening Part ${part.part}: ${LISTENING_PARTS[part.part].name} - Answer Key`} right={<>
        {next && <Link className="btn small" to={`/listening/${next.id}`}>Another Part {part.part}</Link>}
        <Link className="btn primary next" to="/listening">Done</Link>
      </>} />
      <ListeningReview part={part} attempt={done} />
    </>
  );
}
