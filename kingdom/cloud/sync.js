/* 長頸鹿學習王國：跨裝置同步層（不改動各年級程式，只鏡射 localStorage） */
(function () {
  var URLS = window.KINGDOM_SYNC_URL; if (!URLS) return;
  var NS = { g12: 'gy12:', g3: 'g3:', g4: 'sea4:', g5: 'g5:', g6: 'g6_' };
  var m = location.pathname.match(/\/(g12|g3|g4|g5|g6)\//); if (!m) return;
  var ns = NS[m[1]], META = '__sync_t:' + ns, SINCE = '__sync_since:' + ns;
  var ls = window.localStorage, rawSet = Storage.prototype.setItem, rawRemove = Storage.prototype.removeItem;
  var SKIP = /device|probe|__sync|sent/i;
  function ok(k) { return typeof k === 'string' && k.indexOf(ns) === 0 && !SKIP.test(k); }
  var meta; try { meta = JSON.parse(ls.getItem(META) || '{}'); } catch (e) { meta = {}; }
  function saveMeta() { try { rawSet.call(ls, META, JSON.stringify(meta)); } catch (e) {} }
  var dirty = {}, timer = null, applying = false;
  Storage.prototype.setItem = function (k, v) {
    rawSet.apply(this, arguments);
    if (this === ls && !applying && ok(k)) { meta[k] = Date.now(); dirty[k] = 1; saveMeta(); sched(); }
  };
  Storage.prototype.removeItem = function (k) { rawRemove.apply(this, arguments); };
  function sched() { clearTimeout(timer); timer = setTimeout(sync, 2500); }
  function post(body) {
    return fetch(URLS, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body), keepalive: body.items && JSON.stringify(body).length < 60000 }).then(function (r) { return r.json(); });
  }
  var first = true, busy = false;
  function sync() {
    if (busy || !navigator.onLine) return; busy = true;
    var items = {}, k;
    if (first) { for (var i = 0; i < ls.length; i++) { k = ls.key(i); if (ok(k) && meta[k]) items[k] = { v: ls.getItem(k), t: meta[k] }; } }
    for (k in dirty) { if (ls.getItem(k) !== null) items[k] = { v: ls.getItem(k), t: meta[k] || Date.now() }; }
    var sent = Object.keys(dirty); dirty = {};
    var since = Number(ls.getItem(SINCE) || 0);
    post({ ns: ns, items: items, since: first ? 0 : since }).then(function (res) {
      var changed = false; applying = true;
      for (var key in res.items) {
        var it = res.items[key];
        if (ok(key) && (meta[key] || 0) < it.t && ls.getItem(key) !== it.v) { rawSet.call(ls, key, it.v); meta[key] = it.t; changed = true; }
        else if ((meta[key] || 0) < it.t) meta[key] = it.t;
      }
      applying = false; saveMeta(); rawSet.call(ls, SINCE, String(res.now - 60000));
      var was = first; first = false; busy = false;
      if (changed && was && !sessionStorage.getItem('__sync_reloaded')) { sessionStorage.setItem('__sync_reloaded', '1'); location.reload(); }
    }).catch(function () { applying = false; busy = false; sent.forEach(function (x) { dirty[x] = 1; }); });
  }
  addEventListener('online', sync);
  addEventListener('visibilitychange', function () { if (document.visibilityState === 'hidden') { if (Object.keys(dirty).length) sync(); } else sync(); });
  setInterval(function () { if (Object.keys(dirty).length) sync(); }, 15000);
  sync();
})();
