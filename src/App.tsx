import { useEffect, useLayoutEffect, useRef } from 'react';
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
import { Exam, ExamResult } from './screens/Exam';
import { Drive } from './screens/Drive';
import { useUpdate, restartNow, installApk, dismissUpdate } from './lib/update';
import { isNative } from './lib/tts';
import { PLAY } from './lib/build';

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

// Short labels replace the full ones only when a phone's width and font size leave no room for the full words.
const SHORT: Record<string, string> = { Speaking: 'Speak', Writing: 'Write', Listening: 'Listen', Reading: 'Read' };

function useTightNav() {
  const ref = useRef<HTMLElement>(null);
  useLayoutEffect(() => {
    const nav = ref.current; if (!nav) return;
    const fit = () => {
      nav.classList.remove('tight');
      const over = [...nav.querySelectorAll<HTMLElement>('a .full')].some((el) => el.offsetParent && el.scrollWidth > el.clientWidth + 1);
      nav.classList.toggle('tight', over);
    };
    fit(); addEventListener('resize', fit); document.fonts?.ready.then(fit);
    return () => removeEventListener('resize', fit);
  }, []);
  return ref;
}

const NAV: [string, string, string, string][] = [
  ['/', '🏠', 'Home', ''],
  ['/speaking', '🎙️', 'Speaking', ''],
  ['/writing', '✍️', 'Writing', ''],
  ['/listening', '🎧', 'Listening', ''],
  ['/reading', '📖', 'Reading', ''],
  ['/vocab', '🔤', 'Vocabulary', 'wide'],
  ['/exam', '📝', 'Exam', 'wide'],
  ['/drive', '🚗', 'Drive', 'wide'],
  ['/coach', '📊', 'Coach', 'wide'],
  ['/playbook', '📘', 'Playbook', 'wide'],
  ['/settings', '⚙️', 'Settings', 'wide'],
  ['/more', '☰', 'More', 'narrow'],
];

function More() {
  return (
    <>
      <Head title="More" />
      <div className="grid g2">
        {NAV.filter((n) => n[3] === 'wide').map(([to, ico, name]) => (
          <Link key={to} to={to} className="tile"><div className="big">{ico}</div><div className="t">{name}</div></Link>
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
  const moreOn = ['/vocab', '/exam', '/drive', '/coach', '/playbook', '/settings', '/more', '/history', '/shadow'].includes(section);
  const navRef = useTightNav();
  return (
    <div className="shell">
      <nav className="nav" ref={navRef}>
        <span className="brand">CELPIP Coach</span>
        {NAV.map(([to, ico, name, cls]) => (
          <Link key={to} to={to} className={`${cls} ${(to === '/more' ? moreOn : section === to) ? 'on' : ''}`}><span className="ico">{ico}</span><span className={SHORT[name] ? 'full has-short' : 'full'}>{name}</span>{SHORT[name] && <span className="short" aria-hidden="true">{SHORT[name]}</span>}</Link>
        ))}
      </nav>
      <main className="main" key={path.split('/').slice(0, 3).join('/')}>
        <UpdateBanner />
        {ready ? <Screen /> : <div className="muted">Loading…</div>}
      </main>
    </div>
  );
}
