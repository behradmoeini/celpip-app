import { useEffect, useState } from 'react';
import { useStore } from './lib/store';
import { useRoute, Link, Head, navigate, goBack } from './ui/common';
import { Home, Setup } from './screens/Home';
import { SpeakingHome, SpeakingTask, SpeakingPage } from './screens/Speaking';
import { WritingHome, WritingTask, WritingPage } from './screens/Writing';
import { ListeningHome, ListeningPage } from './screens/Listening';
import { ReadingHome, ReadingPage } from './screens/Reading';
import { VocabHome, VocabRun, Shadow } from './screens/Vocab';
import { Coach, History, Playbook } from './screens/Coach';
import { Settings } from './screens/Settings';
import { Account } from './screens/Account';
import { Exam, ExamResult } from './screens/Exam';
import { Drive } from './screens/Drive';
import { useUpdate, restartNow, installApk, dismissUpdate, SITE } from './lib/update';
import { isNative } from './lib/tts';
import { PLAY } from './lib/build';
import { track } from './lib/sync';
import { useAccount } from './lib/account';
import { CircleUser } from 'lucide-react';
import { wasAsked, markAsked } from './lib/firstRun';

function UpdateBanner() {
  if (PLAY) return null; // the Play build is updated by the store
  return <SelfUpdateBanner />;
}

function SelfUpdateBanner() {
  const u = useUpdate();
  if (u.dismissed && u.status !== 'installing') return null;
  if (u.status === 'ready') {
    return (
      <div className="update">
        <span>{isNative ? 'Update downloaded. It starts the next time you open the app.' : 'A new version is available.'}</span>
        <button className="btn small primary" onClick={restartNow}>{isNative ? 'Restart now' : 'Reload'}</button>
        <button className="x" aria-label="Dismiss" onClick={dismissUpdate}>×</button>
      </div>
    );
  }
  if (u.status === 'native') {
    return (
      <div className="update">
        <span>App version {u.nativeLatest} is available. Your data is kept.{u.error ? <><br /><span className="small muted">{u.error}</span></> : null}</span>
        <button className="btn small primary" onClick={installApk}>Update</button>
        <button className="x" aria-label="Dismiss" onClick={dismissUpdate}>×</button>
      </div>
    );
  }
  if (u.status === 'installing') {
    return <div className="update"><span className="spin" /> <span>Downloading the update{u.progress ? ` ${Math.round(u.progress * 100)}%` : '…'}</span></div>;
  }
  return null;
}

// Menu in test order. Drive mode is for the Android app only; the website does not offer it.
const NAV: [string, string][] = ([
  ['/', 'Home'],
  ['/listening', 'Listening'],
  ['/reading', 'Reading'],
  ['/writing', 'Writing'],
  ['/speaking', 'Speaking'],
  ['/vocab', 'Vocabulary'],
  ['/exam', 'Exam'],
  ['/drive', 'Drive'],
  ['/coach', 'Coach'],
  ['/playbook', 'Playbook'],
  ['/account', 'Account'],
  ['/settings', 'Settings'],
] as [string, string][]).filter((n) => isNative || n[0] !== '/drive');

function Screen({ gate, onSkip }: { gate: boolean; onSkip: () => void }) {
  const { parts } = useRoute();
  const [a, b, c] = parts;
  // The first page of the app. It is the same component as the Account page below, at the same place in the tree,
  // so the recovery code shown after sign-up survives the moment the gate closes.
  if (gate) return <Account first onSkip={onSkip} />;
  switch (a) {
    case undefined: return <Home />;
    case 'speaking': return b === 'task' ? <SpeakingTask task={+c} /> : b ? <SpeakingPage id={b} /> : <SpeakingHome />;
    case 'writing': return b === 'task' ? <WritingTask task={+c} /> : b ? <WritingPage id={b} /> : <WritingHome />;
    case 'listening': return b ? <ListeningPage id={b} /> : <ListeningHome />;
    case 'reading': return b ? <ReadingPage id={b} /> : <ReadingHome />;
    case 'vocab': return b === 'run' ? <VocabRun /> : <VocabHome />;
    case 'shadow': return <Shadow />;
    case 'coach': return <Coach />;
    case 'history': return <History id={b} />;
    case 'playbook': return <Playbook />;
    case 'settings': return <Settings />;
    case 'setup': return <Setup />;
    case 'account': return <Account />;
    case 'exam': return b === 'result' ? <ExamResult id={c} /> : <Exam />;
    case 'drive': return isNative ? <Drive /> : <Head title="Not found" back="/" />;
    default: return <Head title="Not found" back="/" />;
  }
}

/** Shown in a browser that still has the old address open: the site lives on Vercel now. */
function Moved() {
  if (isNative || typeof location === 'undefined' || !location.hostname.endsWith('github.io')) return null;
  return (
    <div className="update">
      <span>CELPIP Coach has moved. Practice saved at this old address stays in this browser: sign in here first, then sign in at the new address to take it with you.</span>
      <a className="btn small primary" href={SITE}>Open the new address</a>
    </div>
  );
}

const Gear = () => (
  <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <circle cx="12" cy="12" r="3" />
    <path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z" />
  </svg>
);

export function App() {
  const { ready } = useStore();
  const { path, parts } = useRoute();
  useEffect(() => { document.title = `CELPIP Coach${parts[0] ? ` · ${parts[0]}` : ''}`; }, [parts]);
  useEffect(() => { track('screen', path || '/'); }, [path]);
  const acc = useAccount();
  // At the start the app asks for one thing only: sign in or create an account. Everything else comes after.
  const [asked, setAsked] = useState(() => wasAsked('account'));
  const gate = ready && !acc.session && !asked;
  const answered = () => { markAsked('account'); setAsked(true); };
  useEffect(() => { if (acc.session && !asked) answered(); }, [acc.session, asked]);
  useEffect(() => { if (gate && parts[0] !== 'account') navigate('/account'); }, [gate, path]);
  let section = `/${parts[0] || ''}`;
  if (section === '/history') section = '/coach';
  if (section === '/shadow') section = '/speaking';
  const home = parts.length === 0;
  // BACK returns to the screen you came from; opened directly on an inner page, it goes one level up.
  const up = parts.length > 1 ? `/${parts[0]}` : '/';
  return (
    <div className="shell">
      <header className="top">
        <Link to="/" className="brand"><b>CELPIP</b> Coach</Link>
        {gate ? <span className="menu" /> : <>
        <nav className="menu">
          {NAV.filter((n) => n[0] !== '/settings' && n[0] !== '/account').map(([to, name]) => <Link key={to} to={to} className={section === to ? 'on' : ''}>{name}</Link>)}
        </nav>
        <label className="goto">
          <span>Go to:</span>
          <select value={NAV.some((n) => n[0] === section) ? section : ''} onChange={(e) => navigate(e.target.value)} aria-label="Go to">
            {!NAV.some((n) => n[0] === section) && <option value="" disabled>{parts[0] || ''}</option>}
            {NAV.map(([to, name]) => <option key={to} value={to}>{name}</option>)}
          </select>
        </label>
        <Link to="/account" className={`btn set${section === '/account' ? ' on' : ''}`}><CircleUser aria-hidden /> {acc.session ? 'Account' : 'Sign in'}</Link>
        <Link to="/settings" className={`btn primary set${section === '/settings' ? ' on' : ''}`}><Gear /> Settings</Link>
        </>}
      </header>
      <UpdateBanner />
      <Moved />
      <div className="panel">
        <main className="main" key={path.split('/').slice(0, 3).join('/')}>
          {ready ? <Screen gate={gate} onSkip={() => { answered(); navigate('/'); }} /> : <div className="muted">Loading…</div>}
        </main>
        <div className="foot">
          <span className="note" id="foot-note" />
          {!home && !gate && <button type="button" className="btn primary next back" onClick={() => goBack(up)}>Back</button>}
        </div>
      </div>
      <div className="legal">CELPIP is a trademark of Paragon Testing Enterprises. This site is independent and not affiliated with or endorsed by them.</div>
    </div>
  );
}
