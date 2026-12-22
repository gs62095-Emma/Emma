/* 算數鑰匙：進入「數學」闖關前，先答 5 題算數（全對才給鑰匙，答錯換新題）。
   window.MathKey.ok(who) / require({grade, who, onPass})
   - 同一位學生在同一年級過關一次後，永久記在這台裝置（localStorage），之後不用再答
   - 老師（KG.can('zone')）免答 */
(function () {
  'use strict';
  var passedWho = null, open = false;
  function R(a, b) { return a + Math.floor(Math.random() * (b - a + 1)); }
  function pick(a) { return a[R(0, a.length - 1)]; }
  function shuffle(a) { for (var i = a.length - 1; i > 0; i--) { var j = R(0, i), t = a[i]; a[i] = a[j]; a[j] = t; } return a; }

  /* 各年級題型：1 一位數加減(選擇)  2 九九乘法(選擇)  3 二位數加減(鍵盤)  4 二位數÷一位數整除(鍵盤)  5/6 二位數×一位數(鍵盤) */
  function make(grade) {
    var g = grade >= 5 ? 5 : grade, a, b, q, ans, mode = 'pad';
    if (g <= 1) {
      mode = 'choice';
      if (Math.random() < 0.5) { a = R(1, 9); b = R(1, 9); q = a + ' + ' + b; ans = a + b; }
      else { a = R(2, 9); b = R(1, a); q = a + ' − ' + b; ans = a - b; }
    } else if (g === 2) {
      mode = 'choice'; a = R(1, 9); b = R(1, 9); q = a + ' × ' + b; ans = a * b;
    } else if (g === 3) {
      if (Math.random() < 0.5) { a = R(10, 89); b = R(10, 99 - 0); q = a + ' + ' + b; ans = a + b; }
      else { a = R(20, 99); b = R(10, a - 1); q = a + ' − ' + b; ans = a - b; }
    } else if (g === 4) {
      var d = R(2, 9), maxQ = Math.floor(99 / d), minQ = Math.ceil(10 / d), k = R(Math.max(2, minQ), maxQ);
      a = d * k; q = a + ' ÷ ' + d; ans = k;
    } else {
      a = R(10, 99); b = R(2, 9); q = a + ' × ' + b; ans = a * b;
    }
    var o = null;
    if (mode === 'choice') {
      var set = {}; set[ans] = 1; o = [ans];
      var tries = 0;
      while (o.length < 4 && tries++ < 60) {
        var c = ans + pick([-3, -2, -1, 1, 2, 3, 10, -10]);
        if (g === 2 && Math.random() < 0.4) c = pick([R(1, 9) * R(1, 9)]);
        if (c < 0 || set[c]) continue; set[c] = 1; o.push(c);
      }
      shuffle(o);
    }
    return { q: q, ans: ans, mode: mode, opts: o };
  }

  function isTeacher() { try { return !!(window.KG && window.KG.can && window.KG.can('zone')); } catch (e) { return false; } }
  var PK = 'kg:mkpass';
  function gradeKey() { var m = /\/g(\d+)(?:\/|$)/.exec(location.pathname); return m ? m[1] : '0'; }
  function pk(who) { return gradeKey() + '|' + String(who); }
  function loadP() { try { return JSON.parse(localStorage.getItem(PK) || '{}') || {}; } catch (e) { return {}; } }
  function saveP(who) { try { var o = loadP(); o[pk(who)] = 1; localStorage.setItem(PK, JSON.stringify(o)); } catch (e) {} }
  function ok(who) { return isTeacher() || (who != null && (passedWho === String(who) || !!loadP()[pk(who)])); }

  var CSS = '#mkov{position:fixed;inset:0;z-index:2147483000;background:rgba(20,12,50,.72);display:flex;align-items:center;justify-content:center;font-family:"Noto Sans TC","Microsoft JhengHei",sans-serif}' +
    '#mkov .bx{background:#fff8e6;border:5px solid #ffb400;border-radius:26px;padding:20px 26px;width:min(94vw,520px);max-height:96vh;overflow:auto;text-align:center;box-shadow:0 12px 40px rgba(0,0,0,.45);color:#3a2410}' +
    '#mkov h2{margin:0 0 4px;font-size:clamp(22px,4.4vw,30px)}#mkov .sub{font-size:clamp(14px,2.6vw,17px);opacity:.8;margin-bottom:8px}' +
    '#mkov .dots{display:flex;gap:8px;justify-content:center;margin:6px 0 10px}#mkov .dots i{width:30px;height:30px;border-radius:50%;background:#f1dcae;border:3px solid #d9a93a;display:flex;align-items:center;justify-content:center;font-style:normal;font-weight:900;font-size:16px}' +
    '#mkov .dots i.on{background:#7be07b;border-color:#2e9f3e;color:#fff}#mkov .dots i.cur{border-color:#e63946;box-shadow:0 0 0 3px #ffd0d4}' +
    '#mkov .q{font-size:clamp(40px,10vw,64px);font-weight:900;margin:6px 0 4px;letter-spacing:2px}' +
    '#mkov .disp{min-height:60px;margin:6px auto 10px;width:70%;border-bottom:5px solid #e63946;font-size:clamp(34px,8vw,50px);font-weight:900;color:#e63946;line-height:60px}' +
    '#mkov .msg{min-height:26px;font-weight:800;font-size:17px;margin-bottom:6px}#mkov .msg.bad{color:#d62839}#mkov .msg.good{color:#1f8f33}' +
    '#mkov .ch{display:grid;grid-template-columns:1fr 1fr;gap:12px;margin:8px 0}' +
    '#mkov button{font-family:inherit;font-weight:900;cursor:pointer;border:4px solid #d9962b;background:#ffd36a;border-radius:18px;color:#3a2410;touch-action:manipulation}' +
    '#mkov .ch button{font-size:clamp(30px,7vw,44px);padding:14px 6px}' +
    '#mkov .pad{display:grid;grid-template-columns:repeat(3,1fr);gap:10px;margin:6px auto;width:min(100%,360px)}' +
    '#mkov .pad button{font-size:clamp(26px,6vw,36px);padding:12px 0}#mkov .pad .ok{background:#7be07b;border-color:#2e9f3e}#mkov .pad .del{background:#ffb3b8;border-color:#d6424f}' +
    '#mkov .cl{margin-top:8px;font-size:15px;padding:8px 20px;background:#eee;border-color:#bbb}' +
    '#mkov .key{font-size:70px;line-height:1}';

  function require_(o) {
    o = o || {}; var who = o.who, onPass = o.onPass || function () { };
    if (ok(who)) { onPass(); return; }
    if (open) return; open = true;
    if (!document.getElementById('mkcss')) { var st = document.createElement('style'); st.id = 'mkcss'; st.textContent = CSS; document.head.appendChild(st); }
    var ov = document.createElement('div'); ov.id = 'mkov'; document.body.appendChild(ov);
    var done = 0, cur = make(o.grade || 3), typed = '', busy = false, msg = '';
    function close() { open = false; document.removeEventListener('keydown', onKey, true); ov.remove(); }
    function draw() {
      var dots = ''; for (var i = 0; i < 5; i++) dots += '<i class="' + (i < done ? 'on' : (i === done ? 'cur' : '')) + '">' + (i < done ? '✓' : (i + 1)) + '</i>';
      var body = '<div class="q">' + cur.q + ' = ?</div>';
      if (cur.mode === 'choice') body += '<div class="ch">' + cur.opts.map(function (v) { return '<button data-v="' + v + '">' + v + '</button>'; }).join('') + '</div>';
      else body += '<div class="disp">' + (typed || '&nbsp;') + '</div><div class="pad">' + [1, 2, 3, 4, 5, 6, 7, 8, 9].map(function (n) { return '<button data-n="' + n + '">' + n + '</button>'; }).join('') + '<button class="del" data-a="del">⌫</button><button data-n="0">0</button><button class="ok" data-a="ok">確定</button></div>';
      ov.innerHTML = '<div class="bx"><h2>🗝️ 答對 5 題，拿鑰匙！</h2><div class="sub">全部答對才能進入數學關卡</div><div class="dots">' + dots + '</div>' + body + '<div class="msg ' + (msg.charAt(0) === '✓' ? 'good' : 'bad') + '">' + msg + '</div><button class="cl" data-a="close">先不要</button></div>';
    }
    function submit(v) {
      if (busy) return;
      if (v === '' || v == null || isNaN(+v)) return;
      if (+v === cur.ans) {
        done++; msg = '✓ 答對了！'; typed = '';
        if (done >= 5) { win(); return; }
        cur = make(o.grade || 3); draw();
      } else { msg = '再算一次，這題換新的！'; typed = ''; cur = make(o.grade || 3); draw(); }
    }
    function win() {
      busy = true; passedWho = who != null ? String(who) : null; if (who != null) saveP(who);
      ov.innerHTML = '<div class="bx"><div class="key">🗝️</div><h2>拿到鑰匙了！</h2><div class="sub">5 題全部答對！</div></div>';
      setTimeout(function () { close(); try { onPass(); } catch (e) { console.error(e); } }, 900);
    }
    function onKey(e) {
      if (busy) return;
      if (cur.mode === 'pad') {
        if (/^[0-9]$/.test(e.key)) { if (typed.length < 4) { typed += e.key; draw(); } e.preventDefault(); e.stopPropagation(); }
        else if (e.key === 'Backspace') { typed = typed.slice(0, -1); draw(); e.preventDefault(); e.stopPropagation(); }
        else if (e.key === 'Enter') { submit(typed); e.preventDefault(); e.stopPropagation(); }
      }
      if (e.key === 'Escape') { close(); }
    }
    ov.addEventListener('click', function (e) {
      var b = e.target.closest('button'); if (!b || busy) return;
      if (b.dataset.v != null) submit(b.dataset.v);
      else if (b.dataset.n != null) { if (typed.length < 4) { typed += b.dataset.n; msg = ''; draw(); } }
      else if (b.dataset.a === 'del') { typed = typed.slice(0, -1); draw(); }
      else if (b.dataset.a === 'ok') submit(typed);
      else if (b.dataset.a === 'close') close();
    });
    document.addEventListener('keydown', onKey, true);
    draw();
  }

  window.MathKey = { ok: ok, require: require_, make: make, reset: function () { passedWho = null; }, _passed: function () { return passedWho; } };
})();
