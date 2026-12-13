// Cloudflare Worker：長頸鹿學習王國 跨裝置同步（KV 版）
// 綁定：KV 命名空間，變數名稱 KV。無密碼，依學生資料原本的鍵名同步，以較新時間為準。
const NS_OK = new Set(['gy12:', 'g3:', 'sea4:', 'g5:', 'g6_']);
const CORS = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Methods': 'POST,OPTIONS', 'Access-Control-Allow-Headers': 'content-type' };
const J = (o, s = 200) => new Response(JSON.stringify(o), { status: s, headers: { 'content-type': 'application/json', ...CORS } });
export default {
  async fetch(req, env) {
    if (req.method === 'OPTIONS') return new Response(null, { headers: CORS });
    if (req.method !== 'POST') return J({ ok: true, name: 'kingdom-sync' });
    let b; try { b = await req.json(); } catch { return J({ error: 'bad json' }, 400); }
    const ns = String(b.ns || ''); if (!NS_OK.has(ns)) return J({ error: 'bad ns' }, 400);
    const items = b.items && typeof b.items === 'object' ? b.items : {};
    const keys = Object.keys(items).slice(0, 400);
    for (const k of keys) {
      const it = items[k];
      if (!k.startsWith(ns) || k.length > 220 || !it || typeof it.v !== 'string' || it.v.length > 400000) continue;
      const t = Number(it.t) || 0, id = 'd|' + k;
      const old = await env.KV.get(id, 'json');
      if (!old || old.t < t) await env.KV.put(id, JSON.stringify({ v: it.v, t }));
    }
    const since = Number(b.since) || 0, out = {};
    let cursor;
    do {
      const l = await env.KV.list({ prefix: 'd|' + ns, cursor });
      for (const e of l.keys) {
        const o = await env.KV.get(e.name, 'json');
        if (o && o.t > since) out[e.name.slice(2)] = o;
      }
      cursor = l.list_complete ? undefined : l.cursor;
    } while (cursor);
    return J({ ok: true, items: out, now: Date.now() });
  }
};
