import { useRef, useState } from 'react';
import { useUpdate, checkForUpdate, restartNow, installApk } from '../lib/update';
import { useStore, saveSettings, saveProfile, exportData, importData, wipeAll, DEFAULT_SETTINGS } from '../lib/store';
import { testGemini, testClaude } from '../lib/ai';
import { allListening, allReading, allSpeaking, allWriting, vocab, shadow } from '../lib/content';
import { isNative } from '../lib/tts';
import { Head, Busy, Link } from '../ui/common';
import { useAccount } from '../lib/account';
import { PLAY } from '../lib/build';
import { useAds, openPrivacyOptions } from '../lib/ads-state';

const OFFICIAL = [
  ['Free official practice tests (two full tests)', 'https://www.celpip.ca/free-practice-tests/'],
  ['Score comparison chart', 'https://www.celpip.ca/prepare-for-celpip/score-comparison-chart/'],
  ['Performance standards for Writing and Speaking (PDF)', 'https://www.celpip.ca/wp-content/uploads/2023/05/CELPIP-Performance-Standards.pdf'],
  ['Level descriptors (PDF)', 'https://www.celpip.ca/wp-content/uploads/2026/05/CELPIP-Level-Descriptors-May2026.pdf'],
  ['Test taker guidebook (PDF)', 'https://www.celpip.ca/wp-content/uploads/2026/07/Guidebook-CELPIP-Test-Takers-July-2026.pdf'],
];

export function Settings() {
  const upd = useUpdate();
  const acc = useAccount();
  const { settings, profile, attempts, generated } = useStore();
  const [msg, setMsg] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState('');
  const file = useRef<HTMLInputElement>(null);
  const test = async (which: 'gemini' | 'claude') => {
    setBusy(which); setMsg({ ...msg, [which]: '' });
    try { setMsg({ ...msg, [which]: await (which === 'gemini' ? testGemini() : testClaude()) }); }
    catch (e) { setMsg({ ...msg, [which]: (e as Error).message }); } finally { setBusy(''); }
  };
  const doExport = async (keys: boolean) => {
    const json = exportData(keys);
    const name = `celpip-coach-${new Date().toISOString().slice(0, 10)}.json`;
    if (isNative) {
      // The Android WebView cannot save a file from a page: write it to the app cache and hand it to the system share sheet.
      try {
        const { Filesystem, Directory, Encoding } = await import('@capacitor/filesystem');
        const { Share } = await import('@capacitor/share');
        const w = await Filesystem.writeFile({ path: name, data: json, directory: Directory.Cache, encoding: Encoding.UTF8 });
        await Share.share({ title: 'CELPIP Coach backup', files: [w.uri] });
        setMsg({ ...msg, data: 'Backup file handed to the share sheet.' });
      } catch (e) {
        if (/cancel/i.test((e as Error).message || '')) return;
        try { await navigator.clipboard.writeText(json); setMsg({ ...msg, data: 'Sharing a file failed, so the data was copied to the clipboard instead.' }); }
        catch { setMsg({ ...msg, data: 'Could not share or copy the data.' }); }
      }
      return;
    }
    const blob = new Blob([json], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = name;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  };
  const doPaste = async () => {
    const text = prompt('Paste the exported data here');
    if (!text) return;
    try { await importData(text); setMsg({ ...msg, data: 'Imported.' }); } catch (e) { setMsg({ ...msg, data: (e as Error).message }); }
  };
  const doImport = async (f?: File) => {
    if (!f) return;
    try { await importData(await f.text()); setMsg({ ...msg, data: 'Imported.' }); } catch (e) { setMsg({ ...msg, data: (e as Error).message }); }
  };
  const model = (k: keyof typeof settings.models, label: string) => (
    <div>
      <label>{label}</label>
      <input type="text" value={settings.models[k]} onChange={(e) => saveSettings({ models: { ...settings.models, [k]: e.target.value.trim() } })} spellCheck={false} />
    </div>
  );
  const scores = profile.scores || { L: 0, R: 0, W: 0, S: 0 };
  return (
    <>
      <Head title="Settings" back="/more" backNarrow />

      <div className="card">
        <h2>Account</h2>
        <div className="row between">
          <span className="small">{acc.session ? `Signed in as ${acc.session.email}. Your practice is synced to your account.` : 'Not signed in. Sign in to keep your practice online and use it on another device.'}</span>
          <Link to="/account" className="btn">{acc.session ? 'Manage' : 'Sign in'}</Link>
        </div>
      </div>

      <div className="card">
        <h2>AI keys</h2>
        <p className="muted small">Keys are stored only on this device and sent only to the provider. They are never part of your account or its online copy. Without keys everything except AI feedback and generation still works.</p>
        <label>Gemini API key: speech feedback from the audio, transcripts, generation, illustrations</label>
        <div className="row">
          <input className="grow" style={{ width: 'auto' }} type="password" value={settings.geminiKey} placeholder="from aistudio.google.com" onChange={(e) => saveSettings({ geminiKey: e.target.value.trim() })} autoComplete="off" />
          <button className="btn" disabled={!settings.geminiKey || !!busy} onClick={() => test('gemini')}>Test</button>
        </div>
        {busy === 'gemini' && <Busy text="Testing…" />}{msg.gemini && <div className="small">{msg.gemini}</div>}
        <label>Anthropic API key (optional): writing feedback and content generation with Claude</label>
        <div className="row">
          <input className="grow" style={{ width: 'auto' }} type="password" value={settings.anthropicKey} placeholder="from platform.claude.com" onChange={(e) => saveSettings({ anthropicKey: e.target.value.trim() })} autoComplete="off" />
          <button className="btn" disabled={!settings.anthropicKey || !!busy} onClick={() => test('claude')}>Test</button>
        </div>
        {busy === 'claude' && <Busy text="Testing…" />}{msg.claude && <div className="small">{msg.claude}</div>}
        <p className="muted small" style={{ marginTop: 10 }}>
          Restrict the Gemini key to the Gemini API. On Gemini's free tier, what you submit (including recordings) may be used to improve Google's products; on the paid tier it is not.
          Claude does not accept audio, so speaking feedback always uses Gemini.
        </p>
      </div>

      <div className="card">
        <h2>Models</h2>
        <div className="grid g2 stack">
          {model('rater', 'Speaking rater and text fallback (Gemini)')}
          {model('transcribe', 'Transcript (Gemini)')}
          {model('writer', 'Writing feedback and generation (Claude)')}
          {model('tts', 'Speech for generated listening (Gemini)')}
          {model('image', 'Illustrations (Gemini)')}
        </div>
        <button className="btn small" style={{ marginTop: 10 }} onClick={() => saveSettings({ models: DEFAULT_SETTINGS.models })}>Reset to defaults</button>
      </div>

      <div className="card">
        <h2>Practice</h2>
        <label className="check"><input type="checkbox" checked={settings.hideStems} onChange={(e) => saveSettings({ hideStems: e.target.checked })} /> Listening Parts 1–3: hide the question text (as in the real test)</label>
        <label className="check" style={{ marginTop: 10 }}><input type="checkbox" checked={settings.hdVoices} onChange={(e) => saveSettings({ hdVoices: e.target.checked })} /> Generated listening: use Gemini voices when a part has one or two speakers</label>
        <label>Device voice speed (drive mode, generated listening): {settings.ttsRate.toFixed(2)}×</label>
        <input type="range" min={0.8} max={1.3} step={0.05} value={settings.ttsRate} onChange={(e) => saveSettings({ ttsRate: +e.target.value })} style={{ width: '100%' }} />
      </div>

      <div className="card">
        <h2>Your last official scores</h2>
        <div className="grid g4">
          {(['L', 'R', 'W', 'S'] as const).map((k) => (
            <div key={k}><label>{{ L: 'Listening', R: 'Reading', W: 'Writing', S: 'Speaking' }[k]}</label>
              <input type="number" min={1} max={12} value={scores[k] || ''} onChange={(e) => saveProfile({ scores: { ...scores, [k]: Math.max(0, Math.min(12, +e.target.value)) } })} /></div>
          ))}
        </div>
        <label>Next test date</label>
        <input type="date" value={profile.nextTest || ''} onChange={(e) => saveProfile({ nextTest: e.target.value })} style={{ maxWidth: 220 }} />
      </div>

      <div className="card">
        <h2>Content on this device</h2>
        <div className="small">
          Listening parts {allListening().length} ({generated.listening.length} generated) · Reading parts {allReading().length} ({generated.reading.length} generated) ·
          Speaking prompts {allSpeaking().length} · Writing prompts {allWriting().length} · Vocabulary cards {vocab.length} · Shadowing lines {shadow.length} · Attempts logged {attempts.length}
        </div>
        <p className="muted small" style={{ marginTop: 8 }}>
          All bundled material is original and written to the format of the official samples. Nothing is copied from CELPIP tests. No third-party material, this included, has been validated against live test difficulty; use the official free tests as your reference point.
        </p>
      </div>

      <div className="card">
        <h2>Official material</h2>
        {OFFICIAL.map(([t, u]) => <div key={u}><a href={u} target="_blank" rel="noreferrer">{t}</a></div>)}
        <p className="muted small" style={{ marginTop: 8 }}>CELPIP is a trademark of Paragon Testing Enterprises. This app is independent and not affiliated with or endorsed by them.</p>
      </div>

      {PLAY && <PlayCard />}

      {!PLAY && <div className="card">
        <h2>Updates</h2>
        <p className="muted small">The app checks for updates when it opens and when you come back to it. New content and fixes download by themselves; a new app version asks you to confirm the install.</p>
        <div className="small" style={{ margin: '8px 0' }}>
          This build: <b>{upd.current || '—'}</b>{upd.nativeInstalled ? ` · app ${upd.nativeInstalled}` : ''}
          {upd.latest && <> · latest: <b>{upd.latest}</b></>}
          {upd.checkedAt && <span className="muted"> · checked {new Date(upd.checkedAt).toLocaleTimeString()}</span>}
        </div>
        <div className="row">
          <button className="btn" disabled={upd.status === 'checking' || upd.status === 'downloading' || upd.status === 'installing'} onClick={() => checkForUpdate(true)}>
            {upd.status === 'checking' ? 'Checking…' : upd.status === 'downloading' ? 'Downloading…' : 'Check now'}
          </button>
          {upd.status === 'ready' && <button className="btn primary" onClick={restartNow}>{isNative ? 'Restart with the update' : 'Reload'}</button>}
          {upd.status === 'native' && <button className="btn primary" onClick={installApk}>Install app {upd.nativeLatest}</button>}
        </div>
        {upd.status === 'current' && <div className="muted small" style={{ marginTop: 6 }}>Up to date.</div>}
        {upd.status === 'error' && <div className="err">Update check failed: {upd.error}</div>}
      </div>}

      <div className="card">
        <h2>Data</h2>
        <div className="row">
          <button className="btn" onClick={() => doExport(false)}>Export (without keys)</button>
          <button className="btn" onClick={() => doExport(true)}>Export with keys</button>
          <button className="btn" onClick={() => file.current?.click()}>Import file</button>
          <button className="btn" onClick={doPaste}>Import pasted text</button>
          <input ref={file} type="file" accept="application/json" hidden onChange={(e) => doImport(e.target.files?.[0])} />
          <button className="btn danger" onClick={() => { if (confirm(acc.session ? 'Delete all attempts, recordings, generated content, settings and keys on this device and sign out? The online copy in your account stays; delete the account on the Account page to remove that too.' : 'Delete all attempts, recordings, generated content, settings and keys on this device?')) wipeAll(); }}>Erase everything</button>
        </div>
        {msg.data && <div className="small" style={{ marginTop: 6 }}>{msg.data}</div>}
        <p className="muted small" style={{ marginTop: 8 }}>Exports contain attempts, feedback, generated content and progress. Recordings stay on the device. {isNative ? 'Android app.' : 'Web app.'} Version 1.4.</p>
      </div>
    </>
  );
}

/** Google Play build: updates come from the store; privacy options for ads when consent rules require them. */
function PlayCard() {
  const ads = useAds();
  return (
    <div className="card">
      <h2>Updates and ads</h2>
      <p className="muted small">This app is updated through Google Play. Ads keep it free; they appear only on menu screens and between practice sessions, never during a timed part, in exam mode or in drive mode.</p>
      {ads.privacyOptions && <button className="btn" style={{ marginTop: 8 }} onClick={() => { void openPrivacyOptions(); }}>Privacy options</button>}
    </div>
  );
}
