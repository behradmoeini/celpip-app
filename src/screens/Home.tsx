import { useState } from 'react';
import { useStore, saveProfile, streak, minutesLastDays, dayKey } from '../lib/store';
import { nextActions, quickPick, readiness, vocabStats } from '../lib/coach';
import { unratedSpeaking } from '../lib/evaluate';
import { hasGemini, hasTextModel } from '../lib/ai';
import { vocab } from '../lib/content';
import { Link, navigate } from '../ui/common';
import { useAccount } from '../lib/account';
import { Flame, Cloud, CloudOff, CloudAlert, RefreshCw, CircleUser, Play, ClipboardCheck, Car, ChartColumn, Mic, PenLine, Headphones, BookOpen } from 'lucide-react';

function Onboarding() {
  const [s, setS] = useState({ L: '', R: '', W: '', S: '' });
  const [next, setNext] = useState('');
  const done = (skip: boolean) => {
    const n = (v: string) => Math.max(1, Math.min(12, Math.round(Number(v))));
    const have = !skip && [s.L, s.R, s.W, s.S].every((v) => v !== '' && !Number.isNaN(Number(v)));
    saveProfile({ onboarded: true, ...(have ? { scores: { L: n(s.L), R: n(s.R), W: n(s.W), S: n(s.S) } } : {}), ...(next && !skip ? { nextTest: next } : {}) });
  };
  return (
    <div className="card" style={{ borderColor: 'var(--accent)' }}>
      <h2>Start from your last result</h2>
      <p className="muted">Your previous CELPIP scores decide what the app puts first. They stay on this device unless you sign in to sync.</p>
      <div className="grid g4">
        {(['L', 'R', 'W', 'S'] as const).map((k) => (
          <div key={k}>
            <label>{{ L: 'Listening', R: 'Reading', W: 'Writing', S: 'Speaking' }[k]}</label>
            <input type="number" min={1} max={12} inputMode="numeric" value={s[k]} onChange={(e) => setS({ ...s, [k]: e.target.value })} />
          </div>
        ))}
      </div>
      <label>Next test date (optional)</label>
      <input type="date" value={next} onChange={(e) => setNext(e.target.value)} style={{ maxWidth: 220 }} />
      <div className="row" style={{ marginTop: 14 }}>
        <button className="btn primary" onClick={() => done(false)}>Save</button>
        <button className="btn" onClick={() => done(true)}>Skip</button>
      </div>
    </div>
  );
}

export function Home() {
  const { profile, attempts, days, srs, settings } = useStore();
  const acc = useAccount();
  const st = streak(days);
  const week = minutesLastDays(days, 7);
  const today = Math.round((days[dayKey()] || 0) / 60);
  const hasKey = !!settings.geminiKey;
  const due = vocabStats(vocab, srs).due;
  const quick = quickPick(attempts, profile, hasKey, due);
  const acts = nextActions(attempts, profile, hasKey).filter((a) => a.route !== quick.route).slice(0, 3);
  const r = readiness(attempts, profile);
  const unrated = unratedSpeaking(attempts).length;
  const daysLeft = profile.nextTest ? Math.ceil((new Date(profile.nextTest).getTime() - Date.now()) / 86400000) : null;
  const skill = (k: 'L' | 'R' | 'W' | 'S', name: string, v: number | null, unit: string) => (
    <div className="tile" style={{ cursor: 'default' }}>
      <div className="s">{name}</div>
      <div className="big">{v === null ? '—' : `${v}${unit}`}</div>
      <div className="s">{r.last ? `last test: ${r.last[k]}` : 'no test score entered'}</div>
    </div>
  );
  return (
    <>
      <div className="row between" style={{ marginBottom: 8 }}>
        <div><h1>CELPIP Coach</h1><div className="muted">Target: level 12 in every skill{daysLeft !== null && daysLeft >= 0 ? ` · ${daysLeft} days to the test` : ''}</div></div>
        <div className="row">
          <span className={`pill ${st > 0 ? 'good' : ''}`}><Flame aria-hidden /> {st} day{st === 1 ? '' : 's'}</span>
          <span className="pill">{today} min today · {week} this week</span>
          <Link to="/account" className={`pill ${acc.session ? (acc.status === 'error' ? 'bad' : 'good') : 'info'}`}>
            {!acc.session ? <><CircleUser aria-hidden /> Sign in</>
              : acc.status === 'syncing' ? <><RefreshCw aria-hidden /> Syncing…</>
                : acc.status === 'offline' ? <><CloudOff aria-hidden /> Offline</>
                  : acc.status === 'error' ? <><CloudAlert aria-hidden /> Sync problem</>
                    : <><Cloud aria-hidden /> Synced</>}
          </Link>
        </div>
      </div>

      {!profile.onboarded && <Onboarding />}

      <button className="tile" style={{ borderColor: 'var(--accent)', marginTop: 8 }} onClick={() => navigate(quick.route)}>
        <div className="row between"><span className="t" style={{ fontSize: '1.15rem' }}><Play aria-hidden className="inl" /> {quick.minutes} minutes now: {quick.title}</span><span className="pill good">quick</span></div>
        <div className="s">{quick.why}</div>
      </button>

      <div className="grid g3" style={{ marginTop: 12 }}>
        <Link to="/exam" className="tile"><div className="big"><ClipboardCheck aria-hidden /></div><div className="t">Exam</div><div className="s">Full test or one section, no pause</div></Link>
        <Link to="/drive" className="tile"><div className="big"><Car aria-hidden /></div><div className="t">Drive</div><div className="s">Audio only, hands-free</div></Link>
        <Link to="/coach" className="tile"><div className="big"><ChartColumn aria-hidden /></div><div className="t">Coach</div><div className="s">Weakest cells and error log</div></Link>
      </div>

      <h2>Section practice (15–30 min)</h2>
      <div className="grid g4">
        <Link to="/speaking" className="tile"><div className="big"><Mic aria-hidden /></div><div className="t">Speaking</div></Link>
        <Link to="/writing" className="tile"><div className="big"><PenLine aria-hidden /></div><div className="t">Writing</div></Link>
        <Link to="/listening" className="tile"><div className="big"><Headphones aria-hidden /></div><div className="t">Listening</div></Link>
        <Link to="/reading" className="tile"><div className="big"><BookOpen aria-hidden /></div><div className="t">Reading</div></Link>
      </div>

      {acts.length > 0 && (
        <>
          <h2>Next best actions</h2>
          <div className="grid">
            {acts.map((a) => (
              <Link key={a.route} to={a.route} className="tile">
                <div className="row between"><span className="t">{a.title}</span><span className="pill">{a.minutes} min</span></div>
                <div className="s">{a.why}</div>
              </Link>
            ))}
          </div>
        </>
      )}

      <h2>Where you stand in practice</h2>
      <div className="grid g4">
        {skill('L', 'Listening accuracy', r.L, '%')}
        {skill('R', 'Reading accuracy', r.R, '%')}
        {skill('W', 'Writing estimate', r.W, '')}
        {skill('S', 'Speaking estimate', r.S, '')}
      </div>
      <div className="muted small" style={{ marginTop: 6 }}>Listening and Reading at level 12 means about 97% (37–38 of 38). Writing and Speaking numbers are AI estimates.</div>

      {unrated > 0 && hasGemini() && (
        <div className="card"><b>{unrated} recording{unrated === 1 ? '' : 's'} not rated yet</b> (for example from drive mode). <Link to="/coach">Rate them in Coach</Link>.</div>
      )}
      {!hasTextModel() && (
        <div className="card">
          <b>AI feedback is off.</b> Timers, recording, on-device measurements, all bundled tests and vocabulary work without it.
          To have recordings and writing rated and to generate unlimited new tests, add your own API key in <Link to="/settings">Settings</Link>.
        </div>
      )}
    </>
  );
}
