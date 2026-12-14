import { useEffect, useRef, useState, useSyncExternalStore, type ReactNode } from 'react';
import type { Scene, OptionCard } from '../content/types';
import { fmtTime } from '../lib/exam';
import type { Band } from '../lib/ai';

// ---------- hash router ----------

const subscribeHash = (cb: () => void) => { window.addEventListener('hashchange', cb); return () => window.removeEventListener('hashchange', cb); };
const getHash = () => window.location.hash.slice(1) || '/';

export function useRoute(): { path: string; parts: string[]; query: URLSearchParams } {
  const h = useSyncExternalStore(subscribeHash, getHash);
  const [path, q = ''] = h.split('?');
  return { path, parts: path.split('/').filter(Boolean), query: new URLSearchParams(q) };
}
export const navigate = (to: string, replace = false) => {
  if (replace) window.location.replace(`#${to}`); else window.location.hash = to;
  window.scrollTo(0, 0);
};
export function Link({ to, className, children }: { to: string; className?: string; children: ReactNode }) {
  return <a href={`#${to}`} className={className} onClick={() => window.scrollTo(0, 0)}>{children}</a>;
}

// ---------- back navigation ----------
// Each in-app history entry carries its depth, so Back can return to the screen the user actually came from
// and fall back to the parent screen when the app was opened directly on an inner page.

const depthOf = () => (typeof history.state?.depth === 'number' ? (history.state.depth as number) : -1);
let depth = 0;
if (depthOf() < 0) history.replaceState({ ...(history.state || {}), depth: 0 }, '');
depth = depthOf();
window.addEventListener('hashchange', () => {
  if (depthOf() < 0) history.replaceState({ ...(history.state || {}), depth: depth + 1 }, '');
  depth = depthOf();
});

/** True while a timed task is running; leaving then loses that part. */
export const inTask = () => document.documentElement.classList.contains('focus');

export function goBack(fallback = '/'): void {
  if (inTask() && !confirm('Leave now? The part in progress will not be saved.')) return;
  if (depth > 0) history.back();
  else navigate(fallback, true);
}

const Arrow = () => (
  <svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M19 12H5" /><path d="M12 19l-7-7 7-7" />
  </svg>
);

/** Back control: a round arrow button, or an arrow with a label when the screen has no title row. */
export function BackButton({ to, label, className = '' }: { to: string; label?: string; className?: string }) {
  return (
    <button type="button" className={`backbtn${label ? '' : ' icon'} ${className}`} aria-label={label ? `Back to ${label}` : 'Back'} onClick={() => goBack(to)}>
      <Arrow />{label && <span>{label}</span>}
    </button>
  );
}

// ---------- timing ----------

/** Countdown driven by wall-clock time so it stays correct when the tab is throttled. */
export function useCountdown(seconds: number, running: boolean, onDone: () => void, key: unknown = 0): number {
  const [left, setLeft] = useState(seconds);
  const done = useRef(onDone);
  done.current = onDone;
  useEffect(() => {
    setLeft(seconds);
    if (!running) return;
    const end = Date.now() + seconds * 1000;
    let fired = false;
    const tick = () => {
      const l = (end - Date.now()) / 1000;
      setLeft(Math.max(0, l));
      if (l <= 0 && !fired) { fired = true; clearInterval(id); done.current(); }
    };
    const id = setInterval(tick, 200);
    return () => clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [seconds, running, key]);
  return left;
}

export function TimerBadge({ left, lowAt = 30 }: { left: number; lowAt?: number }) {
  return <span className={`timer${left <= lowAt ? ' low' : ''}`}>{fmtTime(left)}</span>;
}

export function Progress({ value, rec }: { value: number; rec?: boolean }) {
  return <div className={`bar${rec ? ' rec' : ''}`}><i style={{ width: `${Math.max(0, Math.min(1, value)) * 100}%` }} /></div>;
}

/** Elapsed seconds since mount, for attempt logging. */
export function useElapsed() {
  const start = useRef(Date.now());
  return () => Math.round((Date.now() - start.current) / 1000);
}

/** Hides the navigation while a timed activity is running. */
export function useFocusMode(active: boolean) {
  useEffect(() => {
    document.documentElement.classList.toggle('focus', active);
    return () => document.documentElement.classList.remove('focus');
  }, [active]);
}

// ---------- small display pieces ----------

export const bandText = (b: Band) => (b.low === b.high ? `${b.low}` : `${b.low}–${b.high}`);
export function BandPill({ band }: { band: Band }) {
  const m = (band.low + band.high) / 2;
  return <span className={`pill band ${m >= 10.5 ? 'good' : m >= 9 ? 'info' : 'warn'}`}>{bandText(band)}</span>;
}

export function Head({ title, sub, back, backNarrow, right }: { title: string; sub?: ReactNode; back?: string; backNarrow?: boolean; right?: ReactNode }) {
  return (
    <div className="head">
      <div className="headrow">
        {back && <BackButton to={back} className={backNarrow ? 'narrow-only' : ''} />}
        <h1>{title}</h1>
        {right && <div className="headright">{right}</div>}
      </div>
      {sub && <div className="muted headsub">{sub}</div>}
    </div>
  );
}

export function Busy({ text }: { text: string }) {
  return <div className="row" style={{ padding: '10px 0' }}><span className="spin" /> <span>{text}</span></div>;
}

export function SceneView({ scene, image, id }: { scene: Scene; image?: string; id?: string }) {
  const src = image || (id ? `scenes/${id}.webp` : undefined);
  const [broken, setBroken] = useState(false);
  useEffect(() => { setBroken(false); }, [src]);
  const showImg = !!src && !broken;
  return (
    <div className={`scene bg-${scene.bg}`} role="img" aria-label={scene.description}>
      {showImg ? <img src={src} alt={scene.description} onError={() => setBroken(true)} /> : scene.items.map((it, i) => (
        <span key={i} className={it.flip ? 'flip' : ''} style={{ left: `${it.x}%`, top: `${it.y}%`, fontSize: `${(it.s || 1) * 7.2}cqw` }}>{it.e}</span>
      ))}
    </div>
  );
}

export function Card({ card, label, picked, onPick, image }: { card: OptionCard; label?: string; picked?: boolean; onPick?: () => void; image?: string }) {
  const [broken, setBroken] = useState(false);
  useEffect(() => { setBroken(false); }, [image]);
  const showImg = !!image && !broken;
  return (
    <div className={`optcard${picked ? ' pick' : ''}`} onClick={onPick} style={onPick ? { cursor: 'pointer' } : undefined}>
      {label && <div className="small muted">{label}</div>}
      {showImg ? (
        <>
          <img className="optcard-img" src={image} alt={card.title} onError={() => setBroken(true)} />
          <div style={{ marginTop: 6 }}><b>{card.title}</b></div>
        </>
      ) : (
        <div className="row"><span className="e">{card.emoji}</span><b>{card.title}</b></div>
      )}
      <ul>{card.facts.map((f) => <li key={f}>{f}</li>)}</ul>
    </div>
  );
}

// ---------- tiny markdown renderer (headings, lists, tables, bold, code, links) ----------

function inline(s: string): ReactNode[] {
  const out: ReactNode[] = [];
  const re = /(\*\*[^*]+\*\*|\*[^*]+\*|`[^`]+`|\[[^\]]+\]\([^)]+\))/g;
  let last = 0, m: RegExpExecArray | null, k = 0;
  while ((m = re.exec(s))) {
    if (m.index > last) out.push(s.slice(last, m.index));
    const t = m[0];
    if (t.startsWith('**')) out.push(<b key={k++}>{t.slice(2, -2)}</b>);
    else if (t.startsWith('`')) out.push(<code key={k++}>{t.slice(1, -1)}</code>);
    else if (t.startsWith('[')) { const mm = /\[([^\]]+)\]\(([^)]+)\)/.exec(t)!; out.push(<a key={k++} href={mm[2]} target="_blank" rel="noreferrer">{mm[1]}</a>); }
    else out.push(<i key={k++}>{t.slice(1, -1)}</i>);
    last = m.index + t.length;
  }
  if (last < s.length) out.push(s.slice(last));
  return out;
}

export function Md({ text }: { text: string }) {
  const lines = text.split('\n');
  const blocks: ReactNode[] = [];
  let i = 0, k = 0;
  const cells = (l: string) => l.replace(/^\||\|$/g, '').split('|').map((c) => c.trim());
  while (i < lines.length) {
    const l = lines[i];
    if (!l.trim()) { i++; continue; }
    const h = /^(#{1,4})\s+(.*)/.exec(l);
    if (h) { const n = h[1].length; blocks.push(n === 1 ? <h1 key={k++}>{inline(h[2])}</h1> : n === 2 ? <h2 key={k++}>{inline(h[2])}</h2> : <h3 key={k++}>{inline(h[2])}</h3>); i++; continue; }
    if (l.startsWith('|') && lines[i + 1]?.match(/^\|[\s:|-]+\|$/)) {
      const head = cells(l); i += 2;
      const rows: string[][] = [];
      while (i < lines.length && lines[i].startsWith('|')) rows.push(cells(lines[i++]));
      blocks.push(<div className="tablewrap" key={k++}><table><thead><tr>{head.map((c, j) => <th key={j}>{inline(c)}</th>)}</tr></thead>
        <tbody>{rows.map((r, j) => <tr key={j}>{r.map((c, x) => <td key={x}>{inline(c)}</td>)}</tr>)}</tbody></table></div>);
      continue;
    }
    if (/^(\d+\.|[-*])\s+/.test(l)) {
      const ordered = /^\d+\./.test(l);
      const items: string[] = [];
      while (i < lines.length && (/^(\d+\.|[-*])\s+/.test(lines[i]) || (/^\s{2,}\S/.test(lines[i]) && items.length))) {
        if (/^(\d+\.|[-*])\s+/.test(lines[i])) items.push(lines[i].replace(/^(\d+\.|[-*])\s+/, '')); else items[items.length - 1] += ' ' + lines[i].trim();
        i++;
      }
      const lis = items.map((t, j) => <li key={j}>{inline(t)}</li>);
      blocks.push(ordered ? <ol key={k++}>{lis}</ol> : <ul key={k++}>{lis}</ul>);
      continue;
    }
    if (l.startsWith('```')) { const code: string[] = []; i++; while (i < lines.length && !lines[i].startsWith('```')) code.push(lines[i++]); i++; blocks.push(<pre key={k++} className="card tight" style={{ overflowX: 'auto' }}>{code.join('\n')}</pre>); continue; }
    const para: string[] = [];
    while (i < lines.length && lines[i].trim() && !/^(#{1,4}\s|\||```|(\d+\.|[-*])\s)/.test(lines[i])) para.push(lines[i++]);
    blocks.push(<p key={k++}>{inline(para.join(' '))}</p>);
  }
  return <div className="md">{blocks}</div>;
}
