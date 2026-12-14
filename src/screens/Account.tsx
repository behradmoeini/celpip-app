import { useEffect, useRef, useState, type FormEvent } from 'react';
import {
  useAccount, signIn, signUp, signOut, signInWithGoogle, resetPassword, changePassword, deleteAccount, syncNow,
  serviceConfig, googleButton, dataOwner,
} from '../lib/account';
import { isNative } from '../lib/tts';
import { Head, Busy, Instruction, navigate } from '../ui/common';
import { hasGemini } from '../lib/ai';
import { wasAsked } from '../lib/firstRun';

type Mode = 'in' | 'up' | 'reset';

function RecoveryCode({ code, onDone }: { code: string; onDone: () => void }) {
  const [copied, setCopied] = useState(false);
  return (
    <div className="card" style={{ borderColor: 'var(--warn)' }}>
      <h2>Save your recovery code</h2>
      <p className="muted small">This service does not send email. If you forget your password, this code is the only way to set a new one. It is shown once; keep it somewhere safe.</p>
      <div className="code" data-testid="recovery">{code}</div>
      <div className="row" style={{ marginTop: 10 }}>
        <button className="btn" onClick={() => { navigator.clipboard?.writeText(code).then(() => setCopied(true)).catch(() => undefined); }}>{copied ? 'Copied' : 'Copy'}</button>
        <button className="btn primary" onClick={onDone}>I saved it</button>
      </div>
    </div>
  );
}

function SignedOut({ onRecovery, onSignedIn, first, onSkip }: { onRecovery: (code: string, fresh?: boolean) => void; onSignedIn: () => void; first?: boolean; onSkip?: () => void }) {
  const acc = useAccount();
  const [mode, setMode] = useState<Mode>('in');
  const [email, setEmail] = useState(dataOwner() || '');
  const [password, setPassword] = useState('');
  const [recovery, setRecovery] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const [google, setGoogle] = useState<string | null>(null);
  const gref = useRef<HTMLDivElement>(null);
  const owner = dataOwner();

  const run = async (job: () => Promise<void>) => {
    setBusy(true); setErr('');
    try { await job(); } catch (e) { setErr((e as Error).message || 'Something went wrong.'); } finally { setBusy(false); }
  };

  useEffect(() => { if (!isNative) serviceConfig().then((c) => setGoogle(c.googleClientId)); }, []);
  useEffect(() => {
    if (google && gref.current) googleButton(gref.current, google, (credential) => { void run(async () => { await signInWithGoogle(credential); onSignedIn(); }); });
  }, [google]);

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const addr = email.trim().toLowerCase();
    if (owner && owner !== addr && !confirm(`This device holds the practice data of ${owner}. Signing in as ${addr} removes it from this device (it stays in that account if it was synced). Continue?`)) return;
    void run(async () => {
      if (mode === 'in') { await signIn(addr, password); onSignedIn(); }
      else if (mode === 'up') onRecovery(await signUp(addr, password), true);
      else onRecovery(await resetPassword(addr, recovery, password));
    });
  };

  return (
    <>
      {acc.notice && <div className="card tight"><span className="small">{acc.notice}</span></div>}
      {first && <Instruction>Sign in, or create an account, to keep your practice and use it on any device.</Instruction>}
      <div className="card">
        <div className="seg" role="tablist">
          <button type="button" role="tab" aria-selected={mode === 'in'} className={mode === 'in' ? 'on' : ''} onClick={() => { setMode('in'); setErr(''); }}>Sign in</button>
          <button type="button" role="tab" aria-selected={mode === 'up'} className={mode === 'up' ? 'on' : ''} onClick={() => { setMode('up'); setErr(''); }}>Create account</button>
        </div>
        <form onSubmit={submit}>
          <label htmlFor="acc-email">Email</label>
          <input id="acc-email" type="text" inputMode="email" autoComplete="email" autoCapitalize="none" spellCheck={false} value={email} onChange={(e) => setEmail(e.target.value)} required />
          {mode === 'reset' && <>
            <label htmlFor="acc-code">Recovery code</label>
            <input id="acc-code" type="text" autoComplete="off" autoCapitalize="characters" spellCheck={false} placeholder="XXXXX-XXXXX-XXXXX-XXXXX" value={recovery} onChange={(e) => setRecovery(e.target.value)} required />
          </>}
          <label htmlFor="acc-pw">{mode === 'in' ? 'Password' : mode === 'up' ? 'Password (at least 8 characters)' : 'New password (at least 8 characters)'}</label>
          <input id="acc-pw" type="password" autoComplete={mode === 'in' ? 'current-password' : 'new-password'} minLength={mode === 'in' ? undefined : 8} value={password} onChange={(e) => setPassword(e.target.value)} required />
          {err && <div className="err small" role="alert" style={{ marginTop: 8 }}>{err}</div>}
          <div className="row" style={{ marginTop: 14 }}>
            <button className="btn primary" type="submit" disabled={busy}>{mode === 'in' ? 'Sign in' : mode === 'up' ? 'Create account' : 'Set new password'}</button>
            {mode === 'in' && <button className="btn" type="button" onClick={() => { setMode('reset'); setErr(''); }}>Forgot password</button>}
            {busy && <Busy text="One moment…" />}
          </div>
        </form>
        {google && <div style={{ marginTop: 16 }}><div className="muted small" style={{ marginBottom: 8 }}>or</div><div ref={gref} /></div>}
      </div>
      {first && (
        <p className="small" style={{ margin: '14px 2px 0' }}>
          <button type="button" className="link" onClick={onSkip}>Continue without an account</button>
          <span className="muted"> Your practice then stays on this device only. You can sign in later.</span>
        </p>
      )}
      {!first && (
        <div className="card">
          <h2>What an account does</h2>
          <p className="muted small">
            Without an account everything stays on this device and the whole app works. With an account your attempts, feedback, scores, vocabulary progress,
            generated practice content and settings are also kept online, so they follow you to another phone or browser and survive a reinstall.
            Practice already on this device is added to the account when you sign in.
          </p>
          <p className="muted small">Your AI keys and your voice recordings are never uploaded. Use any email address, a Gmail address included; it is not verified and no email is sent.</p>
        </div>
      )}
    </>
  );
}

function SignedIn() {
  const acc = useAccount();
  const s = acc.session!;
  const [panel, setPanel] = useState<'' | 'pw' | 'del'>('');
  const [cur, setCur] = useState('');
  const [next, setNext] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const [newCode, setNewCode] = useState('');

  const run = async (job: () => Promise<void>) => {
    setBusy(true); setErr('');
    try { await job(); } catch (e) { setErr((e as Error).message || 'Something went wrong.'); } finally { setBusy(false); }
  };
  const status =
    acc.status === 'syncing' ? 'Syncing…'
      : acc.status === 'offline' ? 'Offline. Changes are kept on this device and sent when the connection is back.'
        : acc.status === 'error' ? `Sync problem: ${acc.error}`
          : s.lastSync ? `Synced ${new Date(s.lastSync).toLocaleString()}` : 'Not synced yet';

  if (newCode) return <RecoveryCode code={newCode} onDone={() => setNewCode('')} />;
  return (
    <>
      <div className="card">
        <h2>Signed in</h2>
        <div data-testid="acc-email">{s.email}</div>
        <div className={`small ${acc.status === 'error' ? 'err' : 'muted'}`} style={{ marginTop: 6 }} data-testid="acc-status">{status}</div>
        {acc.notice && <div className="small muted" style={{ marginTop: 6 }}>{acc.notice}</div>}
        <div className="row" style={{ marginTop: 12 }}>
          <button className="btn" disabled={acc.status === 'syncing'} onClick={() => { void syncNow(); }}>Sync now</button>
          <button className="btn" disabled={busy} onClick={() => { void run(signOut); }}>Sign out</button>
        </div>
        <p className="muted small" style={{ marginTop: 10 }}>
          Sync runs by itself when the app opens, when you come back to it and shortly after you finish something.
          Signing out leaves your practice data on this device. AI keys and recordings stay on the device and are not synced.
        </p>
      </div>

      <div className="card">
        <h2>Password and account</h2>
        <div className="row">
          <button className="btn" onClick={() => { setPanel(panel === 'pw' ? '' : 'pw'); setErr(''); setCur(''); setNext(''); }}>{s.hasPassword ? 'Change password' : 'Set a password'}</button>
          <button className="btn danger" onClick={() => { setPanel(panel === 'del' ? '' : 'del'); setErr(''); setCur(''); }}>Delete account</button>
        </div>
        {panel === 'pw' && (
          <form onSubmit={(e) => { e.preventDefault(); void run(async () => { setNewCode(await changePassword(cur, next)); setPanel(''); }); }}>
            {s.hasPassword && <><label htmlFor="pw-cur">Current password</label>
              <input id="pw-cur" type="password" autoComplete="current-password" value={cur} onChange={(e) => setCur(e.target.value)} required /></>}
            <label htmlFor="pw-new">New password (at least 8 characters)</label>
            <input id="pw-new" type="password" autoComplete="new-password" minLength={8} value={next} onChange={(e) => setNext(e.target.value)} required />
            <p className="muted small">Other devices are signed out, and you get a new recovery code.</p>
            <button className="btn primary" type="submit" disabled={busy}>Save password</button>
          </form>
        )}
        {panel === 'del' && (
          <form onSubmit={(e) => { e.preventDefault(); if (confirm('Delete the account and its online copy? This cannot be undone. The practice data on this device stays.')) void run(() => deleteAccount(cur)); }}>
            {s.hasPassword && <><label htmlFor="del-pw">Password</label>
              <input id="del-pw" type="password" autoComplete="current-password" value={cur} onChange={(e) => setCur(e.target.value)} required /></>}
            <p className="muted small">Removes the account and everything stored online for it. What is on this device stays until you erase it in Settings.</p>
            <button className="btn danger" type="submit" disabled={busy}>Delete account</button>
          </form>
        )}
        {err && <div className="err small" role="alert" style={{ marginTop: 8 }}>{err}</div>}
        {busy && <Busy text="One moment…" />}
      </div>
    </>
  );
}

/** `first`: shown by itself as the first page of the app, before anything else (see App). */
export function Account({ first, onSkip }: { first?: boolean; onSkip?: () => void }) {
  const acc = useAccount();
  // Opened as the first page: once signed in, go on into the app instead of staying on this page.
  const began = useRef(false);
  if (first) began.current = true;
  const [recovery, setRecovery] = useState('');
  const [fresh, setFresh] = useState(false);
  // A new account goes on to the AI key set-up once the recovery code is saved, unless this device has a key or was asked already.
  const saved = () => {
    setRecovery('');
    if (fresh && !hasGemini() && !wasAsked('key')) navigate('/setup'); else if (began.current) navigate('/');
    setFresh(false);
  };
  return (
    <>
      <Head title={first ? 'Sign in or create an account' : 'Account'} />
      {recovery ? <RecoveryCode code={recovery} onDone={saved} />
        : acc.session ? <SignedIn />
          : <SignedOut first={first} onSkip={onSkip} onSignedIn={() => { if (began.current) navigate('/'); }}
            onRecovery={(code, isNew) => { setFresh(!!isNew); setRecovery(code); }} />}
    </>
  );
}
