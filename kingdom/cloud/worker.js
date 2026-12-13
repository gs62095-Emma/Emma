// Cloudflare Worker：長頸鹿學習王國 跨裝置同步（KV 版）
// 綁定：KV 命名空間，變數名稱 KV。無密碼，依學生資料原本的鍵名同步，以較新時間為準。
// 為避免超過免費版「每次請求最多 50 次 KV 操作」，每次最多寫入 15 筆、讀回 15 筆，剩下的用 more 讓前端續傳。
const NS_OK = new Set(['gy12:', 'g3:', 'sea4:', 'g5:', 'g6_']);
const CORS = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Methods': 'POST,OPTIONS', 'Access-Control-Allow-Headers': 'content-type' };
const J = (o, s = 200) => new Response(JSON.stringify(o), { status: s, headers: { 'content-type': 'application/json', ...CORS } });
const MAX_W = 15, MAX_R = 15;
export default {
  async fetch(req, env) {
    if (req.method === 'OPTIONS') return new Response(null, { headers: CORS });
    if (req.method !== 'POST') return J({ ok: true, name: 'kingdom-sync', v: 2 });
    let b; try { b = await req.json(); } catch { return J({ error: 'bad json' }, 400); }
    const ns = String(b.ns || ''); if (!NS_OK.has(ns)) return J({ error: 'bad ns' }, 400);
    const items = b.items && typeof b.items === 'object' ? b.items : {};
    const keys = Object.keys(items);
    let wrote = 0;
    for (const k of keys) {
      if (wrote >= MAX_W) break;
      const it = items[k];
      if (!k.startsWith(ns) || k.length > 220 || !it || typeof it.v !== 'string' || it.v.length > 400000) continue;
      const t = Number(it.t) || 0, id = 'd|' + k;
      const old = await env.KV.getWithMetadata(id, 'json');
      const ot = old && old.value ? (old.metadata && old.metadata.t != null ? old.metadata.t : old.value.t) : -1;
      if (!old || !old.value || ot < t) await env.KV.put(id, JSON.stringify({ v: it.v, t }), { metadata: { t } });
      wrote++;
    }
    if (b.noPull) return J({ ok: true, items: {}, now: Date.now() });
    const since = Number(b.since) || 0, after = String(b.after || '');
    const cand = [];
    let cursor;
    do {
      const l = await env.KV.list({ prefix: 'd|' + ns, cursor });
      for (const e of l.keys) {
        const mt = e.metadata && e.metadata.t != null ? Number(e.metadata.t) : null;
        if (mt === null || mt > since || (mt === since && e.name > after)) cand.push({ name: e.name, t: mt === null ? Infinity : mt });
      }
      cursor = l.list_complete ? undefined : l.cursor;
    } while (cursor);
    cand.sort((a, b2) => a.t - b2.t || (a.name < b2.name ? -1 : 1));
    const out = {}; let n = 0, lastT = since, lastN = after, more = false;
    for (const c of cand) {
      if (n >= MAX_R) { more = true; break; }
      const o = await env.KV.get(c.name, 'json');
      n++;
      if (o) { out[c.name.slice(2)] = o; }
      lastT = c.t === Infinity ? lastT : c.t; lastN = c.name;
    }
    return J({ ok: true, items: out, now: Date.now(), more, next: lastT, nextAfter: lastN });
  }
};
