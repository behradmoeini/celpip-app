import { useEffect, useState } from 'react';
import type { DimScore, Priority, Check, SpeakingFeedback, WritingFeedback, Band } from '../lib/ai';
import { metricNotes, type Metrics } from '../lib/audio';
import { loadRecording } from '../lib/store';
import { BandPill, bandText } from './common';

export function Recording({ id }: { id: string }) {
  const [url, setUrl] = useState<string>();
  useEffect(() => {
    let u: string | undefined;
    loadRecording(id).then((b) => { if (b) { u = URL.createObjectURL(b); setUrl(u); } });
    return () => { if (u) URL.revokeObjectURL(u); };
  }, [id]);
  if (!url) return <div className="muted small">Recording not stored on this device.</div>;
  return <audio controls src={url} style={{ width: '100%' }} />;
}

export function MetricsView({ m, speak }: { m: Metrics; speak: number }) {
  return (
    <div className="card">
      <h3>Measured from your recording <span className="pill">on device</span></h3>
      {metricNotes(m, speak).map((r, i) => (
        <div className="metric" key={i}>
          <div><span className={`dot ${r.tone}`} />{r.label}</div>
          <div><b>{r.value}</b><div className="muted small">{r.note}</div></div>
        </div>
      ))}
    </div>
  );
}

function Scale({ b }: { b: Band }) {
  // levels 5..12 mapped onto the bar
  const pos = (v: number) => ((Math.max(5, Math.min(12, v)) - 5) / 7) * 100;
  return <div className="scale"><i style={{ left: `${pos(b.low - 0.35)}%`, width: `${Math.max(6, pos(b.high + 0.35) - pos(b.low - 0.35))}%` }} /></div>;
}

function Dimensions({ dims }: { dims: DimScore[] }) {
  const [open, setOpen] = useState<number | null>(0);
  return (
    <div className="card">
      <h3>Four dimensions</h3>
      {dims.map((d, i) => (
        <div key={d.name} style={{ borderBottom: i < dims.length - 1 ? '1px solid var(--line)' : 0, paddingBottom: 6 }}>
          <div className="dimrow" onClick={() => setOpen(open === i ? null : i)} style={{ cursor: 'pointer' }}>
            <b>{d.name}</b><BandPill band={d} /><Scale b={d} />
          </div>
          {open === i && (
            <div className="small" style={{ paddingBottom: 6 }}>
              {d.evidence.map((e, j) => <div className="quote" key={j}>{e}</div>)}
              <div style={{ marginTop: 6 }}><b>Why not higher:</b> {d.whyNotHigher}</div>
            </div>
          )}
        </div>
      ))}
      <div className="muted small" style={{ marginTop: 8 }}>Bar runs from level 5 to 12. Tap a row for the evidence.</div>
    </div>
  );
}

function Checks({ checks }: { checks: Check[] }) {
  if (!checks.length) return null;
  return (
    <div className="card">
      <h3>Task completeness</h3>
      {checks.map((c, i) => (
        <div key={i} style={{ padding: '5px 0' }}>
          <span className={`pill ${c.met ? 'good' : 'bad'}`}>{c.met ? 'met' : 'missed'}</span> {c.check}
          {c.note && <div className="muted small">{c.note}</div>}
        </div>
      ))}
    </div>
  );
}

function Priorities({ items }: { items: Priority[] }) {
  return (
    <div className="card">
      <h3>What to change, in order</h3>
      {items.map((p, i) => (
        <div key={i} style={{ padding: '8px 0', borderBottom: i < items.length - 1 ? '1px solid var(--line)' : 0 }}>
          <b>{i + 1}. {p.title}</b>
          <div className="small">{p.detail}</div>
          {(p.before || p.after) && (
            <div className="ba">
              {p.before && <div className="b">You: {p.before}</div>}
              {p.after && <div className="a">Level 12: {p.after}</div>}
            </div>
          )}
        </div>
      ))}
    </div>
  );
}

function Overall({ band, summary, model }: { band: Band; summary: string; model?: string }) {
  return (
    <div className="card">
      <div className="row between">
        <div><div className="muted small">Estimated level</div><div className="huge">{bandText(band)}</div></div>
        <div className="muted small" style={{ maxWidth: 260, textAlign: 'right' }}>An estimate by {model || 'an AI model'}, shown as a range. Only CELPIP raters assign levels.</div>
      </div>
      <p style={{ marginTop: 8 }}>{summary}</p>
    </div>
  );
}

export function SpeakingFeedbackView({ f }: { f: SpeakingFeedback }) {
  const [show, setShow] = useState(false);
  return (
    <>
      <Overall band={f.overall} summary={f.summary} model={f.model} />
      <div className="card" style={{ borderColor: 'var(--accent)' }}>
        <h3>Target for the next attempt at this prompt</h3>
        <div>{f.redoTarget}</div>
      </div>
      <Dimensions dims={f.dimensions} />
      <Priorities items={f.priorities} />
      {f.delivery.length > 0 && (
        <div className="card">
          <h3>Heard in the recording</h3>
          <ul style={{ margin: 0, paddingLeft: 18 }}>{f.delivery.map((d, i) => <li key={i}>{d}</li>)}</ul>
        </div>
      )}
      <Checks checks={f.checks} />
      {f.memorised.length > 0 && (
        <div className="card" style={{ borderColor: 'var(--warn)' }}>
          <h3>Sounds memorised</h3>
          <div className="small muted">Template sentences earn no credit and raters recognise them.</div>
          {f.memorised.map((d, i) => <div className="quote" key={i}>{d}</div>)}
        </div>
      )}
      <div className="card">
        <div className="row between"><h3 style={{ margin: 0 }}>Your answer, rebuilt at level 11–12</h3>
          <button className="btn small" onClick={() => setShow(!show)}>{show ? 'Hide' : 'Show'}</button></div>
        {show ? <p style={{ marginTop: 10 }}>{f.upgraded}</p> : <div className="muted small">Try the redo first, then compare. Read it for the moves, not to memorise.</div>}
      </div>
    </>
  );
}

export function WritingFeedbackView({ f }: { f: WritingFeedback }) {
  const [show, setShow] = useState(false);
  return (
    <>
      <Overall band={f.overall} summary={f.summary} model={f.model} />
      <div className="card" style={{ borderColor: 'var(--accent)' }}>
        <h3>Target for the rewrite</h3>
        <div>{f.redoTarget}</div>
      </div>
      <Dimensions dims={f.dimensions} />
      <Priorities items={f.priorities} />
      {f.edits.length > 0 && (
        <div className="card">
          <h3>Line edits ({f.edits.length})</h3>
          {f.edits.map((e, i) => (
            <div key={i} style={{ padding: '7px 0', borderBottom: i < f.edits.length - 1 ? '1px solid var(--line)' : 0 }}>
              <span className="pill">{e.category}</span>
              <div className="ba"><div className="b">{e.original}</div><div className="a">{e.revised}</div></div>
              <div className="muted small">{e.reason}</div>
            </div>
          ))}
        </div>
      )}
      <Checks checks={f.checks} />
      <div className="card">
        <div className="row between"><h3 style={{ margin: 0 }}>Your response, rebuilt at level 11–12</h3>
          <button className="btn small" onClick={() => setShow(!show)}>{show ? 'Hide' : 'Show'}</button></div>
        {show ? <p className="passage" style={{ marginTop: 10 }}>{f.upgraded}</p> : <div className="muted small">Rewrite first, then compare.</div>}
      </div>
    </>
  );
}
