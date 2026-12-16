/* 長頸鹿學習王國：門禁＋老師授權（前端） v1
   - 線上：每次開啟都問後台「這個網路被允許嗎」；通過就拿到一張裝置授權（預設 7 天）。
   - 離線：只要裝置授權或老師授權（簽章驗證）還沒過期就能開；否則鎖住，要回到學校網路連線一次，或由老師輸入邀請碼啟用。
   - 老師授權（邀請碼）決定能不能用：教師專區、派作業、書寫工具、離線啟用。管理員在 /admin/ 管理。 */
(function () {
  if (window.KG) return;
  var API = window.KG_API || '', LS = window.localStorage, K = { dev: 'kg:dev', grant: 'kg:grant', tt: 'kg:tt', pub: 'kg:pub' };
  var state = { allowed: null, admin: false, teacher: null, locked: false, ready: false }, waiters = [];
  function get(k) { try { return LS.getItem(k); } catch (e) { return null; } }
  function set(k, v) { try { if (v == null) LS.removeItem(k); else LS.setItem(k, v); } catch (e) {} }
  var dev = get(K.dev); if (!dev) { dev = Math.random().toString(36).slice(2, 12); set(K.dev, dev); }
  function unb(s) { s = s.replace(/-/g, '+').replace(/_/g, '/'); while (s.length % 4) s += '='; var r = atob(s), u = new Uint8Array(r.length); for (var i = 0; i < r.length; i++) u[i] = r.charCodeAt(i); return u; }
  function verifyTok(tok) {
    return new Promise(function (res) {
      try {
        var pub = JSON.parse(get(K.pub) || 'null'); if (!pub || !tok || !window.crypto || !crypto.subtle) return res(null);
        var parts = String(tok).split('.'); if (parts.length !== 2) return res(null);
        crypto.subtle.importKey('jwk', pub, { name: 'ECDSA', namedCurve: 'P-256' }, false, ['verify']).then(function (k) {
          return crypto.subtle.verify({ name: 'ECDSA', hash: 'SHA-256' }, k, unb(parts[1]), new TextEncoder().encode(parts[0]));
        }).then(function (ok) { if (!ok) return res(null); var o = JSON.parse(new TextDecoder().decode(unb(parts[0]))); res(o.exp > Date.now() && (!o.dev || o.dev === dev) ? o : null); }).catch(function () { res(null); });
      } catch (e) { res(null); }
    });
  }
  /* ---- 畫面：鎖定、提示、浮水印 ---- */
  var css = '#kglock{position:fixed;inset:0;z-index:2147483640;background:#fff2d8;display:flex;align-items:center;justify-content:center;font-family:system-ui,-apple-system,"Noto Sans TC",sans-serif;color:#3b2416}#kglock .b,#kgmodal .b{max-width:520px;margin:16px;padding:26px;background:#fff;border:4px solid #ffb703;border-radius:24px;text-align:center;box-shadow:0 10px 30px rgba(0,0,0,.3)}#kglock h1,#kgmodal h1{margin:0 0 10px;font-size:26px}#kglock p,#kgmodal p{font-size:18px;margin:8px 0}#kglock input,#kgmodal input{font-size:26px;width:min(280px,80vw);text-align:center;letter-spacing:5px;padding:8px;border:3px solid #c98a1b;border-radius:12px;text-transform:uppercase}#kglock button,#kgmodal button{font-size:19px;padding:10px 20px;margin:8px 5px 0;border-radius:14px;border:3px solid #c98a1b;background:#ffd36a;color:#3b2416;font-weight:700;cursor:pointer}#kglock .e,#kgmodal .e{color:#c0392b;font-weight:700;min-height:24px}#kgmodal{position:fixed;inset:0;z-index:2147483645;background:rgba(10,6,40,.6);display:flex;align-items:center;justify-content:center;font-family:system-ui,-apple-system,"Noto Sans TC",sans-serif;color:#3b2416}#kgwm{position:fixed;inset:0;z-index:2147481000;pointer-events:none}';
  function addCss() { if (document.getElementById('kgcss')) return; var s = document.createElement('style'); s.id = 'kgcss'; s.textContent = css; (document.head || document.documentElement).appendChild(s); }
  function onBody(f) { if (document.body) f(); else document.addEventListener('DOMContentLoaded', f); }
  function post(path, obj) {
    var h = { 'content-type': 'application/json' };
    return fetch(API + path, { method: 'POST', headers: h, body: JSON.stringify(obj), cache: 'no-store' }).then(function (r) { return r.json().catch(function () { return {}; }).then(function (j) { j._s = r.status; return j; }); });
  }
  function askCode(title, note, done, cancel) {
    onBody(function () {
      addCss(); var ov = document.createElement('div'); ov.id = 'kgmodal';
      ov.innerHTML = '<div class="b"><h1>' + title + '</h1><p>' + note + '</p><input autocomplete="off" autocapitalize="characters" maxlength="16" placeholder="邀請碼"><div class="e"></div><div><button data-x="1">確定</button>' + (cancel ? '<button data-x="0">取消</button>' : '') + '</div></div>';
      document.body.appendChild(ov); var inp = ov.querySelector('input'), er = ov.querySelector('.e'); setTimeout(function () { inp.focus(); }, 60);
      function go() { var v = inp.value.trim(); if (!v) return; er.textContent = '確認中…'; done(v, function (msg) { if (msg) er.textContent = msg; else ov.remove(); }); }
      ov.addEventListener('click', function (e) { var x = e.target.getAttribute && e.target.getAttribute('data-x'); if (x === '1') go(); else if (x === '0') { ov.remove(); cancel && cancel(); } });
      inp.addEventListener('keydown', function (e) { if (e.key === 'Enter') go(); });
    });
  }
  function lock(title, msg, canAct) {
    state.locked = true;
    onBody(function () {
      addCss(); var o = document.getElementById('kglock'); if (o) o.remove(); o = document.createElement('div'); o.id = 'kglock';
      o.innerHTML = '<div class="b"><h1>🔒 ' + title + '</h1><p>' + msg + '</p><div><button data-a="retry">重新檢查</button>' + (canAct ? '<button data-a="act">老師用邀請碼啟用</button>' : '') + '</div><p class="e" id="kglockE"></p></div>';
      document.body.appendChild(o);
      o.addEventListener('click', function (e) {
        var a = e.target.getAttribute && e.target.getAttribute('data-a');
        if (a === 'retry') { document.getElementById('kglockE').textContent = '檢查中…'; check().then(function () { var m = document.getElementById('kglockE'); if (m) m.textContent = state.locked ? '還是不行，請確認已連上學校網路。' : ''; }); }
        if (a === 'act') askCode('老師啟用', '請輸入老師邀請碼（需在學校網路連線，且具有「離線啟用」權限）。', function (code, fin) {
          post('/api/activate', { code: code, dev: dev }).then(function (j) { if (j.ok) { set(K.pub, JSON.stringify(j.pub)); applyTeacher(j.token, j); fin(); check(); } else fin(j.error || '啟用失敗'); }, function () { fin('連不上，請確認已連上學校網路'); });
        }, true);
      });
    });
  }
  function unlock() { state.locked = false; var o = document.getElementById('kglock'); if (o) o.remove(); }
  function applyTeacher(tok, info) { set(K.tt, tok); state.teacher = { name: info.name, perms: info.perms || [] }; watermark(); }
  function clearTeacher() { set(K.tt, null); state.teacher = null; watermark(); }
  function watermark() {
    onBody(function () {
      addCss(); var w = document.getElementById('kgwm'); if (w) w.remove(); if (!state.teacher) return;
      var nm = String(state.teacher.name).replace(/[<>&"']/g, ''), svg = "<svg xmlns='http://www.w3.org/2000/svg' width='280' height='200'><text x='20' y='120' transform='rotate(-24 140 100)' font-size='22' font-family='sans-serif' fill='%23000' fill-opacity='0.07'>" + nm + "</text></svg>";
      w = document.createElement('div'); w.id = 'kgwm'; w.style.backgroundImage = 'url("data:image/svg+xml;utf8,' + svg.replace(/#/g, '%23') + '")'; document.body.appendChild(w);
    });
  }
  /* ---- 檢查 ---- */
  var checking = null;
  function check() {
    if (checking) return checking;
    checking = (function () {
      var tt = get(K.tt), h = { 'x-kg-dev': dev }; if (tt) h.Authorization = 'Bearer ' + tt;
      return fetch(API + '/api/me', { headers: h, cache: 'no-store' }).then(function (r) { if (!r.ok && r.status >= 500) throw new Error('srv'); return r.json(); }).then(function (j) {
        set(K.pub, JSON.stringify(j.pub)); state.admin = !!j.admin;
        if (j.allowed || j.admin) {
          state.allowed = true; if (j.grant) set(K.grant, j.grant); unlock();
          if (j.teacher) { state.teacher = j.teacher; watermark(); } else { if (tt && j.revoked) clearTeacher(); else if (!tt) state.teacher = null; }
        } else { state.allowed = false; clearTeacher(); lock('請在學校網路使用', '這個網站只能在學校指定的網路使用。請連上學校 Wi-Fi 後按「重新檢查」。', false); }
      }).catch(function () {
        /* 連不上：離線。看裝置授權或老師授權是否還有效 */
        return Promise.all([verifyTok(get(K.grant)), verifyTok(tt)]).then(function (a) {
          var g = a[0], t = a[1];
          if (t && t.k === 't') { state.teacher = { name: t.name, perms: t.perms || [] }; watermark(); }
          if (g || t) { unlock(); } else lock('請在學校網路使用', '這個網站只能在學校指定的網路使用。請連上學校 Wi-Fi 後按「重新檢查」。', false);
        });
      }).then(function () { state.ready = true; waiters.splice(0).forEach(function (f) { f(); }); checking = null; }, function () { checking = null; });
    })();
    return checking;
  }
  window.KG = {
    state: state, dev: dev,
    ready: function () { return state.ready ? Promise.resolve() : new Promise(function (r) { waiters.push(r); }); },
    teacher: function () { return state.teacher; },
    can: function (p) { return !!(state.teacher && state.teacher.perms.indexOf(p) >= 0) || (state.admin && p !== 'activate'); },
    /* 需要某項老師權限：已有就直接 true，否則跳出邀請碼視窗 */
    require: function (p) {
      var self = this; if (self.can(p)) return Promise.resolve(true);
      return new Promise(function (res) {
        askCode('👩‍🏫 老師登入', '請輸入老師邀請碼（由管理員提供）。', function (code, fin) {
          post('/api/login', { code: code, dev: dev }).then(function (j) {
            if (!j.ok) return fin(j.error || '登入失敗');
            set(K.pub, JSON.stringify(j.pub)); applyTeacher(j.token, j);
            if (!self.can(p)) { fin('這位老師沒有這項權限，請洽管理員'); return; }
            fin(); res(true);
          }, function () { fin('連不上，請確認已連上學校網路'); });
        }, function () { res(false); });
      });
    },
    logout: function () { clearTeacher(); },
    authHeaders: function () { var t = get(K.tt) || get(K.grant); return t ? { Authorization: 'Bearer ' + t } : {}; }
  };
  check();
  addEventListener('online', check); document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'visible') check(); });
})();
