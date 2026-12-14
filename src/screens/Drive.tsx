import { useEffect, useRef, useState } from 'react';
import { allListening, allSpeaking, vocab, shadow, pickFresh } from '../lib/content';
import { getState, saveAttempt, newId, addActivity, type Attempt } from '../lib/store';
import { say, sleep, isAbort, stopSpeech, keepAwake, hasTts } from '../lib/tts';
import { startRecorder, analyse, beep } from '../lib/audio';
import { vocabQueue } from '../lib/coach';
import { SPEAKING_TASKS, LISTENING_PARTS } from '../lib/exam';
import { Head, useFocusMode } from '../ui/common';
import { playSection, playQuestion } from './Listening';
import { Play } from 'lucide-react';

type Program = 'mix' | 'listening' | 'speaking' | 'vocab' | 'shadow';
const PROGRAMS: [Program, string, string][] = [
  ['mix', 'Mix', 'Rotates through everything below'],
  ['listening', 'Listening', 'A part, then each question and its answer read aloud'],
  ['speaking', 'Speaking', 'Prompt, preparation, recorded response; rated later'],
  ['vocab', 'Vocabulary', 'Phrase, pause, meaning, example'],
  ['shadow', 'Shadowing', 'A model sentence, a gap to repeat it, twice'],
];
const LETTER = ['A', 'B', 'C', 'D', 'E'];

export function Drive() {
  const [program, setProgram] = useState<Program>('mix');
  const [running, setRunning] = useState(false);
  const [now, setNow] = useState('');
  const [sub, setSub] = useState('');
  const main = useRef<AbortController | null>(null);
  const unit = useRef<AbortController | null>(null);
  const done = useRef<Record<string, number>>({});
  const t0 = useRef(0);
  useFocusMode(running);

  const stop = () => {
    main.current?.abort(); unit.current?.abort(); stopSpeech();
    if (t0.current) { addActivity(Math.round((Date.now() - t0.current) / 1000)); t0.current = 0; }
    setRunning(false); setNow(''); setSub('');
    keepAwake(false);
  };
  useEffect(() => () => stop(), []); // eslint-disable-line react-hooks/exhaustive-deps

  const rate = () => getState().settings.ttsRate;
  const counts = (kind: string) => {
    const c: Record<string, number> = { ...done.current };
    for (const a of getState().attempts) if (a.kind === kind) c[a.ref] = (c[a.ref] || 0) + 1;
    return c;
  };

  const listening = async (s: AbortSignal) => {
    const part = pickFresh(allListening(), counts('listening'));
    if (!part) return;
    done.current[part.id] = (done.current[part.id] || 0) + 1;
    setNow(`Listening Part ${part.part}`); setSub(LISTENING_PARTS[part.part].name);
    await say(`Listening, part ${part.part}. ${part.context}`, { rate: rate() }, s);
    let n = 0;
    for (let si = 0; si < part.sections.length; si++) {
      setSub('Listen…');
      await playSection(part, si, s, () => undefined);
      await sleep(700, s);
      const qs = part.sections[si].questions;
      for (let qi = 0; qi < qs.length; qi++) {
        const q = qs[qi];
        n++;
        setSub(`Question ${n}`);
        await say(`Question ${n}.`, { rate: rate() }, s);
        if (part.part <= 3) await playQuestion(part, si, qi, s); else await say(q.stem, { rate: rate() }, s);
        await say(q.options.map((o, i) => `${LETTER[i]}. ${o}`).join('. '), { gender: 'm', rate: rate() }, s);
        setSub(`Question ${n}: your answer?`);
        await sleep(5000, s);
        await say(`The answer is ${LETTER[q.answer]}. ${q.options[q.answer]}`, { rate: rate() }, s);
        await sleep(900, s);
      }
    }
  };

  const speaking = async (s: AbortSignal) => {
    // tasks that work without a screen: advice, personal experience, opinion
    const pool = allSpeaking().filter((p) => [1, 2, 7].includes(p.task));
    const p = pickFresh(pool, counts('speaking'));
    if (!p) return;
    done.current[p.id] = (done.current[p.id] || 0) + 1;
    const t = SPEAKING_TASKS[p.task];
    setNow(`Speaking Task ${p.task}: ${t.short}`); setSub(p.prompt);
    await say(`Speaking task ${p.task}. ${t.name}. ${p.prompt}`, { rate: rate() }, s);
    await say(`You have ${t.prep} seconds to prepare.`, { rate: rate() }, s);
    setSub(`${p.prompt}\n\nPrepare: ${t.prep} s`);
    await sleep(t.prep * 1000, s);
    let rec;
    try { rec = await startRecorder(); } catch { await say('The microphone is not available. Skipping speaking.', {}, s); await sleep(1500, s); return; }
    await beep(880, 200);
    setSub(`${p.prompt}\n\n● Recording: ${t.speak} s`);
    try { await sleep(t.speak * 1000, s); } catch (e) { rec.cancel(); throw e; }
    const blob = await rec.stop();
    await beep(520, 250);
    let metrics;
    try { metrics = await analyse(blob); } catch { metrics = undefined; }
    const a: Attempt = { id: newId(), kind: 'speaking', ref: p.id, ts: Date.now(), secs: t.prep + t.speak, mode: 'drive', task: p.task, metrics, hasAudio: true, lowConfidence: true };
    await saveAttempt(a, blob);
    setSub('Saved. Feedback is available later in Coach.');
    await say('Saved for feedback later.', { rate: rate() }, s);
    await sleep(800, s);
  };

  const words = async (s: AbortSignal) => {
    const items = vocabQueue(vocab.filter((v) => v.deck !== 'feeling' && v.deck !== 'precision'), getState().srs, 5);
    for (const v of items) {
      setNow('Vocabulary'); setSub(v.front);
      await say(v.front, { rate: rate() * 0.95 }, s);
      await sleep(3500, s);
      setSub(`${v.front}\n\n= ${v.back}`);
      await say(`It means: ${v.back}.`, { gender: 'm', rate: rate() }, s);
      await say(v.example, { rate: rate() }, s);
      await sleep(1200, s);
    }
  };

  const shadowing = async (s: AbortSignal) => {
    const lines = [...shadow].sort(() => Math.random() - 0.5).slice(0, 4);
    for (const l of lines) {
      setNow('Shadowing'); setSub(l.text);
      const gap = 1500 + l.text.split(' ').length * 420;
      for (let k = 0; k < 2; k++) {
        await say(l.text, { rate: rate() * 0.95, gender: k ? 'm' : 'f' }, s);
        await beep(700, 90);
        await sleep(gap, s);
      }
    }
  };

  const start = async () => {
    const m = new AbortController();
    main.current = m;
    done.current = {};
    t0.current = Date.now();
    setRunning(true);
    keepAwake(true);
    const order: Exclude<Program, 'mix'>[] = ['listening', 'vocab', 'speaking', 'shadow'];
    const fns = { listening, speaking, vocab: words, shadow: shadowing };
    let k = 0;
    while (!m.signal.aborted) {
      const u = new AbortController();
      unit.current = u;
      const onMain = () => u.abort();
      m.signal.addEventListener('abort', onMain, { once: true });
      const kind = program === 'mix' ? order[k++ % order.length] : program;
      try { await fns[kind](u.signal); await sleep(600, u.signal); }
      catch (e) {
        if (!isAbort(e)) { setSub('Something went wrong with the audio. Moving on.'); try { await sleep(1500, m.signal); } catch { /* stopped */ } }
      } finally { m.signal.removeEventListener('abort', onMain); stopSpeech(); }
    }
  };

  return (
    <div className="drive">
      {!running ? (
        <>
          <Head title="Drive mode" back="/" sub="Audio only. Choose a program and start before you set off; nothing needs the screen after that." />
          <div className="opts">
            {PROGRAMS.map(([id, name, what]) => (
              <button key={id} className={`opt${program === id ? ' sel' : ''}`} onClick={() => setProgram(id)}><b>{name}</b><div className="muted small">{what}</div></button>
            ))}
          </div>
          {!hasTts() && <div className="err">This browser has no speech voice, so prompts and answers cannot be read aloud here. Bundled listening audio still plays.</div>}
          <button className="btn primary big" onClick={start}><Play aria-hidden /> Start</button>
          <p className="muted small">
            Speaking responses recorded here are marked low-confidence: car and Bluetooth microphones distort delivery measurements. Rate them later from Coach.
            The screen is kept awake while this runs. Keep your eyes on the road; do not operate the phone while driving.
          </p>
        </>
      ) : (
        <>
          <div className="now">
            <div className="muted">{now}</div>
            <div style={{ whiteSpace: 'pre-wrap', marginTop: 10 }}>{sub}</div>
          </div>
          <button className="btn big" onClick={() => unit.current?.abort()}>⏭ Skip</button>
          <button className="btn big danger" onClick={stop}>■ Stop</button>
        </>
      )}
    </div>
  );
}
