/* 長頸鹿學習王國：跨裝置同步層（不改動各年級程式，只鏡射 localStorage）
   v2：分批上傳/下載；各年級「這台裝置專用」的設定不同步；6 年級改成逐位學生合併 */
(function () {
  var URLS = window.KINGDOM_SYNC_URL; if (!URLS) return;
  var NS = { g12: 'gy12:', g3: 'g3:', g4: 'sea4:', g5: 'g5:', g6: 'g6_' };
  var m = location.pathname.match(/\/(g12|g3|g4|g5|g6)\//); if (!m) return;
  var grade = m[1], ns = NS[grade], META = '__sync_t:' + ns, SINCE = '__sync_since:' + ns;
  var ls = window.localStorage, rawSet = Storage.prototype.setItem, rawRemove = Storage.prototype.removeItem;
  var SKIP = /device|probe|__sync|sent|storage-test/i;
  /* 各年級「只屬於這台裝置」的鍵：不上雲端（例如目前登入者、學校/年級選擇、音效、老師 PIN） */
  var LOCAL_ONLY = {
    g12: /^gy12:(dev|school|grade|subj|snd|pendingSync|me:)/,
    g5: /^g5:(dev|pending|pin|sound|tv|tdemo)$/,
    g3: /^$^/, g4: /^$^/, g6: /^$^/
  }[grade];
  var G6 = grade === 'g6', BLOB = 'g6_space_v3', VK = BLOB + '#p#';
  function isVirt(k) { return G6 && k.indexOf(VK) === 0; }
  function ok(k) {
    if (typeof k !== 'string' || k.indexOf(ns) !== 0) return false;
    if (G6 && k === BLOB) return false;                       // 整包不直接同步，改成逐位學生
    if (LOCAL_ONLY.test(k)) return false;
    return !SKIP.test(isVirt(k) ? BLOB : k);
  }
  /* 6 年級：所有學生放在同一個鍵，拆成「一位學生一筆」來同步，避免兩台裝置互相蓋掉對方的學生 */
  function blob() { try { return JSON.parse(ls.getItem(BLOB) || 'null'); } catch (e) { return null; } }
  function profs() { var b = blob(), o = {}; if (b && b.profiles) for (var id in b.profiles) o[VK + id] = JSON.stringify(b.profiles[id]); return o; }
  var lastProf = G6 ? profs() : {};
  function getVal(k) { return isVirt(k) ? (profs()[k] === undefined ? null : profs()[k]) : ls.getItem(k); }

  var meta; try { meta = JSON.parse(ls.getItem(META) || '{}'); } catch (e) { meta = {}; }
  function saveMeta() { try { rawSet.call(ls, META, JSON.stringify(meta)); } catch (e) {} }
  var dirty = {}, timer = null, applying = false;
  Storage.prototype.setItem = function (k, v) {
    rawSet.apply(this, arguments);
    if (this !== ls || applying) return;
    if (G6 && k === BLOB) {
      var cur = profs(), now = Date.now();
      for (var pk in cur) if (cur[pk] !== lastProf[pk] && ok(pk)) { meta[pk] = now; dirty[pk] = 1; }
      lastProf = cur; saveMeta(); sched(); return;
    }
    if (ok(k)) { meta[k] = Date.now(); dirty[k] = 1; saveMeta(); sched(); }
  };
  Storage.prototype.removeItem = function (k) { rawRemove.apply(this, arguments); };
  function sched() { clearTimeout(timer); timer = setTimeout(sync, 2500); }
  function post(body) {
    var s = JSON.stringify(body);
    return fetch(URLS, { method: 'POST', headers: { 'content-type': 'application/json' }, body: s, keepalive: s.length < 60000 }).then(function (r) { return r.json(); });
  }
  function localKeys() {
    var u = [], i, k;
    for (i = 0; i < ls.length; i++) { k = ls.key(i); if (ok(k)) u.push(k); }
    if (G6) { var p = profs(); for (k in p) if (ok(k)) u.push(k); }
    return u;
  }
  var first = true, busy = false;
  function sync() {
    if (busy || !navigator.onLine) return; busy = true;
    var queue = [], k, sent = Object.keys(dirty);
    if (first) localKeys().forEach(function (key) { if (!meta[key]) meta[key] = 1; queue.push(key); });   // 舊有進度：時間設最舊，雲端有新的就以雲端為準
    for (k in dirty) if (queue.indexOf(k) < 0) queue.push(k);
    dirty = {};
    var pulled = {}, changed = false;
    function chunkUp() {
      var part = queue.splice(0, 15), items = {};
      part.forEach(function (key) { var v = getVal(key); if (v !== null) items[key] = { v: v, t: meta[key] || Date.now() }; });
      return post({ ns: ns, items: items, since: Number(ls.getItem(SINCE) || 0), noPull: 1 });
    }
    function up() { return queue.length ? chunkUp().then(up) : Promise.resolve(); }
    function down(since, after) {
      return post({ ns: ns, items: {}, since: since, after: after || '' }).then(function (res) {
        for (var key in res.items) pulled[key] = res.items[key];
        if (res.more) return down(res.next, res.nextAfter);
        return res.now;
      });
    }
    return up().then(function () { return down(first ? 0 : Number(ls.getItem(SINCE) || 0)); }).then(function (now) {
      applying = true;
      var profChanged = false, b = null;
      for (var key in pulled) {
        var it = pulled[key];
        if (!ok(key) || (meta[key] || 0) >= it.t) { continue; }
        if (isVirt(key)) {
          if (getVal(key) === it.v) { meta[key] = it.t; continue; }
          if (!b) b = blob() || { last: '', profiles: {} };
          if (!b.profiles) b.profiles = {};
          try { b.profiles[key.slice(VK.length)] = JSON.parse(it.v); meta[key] = it.t; profChanged = true; changed = true; } catch (e) {}
        } else if (ls.getItem(key) !== it.v) { rawSet.call(ls, key, it.v); meta[key] = it.t; changed = true; }
        else meta[key] = it.t;
      }
      if (profChanged) { rawSet.call(ls, BLOB, JSON.stringify(b)); lastProf = profs(); }
      applying = false; saveMeta(); rawSet.call(ls, SINCE, String(now - 60000));
      var was = first; first = false; busy = false;
      if (changed && was && !sessionStorage.getItem('__sync_reloaded')) { sessionStorage.setItem('__sync_reloaded', '1'); location.reload(); }
    }).catch(function () { applying = false; busy = false; sent.forEach(function (x) { dirty[x] = 1; }); });
  }
  window.KINGDOM_SYNC_NOW = function () { return new Promise(function (r) { (function w() { if (busy) { setTimeout(w, 300); return; } Promise.resolve(sync()).then(r, r); })(); }); };
  addEventListener('online', sync);
  addEventListener('visibilitychange', function () { if (document.visibilityState === 'hidden') { if (Object.keys(dirty).length) sync(); } else sync(); });
  setInterval(function () { if (Object.keys(dirty).length) sync(); }, 15000);
  sync();
})();
