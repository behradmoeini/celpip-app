// End-to-end check of the account service.
//   node test/api.test.mjs                 -> starts a local copy with folder storage and tests it
//   node test/api.test.mjs https://host    -> tests a deployed copy (creates one throwaway account and deletes it)
import assert from 'node:assert/strict';
import { randomBytes } from 'node:crypto';
import os from 'node:os';
import path from 'node:path';
import { promises as fs } from 'node:fs';

let base = process.argv[2];
let server;
if (!base) {
  process.env.LOCAL_STORE_DIR = await fs.mkdtemp(path.join(os.tmpdir(), 'cc-api-'));
  process.env.SESSION_SECRET = 'test';
  const { start } = await import('./local-server.mjs');
  server = await start(8791);
  base = 'http://127.0.0.1:8791';
}
const url = `${base.replace(/\/$/, '')}/api/rpc`;
const call = async (op, body = {}, token) => {
  const r = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) }, body: JSON.stringify({ op, ...body }) });
  return { status: r.status, cors: r.headers.get('access-control-allow-origin'), ...(await r.json()) };
};
const email = `check-${randomBytes(6).toString('hex')}@example.invalid`;
const pw = randomBytes(9).toString('base64url');
let n = 0;
const step = async (name, fn) => { await fn(); n += 1; console.log(`ok ${n} ${name}`); };
let token, recovery;

try {
  await step('health', async () => {
    const r = await fetch(url); const j = await r.json();
    assert.equal(r.status, 200); assert.equal(j.ok, true); assert.equal(r.headers.get('access-control-allow-origin'), '*');
  });
  await step('preflight', async () => {
    const r = await fetch(url, { method: 'OPTIONS', headers: { Origin: 'https://example.org', 'Access-Control-Request-Method': 'POST', 'Access-Control-Request-Headers': 'authorization,content-type' } });
    assert.equal(r.status, 204); assert.match(r.headers.get('access-control-allow-headers') || '', /Authorization/i);
  });
  await step('rejects bad input', async () => {
    assert.equal((await call('signup', { email: 'nope', password: pw })).status, 400);
    assert.equal((await call('signup', { email, password: 'short' })).status, 400);
    assert.equal((await call('whatever')).status, 400);
    assert.equal((await call('constructor')).status, 400);
    assert.equal((await call('pull')).status, 401);
    assert.equal((await call('pull', {}, 'abc.def')).status, 401);
  });
  await step('sign up', async () => {
    const r = await call('signup', { email: `  ${email.toUpperCase()} `, password: pw });
    assert.equal(r.status, 200); assert.equal(r.user.email, email); assert.match(r.recovery, /^(\w{5}-){3}\w{5}$/);
    token = r.token; recovery = r.recovery;
    assert.equal((await call('signup', { email, password: pw })).status, 409);
  });
  await step('sign in', async () => {
    assert.equal((await call('login', { email, password: `${pw}x` })).status, 401);
    assert.equal((await call('login', { email: 'nobody@example.invalid', password: pw })).status, 401);
    const r = await call('login', { email, password: pw });
    assert.equal(r.status, 200); assert.ok(r.token);
  });
  await step('empty pull', async () => {
    const r = await call('pull', {}, token);
    assert.equal(r.status, 200); assert.equal(r.rev, 0); assert.equal(r.data, null);
  });
  await step('push and pull', async () => {
    const r = await call('push', { base: 0, data: { attempts: [{ id: 'a1' }], note: 'سلام' } }, token);
    assert.equal(r.status, 200); assert.equal(r.rev, 1);
    const p = await call('pull', { rev: 0 }, token);
    assert.equal(p.rev, 1); assert.deepEqual(p.data, { attempts: [{ id: 'a1' }], note: 'سلام' });
    assert.equal((await call('pull', { rev: 1 }, token)).same, true);
  });
  await step('stale push is refused with the current copy', async () => {
    const r = await call('push', { base: 0, data: { attempts: [] } }, token);
    assert.equal(r.status, 409); assert.equal(r.rev, 1); assert.equal(r.data.attempts[0].id, 'a1');
    assert.equal((await call('push', { base: 1, data: [1] }, token)).status, 400);
    assert.equal((await call('push', { base: 1, data: { big: 'x'.repeat(3_600_000) } }, token)).status, 413);
  });
  await step('two writers: exactly one wins', async () => {
    const [a, b] = await Promise.all([call('push', { base: 1, data: { w: 'a' } }, token), call('push', { base: 1, data: { w: 'b' } }, token)]);
    assert.deepEqual([a.status, b.status].sort(), [200, 409]);
    const p = await call('pull', {}, token);
    assert.equal(p.rev, 2); assert.equal(p.data.w, a.status === 200 ? 'a' : 'b');
  });
  await step('change password ends old sessions', async () => {
    assert.equal((await call('password', { current: 'wrong-one', password: `${pw}2` }, token)).status, 401);
    const r = await call('password', { current: pw, password: `${pw}2` }, token);
    assert.equal(r.status, 200); assert.notEqual(r.recovery, recovery);
    assert.equal((await call('pull', {}, token)).status, 401);
    token = r.token; recovery = r.recovery;
    assert.equal((await call('pull', {}, token)).rev, 2);
  });
  await step('reset with the recovery code', async () => {
    assert.equal((await call('reset', { email, recovery: 'AAAAA-AAAAA-AAAAA-AAAAA', password: `${pw}3` })).status, 401);
    const r = await call('reset', { email, recovery: recovery.toLowerCase().replace(/-/g, ' '), password: `${pw}3` });
    assert.equal(r.status, 200);
    assert.equal((await call('login', { email, password: `${pw}2` })).status, 401);
    assert.equal((await call('login', { email, password: `${pw}3` })).status, 200);
    assert.equal((await call('reset', { email, recovery, password: `${pw}4` })).status, 401); // a code works once
    token = r.token;
  });
  await step('google sign-in refuses a made-up credential', async () => {
    const r = await call('google', { credential: 'not-a-real-token' });
    assert.ok(r.status === 400 || r.status === 401);
  });
  await step('delete account', async () => {
    assert.equal((await call('delete', { password: 'wrong-one' }, token)).status, 401);
    assert.equal((await call('delete', { password: `${pw}3` }, token)).deleted, true);
    assert.equal((await call('pull', {}, token)).status, 401);
    assert.equal((await call('login', { email, password: `${pw}3` })).status, 401);
    token = null;
  });
  console.log(`all ${n} checks passed against ${base}`);
} finally {
  if (token) await call('delete', { password: `${pw}3` }, token).catch(() => undefined);
  server?.close();
}
