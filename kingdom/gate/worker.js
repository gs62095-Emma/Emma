// 長頸鹿學習王國：門禁＋管理員後台＋跨裝置同步（Cloudflare Worker，含靜態網站）
// 綁定：KV（命名空間）、ASSETS（網站檔案）；機密：ADMIN_KEY（管理員密碼，請在 Cloudflare 後台設定）
const NS_OK = new Set(['gy12:', 'g3:', 'sea4:', 'g5:', 'g6_']);
const PERMS = ['zone', 'assign', 'ink', 'activate'];
const enc = new TextEncoder(), dec = new TextDecoder();
const b64u = b => { let s = ''; new Uint8Array(b).forEach(x => { s += String.fromCharCode(x); }); return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); };
const unb64u = s => { s = s.replace(/-/g, '+').replace(/_/g, '/'); while (s.length % 4) s += '='; const r = atob(s), u = new Uint8Array(r.length); for (let i = 0; i < r.length; i++) u[i] = r.charCodeAt(i); return u; };
const J = (o, s = 200, extra = {}) => new Response(JSON.stringify(o), { status: s, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', ...extra } });
const CORS = { 'access-control-allow-origin': '*', 'access-control-allow-headers': 'content-type,authorization,x-kg-dev', 'access-control-allow-methods': 'GET,POST,OPTIONS', 'access-control-max-age': '86400' };
const cj = (o, s, extra) => J(o, s, { ...CORS, ...(extra || {}) });

async function sha(s) { return b64u(await crypto.subtle.digest('SHA-256', enc.encode(s))); }
async function hmacKey(env) { return crypto.subtle.importKey('raw', enc.encode('kg|' + (env.ADMIN_KEY || 'unset')), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign', 'verify']); }
async function signH(env, payload) { const p = b64u(enc.encode(JSON.stringify(payload))); const s = b64u(await crypto.subtle.sign('HMAC', await hmacKey(env), enc.encode(p))); return p + '.' + s; }
async function verifyH(env, tok) { try { const [p, s] = String(tok || '').split('.'); if (!p || !s) return null; if (!(await crypto.subtle.verify('HMAC', await hmacKey(env), unb64u(s), enc.encode(p)))) return null; const o = JSON.parse(dec.decode(unb64u(p))); return o.exp > Date.now() ? o : null; } catch { return null; } }

/* ECDSA 金鑰（只存在後台，網頁端只拿公鑰）用來簽「裝置授權」與「老師授權」 */
let ecCache = null;
async function ecKeys(env) {
  if (ecCache) return ecCache;
  let rec = await env.KV.get('cfg:ec', 'json');
  if (!rec) { const kp = await crypto.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign', 'verify']); rec = { priv: await crypto.subtle.exportKey('jwk', kp.privateKey), pub: await crypto.subtle.exportKey('jwk', kp.publicKey) }; await env.KV.put('cfg:ec', JSON.stringify(rec)); }
  ecCache = { pubJwk: rec.pub, priv: await crypto.subtle.importKey('jwk', rec.priv, { name: 'ECDSA', namedCurve: 'P-256' }, false, ['sign']), pub: await crypto.subtle.importKey('jwk', rec.pub, { name: 'ECDSA', namedCurve: 'P-256' }, false, ['verify']) };
  return ecCache;
}
async function signE(env, payload) { const k = await ecKeys(env), p = b64u(enc.encode(JSON.stringify(payload))); const s = b64u(await crypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, k.priv, enc.encode(p))); return p + '.' + s; }
async function verifyE(env, tok) { try { const [p, s] = String(tok || '').split('.'); if (!p || !s) return null; const k = await ecKeys(env); if (!(await crypto.subtle.verify({ name: 'ECDSA', hash: 'SHA-256' }, k.pub, unb64u(s), enc.encode(p)))) return null; const o = JSON.parse(dec.decode(unb64u(p))); return o.exp > Date.now() ? o : null; } catch { return null; } }

/* IP 比對：IPv4 全比；IPv6 比前 64 位（同一個家用／學校網段） */
function normIP(ip) {
  ip = String(ip || '').trim().toLowerCase(); if (!ip) return '';
  if (ip.indexOf(':') < 0) return ip;
  let [h, t] = ip.split('::'); const a = h ? h.split(':') : [], b = t !== undefined ? (t ? t.split(':') : []) : null;
  const full = b === null ? a : a.concat(Array(Math.max(0, 8 - a.length - b.length)).fill('0'), b);
  return 'v6:' + full.slice(0, 4).map(x => x.replace(/^0+(?=.)/, '')).join(':');
}
const clientIP = req => req.headers.get('CF-Connecting-IP') || '';
async function cfg(env) { return (await env.KV.get('cfg:main', 'json')) || { ips: [], openUntil: 0, ttlDays: 7, epoch: 1 }; }
const saveCfg = (env, c) => env.KV.put('cfg:main', JSON.stringify(c));
const netAllowed = (c, ip) => Date.now() < (c.openUntil || 0) || c.ips.some(x => x.ip === normIP(ip));

async function isAdmin(env, req) { const m = /(?:^|;\s*)kg_a=([^;]+)/.exec(req.headers.get('cookie') || ''); if (!m) return false; const o = await verifyH(env, decodeURIComponent(m[1])); return !!(o && o.role === 'admin'); }
async function bearer(env, req) { const a = req.headers.get('authorization') || ''; return a.startsWith('Bearer ') ? verifyE(env, a.slice(7)) : null; }
async function teacherOf(env, c, tok) { if (!tok || tok.k !== 't' || tok.ep !== c.epoch) return null; const t = await env.KV.get('t:' + tok.tid, 'json'); if (!t || t.disabled) return null; return t; }

async function newGrant(env, c, dev) { return signE(env, { k: 'g', dev: String(dev || '').slice(0, 40), ep: c.epoch, exp: Date.now() + (c.ttlDays || 7) * 86400000 }); }
async function newTeacherTok(env, c, t, dev) { return signE(env, { k: 't', tid: t.id, name: t.name, perms: t.perms, dev: String(dev || '').slice(0, 40), ep: c.epoch, exp: Date.now() + 400 * 86400000 }); }

async function rateLimit(env, key, max, secs) { const k = 'rl:' + key, n = +(await env.KV.get(k)) || 0; if (n >= max) return false; await env.KV.put(k, String(n + 1), { expirationTtl: secs }); return true; }
async function body(req) { try { return await req.json(); } catch { return {}; } }

const GATE_HTML = ip => `<!DOCTYPE html><html lang="zh-Hant-TW"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>長頸鹿學習王國</title><style>body{margin:0;min-height:100vh;display:flex;align-items:center;justify-content:center;background:#fff2d8;font-family:system-ui,"Noto Sans TC",sans-serif;color:#3b2416}.b{max-width:560px;margin:20px;padding:28px;background:#fff;border:4px solid #ffb703;border-radius:24px;text-align:center}h1{margin:0 0 10px}small{color:#7a5a3a;word-break:break-all}a{color:#c2410c;font-weight:700}</style></head><body><div class="b"><h1>🦒 請在學校網路使用</h1><p>這個學習網站只能在學校指定的網路（Wi-Fi）使用。</p><p>請連上學校網路後，重新整理頁面。</p><p><small>目前網路代號：${ip.replace(/[<>&]/g, '')}</small></p><p><a href="/admin/">管理員登入</a></p></div></body></html>`;

export default {
  async fetch(req, env) {
    const url = new URL(req.url), path = url.pathname;
    if (req.method === 'OPTIONS') return new Response(null, { headers: CORS });
    if (path.startsWith('/api/')) return api(req, env, url, path);
    const c = await cfg(env), ip = clientIP(req);
    const open = path === '/admin' || path.startsWith('/admin/') || path === '/kg.js' || path === '/favicon.ico';
    if (!open && !netAllowed(c, ip) && !(await isAdmin(env, req))) return new Response(GATE_HTML(normIP(ip)), { status: 403, headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store' } });
    const r = await env.ASSETS.fetch(req);
    const h = new Headers(r.headers); if (path.endsWith('sw.js') || path.endsWith('.html') || path === '/' || path.endsWith('/')) h.set('cache-control', 'no-cache');
    return new Response(r.body, { status: r.status, headers: h });
  }
};

async function api(req, env, url, path) {
  const c = await cfg(env), ip = clientIP(req);
  if (path === '/api/me') {
    const tok = await bearer(env, req), admin = await isAdmin(env, req), allowed = netAllowed(c, ip);
    const out = { ok: true, ip: normIP(ip), allowed, admin, pub: (await ecKeys(env)).pubJwk, teacher: null, revoked: false };
    if (tok && tok.k === 't') { const t = (allowed || admin) ? await teacherOf(env, c, tok) : null; if (t) out.teacher = { name: t.name, perms: t.perms }; else if (allowed || admin) out.revoked = true; }
    else if (tok && tok.k === 'g' && tok.ep !== c.epoch) out.revoked = true;
    if (allowed || admin) { const g = req.headers.get('x-kg-dev') || ''; out.grant = await newGrant(env, c, g); }
    return cj(out);
  }
  if (path === '/api/login' || path === '/api/activate') {
    if (req.method !== 'POST') return cj({ error: 'method' }, 405);
    if (!netAllowed(c, ip) && !(await isAdmin(env, req))) return cj({ error: '請連上學校網路再登入' }, 403);
    if (!(await rateLimit(env, 'login:' + normIP(ip), 15, 600))) return cj({ error: '嘗試太多次，請 10 分鐘後再試' }, 429);
    const b = await body(req), code = String(b.code || '').trim().toUpperCase().replace(/\s+/g, '');
    if (!code) return cj({ error: '請輸入邀請碼' }, 400);
    const tid = await env.KV.get('tc:' + await sha(code)); const t = tid ? await env.KV.get('t:' + tid, 'json') : null;
    if (!t || t.disabled) return cj({ error: '邀請碼不正確或已停用' }, 403);
    if (path === '/api/activate' && !t.perms.includes('activate')) return cj({ error: '這位老師沒有離線啟用的權限' }, 403);
    t.last = Date.now(); await env.KV.put('t:' + t.id, JSON.stringify(t));
    return cj({ ok: true, token: await newTeacherTok(env, c, t, b.dev), name: t.name, perms: t.perms, pub: (await ecKeys(env)).pubJwk });
  }
  if (path === '/api/sync') return sync(req, env, c, ip);
  if (path === '/api/admin/login') {
    if (req.method !== 'POST') return J({ error: 'method' }, 405);
    if (!env.ADMIN_KEY) return J({ error: '尚未設定管理員密碼（ADMIN_KEY）' }, 500);
    if (!(await rateLimit(env, 'admin:' + normIP(ip), 8, 600))) return J({ error: '嘗試太多次，請 10 分鐘後再試' }, 429);
    const b = await body(req); if (String(b.key || '') !== env.ADMIN_KEY) return J({ error: '密碼不對' }, 403);
    const tok = await signH(env, { role: 'admin', exp: Date.now() + 12 * 3600000 });
    return J({ ok: true }, 200, { 'set-cookie': 'kg_a=' + encodeURIComponent(tok) + '; Path=/; Max-Age=43200; HttpOnly; Secure; SameSite=Strict' });
  }
  if (path === '/api/admin/logout') return J({ ok: true }, 200, { 'set-cookie': 'kg_a=; Path=/; Max-Age=0; HttpOnly; Secure; SameSite=Strict' });
  if (path.startsWith('/api/admin/')) {
    if (!(await isAdmin(env, req))) return J({ error: '請先登入管理員' }, 401);
    const b = req.method === 'POST' ? await body(req) : {};
    if (path === '/api/admin/state') {
      const l = await env.KV.list({ prefix: 't:' }), teachers = [];
      for (const k of l.keys) { const t = await env.KV.get(k.name, 'json'); if (t) teachers.push({ id: t.id, name: t.name, perms: t.perms, disabled: !!t.disabled, created: t.created, last: t.last || 0 }); }
      teachers.sort((a, z) => a.created - z.created);
      return J({ ok: true, ip: normIP(ip), ips: c.ips, openUntil: c.openUntil || 0, ttlDays: c.ttlDays, epoch: c.epoch, teachers, perms: PERMS });
    }
    if (path === '/api/admin/ip/add') { const v = b.current ? normIP(ip) : normIP(b.ip); if (!v) return J({ error: '沒有 IP' }, 400); if (!c.ips.some(x => x.ip === v)) c.ips.push({ ip: v, label: String(b.label || '').slice(0, 40) || '學校網路', at: Date.now() }); await saveCfg(env, c); return J({ ok: true }); }
    if (path === '/api/admin/ip/remove') { c.ips = c.ips.filter(x => x.ip !== b.ip); await saveCfg(env, c); return J({ ok: true }); }
    if (path === '/api/admin/open') { c.openUntil = b.minutes > 0 ? Date.now() + Math.min(1440, +b.minutes) * 60000 : 0; await saveCfg(env, c); return J({ ok: true }); }
    if (path === '/api/admin/ttl') { c.ttlDays = Math.max(1, Math.min(365, Math.floor(+b.days || 7))); await saveCfg(env, c); return J({ ok: true }); }
    if (path === '/api/admin/revokeall') { c.epoch = (c.epoch || 1) + 1; await saveCfg(env, c); return J({ ok: true, epoch: c.epoch }); }
    if (path === '/api/admin/teacher/add') {
      const name = String(b.name || '').trim().slice(0, 30); if (!name) return J({ error: '請輸入老師名字' }, 400);
      const id = crypto.randomUUID().slice(0, 8), code = mkCode(), perms = (b.perms || []).filter(p => PERMS.includes(p));
      await env.KV.put('t:' + id, JSON.stringify({ id, name, perms, disabled: false, created: Date.now(), ch: await sha(code) })); await env.KV.put('tc:' + await sha(code), id);
      return J({ ok: true, id, code });
    }
    if (path === '/api/admin/teacher/update') { const t = await env.KV.get('t:' + b.id, 'json'); if (!t) return J({ error: '找不到' }, 404); if (Array.isArray(b.perms)) t.perms = b.perms.filter(p => PERMS.includes(p)); if (typeof b.disabled === 'boolean') t.disabled = b.disabled; if (b.name) t.name = String(b.name).slice(0, 30); await env.KV.put('t:' + t.id, JSON.stringify(t)); return J({ ok: true }); }
    if (path === '/api/admin/teacher/reset') { const t = await env.KV.get('t:' + b.id, 'json'); if (!t) return J({ error: '找不到' }, 404); if (t.ch) await env.KV.delete('tc:' + t.ch); const code = mkCode(); t.ch = await sha(code); await env.KV.put('tc:' + t.ch, t.id); await env.KV.put('t:' + t.id, JSON.stringify(t)); return J({ ok: true, code }); }
    if (path === '/api/admin/teacher/delete') { const t = await env.KV.get('t:' + b.id, 'json'); if (t) { if (t.ch) await env.KV.delete('tc:' + t.ch); await env.KV.delete('t:' + t.id); } return J({ ok: true }); }
    return J({ error: 'not found' }, 404);
  }
  return J({ error: 'not found' }, 404);
}
function mkCode() { const A = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789', r = crypto.getRandomValues(new Uint8Array(10)); return Array.from(r, x => A[x % A.length]).join(''); }

/* 跨裝置同步（沿用原本的 KV 格式）；需要在學校網路、或持有有效授權 */
async function sync(req, env, c, ip) {
  if (req.method !== 'POST') return cj({ ok: true, name: 'kingdom-gate', v: 3 });
  if (!netAllowed(c, ip) && !(await isAdmin(env, req))) return cj({ error: 'forbidden' }, 403);
  const b = await body(req), ns = String(b.ns || ''); if (!NS_OK.has(ns)) return cj({ error: 'bad ns' }, 400);
  const items = b.items && typeof b.items === 'object' ? b.items : {}, MAX = 15; let wrote = 0;
  for (const k of Object.keys(items)) {
    if (wrote >= MAX) break; const it = items[k];
    if (!k.startsWith(ns) || k.length > 220 || !it || typeof it.v !== 'string' || it.v.length > 400000) continue;
    const t = Number(it.t) || 0, id = 'd|' + k, old = await env.KV.getWithMetadata(id, 'json');
    const ot = old && old.value ? (old.metadata && old.metadata.t != null ? old.metadata.t : old.value.t) : -1;
    if (!old || !old.value || ot < t) await env.KV.put(id, JSON.stringify({ v: it.v, t }), { metadata: { t } });
    wrote++;
  }
  if (b.noPull) return cj({ ok: true, items: {}, now: Date.now() });
  const since = Number(b.since) || 0, after = String(b.after || ''), cand = []; let cursor;
  do { const l = await env.KV.list({ prefix: 'd|' + ns, cursor }); for (const e of l.keys) { const mt = e.metadata && e.metadata.t != null ? Number(e.metadata.t) : null; if (mt === null || mt > since || (mt === since && e.name > after)) cand.push({ name: e.name, t: mt === null ? Infinity : mt }); } cursor = l.list_complete ? undefined : l.cursor; } while (cursor);
  cand.sort((a, z) => a.t - z.t || (a.name < z.name ? -1 : 1));
  const out = {}; let n = 0, lastT = since, lastN = after, more = false;
  for (const x of cand) { if (n >= MAX) { more = true; break; } const o = await env.KV.get(x.name, 'json'); n++; if (o) out[x.name.slice(2)] = o; lastT = x.t === Infinity ? lastT : x.t; lastN = x.name; }
  return cj({ ok: true, items: out, now: Date.now(), more, next: lastT, nextAfter: lastN });
}
