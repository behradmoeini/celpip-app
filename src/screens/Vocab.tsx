import { useEffect, useMemo, useRef, useState } from 'react';
import type { VocabItem, Deck } from '../content/types';
import { vocab, shadow } from '../lib/content';
import { useStore, saveSrs, saveAttempt, newId, addActivity, getState } from '../lib/store';
import { review, vocabQueue, vocabStats } from '../lib/coach';
import { say, hasTts, stopSpeech } from '../lib/tts';
import { startRecorder, type Recorder } from '../lib/audio';
import { Head, Link, Progress, useRoute, NextButton, Instruction, goBack } from '../ui/common';
import { Locked, mayStart } from '../ui/gate';
import { Volume2 } from 'lucide-react';

const DECKS: { id: Deck; name: string; what: string; ask: string }[] = [
  { id: 'paraphrase', name: 'Paraphrase pairs', what: 'Text wording → the wording an answer option would use. The skill behind the last Listening and Reading marks.', ask: 'Which option says the same thing?' },
  { id: 'stance', name: 'Stance and strength', what: 'has reservations / is wary of / opposes: options that differ only in how strong they are.', ask: 'What is the speaker\'s position?' },
  { id: 'feeling', name: 'One-word attitudes', what: 'The single word that labels how a speaker feels.', ask: 'Which word fits the speaker\'s attitude?' },
  { id: 'idiom', name: 'Idioms', what: 'Everyday North American idioms that carry meaning in conversations and news.', ask: 'What does it mean?' },
  { id: 'phrasal', name: 'Phrasal verbs', what: 'Common in daily life and at work.', ask: 'What does it mean?' },
  { id: 'collocation', name: 'Collocations', what: 'Natural word partners for work, civic life, money and health.', ask: 'What does it mean?' },
  { id: 'precision', name: 'Vague → precise', what: 'Upgrades for your own speaking and writing.', ask: 'Which is the precise, natural version?' },
];
const deckOf = (id: string) => DECKS.find((d) => d.id === id);

export function VocabHome() {
  const { srs } = useStore();
  const all = vocabStats(vocab, srs);
  return (
    <>
      <Head title="Vocabulary" back="/more" backNarrow sub="There is no official word list. These decks train what costs marks at the top: recognising paraphrase, strength and attitude." />
      <div className="card">
        <div className="row between">
          <div><b>{all.seen}</b> of {all.total} seen · <b>{all.due}</b> due · <b>{all.mature}</b> known well</div>
          <Link to="/vocab/run" className="btn primary">Mixed round (15)</Link>
        </div>
        <div style={{ marginTop: 8 }}><Progress value={all.seen / Math.max(1, all.total)} /></div>
      </div>
      <div className="grid g2 stack">
        {DECKS.map((d) => {
          const s = vocabStats(vocab.filter((v) => v.deck === d.id), srs);
          return (
            <Link key={d.id} to={`/vocab/run?deck=${d.id}`} className="tile">
              <div className="row between"><span className="t">{d.name}</span><span className="pill">{s.seen}/{s.total}{s.due ? ` · ${s.due} due` : ''}</span></div>
              <div className="s">{d.what}</div>
            </Link>
          );
        })}
      </div>
    </>
  );
}

const shuffle = <T,>(a: T[]) => [...a].sort(() => Math.random() - 0.5);

export function VocabRun() {
  const [round, setRound] = useState(0);
  const [open, setOpen] = useState(mayStart);
  if (!open) return <Locked behind={<VocabRound onAgain={() => undefined} />} onStart={() => setOpen(true)} onCancel={() => goBack('/vocab')} />;
  return <VocabRound key={round} onAgain={() => { setRound(round + 1); window.scrollTo(0, 0); }} />;
}

function VocabRound({ onAgain }: { onAgain: () => void }) {
  const { query } = useRoute();
  const deck = query.get('deck') || undefined;
  const queue = useMemo(() => vocabQueue(vocab, getState().srs, 15, deck), [deck]);
  const [i, setI] = useState(0);
  const [picked, setPicked] = useState<number | null>(null);
  const [right, setRight] = useState(0);
  const [missed, setMissed] = useState<VocabItem[]>([]);
  const t0 = useRef(Date.now());
  const saved = useRef(false);
  const item = queue[i];
  const options = useMemo(() => (item ? shuffle([item.back, ...item.distractors]) : []), [item]);
  const finished = i >= queue.length;

  useEffect(() => {
    if (!finished || saved.current || !queue.length) return;
    saved.current = true;
    const secs = Math.round((Date.now() - t0.current) / 1000);
    saveAttempt({ id: newId(), kind: 'vocab', ref: deck || 'mixed', ts: Date.now(), secs, mode: 'quick', right, total: queue.length });
    addActivity(secs);
  }, [finished, queue.length, deck, right]);

  if (!queue.length) return <Head title="No cards" back="/vocab" />;
  if (finished) {
    return (
      <>
        <Head title="Round finished" back="/vocab" />
        <div className="card center"><div className="huge">{right}/{queue.length}</div><div className="muted">Missed cards come back within the hour; the rest are scheduled further out.</div></div>
        {missed.length > 0 && (
          <div className="card">
            <h3>Missed</h3>
            {missed.map((m) => <div key={m.id} style={{ padding: '6px 0', borderBottom: '1px solid var(--line)' }}><b>{m.front}</b> → {m.back}<div className="muted small">{m.example}</div></div>)}
          </div>
        )}
        <div className="row"><button className="btn primary" onClick={onAgain}>Another round</button><Link className="btn" to="/">Home</Link></div>
      </>
    );
  }
  const d = deckOf(item.deck);
  const choose = (k: number) => {
    if (picked !== null) return;
    setPicked(k);
    const ok = options[k] === item.back;
    saveSrs(item.id, review(getState().srs[item.id], ok));
    if (ok) setRight((r) => r + 1); else setMissed((m) => [...m, item]);
  };
  return (
    <>
      <Head title={`Vocabulary: ${d?.name || ''}`} right={<>
        <span className="timeleft">Card <b>{i + 1}</b> of <b>{queue.length}</b></span>
        {picked !== null && <NextButton onClick={() => { setPicked(null); setI(i + 1); }} />}
      </>} />
      <Instruction>{d?.ask}</Instruction>
      <div className="well">
        <div style={{ fontSize: 18, fontWeight: 700, color: 'var(--ink)', margin: '0 0 6px' }}>{item.front}</div>
        <div className="opts">
          {options.map((o, k) => (
            <button key={o} className={`opt${picked !== null ? (o === item.back ? ' right' : k === picked ? ' wrong' : '') : ''}`} onClick={() => choose(k)}>{o}</button>
          ))}
        </div>
        {picked !== null && (
          <>
            <div className="explain">{item.example}</div>
            <button className="btn primary next" style={{ marginTop: 12 }} autoFocus onClick={() => { setPicked(null); setI(i + 1); }}>Next</button>
          </>
        )}
      </div>
    </>
  );
}

// ---------- shadowing ----------

export function Shadow() {
  const [open, setOpen] = useState(mayStart);
  if (!open) return <Locked behind={<ShadowDrill preview />} onStart={() => setOpen(true)} onCancel={() => goBack('/speaking')} />;
  return <ShadowDrill />;
}

function ShadowDrill({ preview }: { preview?: boolean }) {
  const order = useMemo(() => shuffle(shadow), []);
  const [i, setI] = useState(0);
  const [state, setState] = useState<'idle' | 'model' | 'rec' | 'play'>('idle');
  const [mine, setMine] = useState<string>();
  const rec = useRef<Recorder | null>(null);
  const t0 = useRef(Date.now());
  const line = order[i % Math.max(1, order.length)];
  useEffect(() => () => { rec.current?.cancel(); stopSpeech(); if (!preview) addActivity(Math.round((Date.now() - t0.current) / 1000)); }, []);
  if (!line) return <Head title="No lines" back="/speaking" />;
  const model = async () => { setState('model'); try { await say(line.text, { gender: i % 2 ? 'm' : 'f', rate: 0.95 }); } finally { setState('idle'); } };
  const record = async () => {
    if (state === 'rec') {
      const b = await rec.current!.stop(); rec.current = null;
      if (mine) URL.revokeObjectURL(mine);
      setMine(URL.createObjectURL(b)); setState('idle');
      return;
    }
    try { rec.current = await startRecorder(); setState('rec'); } catch { setState('idle'); }
  };
  const next = () => { if (mine) URL.revokeObjectURL(mine); setMine(undefined); setI(i + 1); };
  return (
    <>
      <Head title="Shadowing" back="/speaking" sub="Listen, then say it with the same rhythm and stress. These are models of delivery, each tied to its own situation; they are not sentences to reuse." />
      <div className="card">
        <div className="muted small">Line {(i % order.length) + 1} of {order.length}</div>
        <div style={{ fontSize: '1.25rem', margin: '10px 0' }}>{line.text}</div>
        <div className="pill info" style={{ whiteSpace: 'normal' }}>Imitate: {line.focus}</div>
        <div className="row" style={{ marginTop: 14 }}>
          <button className="btn" disabled={!hasTts() || state !== 'idle'} onClick={model}><Volume2 aria-hidden /> Hear it</button>
          <button className={`btn${state === 'rec' ? ' danger' : ''}`} disabled={state === 'model'} onClick={record}>{state === 'rec' ? '■ Stop' : '● Record yourself'}</button>
          <button className="btn primary" onClick={next}>Next line</button>
        </div>
        {!hasTts() && <div className="muted small" style={{ marginTop: 6 }}>No device voice is available here; read the line aloud and record yourself.</div>}
        {mine && <audio controls src={mine} style={{ width: '100%', marginTop: 12 }} />}
      </div>
    </>
  );
}
