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

/** The test has one BACK control, in the strip at the bottom of the page (see App). Screens no longer draw their own. */
export function BackButton(_: { to: string; label?: string; className?: string }) {
  return null;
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

/** "Time remaining: 10 minutes", as the test shows it: whole minutes, then seconds (in red) during the last minute. */
export function timeText(left: number): string {
  const m = Math.floor(left / 60);
  if (m >= 1) return `${m} minute${m === 1 ? '' : 's'}`;
  const sec = Math.max(0, Math.ceil(left));
  return `${sec} second${sec === 1 ? '' : 's'}`;
}
export function TimerBadge({ left, label = 'Time remaining' }: { left: number; lowAt?: number; label?: string }) {
  return <span className="timeleft">{label}: <b className={left < 60 ? 'low' : ''}>{timeText(left)}</b></span>;
}

/** The blue NEXT button at the right of the title strip. */
export function NextButton({ onClick, disabled, label = 'Next' }: { onClick: () => void; disabled?: boolean; label?: string }) {
  return <button type="button" className="btn primary next" disabled={disabled} onClick={onClick}>{label}</button>;
}

/** A bold blue instruction line with the "i" mark. */
export function Instruction({ children, plain }: { children: ReactNode; plain?: boolean }) {
  return <div className={`instruction${plain ? ' plain' : ''}`}>{children}</div>;
}

/** Instruction points, one per line with a dotted rule between them. */
export function Points({ items }: { items: ReactNode[] }) {
  return <ul className="points">{items.filter(Boolean).map((x, i) => <li key={i}>{x}</li>)}</ul>;
}

const ICONS: Record<string, ReactNode> = {
  clock: <svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round"><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></svg>,
  mic: <svg viewBox="0 0 24 24" aria-hidden="true" fill="currentColor"><rect x="9" y="3" width="6" height="11" rx="3" /><path d="M6 11a6 6 0 0 0 12 0" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" /><path d="M12 17v4M9 21h6" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" /></svg>,
  speaker: <svg viewBox="0 0 24 24" aria-hidden="true" fill="currentColor"><path d="M3 9v6h4l5 4V5L7 9z" /><path d="M15 9a4 4 0 0 1 0 6M17.5 6.5a8 8 0 0 1 0 11" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" /></svg>,
};

/** The grey box on Listening and Speaking pages: a symbol, a line of text, then a number or a progress bar. */
export function StatusBox({ icon, title, value, progress, children }: { icon: 'clock' | 'mic' | 'speaker'; title: ReactNode; value?: ReactNode; progress?: number; children?: ReactNode }) {
  return (
    <div className="statusbox">
      <div className="ico">{ICONS[icon]}</div>
      <div className="txt">
        <div>{title}</div>
        {value !== undefined && <div className="num">{value}</div>}
        {progress !== undefined && <Progress value={progress} />}
        {children}
      </div>
    </div>
  );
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

/** The grey title strip at the top of the panel: title on the left, timing and NEXT on the right. `sub` becomes the
 *  first instruction line under it. `back` is kept for callers; the BACK control itself lives in the bottom strip. */
export function Head({ title, sub, right }: { title: string; sub?: ReactNode; back?: string; backNarrow?: boolean; right?: ReactNode }) {
  return (
    <>
      <div className="head">
        <h1>{title}</h1>
        {right && <div className="headright">{right}</div>}
      </div>
      {sub && <Instruction>{sub}</Instruction>}
    </>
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
