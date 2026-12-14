// CELPIP Coach server, step 1 of docs/SERVER-SYNC.md: the event log. Cloudflare Worker + D1, free plan
// (100k requests and 100k row writes a day; past that requests fail, nothing is billed).
//
// POST /v1/events              {"device": {"id", "platform", "version"}, "events": [{"id", "ts", "type", "ref", "data"}]}
//                              Up to 50 events a request. An event id that is already stored is skipped.
// POST /v1/forget              {"device": "<id>"}  Deletes that device and all of its events.
// GET  /v1/stats?key=<STATS_KEY>             Numbers for the owner.
// GET  /v1/device?key=<STATS_KEY>&id=<id>    The latest 500 events of one device, for support.

const ID = /^[A-Za-z0-9_-]{8,64}$/;
const TYPE = /^[a-z][a-z0-9_]{1,39}$/;
const MAX_BATCH = 50;
const MAX_BODY = 200_000;       // bytes
const MAX_DATA = 2_000;         // characters of JSON per event
const DAILY_CAP = 2_000;        // events per device per day

const today = () => new Date().toISOString().slice(0, 10);
const since = (days) => new Date(Date.now() - days * 86400e3).toISOString().slice(0, 10);

function cors(req, env) {
  const origin = req.headers.get('Origin') || '';
  const allowed = String(env.ALLOWED_ORIGINS || '').split(',').map((s) => s.trim()).filter(Boolean);
  const ok = !origin || allowed.includes(origin);
  const headers = { Vary: 'Origin' };
  if (origin && ok) {
    headers['Access-Control-Allow-Origin'] = origin;
    headers['Access-Control-Allow-Methods'] = 'POST, GET, OPTIONS';
    headers['Access-Control-Allow-Headers'] = 'Content-Type';
    headers['Access-Control-Max-Age'] = '86400';
  }
  return { ok, headers };
}

export default {
  async fetch(req, env) {
    const url = new URL(req.url);
    const c = cors(req, env);
    const reply = (body, status = 200) => (body === null
      ? new Response(null, { status, headers: c.headers })
      : Response.json(body, { status, headers: c.headers }));
    try {
      if (req.method === 'OPTIONS') return reply(null, c.ok ? 204 : 403);
      if (req.method === 'POST' && !c.ok) return reply({ error: 'origin not allowed' }, 403);
      if (req.method === 'POST' && url.pathname === '/v1/events') return reply(...await events(req, env));
      if (req.method === 'POST' && url.pathname === '/v1/forget') return reply(...await forget(req, env));
      if (req.method === 'GET' && url.pathname === '/v1/stats') return reply(...await stats(url, env));
      if (req.method === 'GET' && url.pathname === '/v1/device') return reply(...await device(url, env));
      return reply({ error: 'not found' }, 404);
    } catch (e) {
      return reply({ error: 'server error' }, 500);
    }
  },
};

async function readJson(req) {
  const text = await req.text();
  if (text.length > MAX_BODY) return null;
  try { return JSON.parse(text); } catch { return null; }
}

async function events(req, env) {
  const body = await readJson(req);
  const dev = body && body.device;
  if (!dev || !ID.test(String(dev.id || '')) || !Array.isArray(body.events)) return [{ error: 'bad request' }, 400];
  const platform = dev.platform === 'android' ? 'android' : 'web';
  const version = String(dev.version || '').slice(0, 24);
  const day = today();
  const now = Date.now();

  const rows = [];
  for (const e of body.events.slice(0, MAX_BATCH)) {
    if (!e || !ID.test(String(e.id || '')) || !TYPE.test(String(e.type || ''))) continue;
    let data = '{}';
    try { data = JSON.stringify(e.data ?? {}); } catch { /* keep {} */ }
    if (data.length > MAX_DATA) data = '{"truncated":true}';
    const ts = Number.isFinite(e.ts) && e.ts > 0 ? Math.round(e.ts) : now;
    rows.push([String(e.id), dev.id, ts, now, day, String(e.type), String(e.ref || '').slice(0, 120), version, data]);
  }
  if (!rows.length) return [{ accepted: 0 }, 200];

  const seen = await env.DB.prepare('SELECT last_day, day_events FROM devices WHERE id = ?1').bind(dev.id).first();
  const used = seen && seen.last_day === day ? seen.day_events : 0;
  if (used >= DAILY_CAP) return [{ error: 'daily limit for this device' }, 429];
  const take = rows.slice(0, DAILY_CAP - used);

  const insert = env.DB.prepare(
    'INSERT OR IGNORE INTO events (id, device_id, ts, received, day, type, ref, version, data) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9)',
  );
  await env.DB.batch([
    env.DB.prepare(
      `INSERT INTO devices (id, first_day, last_day, platform, version, day_events) VALUES (?1, ?2, ?2, ?3, ?4, ?5)
       ON CONFLICT (id) DO UPDATE SET
         day_events = CASE WHEN devices.last_day = excluded.last_day THEN devices.day_events + excluded.day_events ELSE excluded.day_events END,
         last_day = excluded.last_day, platform = excluded.platform, version = excluded.version`,
    ).bind(dev.id, day, platform, version, take.length),
    ...take.map((r) => insert.bind(...r)),
  ]);
  return [{ accepted: take.length }, 200];
}

async function forget(req, env) {
  const body = await readJson(req);
  const id = body && String(body.device || '');
  if (!ID.test(id)) return [{ error: 'bad request' }, 400];
  await env.DB.batch([
    env.DB.prepare('DELETE FROM events WHERE device_id = ?1').bind(id),
    env.DB.prepare('DELETE FROM devices WHERE id = ?1').bind(id),
  ]);
  return [{ deleted: true }, 200];
}

const allowed = (url, env) => !!env.STATS_KEY && url.searchParams.get('key') === env.STATS_KEY;

async function stats(url, env) {
  if (!allowed(url, env)) return [{ error: 'forbidden' }, 403];
  const q = (sql, ...args) => env.DB.prepare(sql).bind(...args);
  const active = 'SELECT COUNT(DISTINCT device_id) devices, COUNT(*) events FROM events WHERE day >= ?1';
  const [d1, d7, d30, total, daily, fresh, byType, attempts, minutes, exams, aiFails, appErrors, versions] = await env.DB.batch([
    q(active, since(0)),
    q(active, since(6)),
    q(active, since(29)),
    q('SELECT COUNT(*) devices FROM devices'),
    q('SELECT day, COUNT(DISTINCT device_id) devices, COUNT(*) events FROM events WHERE day >= ?1 GROUP BY day ORDER BY day', since(29)),
    q('SELECT first_day day, COUNT(*) new_devices FROM devices WHERE first_day >= ?1 GROUP BY first_day ORDER BY first_day', since(29)),
    q('SELECT type, COUNT(*) events, COUNT(DISTINCT device_id) devices FROM events WHERE day >= ?1 GROUP BY type ORDER BY events DESC', since(6)),
    q(`SELECT day, json_extract(data, '$.kind') kind, json_extract(data, '$.mode') mode, COUNT(*) attempts, COUNT(DISTINCT device_id) devices
       FROM events WHERE day >= ?1 AND type = 'attempt_saved' GROUP BY day, kind, mode ORDER BY day, kind, mode`, since(13)),
    q(`SELECT day, ROUND(SUM(json_extract(data, '$.secs')) / 60.0) minutes, COUNT(DISTINCT device_id) devices
       FROM events WHERE day >= ?1 AND type = 'activity' GROUP BY day ORDER BY day`, since(29)),
    q(`SELECT type, COUNT(*) n FROM events WHERE day >= ?1 AND type IN ('exam_started', 'exam_resumed', 'exam_finished') GROUP BY type`, since(29)),
    q(`SELECT json_extract(data, '$.who') who, json_extract(data, '$.why') why, COUNT(*) n, COUNT(DISTINCT device_id) devices
       FROM events WHERE day >= ?1 AND type = 'ai_failed' GROUP BY who, why ORDER BY n DESC`, since(6)),
    q(`SELECT version, json_extract(data, '$.screen') screen, json_extract(data, '$.msg') msg, COUNT(*) n, COUNT(DISTINCT device_id) devices
       FROM events WHERE day >= ?1 AND type = 'app_error' GROUP BY version, screen, msg ORDER BY n DESC LIMIT 50`, since(6)),
    q('SELECT platform, version, COUNT(*) devices FROM devices WHERE last_day >= ?1 GROUP BY platform, version ORDER BY devices DESC', since(6)),
  ]);
  return [{
    today: d1.results[0],
    last_7_days: d7.results[0],
    last_30_days: d30.results[0],
    devices_ever: total.results[0].devices,
    daily: daily.results,
    new_devices_daily: fresh.results,
    events_by_type_last_7_days: byType.results,
    attempts_last_14_days: attempts.results,
    minutes_practised_daily: minutes.results,
    exams_last_30_days: exams.results,
    ai_failures_last_7_days: aiFails.results,
    app_errors_last_7_days: appErrors.results,
    versions_last_7_days: versions.results,
  }, 200];
}

async function device(url, env) {
  if (!allowed(url, env)) return [{ error: 'forbidden' }, 403];
  const id = url.searchParams.get('id') || '';
  if (!ID.test(id)) return [{ error: 'bad request' }, 400];
  const [d, e] = await env.DB.batch([
    env.DB.prepare('SELECT * FROM devices WHERE id = ?1').bind(id),
    env.DB.prepare('SELECT ts, day, type, ref, version, data FROM events WHERE device_id = ?1 ORDER BY ts DESC LIMIT 500').bind(id),
  ]);
  return [{ device: d.results[0] || null, events: e.results }, 200];
}
