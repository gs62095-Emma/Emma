// 英檢小書單字冒險：班級、名單、大頭照、開放書本、排行榜（Cloudflare Worker + D1，綁定名稱 DB）
// 程式裡沒有任何密碼：老師密碼第一次由老師自己在網站上設定，只存雜湊值。
const SCHEMA = [
  'CREATE TABLE IF NOT EXISTS config(k TEXT PRIMARY KEY, v TEXT)',
  'CREATE TABLE IF NOT EXISTS classes(id TEXT PRIMARY KEY, code TEXT NOT NULL, open INTEGER NOT NULL)',
  'CREATE TABLE IF NOT EXISTS students(cls TEXT, key TEXT, name TEXT, photo TEXT, state TEXT, state_t INTEGER DEFAULT 0, PRIMARY KEY(cls,key))',
  'CREATE TABLE IF NOT EXISTS events(id TEXT PRIMARY KEY, cls TEXT, key TEXT, week TEXT, pts INTEGER, page TEXT, stars INTEGER, fill REAL, zone TEXT, boss REAL)',
  'CREATE INDEX IF NOT EXISTS ev_cls ON events(cls, week)',
  'CREATE TABLE IF NOT EXISTS inbox(id TEXT PRIMARY KEY, cls TEXT, name TEXT, kind TEXT, value INTEGER)',
  'CREATE TABLE IF NOT EXISTS fails(ip TEXT, hour INTEGER, n INTEGER, PRIMARY KEY(ip,hour))',
];
const CORS = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Methods': 'POST,OPTIONS', 'Access-Control-Allow-Headers': 'content-type' };
const J = (o, s = 200) => new Response(JSON.stringify(o), { status: s, headers: { 'content-type': 'application/json', 'cache-control': 'no-store', ...CORS } });
class E extends Error {}
const bad = m => { throw new E(m); };
const enc = new TextEncoder();
const hex = b => [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join('');
async function hmac(secret, msg) {
  const k = await crypto.subtle.importKey('raw', enc.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  return hex(await crypto.subtle.sign('HMAC', k, enc.encode(msg)));
}
async function pbk(pass, salt) {
  const k = await crypto.subtle.importKey('raw', enc.encode(pass), 'PBKDF2', false, ['deriveBits']);
  return hex(await crypto.subtle.deriveBits({ name: 'PBKDF2', salt: enc.encode(salt), iterations: 100000, hash: 'SHA-256' }, k, 256));
}
const conf = async (db, k) => (await db.prepare('SELECT v FROM config WHERE k=?').bind(k).first())?.v;
async function secret(db) {
  await db.prepare('INSERT OR IGNORE INTO config VALUES(?,?)').bind('secret', crypto.randomUUID() + crypto.randomUUID()).run();
  return conf(db, 'secret');
}
// 台灣時間的本週一
const weekKey = () => { const d = new Date(Date.now() + 8 * 3600e3); d.setUTCDate(d.getUTCDate() - (d.getUTCDay() + 6) % 7); return d.toISOString().slice(0, 10); };
const lc = n => String(n || '').trim().replace(/\s+/g, ' ').toLowerCase();
const cleanName = n => { const s = String(n || '').replace(/[<>&"'`\\]/g, '').trim().replace(/\s+/g, ' ').slice(0, 20); return s; };
const cleanCls = n => String(n || '').toUpperCase().replace(/[^A-Z0-9\u4e00-\u9fff_-]/g, '').slice(0, 12);
const photoOk = p => typeof p === 'string' && p.length < 60000 && /^data:image\/(jpeg|webp|png);base64,[A-Za-z0-9+/=]+$/.test(p);
const num = (x, lo, hi) => { const n = Number(x); return Number.isFinite(n) && n >= lo && n <= hi ? n : null; };

// 密碼／通關碼猜太多次就先擋一小時
async function guard(db, ip, max) {
  const h = Math.floor(Date.now() / 3600e3);
  const r = await db.prepare('SELECT n FROM fails WHERE ip=? AND hour=?').bind(ip, h).first();
  if (r && r.n >= max) bad('locked');
  return async () => { await db.prepare('INSERT INTO fails VALUES(?,?,1) ON CONFLICT(ip,hour) DO UPDATE SET n=n+1').bind(ip, h).run(); await db.prepare('DELETE FROM fails WHERE hour<?').bind(h - 1).run(); };
}
const getClass = (db, id) => db.prepare('SELECT * FROM classes WHERE id=?').bind(cleanCls(id)).first();
const classToken = async (db, c) => hmac(await secret(db), 'class|' + c.id + '|' + c.code);
async function teacherToken(db) { return hmac(await secret(db), 'teacher|' + await conf(db, 'pass') + '|' + Math.floor(Date.now() / 86400e3)); }
async function needTeacher(db, b) { if (!await conf(db, 'pass') || b.t !== await teacherToken(db)) bad('teacher'); }
async function needStudent(db, b) {
  const c = await getClass(db, b.cls); if (!c || b.token !== await classToken(db, c)) bad('code');
  const s = await db.prepare('SELECT key,name,state,state_t FROM students WHERE cls=? AND key=?').bind(c.id, lc(b.name)).first();
  if (!s) bad('name');
  return [c, s];
}
async function board(db, cls, week) {
  const where = week ? 'cls=?1 AND week=?2' : 'cls=?1';
  const args = week ? [cls, week] : [cls];
  const q = sql => db.prepare(sql).bind(...args).all().then(r => r.results);
  const [st, pts, stars, fill, boss] = await Promise.all([
    db.prepare('SELECT key,name FROM students WHERE cls=?').bind(cls).all().then(r => r.results),
    q(`SELECT key, SUM(pts) v FROM events WHERE ${where} GROUP BY key`),
    q(`SELECT key, SUM(v) v FROM (SELECT key, page, MAX(stars) v FROM events WHERE ${where} AND page IS NOT NULL GROUP BY key, page) GROUP BY key`),
    q(`SELECT key, page, MIN(fill) v FROM events WHERE ${where} AND fill IS NOT NULL GROUP BY key, page`),
    q(`SELECT key, zone, MIN(boss) v FROM events WHERE ${where} AND boss IS NOT NULL GROUP BY key, zone`),
  ]);
  const rows = Object.fromEntries(st.map(s => [s.key, { n: s.name, coins: 0, stars: 0, fill: {}, boss: {} }]));
  pts.forEach(r => { if (rows[r.key]) rows[r.key].coins = Math.floor((r.v || 0) / 100); });
  stars.forEach(r => { if (rows[r.key]) rows[r.key].stars = r.v || 0; });
  fill.forEach(r => { if (rows[r.key]) rows[r.key].fill[r.page] = r.v; });
  boss.forEach(r => { if (rows[r.key]) rows[r.key].boss[r.zone] = r.v; });
  return Object.values(rows);
}

const ACT = {
  async classes(db) { return { classes: (await db.prepare('SELECT id FROM classes ORDER BY id').all()).results.map(r => r.id) }; },
  async join(db, b, ip) {
    const fail = await guard(db, ip, 30), c = await getClass(db, b.cls);
    if (!c || String(b.code || '').trim().toUpperCase() !== c.code) { await fail(); bad('code'); }
    return { token: await classToken(db, c) };
  },
  async login(db, b) {
    const [c, s] = await needStudent(db, b);
    const r = (await db.prepare('SELECT name,photo FROM students WHERE cls=? ORDER BY key').bind(c.id).all()).results;
    return { name: s.name, open: c.open, roster: r.map(x => ({ n: x.name, photo: x.photo || '' })), state: s.state ? JSON.parse(s.state) : null, stateT: s.state_t };
  },
  async sync(db, b) {
    const [c, s] = await needStudent(db, b), week = weekKey(), stmts = [];
    for (const e of (Array.isArray(b.events) ? b.events : []).slice(0, 40)) {
      if (!e || typeof e.id !== 'string' || e.id.length > 60) continue;
      const page = /^\d{1,2}-\d{1,2}$/.test(e.page) ? e.page : null, zone = /^[A-Z]$/.test(e.zone) ? e.zone : null;
      // 事件的週次用發生時間算，離線後補傳不會算錯週
      const at = num(e.at, Date.now() - 30 * 86400e3, Date.now() + 3600e3) || Date.now();
      const d = new Date(at + 8 * 3600e3); d.setUTCDate(d.getUTCDate() - (d.getUTCDay() + 6) % 7);
      stmts.push(db.prepare('INSERT OR IGNORE INTO events VALUES(?,?,?,?,?,?,?,?,?,?)').bind(
        c.id + '|' + s.key + '|' + e.id, c.id, s.key, d.toISOString().slice(0, 10) || week,
        Math.round(num(e.pts, 0, 20000) || 0), page, Math.round(num(e.stars, 0, 3) || 0),
        page ? num(e.fill, 5, 36000) : null, zone, zone ? num(e.boss, 5, 36000) : null));
    }
    if (stmts.length) await db.batch(stmts);
    const t = num(b.stateT, 1, Date.now() + 3600e3);
    if (b.state && t && t > s.state_t) {
      const text = JSON.stringify(b.state);
      if (text.length < 60000) await db.prepare('UPDATE students SET state=?, state_t=? WHERE cls=? AND key=?').bind(text, t, c.id, s.key).run();
    }
    return { open: c.open };
  },
  async board(db, b) { const [c] = await needStudent(db, b); return { week: await board(db, c.id, weekKey()), all: await board(db, c.id), since: weekKey() }; },
  async send(db, b) {
    const [c, s] = await needStudent(db, b);
    if (typeof b.id !== 'string' || b.id.length !== 9 || !['coin', 'doll'].includes(b.kind)) bad('bad');
    await db.prepare('INSERT OR IGNORE INTO inbox VALUES(?,?,?,?,?)').bind(b.id, c.id, s.name, b.kind, Math.round(num(b.value, 0, 8000) || 0)).run();
    return {};
  },
  async status(db) { return { setup: !!await conf(db, 'pass') }; },
  async setup(db, b) {
    if (await conf(db, 'pass')) bad('exists');
    const p = String(b.pass || ''); if (p.length < 4 || p.length > 40) bad('short');
    const salt = crypto.randomUUID();
    await db.prepare('INSERT OR IGNORE INTO config VALUES(?,?)').bind('salt', salt).run();
    await db.prepare('INSERT OR IGNORE INTO config VALUES(?,?)').bind('pass', await pbk(p, await conf(db, 'salt'))).run();
    return { t: await teacherToken(db) };
  },
  async tlogin(db, b, ip) {
    const fail = await guard(db, ip, 10), allFail = await guard(db, '*', 60);
    const h = await conf(db, 'pass');
    if (!h || await pbk(String(b.pass || ''), await conf(db, 'salt')) !== h) { await fail(); await allFail(); bad('pass'); }
    return { t: await teacherToken(db) };
  },
  async tpass(db, b) {
    await needTeacher(db, b);
    const p = String(b.pass || ''); if (p.length < 4 || p.length > 40) bad('short');
    await db.prepare('UPDATE config SET v=? WHERE k=?').bind(await pbk(p, await conf(db, 'salt')), 'pass').run();
    return { t: await teacherToken(db) };
  },
  async tget(db, b) {
    await needTeacher(db, b);
    const cs = (await db.prepare('SELECT * FROM classes ORDER BY id').all()).results;
    const ss = (await db.prepare('SELECT cls,name,photo FROM students ORDER BY cls,key').all()).results;
    return { classes: cs.map(c => ({ id: c.id, code: c.code, open: c.open, students: ss.filter(s => s.cls === c.id).map(s => ({ n: s.name, photo: s.photo || '' })) })) };
  },
  async tclass(db, b) {
    await needTeacher(db, b);
    const id = cleanCls(b.id); if (!id) bad('bad');
    const old = await getClass(db, id);
    const abc = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    const rnd = () => [...crypto.getRandomValues(new Uint8Array(6))].map(x => abc[x % 32]).join('');
    let code = b.code == null ? old?.code || rnd() : String(b.code).trim().toUpperCase().slice(0, 12);
    if (code.length < 4) bad('short');
    const open = b.open == null ? old?.open ?? Number(b.openDefault || 0) : Math.round(num(b.open, 0, 2 ** 30) || 0);
    await db.prepare('INSERT INTO classes VALUES(?1,?2,?3) ON CONFLICT(id) DO UPDATE SET code=?2, open=?3').bind(id, code, open).run();
    return { id, code, open };
  },
  async tdelclass(db, b) {
    await needTeacher(db, b); const id = cleanCls(b.id);
    await db.batch(['classes WHERE id', 'students WHERE cls', 'events WHERE cls', 'inbox WHERE cls'].map(w => db.prepare(`DELETE FROM ${w}=?`).bind(id)));
    return {};
  },
  async tstudents(db, b) {
    await needTeacher(db, b);
    const c = await getClass(db, b.cls); if (!c) bad('bad');
    const stmts = [];
    for (const x of (Array.isArray(b.add) ? b.add : []).slice(0, 80)) {
      const n = cleanName(x && x.n); if (!n) continue;
      stmts.push(db.prepare('INSERT INTO students(cls,key,name,photo) VALUES(?1,?2,?3,?4) ON CONFLICT(cls,key) DO UPDATE SET name=?3, photo=COALESCE(?4,photo)')
        .bind(c.id, lc(n), n, photoOk(x.photo) ? x.photo : null));
    }
    if (b.del) for (const t of ['students', 'events']) stmts.push(db.prepare(`DELETE FROM ${t} WHERE cls=? AND key=?`).bind(c.id, lc(b.del)));
    if (stmts.length) await db.batch(stmts);
    return { n: stmts.length };
  },
  async tboard(db, b) { await needTeacher(db, b); const id = cleanCls(b.cls); return { week: await board(db, id, weekKey()), all: await board(db, id), since: weekKey() }; },
  async tinbox(db, b) { await needTeacher(db, b); return { items: (await db.prepare('SELECT id,name,kind,value FROM inbox WHERE cls=?').bind(cleanCls(b.cls)).all()).results }; },
  async tack(db, b) {
    await needTeacher(db, b);
    const ids = (Array.isArray(b.ids) ? b.ids : []).slice(0, 200);
    if (ids.length) await db.batch(ids.map(i => db.prepare('DELETE FROM inbox WHERE id=?').bind(String(i))));
    return {};
  },
};

let ready = false;
export default {
  async fetch(req, env) {
    if (req.method === 'OPTIONS') return new Response(null, { headers: CORS });
    if (req.method !== 'POST') return J({ ok: true, name: 'vocab-sync', v: 1 });
    try {
      if (!ready) { await env.DB.batch(SCHEMA.map(s => env.DB.prepare(s))); ready = true; }
      const text = await req.text(); if (text.length > 3e6) return J({ ok: false, error: 'big' }, 413);
      let b; try { b = JSON.parse(text); } catch { return J({ ok: false, error: 'bad' }, 400); }
      const f = Object.hasOwn(ACT, b.a) ? ACT[b.a] : null; if (!f) return J({ ok: false, error: 'bad' }, 400);
      return J({ ok: true, ...await f(env.DB, b, req.headers.get('cf-connecting-ip') || 'local') });
    } catch (e) {
      if (e instanceof E) return J({ ok: false, error: e.message });
      console.log(e.stack || e);
      return J({ ok: false, error: 'server' }, 500);
    }
  },
};
