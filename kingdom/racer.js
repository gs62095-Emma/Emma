/* 賽車版卡丁車（偽 3D 後方視角，1~3 年級用）：GRace.play({question, done, theme?}) */
(function () {
'use strict';
const R = (a, b) => a + Math.floor(Math.random() * (b - a + 1)), pick = a => a[R(0, a.length - 1)];
const SEG = 200, ROADW = 1400, CAMH = 1000, FOV = 100, CAMD = 1 / Math.tan(FOV / 2 * Math.PI / 180), DRAW = 130, LAPS = 2;
const THEMES = [
  { n: '學校操場', sky: ['#7fc8ff', '#ffe9c4'], grass: ['#62b955', '#58ae4b'], road: ['#cf6f43', '#c5663b'], rum: ['#ffffff', '#2c5fd0'], lane: '#fff', side: ['🏫', '🌳', '🏀', '🚩', '🌳'], far: ['🏫', '🌳', '🏢', '🌳'] },
  { n: '夜市街道', sky: ['#241848', '#b0508f'], grass: ['#3d2c5c', '#352752'], road: ['#5a5f70', '#515668'], rum: ['#ffd447', '#8a2d2d'], lane: '#ffe9a0', side: ['🏮', '🍢', '🧋', '🎪', '🏮'], far: ['🎪', '🏮', '🏢', '🎡'] },
  { n: '糖果王國', sky: ['#ffc3e1', '#fff0d6'], grass: ['#ffd6ec', '#ffc8e4'], road: ['#ff9ec7', '#ff8fbd'], rum: ['#ffffff', '#ff4f9a'], lane: '#fff', side: ['🍭', '🍬', '🧁', '🍩', '🍭'], far: ['🏰', '🍦', '🍭', '🧁'] },
  { n: '森林', sky: ['#9fe0ff', '#e3ffd0'], grass: ['#3f9a4a', '#378f42'], road: ['#a98963', '#9f7f5a'], rum: ['#ffffff', '#3b7a2a'], lane: '#f5e7c4', side: ['🌲', '🍄', '🌳', '🦊', '🌲'], far: ['🌲', '⛰️', '🌲', '🌳'] },
  { n: '海底', sky: ['#2a8fd6', '#9fe7ff'], grass: ['#2a7fb8', '#2473aa'], road: ['#e8d49a', '#dfc88b'], rum: ['#ffffff', '#ff7a59'], lane: '#fff', side: ['🐠', '🪸', '🐙', '🐚', '🐠'], far: ['🪸', '🐋', '🪸', '🐢'] },
  { n: '太空', sky: ['#0b0b2e', '#3d2a7a'], grass: ['#1b1b4d', '#16163f'], road: ['#4a4f8a', '#42477f'], rum: ['#7fe7ff', '#ff5ad1'], lane: '#cfe9ff', side: ['⭐', '🪐', '🛸', '☄️', '⭐'], far: ['🪐', '🌙', '⭐', '🛸'] }
];
function buildTrack() {
  const segs = []; const add = (n, c) => { for (let k = 0; k < n; k++) segs.push({ i: segs.length, curve: c, items: [] }); };
  const road = (e, h, l, c) => { for (let k = 0; k < e; k++) add(1, c * (k / e)); add(h, c); for (let k = 0; k < l; k++) add(1, c * (1 - k / l)); };
  add(25, 0); road(25, 40, 25, 1.6); add(20, 0); road(20, 30, 20, -1.9); add(15, 0); road(20, 30, 20, 2); add(25, 0); road(15, 20, 15, -1.6); add(35, 0);
  return segs;
}
function play(opts) {
  opts = opts || {}; const done = opts.done || (() => {}), question = opts.question || null;
  document.getElementById('raceov')?.remove();
  const LV = (+opts.level) === 1 ? 1 : 2, MAXS = LV === 1 ? 2500 : 2900, TOUCH = ('ontouchstart' in window) || (window.matchMedia && matchMedia('(pointer:coarse)').matches);
  const th = THEMES[opts.theme != null ? opts.theme : R(0, THEMES.length - 1)];
  const segs = buildTrack(), N = segs.length, TL = N * SEG, TOTAL = TL * LAPS, PZ = CAMH * CAMD;
  // 道路物件
  const BS = 120, BE = 300;
  for (let i = 40; i < N - 20; i += R(5, 9)) {
    const l = pick([-.6, 0, .6]), r = Math.random();
    if (r < .62) for (let k = 0; k < 5 && i + k < N; k++) segs[i + k].items.push({ t: 'coin', off: l, lap: -1 });
    else if (r < (LV === 1 ? .66 : .7)) segs[i].items.push({ t: 'cone', off: l, lap: -1 });
    else if (r < .8) segs[i].items.push({ t: 'big', off: l, lap: -1 });
  }
  const gates = [{ seg: 372, boss: false, laps: [0] }, { seg: BE + 12, boss: true, laps: [LAPS - 1] }];
  gates.forEach(g => { segs.forEach(s => { s.items = s.items.filter(it => Math.abs(s.i - g.seg) > 6 || it.t === 'x'); }); segs[g.seg].items.push({ t: 'gate', gate: g, lap: -1, qs: {} }); });
  for (let i = BS; i < BE; i += LV === 1 ? 42 : 30) segs[i].items.push({ t: 'wave', safe: R(0, 2), laps: [LAPS - 1], lap: -1 });
  for (let i = 0; i < N; i += 4) { segs[i].side = [th.side[(i / 4 | 0) % th.side.length], th.side[(i / 4 + 2 | 0) % th.side.length]]; }
  const LX = [-.6, 0, .6];

  // DOM
  const ov = document.createElement('div'); ov.id = 'raceov';
  ov.innerHTML = `<style>#raceov{position:fixed;inset:0;z-index:9000;background:#1b1238;display:flex;align-items:center;justify-content:center;font-family:inherit;color:#fff}
#raceov .rw{position:relative;width:min(100vw,calc(100vh*.62),520px);height:min(100vh,calc(100vw*1.6),860px);border-radius:22px;overflow:hidden;touch-action:none;box-shadow:0 8px 0 rgba(0,0,0,.4);background:#000}
#raceov canvas{width:100%;height:100%;display:block}
#raceov .top{position:absolute;top:8px;left:8px;right:8px;display:flex;gap:6px;justify-content:space-between;pointer-events:none;font-weight:800}
#raceov .chip{background:rgba(255,255,255,.92);color:#4A2C3F;border-radius:999px;padding:3px 12px;font-size:18px}
#raceov .rw{container-type:inline-size}#raceov .q{position:absolute;top:62px;left:8px;right:8px;text-align:center;background:rgba(255,255,255,.96);color:#4A2C3F;border-radius:18px;padding:8px 10px;font-weight:900;font-size:8.5cqw;line-height:1.25;display:none;pointer-events:none;border:5px solid #ffd447;animation:qpulse .8s ease-in-out infinite;transform-origin:50% 0}#raceov .q .ch{display:flex;gap:2cqw;margin-top:1.5cqw}#raceov .q button{flex:1;pointer-events:auto;border:0;border-radius:14px;padding:2.2cqw 0;font-size:9cqw;font-weight:900;background:#a05aff;color:#fff;box-shadow:0 4px 0 rgba(0,0,0,.3);touch-action:manipulation;font-family:inherit}#raceov .q button.ok{background:#2fb86a}#raceov .q button.bad{background:#e5484d}#raceov .q button:disabled{opacity:1}#raceov .q.near{border-color:#ff5a8a;animation-duration:.45s}@keyframes qpulse{0%,100%{box-shadow:0 0 0 0 rgba(255,212,71,.7)}50%{box-shadow:0 0 18px 6px rgba(255,212,71,.8)}}
#raceov .msg{position:absolute;top:44%;left:0;right:0;text-align:center;font-weight:900;font-size:9cqw;text-shadow:0 3px 0 #4A2C3F,0 0 10px #000;pointer-events:none}
#raceov .ctl{position:absolute;bottom:8px;left:0;right:0;display:flex;justify-content:space-between;gap:6px;padding:0 8px}
#raceov .ctl button{height:86px;border:0;border-radius:24px;font-size:40px;font-weight:900;background:rgba(160,90,255,.88);color:#fff;box-shadow:0 5px 0 rgba(0,0,0,.3);touch-action:none;user-select:none;flex:1}
#raceov .ctl #rN{flex:1.2;background:rgba(255,160,40,.92);font-size:26px}#raceov .ctl .on{filter:brightness(1.35)}
#raceov .nit{position:absolute;top:42px;left:22%;right:22%;height:12px;background:rgba(0,0,0,.45);border-radius:9px;overflow:hidden}#raceov .nit i{display:block;height:100%;width:0;background:linear-gradient(90deg,#ffd447,#ff7a2f)}
#raceov .end{position:absolute;inset:0;display:none;place-items:center;background:rgba(40,20,60,.82);text-align:center;padding:20px}#raceov .end .b{font-size:46px;font-weight:900}
#raceov .btn{border:0;border-radius:18px;padding:10px 26px;font-size:24px;font-weight:800;background:#FFD447;color:#4A2C3F;box-shadow:0 5px 0 #c9a21c;cursor:pointer;margin:6px}
#raceov .x{position:absolute;bottom:106px;right:8px;z-index:3}
</style><div class="rw"><canvas id="rc" width="520" height="840"></canvas>
<div class="top"><span class="chip" id="rLap">圈 1/2</span><span class="chip" id="rRank">名次 3/3</span><span class="chip">🪙 <b id="rCoin">0</b></span></div>
<div class="q" id="rQ"></div><div class="msg" id="rMsg"></div>
<div class="nit"><i id="rNit"></i></div>
<div class="ctl"><button id="rL">◀</button><button id="rR">▶</button></div>
<div class="end" id="rEnd"></div></div>`;
  document.body.appendChild(ov);
  const cv = ov.querySelector('#rc'), ctx = cv.getContext('2d'), W = cv.width, H = cv.height, HY = H * .40;
  const $ = s => ov.querySelector(s);

  // 狀態
  let pos = 0, speed = 0, px = 0, steer = 0, nitro = .3, nitHold = false, left = false, right = false, coins = 0, hitBoss = false, bossOn = false, beat = false, bossAsked = false;
  let gAhead = null, warned = '', autoN = 0, edge = false, slowT = 0, boostT = 0, inv = 0, cd = 3.2, over = false, raf = 0, last = 0, ts = (window.GRace && window.GRace.ts) || 1, msgT = 0, bgx = 0, flash = 0;
  const opps = [{ z: PZ + 700, x: -.45, v: LV === 1 ? .86 : .92, c: '#3a8bff', e: '🐻', off: 0, fin: false }, { z: PZ + 1100, x: .45, v: LV === 1 ? .9 : .96, c: '#2fb86a', e: '🐰', off: 1.7, fin: false }];
  let lapNow = 0, prevAi = Math.floor((pos + PZ) / SEG);
  const say = (s, t = 1.4) => { $('#rMsg').textContent = s; msgT = t; };
  const rank = () => 1 + opps.filter(o => o.z > pos + PZ).length;
  const getQ = it => { const l = Math.floor((pos + PZ) / TL); if (!it.qs[l]) it.qs[l] = question ? question(!!it.gate.boss) : { t: `${R(5, 30)} ＋ ${R(5, 30)} ＝ ？`, opts: ['10', '20', '30'], ans: 1 }; return it.qs[l]; };

  // 輸入
  const key = (e, d) => { if (e.key === 'ArrowLeft') { left = d; e.preventDefault(); } else if (e.key === 'ArrowRight') { right = d; e.preventDefault(); } else if (e.key === ' ' || e.key === 'ArrowUp') { nitHold = d; e.preventDefault(); } };
  const kd = e => key(e, true), ku = e => key(e, false);
  document.addEventListener('keydown', kd); document.addEventListener('keyup', ku);
  const hold = (el, on, off) => { el.onpointerdown = e => { e.preventDefault(); on(); try { el.setPointerCapture(e.pointerId); } catch (x) {} el.classList.add('on'); }; el.onpointerup = el.onpointercancel = el.onlostpointercapture = () => { off(); el.classList.remove('on'); }; };
  hold($('#rL'), () => left = true, () => left = false); hold($('#rR'), () => right = true, () => right = false); if (!TOUCH) $('.ctl').style.display = 'none'; else $('.ctl').style.display = 'flex';

  const AR = window.GRaceArt, IM = {};
  function img(k, src) { if (!src) return null; if (!IM[k]) { const i = new Image(); i.src = src; IM[k] = i; } const i = IM[k]; return i.complete && i.naturalWidth ? i : null; }
  function drawKart(x, y, s, col, steerV, emo) {
    if (AR) { const pi = emo === '🦒' ? (steerV < -.25 ? 0 : steerV > .25 ? 2 : 1) : (emo === '🐻' ? 0 : 1); const im = emo === '🦒' ? img('p' + pi, AR.player[pi]) : img('o' + pi, AR.opps[pi]);
      if (im) { const h = 84 * s, w = h * im.naturalWidth / im.naturalHeight; ctx.save(); ctx.fillStyle = 'rgba(0,0,0,.28)'; ctx.beginPath(); ctx.ellipse(x, y + 30 * s, 56 * s, 12 * s, 0, 0, 7); ctx.fill(); ctx.imageSmoothingEnabled = false; ctx.drawImage(im, x - w / 2, y + 32 * s - h, w, h); ctx.restore(); return; } }
    ctx.save(); ctx.translate(x, y); ctx.scale(s, s); ctx.rotate(steerV * .12);
    ctx.fillStyle = 'rgba(0,0,0,.28)'; ctx.beginPath(); ctx.ellipse(0, 34, 62, 14, 0, 0, 7); ctx.fill();
    ctx.fillStyle = '#222'; [[-50, 12], [50, 12], [-50, 30], [50, 30]].forEach(a => { ctx.beginPath(); ctx.roundRect ? ctx.roundRect(a[0] - 12, a[1] - 14, 24, 26, 6) : ctx.rect(a[0] - 12, a[1] - 14, 24, 26); ctx.fill(); });
    ctx.fillStyle = col; ctx.beginPath(); ctx.roundRect ? ctx.roundRect(-44, -4, 88, 42, 14) : ctx.rect(-44, -4, 88, 42); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,.55)'; ctx.fillRect(-30, 6, 60, 6);
    ctx.fillStyle = '#ffd447'; ctx.fillRect(-26, 20, 52, 8);
    ctx.font = '46px serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(emo, 0, -22);
    ctx.restore();
  }
  function sprite(e, sx, sy, sc, size, key) { if (AR && key) { const im = img('x' + key, AR.obj[key]); if (im) { const w = Math.max(4, sc * ROADW * W / 2 * size * 1.1), h = w * im.naturalHeight / im.naturalWidth; ctx.imageSmoothingEnabled = false; ctx.drawImage(im, sx - w / 2, sy - h, w, h); return; } } sprite0(e, sx, sy, sc, size); }
  function sprite0(e, sx, sy, sc, size) { const sz = Math.max(4, sc * ROADW * W / 2 * size); ctx.font = sz + 'px serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'bottom'; ctx.fillText(e, sx, sy); }
  function poly(x1, y1, w1, x2, y2, w2, c) { ctx.fillStyle = c; ctx.beginPath(); ctx.moveTo(x1 - w1, y1); ctx.lineTo(x2 - w2, y2); ctx.lineTo(x2 + w2, y2); ctx.lineTo(x1 + w1, y1); ctx.closePath(); ctx.fill(); }

  function pickAns(i) {
    if (!gAhead || gAhead.g.pkL === gAhead.L) return; const g = gAhead.g, q = gAhead.q; g.pk = i; g.pkL = gAhead.L;
    const bs = ov.querySelectorAll('#rQ button'); bs.forEach((b, j) => { b.disabled = true; if (j === q.ans) b.classList.add('ok'); else if (j === i) b.classList.add('bad'); });
    ov.querySelector('#rQ').classList.remove('near');
    if (i === q.ans) say('✅ 答對了！', 1.4); else say('❌ 答案是「' + q.opts[q.ans] + '」', 2);
  }
  function update(dt) {
    const pz = pos + PZ;
    if (cd > 0) { cd -= dt; const n = Math.ceil(cd); $('#rMsg').textContent = cd > 0 ? n : 'GO!'; msgT = .5; if (cd > 0) return; }
    const sp = speed / MAXS;
    const dx = dt * 2 * Math.max(.25, sp);
    const base = segs[Math.floor(pz / SEG) % N];
    steer = (left ? -1 : 0) + (right ? 1 : 0);
    px += dx * steer * .8; px -= dx * sp * base.curve * .3;
    if (!steer) px -= px * Math.min(1, dt * .9);
    edge = Math.abs(px) > .98; px = Math.max(-1, Math.min(1, px));
    if (gAhead && gAhead.g.pkL === gAhead.L && gAhead.g.pk != null) { const q0 = gAhead.q, tl = LX[gAhead.g.pk === q0.ans ? q0.ans : gAhead.g.pk]; px += (tl - px) * Math.min(1, dt * 3.5); edge = false; }
    if (nitro >= 1) { autoN = 2.2; say('🔥 自動加速！', 1); }
    if (autoN > 0) { autoN -= dt; nitro = Math.max(0, nitro - .45 * dt); boostT = Math.max(boostT, .15); if (autoN <= 0) nitro = Math.min(nitro, .02); }
    slowT = Math.max(0, slowT - dt); boostT = Math.max(0, boostT - dt); inv = Math.max(0, inv - dt); flash = Math.max(0, flash - dt);
    let tgt = MAXS * (boostT > 0 ? 1.45 : 1) * (slowT > 0 ? .45 : 1);
    if (edge) tgt *= .88;
    for (let k = 1; k < 70; k++) { const g = segs[(Math.floor(pz / SEG) + k) % N].items.find(i => i.t === 'gate'); if (g && g.gate.laps.includes(Math.floor((pz + k * SEG) / TL)) && g.done !== Math.floor((pz + k * SEG) / TL)) { if (!(g.pkL === Math.floor((pz + k * SEG) / TL) && g.pk === getQ(g).ans)) tgt = Math.min(tgt, MAXS * (LV === 1 ? .35 : .42)); break; } }
    speed += (tgt - speed) * Math.min(1, dt * (tgt > speed ? 1.6 : 3.2));
    pos += speed * dt;
    // 物件碰撞
    const ai = Math.floor((pos + PZ) / SEG);
    for (let a = prevAi + 1; a <= ai; a++) {
      const s = segs[a % N], L = Math.floor(a * SEG / TL);
      s.items.forEach(it => {
        if (it.t !== 'gate' && it.laps && !it.laps.includes(L)) return;
        if (it.done === L) return;
        if (it.t === 'coin') { if (Math.abs(it.off - px) < .38) { it.done = L; coins += 1; nitro = Math.min(1, nitro + .05); } }
        else if (it.t === 'big') { if (Math.abs(it.off - px) < .42) { it.done = L; coins += 5; nitro = Math.min(1, nitro + .15); say('+5', .7); } }
        else if (it.t === 'cone') { if (Math.abs(it.off - px) < .34) { it.done = L; if (inv <= 0) { slowT = .4; inv = 1; flash = .3; speed *= .82; } } }
        else if (it.t === 'wave') { it.done = L; const hit = LX.some((lx, k) => k !== it.safe && Math.abs(lx - px) < .3); if (hit && inv <= 0) { slowT = .5; inv = 1.2; flash = .4; speed *= .78; hitBoss = true; say(th.n === '太空' ? '☄️ 被打到了！' : '💥 被打到了！', 1); } }
        else if (it.t === 'gate') {
          if (!it.gate.laps.includes(L)) return; it.done = L; const q = getQ(it), lane = px < -.33 ? 0 : px > .33 ? 2 : 1, ok = lane === q.ans;
          if (ok) { boostT = 3; nitro = Math.min(1, nitro + .5); coins += it.gate.boss ? 0 : 10; say(it.gate.boss ? '🎉 答對！打敗魔王！' : '✅ 答對！加速！', 1.6); if (it.gate.boss) { beat = !hitBoss; bossAsked = true; if (beat) coins += 20; else say('答對了，可惜被打到', 1.6); } }
          else { slowT = .8; speed *= .65; flash = .4; say('❌ 答案是「' + q.opts[q.ans] + '」', 1.8); if (it.gate.boss) bossAsked = true; }
        }
      });
    }
    prevAi = ai; const L2 = Math.floor((pos + PZ) / TL); if (L2 !== lapNow) { lapNow = Math.min(L2, LAPS - 1); if (L2 < LAPS) say(L2 === LAPS - 1 ? '最後一圈！魔王出現！' : '第 ' + (L2 + 1) + ' 圈', 1.6); }
    bossOn = L2 === LAPS - 1 && ((pos + PZ) % TL) > (BS - 40) * SEG && ((pos + PZ) % TL) < (BE + 10) * SEG;
    // 對手
    const me = pos + PZ;
    opps.forEach(o => {
      if (o.fin) return; let k = o.v; const gap = o.z - me; k *= gap > 6000 ? .88 : gap < -4000 ? 1.07 : 1; o.z += MAXS * k * dt * (1 + .03 * Math.sin(pos / 3000 + o.off));
      const sg = segs[Math.floor(o.z / SEG) % N]; o.x += (Math.sin(o.z / 4000 + o.off) * .5 - o.x) * dt * 1.2 - dt * sg.curve * .08 * o.v;
      if (o.z >= TOTAL) o.fin = true;
      if (Math.abs(o.z - me) < 160 && Math.abs(o.x - px) < .3 && inv <= 0) { inv = .6; speed *= .93; flash = .2; }
    });
    // HUD
    const lp = Math.min(LAPS, Math.floor(me / TL) + 1);
    $('#rLap').textContent = '圈 ' + lp + '/' + LAPS; $('#rRank').textContent = '名次 ' + rank() + '/3'; $('#rCoin').textContent = coins; $('#rNit').style.width = nitro * 100 + '%';
    // 題目提示
    let showQ = null;
    gAhead = null;
    for (let k = 0; k < 90; k++) { const s = segs[(Math.floor(me / SEG) + k) % N]; const g = s.items.find(i => i.t === 'gate'); if (g && g.gate.laps.includes(Math.floor((me + k * SEG) / TL)) && g.done !== Math.floor((me + k * SEG) / TL)) { showQ = getQ(g); gAhead = { k, g, L: Math.floor((me + k * SEG) / TL), q: showQ, secs: (k * SEG) / Math.max(900, speed) }; const key = Math.floor((me + k * SEG) / TL) + '' + g.gate.boss; if (warned !== key) { warned = key; say('📖 題目快到了！請看題目', 2.4); } break; } }
    const qd = $('#rQ'); if (showQ) { qd.style.display = 'block'; qd.classList.toggle('near', !!(gAhead && gAhead.k < 45 && gAhead.g.pkL !== gAhead.L));
      const qk = gAhead.L + '_' + gAhead.g.boss;
      if (qd.dataset.k !== qk) { qd.dataset.k = qk; qd.innerHTML = '<div>' + showQ.t + '</div><div class="ch">' + showQ.opts.map((o, i) => '<button data-i="' + i + '">' + o + '</button>').join('') + '</div>';
        qd.querySelectorAll('button').forEach(bt => { bt.onpointerdown = e => { e.preventDefault(); pickAns(+bt.dataset.i); }; }); } }
    else { qd.style.display = 'none'; qd.dataset.k = ''; }
    if (me >= TOTAL) finish();
  }

  function render() {
    // 天空
    const g = ctx.createLinearGradient(0, 0, 0, HY); g.addColorStop(0, th.sky[0]); g.addColorStop(1, th.sky[1]); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    const base = segs[Math.floor((pos + PZ) / SEG) % N]; bgx = (bgx - base.curve * speed * .00004 + 1000) % 1;
    const bdi = AR && AR.bd ? img('b' + THEMES.indexOf(th), AR.bd[THEMES.indexOf(th)]) : null;
    if (bdi) { ctx.imageSmoothingEnabled = false; const bh = Math.round(HY * .72) + 2, bw = bh * bdi.naturalWidth / bdi.naturalHeight; let ox = -((bgx * bw * 2) % bw); for (let xx = ox - bw; xx < W; xx += bw) ctx.drawImage(bdi, xx, HY - bh + 2, bw + 1, bh); } else {
    ctx.font = '70px serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'bottom';
    for (let k = 0; k < 8; k++) { const x = ((k / 5 + bgx) % 1.6) * W - W * .1; ctx.fillText(th.far[k % th.far.length], x, HY + 6); } }
    ctx.fillStyle = th.grass[0]; ctx.fillRect(0, HY, W, H - HY);
    const bp = (pos % SEG) / SEG; let x = 0, dx = -(base.curve * bp);
    const baseI = Math.floor(pos / SEG), cx = px * ROADW;
    const pr = [];
    for (let n = 0; n < DRAW; n++) {
      const s = segs[(baseI + n) % N], rz1 = Math.max(1, n * SEG - (pos % SEG) + 1), rz2 = (n + 1) * SEG - (pos % SEG) + 1;
      const sc1 = CAMD / rz1, sc2 = CAMD / rz2;
      const KY = H * .44;
      const sx1 = W / 2 + sc1 * (x - cx) * W / 2, sx2 = W / 2 + sc2 * (x + dx - cx) * W / 2;
      const sy1 = HY + sc1 * CAMH * KY, sy2 = HY + sc2 * CAMH * KY;
      const w1 = sc1 * ROADW * W / 2, w2 = sc2 * ROADW * W / 2;
      pr[n] = { sx: sx1, sy: sy1, sc: sc1, w: w1, s };
      x += dx; dx += s.curve;
      if (n > 0) pr[n].dummy = 0;
      pr[n].n2 = { sx: sx2, sy: sy2, w: w2 };
    }
    for (let n = DRAW - 1; n >= 0; n--) {
      const a = pr[n], b = a.n2, s = a.s, alt = (Math.floor((baseI + n) / 3)) % 2;
      if (b.sy >= a.sy) continue;
      ctx.fillStyle = th.grass[alt]; ctx.fillRect(0, b.sy, W, a.sy - b.sy + 1);
      poly(a.sx, a.sy, a.w * 1.18, b.sx, b.sy, b.w * 1.18, th.rum[alt]);
      poly(a.sx, a.sy, a.w, b.sx, b.sy, b.w, th.road[alt]);
      if (alt) { [-.34, .34].forEach(o => poly(a.sx + o * a.w, a.sy, a.w * .018, b.sx + o * b.w, b.sy, b.w * .018, th.lane)); }
      // 路邊風景
      if (s.side && a.sc > .0009) { sprite(s.side[0], a.sx - a.w * 1.6, a.sy, a.sc, .55); sprite(s.side[1], a.sx + a.w * 1.6, a.sy, a.sc, .55); }
      // 物件
      const L = Math.floor((baseI + n) * SEG / TL);
      s.items.forEach(it => {
        if (it.t !== 'gate' && it.laps && !it.laps.includes(L)) return; if (it.done === L) return;
        if (it.t === 'coin') sprite('🪙', a.sx + it.off * a.w, a.sy, a.sc, .26, 'coin');
        else if (it.t === 'big') sprite('💰', a.sx + it.off * a.w, a.sy, a.sc, .45, 'bag');
        else if (it.t === 'cone') sprite('🚧', a.sx + it.off * a.w, a.sy, a.sc, .4, Math.abs(it.off * 7 % 2) < 1 ? 'cone' : 'barrier');
        else if (it.t === 'wave') LX.forEach((lx, k) => { if (k !== it.safe) sprite(th.n === '太空' ? '☄️' : th.n === '海底' ? '🫧' : '🍬', a.sx + lx * a.w, a.sy, a.sc, .6); });
        else if (it.t === 'gate' && it.gate.laps.includes(L)) {
          const q = getQ(it); LX.forEach((lx, k) => { const gx = a.sx + lx * a.w, gw = a.w * .5, gh = a.w * .55; ctx.fillStyle = ['#FF6FA5', '#43CFA8', '#6EC3FF'][k]; ctx.fillRect(gx - gw / 2, a.sy - gh, gw, gh); ctx.strokeStyle = '#fff'; ctx.lineWidth = Math.max(1, a.w * .02); ctx.strokeRect(gx - gw / 2, a.sy - gh, gw, gh); ctx.fillStyle = '#fff'; ctx.font = '900 ' + Math.max(12, Math.min(gw * .62, gw * 1.5 / Math.max(2, String(q.opts[k]).length))) + 'px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(q.opts[k], gx, a.sy - gh / 2); });
        }
      });
      // 對手
      opps.forEach(o => { const dz = ((o.z - pos) % TOTAL + TOTAL) % TOTAL; if (Math.floor((dz + pos % SEG) / SEG) === n && dz < DRAW * SEG && dz > 0) { const ks = a.sc * ROADW * W / 2 / 520 * 2.2; drawKart(a.sx + o.x * a.w, a.sy, ks, o.c, 0, o.e); } });
    }
    // 題目倒數＋路面箭頭
    if (gAhead && gAhead.k < 70) { const t = performance.now() / 1000, a = .55 + .45 * Math.sin(t * 9); ctx.save(); ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.globalAlpha = a; ctx.font = '900 ' + Math.round(W * .09) + 'px sans-serif'; ctx.lineWidth = 6; ctx.strokeStyle = '#4A2C3F'; ctx.fillStyle = '#ffd447';
      for (let q = 0; q < 3; q++) { const yy = H * (.56 - q * .045); ctx.globalAlpha = a * (1 - q * .25); ctx.strokeText('︿', W / 2, yy); ctx.fillText('︿', W / 2, yy); }
      ctx.globalAlpha = 1; ctx.font = '900 ' + Math.round(W * .1) + 'px sans-serif'; const txt = '📖 題目 ' + Math.max(1, Math.ceil(gAhead.secs)); ctx.strokeText(txt, W / 2, H * .45); ctx.fillStyle = '#fff'; ctx.fillText(txt, W / 2, H * .45); ctx.restore(); }
    // 魔王
    if (bossOn) { ctx.font = '110px serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(th.n === '太空' ? '👾' : th.n === '海底' ? '🐙' : '👑', W / 2 + Math.sin(pos / 900) * 60, HY - 40); }
    // 玩家
    if (!(flash > 0 && Math.floor(flash * 20) % 2)) drawKart(W / 2 + steer * 6, H * .75, 1.5, '#ff4d6d', steer, '🦒');
    if (boostT > .2) { ctx.fillStyle = 'rgba(255,230,120,.28)'; ctx.fillRect(0, 0, W, H); ctx.strokeStyle = 'rgba(255,255,255,.35)'; ctx.lineWidth = 3; for (let k = 0; k < 12; k++) { const ax = W / 2 + (Math.random() - .5) * W, ay = HY + Math.random() * (H - HY); ctx.beginPath(); ctx.moveTo(ax, ay); ctx.lineTo(ax + (ax - W / 2) * .18, ay + 40); ctx.stroke(); } }
  }

  function finish() {
    if (over) return; over = true; cancelAnimationFrame(raf);
    const rk = 1 + opps.filter(o => o.fin || o.z >= TOTAL).length, rp = [8, 5, 3][rk - 1], gc = rp + Math.round(coins / 10);
    const e = $('#rEnd'); e.style.display = 'grid';
    e.innerHTML = `<div><div class="b">${['🥇', '🥈', '🥉'][rk - 1]} 第 ${rk} 名</div><p style="font-size:22px">總得 ${coins} 枚 × 0.1 ＋ 名次加 ${rp} 枚${bossAsked ? (beat ? '<br>🎉 打敗魔王 +20 金幣' : '<br>魔王還沒打敗') : ''}</p><p style="font-size:26px;font-weight:900">獲得 <span style="color:#ffd447">${gc}</span> 枚遊戲金幣</p><button class="btn" id="rOk">收下金幣</button></div>`;
    $('#rOk').onclick = () => { cleanup(); done(gc, { rank: rk, coins, beat }, false); };
  }
  function cleanup() { cancelAnimationFrame(raf); document.removeEventListener('keydown', kd); document.removeEventListener('keyup', ku); document.removeEventListener('visibilitychange', vis); ov.remove(); }
  const vis = () => { if (document.hidden) cancelAnimationFrame(raf); else if (!over) { last = 0; raf = requestAnimationFrame(loop); } };
  document.addEventListener('visibilitychange', vis);
  const qb = document.createElement('button'); qb.className = 'btn x'; qb.textContent = '離開'; qb.style.cssText = 'padding:4px 12px;font-size:16px'; qb.onclick = () => { cleanup(); done(0, null, true); }; $('.rw').appendChild(qb);
  function loop(t) {
    const dt = last ? Math.min(.05, (t - last) / 1000) * (window.GRace.ts || 1) : 0; last = t;
    const steps = Math.max(1, Math.ceil(dt / .05)); for (let k = 0; k < steps && !over; k++) update(dt / steps);
    if (msgT > 0) { msgT -= dt; if (msgT <= 0) $('#rMsg').textContent = ''; }
    if (!over) { render(); raf = requestAnimationFrame(loop); }
  }
  say('🏁 ' + th.n, 1.2); raf = requestAnimationFrame(loop);
  window.GRace._dbg = { get: () => ({ pos, speed, px, coins, rank: rank(), lap: lapNow }), set: o => { if (o.pos != null) pos = o.pos; if (o.px != null) px = o.px; } };
}
window.GRace = { play, ts: 1, themes: THEMES.map(t => t.n) };
})();
