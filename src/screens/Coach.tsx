import { useState } from 'react';
import { useStore, deleteAttempt, type Attempt } from '../lib/store';
import { speakingGrid, writingGrid, accuracy, reusedSentences, writingErrors, speakingTrend } from '../lib/coach';
import { evaluateSpeaking, unratedSpeaking } from '../lib/evaluate';
import { hasGemini } from '../lib/ai';
import { DIMENSIONS_S, DIMENSIONS_W, SPEAKING_TASKS, WRITING_TASKS, LISTENING_PARTS, READING_PARTS } from '../lib/exam';
import { listeningById, readingById, speakingById, writingById } from '../lib/content';
import { Head, Link, Busy, BandPill } from '../ui/common';
import { SpeakingResult, PromptView } from './Speaking';
import { WritingResult, WritingPromptView } from './Writing';
import { ListeningReview } from './Listening';
import { ReadingReview } from './Reading';
import playbook from '../../docs/CELPIP-12-PLAYBOOK.md?raw';
import { Md } from '../ui/common';

const heat = (v: number | null) => {
  if (v === null) return { background: 'transparent', color: 'var(--muted)' };
  const t = Math.max(0, Math.min(1, (v - 7) / 5)); // 7 → red, 12 → green
  return { background: `hsl(${Math.round(t * 140)} 45% 24%)`, color: '#fff' };
};
const pctHeat = (r: number, t: number) => heat(t ? 7 + (r / t) * 5 : null);

function Grid({ rows, dims, name }: { rows: { task: number; dims: (number | null)[]; n: number; overall: number | null }[]; dims: readonly string[]; name: (t: number) => string }) {
  return (
    <div className="tablewrap">
      <table className="heat">
        <thead><tr><th>Task</th>{dims.map((d) => <th key={d}>{d}</th>)}<th>n</th></tr></thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.task}>
              <th>{r.task}. {name(r.task)}</th>
              {r.dims.map((v, i) => <td key={i} className="c" style={heat(v)}>{v === null ? '·' : v.toFixed(1)}</td>)}
              <td>{r.n}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function AccuracyBlock({ kind }: { kind: 'listening' | 'reading' }) {
  const { attempts } = useStore();
  const a = accuracy(attempts, kind);
  if (!a.total) return <div className="muted small">No attempts yet.</div>;
  return (
    <>
      <div><b>{a.right}/{a.total}</b> correct overall ({Math.round((a.right / a.total) * 100)}%).</div>
      <div className="tablewrap" style={{ marginTop: 8 }}>
        <table className="heat">
          <thead><tr><th>By part</th>{a.byPart.map((p) => <th key={p.key}>Part {p.key}</th>)}</tr></thead>
          <tbody><tr><th>Correct</th>{a.byPart.map((p) => <td key={p.key} className="c" style={pctHeat(p.right, p.total)}>{p.right}/{p.total}</td>)}</tr></tbody>
        </table>
      </div>
      <h3>By question type (weakest first)</h3>
      <div className="row">{a.byType.map((t) => <span key={t.key} className={`pill ${t.right / t.total >= 0.95 ? 'good' : t.right / t.total >= 0.8 ? 'warn' : 'bad'}`}>{t.key} {t.right}/{t.total}</span>)}</div>
      {a.traps.length > 0 && (
        <>
          <h3>Traps that caught you</h3>
          <div className="row">{a.traps.map((t) => <span key={t.key} className="pill bad">{t.key} ×{t.total}</span>)}</div>
        </>
      )}
    </>
  );
}

export function Coach() {
  const { attempts } = useStore();
  const [busy, setBusy] = useState('');
  const [err, setErr] = useState('');
  const sg = speakingGrid(attempts), wg = writingGrid(attempts);
  const reused = reusedSentences(attempts);
  const errors = writingErrors(attempts);
  const trend = speakingTrend(attempts);
  const unrated = unratedSpeaking(attempts);
  const rateAll = async () => {
    setErr('');
    try {
      for (let i = 0; i < unrated.length; i++) await evaluateSpeaking(unrated[i].id, (m) => setBusy(`Recording ${i + 1} of ${unrated.length}: ${m}`));
    } catch (e) { setErr((e as Error).message); } finally { setBusy(''); }
  };
  const recent = [...attempts].sort((a, b) => b.ts - a.ts).slice(0, 25);
  return (
    <>
      <Head title="Coach" back="/more" backNarrow sub="A 12 has no weak cell. This page finds yours." />

      {unrated.length > 0 && (
        <div className="card">
          <b>{unrated.length} recording{unrated.length === 1 ? '' : 's'} not rated.</b>
          <div className="row" style={{ marginTop: 8 }}>
            <button className="btn primary" disabled={!hasGemini() || !!busy} onClick={rateAll}>Rate them now</button>
            {!hasGemini() && <span className="muted small">Needs a Gemini key (Settings).</span>}
          </div>
          {busy && <Busy text={busy} />}{err && <div className="err">{err}</div>}
        </div>
      )}

      <div className="card">
        <h2>Speaking: task × dimension</h2>
        <div className="muted small">Mean estimated level over your last five rated attempts per task. Red cells first.</div>
        <Grid rows={sg} dims={DIMENSIONS_S} name={(t) => SPEAKING_TASKS[t].short} />
      </div>

      {trend.length > 1 && (
        <div className="card">
          <h2>Delivery, measured on device</h2>
          <div className="tablewrap">
            <table className="heat">
              <thead><tr><th>Date</th><th>Task</th><th>Words/min</th><th>Pauses/min</th><th>Pauses over 1 s</th><th>Pitch range</th><th>Fillers</th><th>Level</th></tr></thead>
              <tbody>
                {trend.slice(-10).reverse().map((t) => (
                  <tr key={t.ts}>
                    <td>{new Date(t.ts).toLocaleDateString()}</td><td>{t.task}</td>
                    <td style={t.wpm ? heat(t.wpm >= 140 && t.wpm <= 190 ? 12 : 8) : undefined}>{t.wpm || '·'}</td>
                    <td style={heat(t.pausesPerMin <= 14 ? 12 : 8)}>{t.pausesPerMin}</td>
                    <td style={heat(t.longPauses === 0 ? 12 : t.longPauses <= 2 ? 9.5 : 7)}>{t.longPauses}</td>
                    <td style={t.pitch ? heat(t.pitch >= 6 ? 12 : t.pitch >= 4 ? 9.5 : 7) : undefined}>{t.pitch || '·'}</td>
                    <td>{t.fillers ?? '·'}</td><td>{t.level?.toFixed(1) ?? '·'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {reused.length > 0 && (
        <div className="card" style={{ borderColor: 'var(--warn)' }}>
          <h2>Phrases you repeat across prompts</h2>
          <div className="muted small">The same six-word run in three or more different prompts. Raters hear these as a template.</div>
          {reused.map((r) => <div key={r.text} className="quote">“{r.text}” · {r.count} prompts</div>)}
        </div>
      )}

      <div className="card">
        <h2>Writing: task × dimension</h2>
        <Grid rows={wg} dims={DIMENSIONS_W} name={(t) => WRITING_TASKS[t].short} />
      </div>

      {errors.length > 0 && (
        <div className="card">
          <h2>Your writing error log</h2>
          <div className="muted small">Proofread for these first: they are your own recurring errors.</div>
          {errors.map((e) => (
            <div key={e.category} style={{ padding: '8px 0', borderBottom: '1px solid var(--line)' }}>
              <b>{e.category}</b> <span className="pill">{e.count}</span>
              {e.examples.map((x, i) => <div className="ba" key={i}><div className="b">{x.original}</div><div className="a">{x.revised}</div></div>)}
            </div>
          ))}
        </div>
      )}

      <div className="card"><h2>Listening</h2><AccuracyBlock kind="listening" /></div>
      <div className="card"><h2>Reading</h2><AccuracyBlock kind="reading" /></div>

      <div className="card">
        <h2>Recent activity</h2>
        {recent.length === 0 && <div className="muted small">Nothing yet.</div>}
        {recent.map((a) => (
          <div key={a.id} className="row between" style={{ padding: '5px 0', borderBottom: '1px solid var(--line)' }}>
            <Link to={`/history/${a.id}`}>{label(a)}</Link>
            <span className="row"><span className="muted small">{new Date(a.ts).toLocaleDateString()}</span>{result(a)}</span>
          </div>
        ))}
      </div>
    </>
  );
}

const label = (a: Attempt) => {
  if (a.kind === 'speaking') return `Speaking Task ${a.task}${a.mode === 'drive' ? ' (drive)' : ''}`;
  if (a.kind === 'writing') return `Writing Task ${a.task}${a.micro ? ' (opening)' : ''}`;
  if (a.kind === 'listening') return `Listening Part ${a.part}: ${LISTENING_PARTS[a.part!]?.name}`;
  if (a.kind === 'reading') return `Reading Part ${a.part}: ${READING_PARTS[a.part!]?.name}`;
  if (a.kind === 'vocab') return 'Vocabulary round';
  return a.kind;
};
const result = (a: Attempt) => {
  if (a.feedback) return <BandPill band={a.feedback.overall} />;
  if (a.wfeedback) return <BandPill band={a.wfeedback.overall} />;
  if (a.answers) return <span className="pill">{a.answers.filter((x) => x.correct).length}/{a.answers.length}</span>;
  if (a.total) return <span className="pill">{a.right}/{a.total}</span>;
  return <span className="pill">not rated</span>;
};

export function History({ id }: { id: string }) {
  const { attempts } = useStore();
  const a = attempts.find((x) => x.id === id);
  if (!a) return <Head title="Attempt not found" back="/coach" />;
  const remove = async () => { if (confirm('Delete this attempt and its recording?')) { await deleteAttempt(id); history.back(); } };
  const head = <Head title={label(a)} back="/coach" sub={new Date(a.ts).toLocaleString()} right={<button className="btn small danger" onClick={remove}>Delete</button>} />;
  if (a.kind === 'speaking') {
    const p = speakingById(a.ref);
    return <>{head}{p && <PromptView p={p} stage="persuade" />}<SpeakingResult id={id} />{p && <Link className="btn" to={`/speaking/${p.id}?redo=1`}>Redo this prompt</Link>}</>;
  }
  if (a.kind === 'writing') {
    const p = writingById(a.ref);
    return <>{head}{p && <WritingPromptView p={p} />}<WritingResult id={id} /></>;
  }
  if (a.kind === 'listening') {
    const p = listeningById(a.ref);
    return <>{head}{p ? <ListeningReview part={p} attempt={a} /> : <div className="muted">This part is no longer stored.</div>}</>;
  }
  if (a.kind === 'reading') {
    const p = readingById(a.ref);
    return <>{head}{p ? <ReadingReview part={p} attempt={a} /> : <div className="muted">This part is no longer stored.</div>}</>;
  }
  return <>{head}<div className="card">{a.right}/{a.total} correct in {Math.round(a.secs / 60)} min.</div></>;
}

export function Playbook() {
  return (
    <>
      <Head title="Playbook" back="/more" backNarrow sub="What the research says about reaching level 12, by skill." />
      <div className="card"><Md text={playbook.replace(/^# .*\n/, '')} /></div>
    </>
  );
}
