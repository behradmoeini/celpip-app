// Two "devices" (separate browser profiles) against a local copy of the account service.
// Run with `npm run test:sync` (builds the app against a local service, starts both, runs this file). Needs Playwright.
const { chromium } = require('playwright');
const fs = require('fs'); const path = require('path'); const assert = require('assert');
const APP = process.env.APP_URL || 'http://127.0.0.1:4173/'; const STORE = process.env.LOCAL_STORE_DIR;
const email = `e2e-${Date.now().toString(36)}@example.invalid`; const email2 = `e2e2-${Date.now().toString(36)}@example.invalid`;
const pw = 'correct horse 42'; let n = 0;
const ok = (name) => console.log(`ok ${++n} ${name}`);
const serverDoc = (mail) => { const f = fs.readdirSync(STORE).map((x) => JSON.parse(fs.readFileSync(path.join(STORE, x), 'utf8'))).find((d) => d.email === mail); return f; };

(async () => {
  const b = await chromium.launch();
  const errs = [];
  const device = async (name, size) => {
    const ctx = await b.newContext({ viewport: size, serviceWorkers: 'block' });
    const p = await ctx.newPage();
    p.on('pageerror', (e) => errs.push(`${name}: ${e.message.slice(0, 200)}`));
    p.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource|ERR_/.test(m.text())) errs.push(`${name} console: ${m.text().slice(0, 200)}`); });
    p.dialogs = []; p.answer = true;
    p.on('dialog', (d) => { p.dialogs.push(d.message()); if (d.type() === 'prompt') d.accept(p.promptText || ''); else if (p.answer) d.accept(); else d.dismiss(); });
    p.go = async (hash) => { await p.goto(`${APP}#${hash}`); await p.waitForTimeout(350); };
    p.attempts = async () => { await p.go('/settings'); return Number(/Attempts logged (\d+)/.exec(await p.locator('main').innerText())[1]); };
    p.status = () => p.getByTestId('acc-status').innerText();
    p.sync = async () => { await p.go('/account'); await p.getByRole('button', { name: 'Sync now' }).click(); await p.waitForFunction(() => /^Synced/.test(document.querySelector('[data-testid=acc-status]')?.textContent || ''), null, { timeout: 15000 }); await p.waitForTimeout(200); };
    return p;
  };
  const A = await device('A', { width: 412, height: 915 });
  const B = await device('B', { width: 1280, height: 800 });

  // --- device A: local use first, without an account ---
  await A.go('/');
  // Without an account everything can be looked at; no sign-in or set-up page comes first.
  assert.ok(await A.getByRole('heading', { name: 'What is here' }).isVisible());
  assert.equal(await A.locator('#acc-email').count(), 0, 'the first page does not ask to sign in');
  // Starting something asks to sign in, over the blurred screen, and nothing starts behind it.
  const gated = async (hash, button) => {
    await A.go(hash);
    if (button) await A.getByRole('button', { name: button, exact: true }).click();
    await A.getByRole('heading', { name: 'Sign in to start' }).waitFor({ timeout: 5000 });
    assert.equal(await A.locator('.locked .behind[inert]').count(), 1);
    assert.equal(await A.getByText('Time remaining').count(), 0, `${hash}: no timer runs before signing in`);
  };
  await gated('/reading/R-s1-p1', 'Next'); await gated('/listening/L-s1-p1', 'Next'); await gated('/speaking/S-t3-01', 'Next');
  await gated('/exam', 'Start'); await gated('/vocab/run'); await gated('/shadow');
  await A.go('/reading/R-s1-p1'); await A.getByRole('button', { name: 'Next', exact: true }).click();
  await A.getByRole('button', { name: 'Not now, go back' }).click();
  assert.ok(await A.getByText('Reading Part 1 Instructions').isVisible());
  ok('without an account: the site is open, starting a test asks to sign in');
  const exp = { app: 'celpip-coach', version: 1, settings: {}, profile: { onboarded: true, target: 12, scores: { L: 9, R: 10, W: 8, S: 8 } },
    attempts: [1, 2, 3].map((i) => ({ id: `imp${i}`, kind: 'reading', ref: 'R-s1-p1', ts: Date.now() - i * 60000, secs: 300, mode: 'quick', part: 1, answers: [{ q: 'q1', picked: 0, correct: i !== 2, qtype: 'detail' }] })),
    generated: {}, srs: { 'v-001': { due: 1, interval: 1, ease: 2.3, reps: 1, lapses: 0 } }, days: { '2026-12-10': 600 } };
  await A.go('/settings'); A.promptText = JSON.stringify(exp);
  await A.getByRole('button', { name: 'Import pasted text' }).click(); await A.waitForTimeout(300);
  assert.equal(await A.attempts(), 3);
  await A.locator('input[type=password]').first().fill('SECRET-GEMINI-KEY-123'); await A.waitForTimeout(100);
  ok('device A has local practice and an API key, no account');

  // --- account creation ---
  await A.go('/'); assert.match(await A.locator('a.pill').innerText(), /Sign in/);
  await A.locator('a.pill').click(); await A.waitForTimeout(300);
  await A.screenshot({ path: `${process.env.SHOTS || require('os').tmpdir()}/account-signed-out.png` });
  await A.getByRole('button', { name: 'Create an account' }).click();
  await A.locator('#acc-email').fill(email); await A.locator('#acc-pw').fill('short');
  await A.getByRole('button', { name: 'Create account' }).last().click(); await A.waitForTimeout(400);
  assert.equal(fs.existsSync(STORE) ? fs.readdirSync(STORE).length : 0, 0, 'short password must not create an account');
  await A.locator('#acc-pw').fill(pw);
  await A.getByRole('button', { name: 'Create account' }).last().click();
  await A.getByTestId('recovery').waitFor({ timeout: 15000 });
  const recovery = await A.getByTestId('recovery').innerText();
  assert.match(recovery, /^(\w{5}-){3}\w{5}$/);
  await A.screenshot({ path: `${process.env.SHOTS || require('os').tmpdir()}/account-recovery.png` });
  await A.getByRole('button', { name: 'I saved it' }).click();
  await A.waitForFunction(() => /^Synced/.test(document.querySelector('[data-testid=acc-status]')?.textContent || ''), null, { timeout: 15000 });
  assert.equal(await A.getByTestId('acc-email').innerText(), email);
  await A.screenshot({ path: `${process.env.SHOTS || require('os').tmpdir()}/account-signed-in.png` });
  let doc = serverDoc(email);
  assert.equal(doc.data.attempts.length, 3); assert.equal(doc.data.profile.scores.R, 10); assert.equal(doc.data.days['2026-12-10'], 600);
  const raw = JSON.stringify(doc);
  assert.ok(!raw.includes('SECRET-GEMINI-KEY') && !/geminiKey|anthropicKey/.test(raw), 'API keys must never reach the server');
  assert.ok(!raw.includes(pw), 'the password is not stored in the clear');
  ok('sign-up: recovery code shown, local practice uploaded, keys and password not on the server');

  // --- device B: wrong password, then sign in and receive everything ---
  // Signing in at the start of a test: the test then starts, without losing the page.
  await B.go('/reading/R-s1-p1'); await B.getByRole('button', { name: 'Next', exact: true }).click(); await B.locator('#acc-email').waitFor();
  await B.locator('#acc-email').fill(email); await B.locator('#acc-pw').fill('wrong password');
  await B.getByRole('button', { name: 'Sign in' }).last().click();
  await B.getByRole('alert').waitFor(); assert.match(await B.getByRole('alert').innerText(), /Wrong email or password/);
  await B.locator('#acc-pw').fill(pw);
  await B.getByRole('button', { name: 'Sign in' }).last().click();
  await B.getByRole('button', { name: 'Start now' }).click();
  await B.getByText('Time remaining').waitFor({ timeout: 5000 }); assert.equal(await B.locator('.locked').count(), 0);
  await B.reload(); // leaves the part unfinished
  // The home page then shows the key page, because this device has no key.
  await B.go('/');
  await B.getByText('Turn on AI feedback').waitFor({ timeout: 15000 });
  await B.getByRole('button', { name: 'I do not want to set this up now' }).click();
  await B.getByRole('button', { name: 'Continue without AI feedback' }).click();
  await B.go('/account');
  await B.waitForFunction(() => /^Synced/.test(document.querySelector('[data-testid=acc-status]')?.textContent || ''), null, { timeout: 15000 });
  assert.equal(await B.attempts(), 3);
  assert.equal(await B.locator('input[type=password]').first().inputValue(), '', 'the API key of device A must not appear on device B');
  await B.go('/'); assert.equal(await B.getByText('Turn on AI feedback').count(), 0); assert.match(await B.locator('a.pill').innerText(), /Synced/);
  await B.screenshot({ path: `${process.env.SHOTS || require('os').tmpdir()}/account-home-desktop.png` });
  ok('device B: wrong password refused; sign-in brings attempts and profile, not the key');

  // --- B deletes an attempt and changes a setting; A changes something else at the same time ---
  await B.go('/history/imp2'); await B.getByRole('button', { name: 'Delete' }).click(); await B.waitForTimeout(300);
  await B.go('/settings'); await B.getByLabel(/hide the question text/).uncheck();
  await A.go('/settings'); await A.locator('input[type=date]').fill('2027-02-20'); await A.waitForTimeout(100);
  await B.sync(); await A.sync(); await B.sync();
  assert.equal(await A.attempts(), 2); assert.equal(await B.attempts(), 2);
  assert.equal(await A.getByLabel(/hide the question text/).isChecked(), false);
  assert.equal(await B.locator('input[type=date]').inputValue(), '2027-02-20');
  assert.equal(await A.locator('input[type=password]').first().inputValue(), 'SECRET-GEMINI-KEY-123', 'the local key survives a merge');
  doc = serverDoc(email);
  assert.deepEqual(doc.data.attempts.map((a) => a.id).sort(), ['imp1', 'imp3']); assert.ok(doc.data.del.imp2);
  const revSettled = doc.rev;
  await A.sync(); await B.sync(); await A.sync();
  assert.equal(serverDoc(email).rev, revSettled, 'once both devices agree, syncing again must not write');
  ok('changes on both devices merge; a deleted attempt stays deleted; repeat syncs write nothing');

  // --- automatic sync after a change (no button), and at start-up on the other device ---
  await B.go('/settings'); await B.locator('input[type=range]').fill('1.2');
  await B.waitForTimeout(Number(process.env.SYNC_QUIET_MS || 30000) + 2500);
  assert.equal(serverDoc(email).data.settings.ttsRate, 1.2);
  await A.go('/settings'); await A.reload(); await A.waitForTimeout(4000); // the app is opened again on device A
  assert.match(await A.locator('main').innerText(), /1\.20×/);
  ok('a change is uploaded by itself within seconds and another device picks it up when it opens');

  // --- offline: changes wait on the device ---
  await A.context().route('**/api/rpc', (r) => r.abort());
  await A.go('/settings'); await A.locator('input[type=range]').fill('0.9');
  await A.go('/account'); await A.getByRole('button', { name: 'Sync now' }).click(); await A.waitForTimeout(800);
  assert.match(await A.status(), /^Offline/);
  await A.context().unroute('**/api/rpc');
  await A.sync(); assert.equal(serverDoc(email).data.settings.ttsRate, 0.9);
  ok('offline is reported, the change waits and is sent when the connection is back');

  // --- session survives a reload ---
  await A.reload(); await A.waitForTimeout(600); await A.go('/account');
  assert.equal(await A.getByTestId('acc-email').innerText(), email);
  ok('still signed in after a reload');

  // --- another person signs in on device B ---
  await B.go('/account'); await B.getByRole('button', { name: 'Sign out' }).click(); await B.locator('#acc-email').waitFor();
  assert.equal(await B.attempts(), 2, 'signing out keeps the practice on the device');
  await B.go('/account'); await B.getByRole('button', { name: 'Create an account' }).click();
  await B.locator('#acc-email').fill(email2); await B.locator('#acc-pw').fill(pw);
  B.answer = false; await B.getByRole('button', { name: 'Create account' }).last().click(); await B.waitForTimeout(500);
  assert.match(B.dialogs.at(-1), /holds the practice data of/); assert.equal(fs.readdirSync(STORE).length, 1, 'declining the warning creates nothing');
  B.answer = true; await B.getByRole('button', { name: 'Create account' }).last().click();
  await B.getByTestId('recovery').waitFor({ timeout: 15000 }); await B.getByRole('button', { name: 'I saved it' }).click();
  await B.waitForFunction(() => /^Synced/.test(document.querySelector('[data-testid=acc-status]')?.textContent || ''), null, { timeout: 15000 });
  assert.equal(await B.attempts(), 0);
  assert.equal(serverDoc(email2).data.attempts.length, 0, "the first account's practice must not leak into the second account");
  assert.equal(serverDoc(email).data.attempts.length, 2);
  ok('a second account on the same device starts empty and the first account is untouched');

  // --- forgotten password: recovery code ---
  await B.go('/account'); await B.getByRole('button', { name: 'Sign out' }).click(); await B.locator('#acc-email').waitFor();
  await B.locator('#acc-email').fill(email); await B.getByRole('button', { name: 'Forgot password' }).click();
  await B.locator('#acc-code').fill(recovery); await B.locator('#acc-pw').fill('a brand new password');
  await B.getByRole('button', { name: 'Set new password' }).click();
  await B.getByTestId('recovery').waitFor({ timeout: 15000 });
  assert.notEqual(await B.getByTestId('recovery').innerText(), recovery);
  await B.getByRole('button', { name: 'I saved it' }).click();
  await B.waitForFunction(() => /^Synced/.test(document.querySelector('[data-testid=acc-status]')?.textContent || ''), null, { timeout: 15000 });
  assert.equal(await B.attempts(), 2);
  ok('recovery code sets a new password and brings the data back');

  // --- device A still has the old session: it is signed out, data stays ---
  await A.go('/account'); await A.getByRole('button', { name: 'Sync now' }).click(); await A.locator('#acc-email').waitFor({ timeout: 10000 });
  assert.match(await A.locator('main').innerText(), /You were signed out/);
  assert.equal(await A.attempts(), 2);
  ok('the other device is signed out after the password change and keeps its data');

  // --- delete account ---
  await B.go('/account'); await B.getByRole('button', { name: 'Delete account' }).click();
  await B.locator('#del-pw').fill('a brand new password'); await B.getByRole('button', { name: 'Delete account' }).last().click();
  await B.locator('#acc-email').waitFor({ timeout: 10000 });
  assert.equal(serverDoc(email), undefined); assert.equal(await B.attempts(), 2);
  ok('deleting the account removes the online copy and leaves the device copy');

  assert.deepEqual(errs, [], 'no page errors');
  ok('no page errors on either device');
  await b.close();
  console.log(`all ${n} browser checks passed`);
})().catch((e) => { console.error('FAILED:', e.message); process.exit(1); });
