import { useEffect } from 'react';
import { useStore } from './lib/store';
import { useRoute, Link, Head } from './ui/common';
import { Home } from './screens/Home';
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
import { useUpdate, restartNow, installApk, dismissUpdate } from './lib/update';
import { isNative } from './lib/tts';
import { PLAY } from './lib/build';
import {
  House, Mic, PenLine, Headphones, BookOpen, BookA, ClipboardCheck, Car, ChartColumn, BookMarked, CircleUser, Settings as Cog, Menu, type LucideIcon,
} from 'lucide-react';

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

const NAV: [string, LucideIcon, string, string][] = [
  ['/', House, 'Home', ''],
  ['/speaking', Mic, 'Speaking', ''],
  ['/writing', PenLine, 'Writing', ''],
  ['/listening', Headphones, 'Listening', ''],
  ['/reading', BookOpen, 'Reading', ''],
  ['/vocab', BookA, 'Vocabulary', 'wide'],
  ['/exam', ClipboardCheck, 'Exam', 'wide'],
  ['/drive', Car, 'Drive', 'wide'],
  ['/coach', ChartColumn, 'Coach', 'wide'],
  ['/playbook', BookMarked, 'Playbook', 'wide'],
  ['/account', CircleUser, 'Account', 'wide'],
  ['/settings', Cog, 'Settings', 'wide'],
  ['/more', Menu, 'More', 'narrow'],
];

function More() {
  return (
    <>
      <Head title="More" />
      <div className="grid g2">
        {NAV.filter((n) => n[3] === 'wide').map(([to, Icon, name]) => (
          <Link key={to} to={to} className="tile"><div className="big"><Icon aria-hidden /></div><div className="t">{name}</div></Link>
        ))}
      </div>
    </>
  );
}

function Screen() {
  const { parts } = useRoute();
  const [a, b, c] = parts;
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
    case 'account': return <Account />;
    case 'exam': return b === 'result' ? <ExamResult id={c} /> : <Exam />;
    case 'drive': return <Drive />;
    case 'more': return <More />;
    default: return <Head title="Not found" back="/" />;
  }
}

export function App() {
  const { ready } = useStore();
  const { path, parts } = useRoute();
  useEffect(() => { document.title = `CELPIP Coach${parts[0] ? ` · ${parts[0]}` : ''}`; }, [parts]);
  const section = `/${parts[0] || ''}`;
  const moreOn = ['/vocab', '/exam', '/drive', '/coach', '/playbook', '/settings', '/account', '/more', '/history', '/shadow'].includes(section);
  return (
    <div className="shell">
      <nav className="nav">
        <span className="brand">CELPIP Coach</span>
        {NAV.map(([to, Icon, name, cls]) => (
          <Link key={to} to={to} className={`${cls} ${(to === '/more' ? moreOn : section === to) ? 'on' : ''}`}><span className="ico"><Icon aria-hidden /></span>{name}</Link>
        ))}
      </nav>
      <main className="main" key={path.split('/').slice(0, 3).join('/')}>
        <UpdateBanner />
        {ready ? <Screen /> : <div className="muted">Loading…</div>}
      </main>
    </div>
  );
}
