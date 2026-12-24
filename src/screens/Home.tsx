import { useState } from 'react';
import { useStore, saveProfile, saveSettings, streak, minutesLastDays, dayKey } from '../lib/store';
import { nextActions, quickPick, readiness, vocabStats } from '../lib/coach';
import { unratedSpeaking } from '../lib/evaluate';
import { hasGemini, testGemini } from '../lib/ai';
import { vocab } from '../lib/content';
import { Link, Head, Instruction, Points, NextButton, navigate } from '../ui/common';
import { isNative } from '../lib/tts';
import { syncOn } from '../lib/sync';
import { useAccount } from '../lib/account';
import { Landing } from './Landing';
import { wasAsked, markAsked } from '../lib/firstRun';
import { Cloud, CloudOff, CloudAlert, RefreshCw, CircleUser } from 'lucide-react';

const KEY_PAGE = 'https://aistudio.google.com/api-keys';

/** What a Gemini key turns on. Shown when offering the key and again, as a warning, when it is declined. */
const WITH_KEY = [
  'Speaking: every recording is rated from the audio itself, with a level estimate, a word-for-word transcript and one thing to change next time.',
  'Writing: every response gets a level estimate and line-by-line corrections.',
  'New material: fresh Listening and Reading parts and new Writing and Speaking tasks whenever you want them.',
];
const WITHOUT_KEY = [
  'No rating and no transcript for your Speaking recordings. You can only replay them and check yourself against a list.',
  'No level estimate and no corrections for your Writing.',
  'No new material once you have used the tests and tasks that come with the app.',
  'Coach cannot find your weakest Speaking and Writing areas, because nothing is rated.',
];

/** First-run step: help the person create a Gemini API key and save it. Declining shows what will be missing first. */
export function KeySetup({ onDone: after }: { onDone: () => void }) {
  // Answered once (saved or declined), the key page is not shown again by itself.
  const onDone = () => { markAsked('key'); after(); };
  const { settings } = useStore();
  const acc = useAccount();
  const [key, setKey] = useState(settings.geminiKey);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const [ok, setOk] = useState(false);
  const [warn, setWarn] = useState(false);
  const save = async () => {
    const k = key.trim();
    if (!k) { setErr('Paste the key first.'); return; }
    setBusy(true); setErr('');
    saveSettings({ geminiKey: k });
    try { await testGemini(); setOk(true); }
    catch (e) {
      // A key that does not work must not stay saved: the app would offer AI features that then fail.
      saveSettings({ geminiKey: '' });
      setErr(`The key did not work: ${(e as Error).message}`);
    } finally { setBusy(false); }
  };
  const title = 'Set-up: AI feedback';
  if (ok) {
    return (
      <>
        <Head title={title} right={<NextButton onClick={onDone} />} />
        <Instruction>The key works. AI feedback is on.</Instruction>
        <Points items={['The key is saved on this device only. You can change or remove it in Settings at any time.', 'Click NEXT to continue.']} />
      </>
    );
  }
  if (warn) {
    return (
      <>
        <Head title={title} right={<NextButton onClick={() => setWarn(false)} label="Set it up" />} />
        <Instruction>Without a key, this is what you will miss:</Instruction>
        <Points items={WITHOUT_KEY} />
        <p>Timers, recording, all the tests that come with the app, the answer keys and vocabulary still work. You can add a key later in Settings.</p>
        <div className="row" style={{ marginTop: 14 }}>
          <button className="btn primary" onClick={() => setWarn(false)}>Set up the key now</button>
          <button className="btn" onClick={onDone}>Continue without AI feedback</button>
        </div>
      </>
    );
  }
  return (
    <>
      <Head title={title} right={<NextButton onClick={save} disabled={busy} label="Save" />} />
      <Instruction>Turn on AI feedback with your own Google Gemini key. It takes about two minutes.</Instruction>
      <Points items={WITH_KEY} />
      <div className="well">
        <ol style={{ margin: '0 0 12px', paddingLeft: 20, lineHeight: '26px' }}>
          <li>Open <a href={KEY_PAGE} target="_blank" rel="noreferrer"><b style={{ color: 'inherit' }}>Google AI Studio: API keys</b></a> and sign in with your Google account.</li>
          <li>Click <b>Create API key</b>, then copy the key it shows.</li>
          <li>Paste the key here and click <b>Save</b>.</li>
        </ol>
        <div className="row">
          <a className="btn" href={KEY_PAGE} target="_blank" rel="noreferrer">Open Google AI Studio ↗</a>
          <input className="grow" style={{ width: 'auto', minWidth: 180 }} type="password" value={key} placeholder="Paste your Gemini API key" autoComplete="off"
            onChange={(e) => { setKey(e.target.value); setErr(''); }} aria-label="Gemini API key" />
          <button className="btn primary" disabled={busy} onClick={save}>{busy ? 'Checking…' : 'Save'}</button>
        </div>
        {err && <div className="err" style={{ marginTop: 8 }}>{err}</div>}
        <p className="muted small" style={{ margin: '12px 0 0' }}>
          The key stays on this device and is sent only to Google, never to us. Google decides what its free tier allows; on the free tier, what you submit
          (including recordings) may be used to improve Google's products.
        </p>
      </div>
      <div className="row between">
        <button className="link" onClick={() => setWarn(true)}>I do not want to set this up now</button>
        {!acc.session && <Link to="/account">Sign in or create an account</Link>}
      </div>
    </>
  );
}

function Scores({ onDone }: { onDone: () => void }) {
  const [s, setS] = useState({ L: '', R: '', W: '', S: '' });
  const [next, setNext] = useState('');
  const done = (skip: boolean) => {
    const n = (v: string) => Math.max(1, Math.min(12, Math.round(Number(v))));
    const have = !skip && [s.L, s.R, s.W, s.S].every((v) => v !== '' && !Number.isNaN(Number(v)));
    saveProfile({ onboarded: true, ...(have ? { scores: { L: n(s.L), R: n(s.R), W: n(s.W), S: n(s.S) } } : {}), ...(next && !skip ? { nextTest: next } : {}) });
    onDone();
  };
  return (
    <>
      <Head title="Set-up: your last result" right={<NextButton onClick={() => done(false)} label="Save" />} />
      <Instruction>Enter the scores from your last CELPIP test, if you have them. They decide what the app puts first.</Instruction>
      <div className="well">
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
        <p className="muted small" style={{ margin: '12px 0 0' }}>They stay on this device unless you sign in to sync.{syncOn
          && <> They are also sent to our server with your practice activity. <a href="privacy.html" target="_blank" rel="noreferrer">Privacy</a></>}</p>
      </div>
      <div className="row">
        <button className="btn primary" onClick={() => done(false)}>Save</button>
        <button className="btn" onClick={() => done(true)}>I have not taken the test yet</button>
      </div>
    </>
  );
}

/** The key step on its own, for someone who skipped it at the start (#/setup). */
export function Setup() {
  return <KeySetup onDone={() => navigate('/')} />;
}

export function Home() {
  const { profile, attempts, days, srs, settings } = useStore();
  const acc = useAccount();
  // After the sign-in page (App): the Gemini key if none is set and it was not asked yet, then the last scores.
  const [keyDone, setKeyDone] = useState(() => hasGemini() || wasAsked('key'));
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
  // Someone who has not signed in sees what the site has, not set-up questions. A device that already holds practice
  // (set up earlier, or signed out) keeps its own home page.
  const guest = !acc.session && !(isNative && wasAsked('account'));
  if (guest && !profile.onboarded) return <Landing />;
  if (!keyDone && !guest) return <KeySetup onDone={() => { setKeyDone(true); window.scrollTo(0, 0); }} />;
  if (!profile.onboarded) return <Scores onDone={() => window.scrollTo(0, 0)} />;
  const sections: [string, string, string, 'L' | 'R' | 'W' | 'S', string][] = [
    ['/listening', 'Listening', '6 parts · 38 questions · about 47 minutes', 'L', '%'],
    ['/reading', 'Reading', '4 parts · 38 questions · 43 minutes', 'R', '%'],
    ['/writing', 'Writing', '2 tasks · 53 minutes', 'W', ''],
    ['/speaking', 'Speaking', '8 tasks · about 20 minutes', 'S', ''],
  ];
  const more: [string, string, string][] = ([
    ['/exam', 'Exam mode', 'The full test or one section in test order, with no pause and no going back'],
    ['/vocab', 'Vocabulary', `Paraphrase, strength and attitude decks${due ? ` · ${due} cards due` : ''}`],
    ['/coach', 'Coach', 'Your weakest cells, the error log and every past attempt'],
    ['/playbook', 'Playbook', 'What the research says about reaching level 12, by skill'],
    ['/drive', 'Drive mode', 'Audio only, hands-free'],
    ['/settings', 'Settings', 'AI keys, models, practice options, your scores and your data'],
  ] as [string, string, string][]).filter((m) => isNative || m[0] !== '/drive');
  return (
    <>
      <Head title="CELPIP Coach - Practice Home" right={
        <>
          <span className="timeleft">Streak: <b>{st} day{st === 1 ? '' : 's'}</b> Today: <b>{today} min</b> This week: <b>{week} min</b></span>
          <Link to="/account" className={`pill ${acc.session ? (acc.status === 'error' ? 'bad' : 'good') : 'info'}`}>
            {!acc.session ? <><CircleUser aria-hidden /> Sign in</>
              : acc.status === 'syncing' ? <><RefreshCw aria-hidden /> Syncing…</>
                : acc.status === 'offline' ? <><CloudOff aria-hidden /> Offline</>
                  : acc.status === 'error' ? <><CloudAlert aria-hidden /> Sync problem</>
                    : <><Cloud aria-hidden /> Synced</>}
          </Link>
        </>
      } />

      {!hasGemini() && (
        <div className="well row between">
          <span><b>AI feedback is off.</b> Your Speaking and Writing are not rated, and no new tests can be made.</span>
          <Link to="/setup" className="btn primary">Set up AI feedback</Link>
        </div>
      )}

      <Instruction>Choose a section to practise. Target: level 12 in every skill{daysLeft !== null && daysLeft >= 0 ? `. ${daysLeft} days to your test` : ''}.</Instruction>
      <div className="tablewrap">
        <table className="plain">
          <thead><tr><th>Section</th><th className="wideonly">Format</th><th>In practice</th><th>Last test</th><th /></tr></thead>
          <tbody>
            {sections.map(([to, name, format, k, unit]) => (
              <tr key={to}>
                <td><Link to={to}><b style={{ color: 'inherit' }}>{name}</b></Link></td>
                <td className="wideonly">{format}</td>
                <td>{r[k] === null ? '—' : `${r[k]}${unit}`}</td>
                <td>{r.last ? r.last[k] : '—'}</td>
                <td style={{ textAlign: 'right' }}><Link to={to} className="btn primary next">Start</Link></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="muted small" style={{ marginTop: 8 }}>Listening and Reading show accuracy; level 12 means about 97% (37–38 of 38). Writing and Speaking show AI estimates of your level.</p>

      <h2>Suggested now</h2>
      <Link to={quick.route} className="tile">
        <div className="row between"><span className="t">{quick.title}</span><span className="muted small">{quick.minutes} min</span></div>
        <div className="s">{quick.why}</div>
      </Link>
      {acts.map((a) => (
        <Link key={a.route} to={a.route} className="tile">
          <div className="row between"><span className="t">{a.title}</span><span className="muted small">{a.minutes} min</span></div>
          <div className="s">{a.why}</div>
        </Link>
      ))}

      <h2>More</h2>
      {more.map(([to, name, what]) => (
        <Link key={to} to={to} className="tile"><span className="t">{name}</span><div className="s">{what}</div></Link>
      ))}

      {unrated > 0 && hasGemini() && (
        <p style={{ marginTop: 18 }}><b>{unrated} recording{unrated === 1 ? '' : 's'} not rated yet</b>{isNative ? ' (for example from drive mode)' : ''}. <Link to="/coach">Rate them in Coach</Link>.</p>
      )}
    </>
  );
}
