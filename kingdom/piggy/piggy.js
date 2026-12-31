/* GiraffePiggy — 長頸鹿伸手存錢筒模組（從「段考訂正·吃豆大冒險」抽出）
 * 把錢幣拖到黃色圓盤（或點一下），蓋子打開、長頸鹿探頭伸蹄把錢拿走；可選 5 種箱色、顯示累積總額與 10/5/1 元枚數。
 * 用法：
 *   <link rel="stylesheet" href="piggy/piggy.css"><script src="piggy/piggy.js"></script>
 *   GiraffePiggy.init({ storeKey:"my-piggy", className:"GF08", onChange(state){} });
 *   await GiraffePiggy.deposit("小明", 37, "🎮 獎金");   // 自動拆成 10/5/1 元錢幣讓學生投入，回傳實際投入金額
 *   GiraffePiggy.open("", [], "🦒 存錢箱");              // 只看目前存款
 *   await GiraffePiggy.chests("小明","訂正完成");         // 寶盒：0/5/10 元三選一，再去存錢
 *   GiraffePiggy.stats();                                // 今日統計（誰拿了多少）
 * 資料：預設存在 localStorage（storeKey）；也可 init({state:物件, save:fn}) 交給宿主保存。state={tot,col,log:[{t,d,a,s,w}]}
 */
(function(){
"use strict";
const H={storeKey:"giraffe-piggy-v1",className:"全班",onChange:null,hostSave:null,vol:.45};
let ST=null;
const fresh=()=>({tot:0,col:"yellow",log:[]});
function loadST(){try{const o=JSON.parse(localStorage.getItem(H.storeKey));if(o&&typeof o==="object"){o.log=o.log||[];o.col=o.col||"yellow";o.tot=o.tot||0;return o}}catch(e){}return fresh()}
function save(){try{if(H.hostSave)H.hostSave(ST);else localStorage.setItem(H.storeKey,JSON.stringify(ST))}catch(e){}try{H.onChange&&H.onChange(ST)}catch(e){}}
function pig(){if(!ST)ST=loadST();return ST}
const dayKey=()=>{const d=new Date();return d.getFullYear()+"-"+(d.getMonth()+1)+"-"+d.getDate()};
let AC=null;
const tone=(f,d,type,vol,delay)=>{try{const C=AC||(AC=new(window.AudioContext||window.webkitAudioContext)());if(C.state==="suspended")C.resume();const t=C.currentTime+(delay||0),o=C.createOscillator(),g=C.createGain();o.type=type||"square";o.frequency.value=f;const v=(vol||.08)*H.vol*2;g.gain.setValueAtTime(v,t);g.gain.exponentialRampToValueAtTime(.0001,t+d);o.connect(g);g.connect(C.destination);o.start(t);o.stop(t+d+.02)}catch(e){}};
const PIGCOL=['yellow','pink','blue','purple','green'],PIGNM={yellow:'小黃',pink:'小粉',blue:'小藍',purple:'小紫',green:'小綠'};
const E=s=>String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
function pigAdd(n,a,src){const p=pig(n);p.tot+=a;p.log.push({t:Date.now(),d:dayKey(),a,s:src,w:n});if(p.log.length>800)p.log=p.log.slice(-800);save()}
const todayOf=p=>(p.log||[]).filter(x=>x.d===dayKey());
const sum=a=>a.reduce((x,y)=>x+y.a,0);
function coinsOf(n){const o=[];let r=Math.max(0,Math.round(n));while(r>=10&&o.length<40){o.push(10);r-=10}while(r>=5&&o.length<40){o.push(5);r-=5}while(r>=1&&o.length<40){o.push(1);r-=1}return o}
let OV=null;
function ov(c2){if(OV)OV.remove();OV=document.createElement('div');OV.className='gm-ov '+(c2||'');document.body.appendChild(OV);return OV}
function ovClose(){if(OV){OV.remove();OV=null}}
const coinSvg=(v,px)=>`<svg class="gm-coin-svg" width="${px||64}" height="${px||64}" viewBox="0 0 100 100"><use href="#gmc${v}"/></svg>`;
const COINPX={10:66,5:58,1:48};
function defs(){if(document.getElementById('gmDefs'))return;const d=document.createElement('div');d.id='gmDefs';d.style.cssText='position:absolute;width:0;height:0;overflow:hidden';
 const mk=(id,o,i,rim,txt,fs)=>`<symbol id="gmc${id}" viewBox="0 0 100 100"><defs><radialGradient id="gg${id}o" cx=".35" cy=".3" r=".9"><stop offset="0" stop-color="${o[0]}"/><stop offset=".6" stop-color="${o[1]}"/><stop offset="1" stop-color="${o[2]}"/></radialGradient><radialGradient id="gg${id}i" cx=".35" cy=".3" r=".9"><stop offset="0" stop-color="${i[0]}"/><stop offset=".6" stop-color="${i[1]}"/><stop offset="1" stop-color="${i[2]}"/></radialGradient></defs><circle cx="50" cy="50" r="47" fill="url(#gg${id}o)" stroke="${rim}" stroke-width="3"/><circle cx="50" cy="50" r="36" fill="url(#gg${id}i)" stroke="${rim}" stroke-width="1.6"/><path d="M20 38 A33 33 0 0 1 48 17" fill="none" stroke="#fff" stroke-opacity=".7" stroke-width="4" stroke-linecap="round"/><text x="50" y="${50+fs*.36}" text-anchor="middle" font-family="Arial Rounded MT Bold,Arial,sans-serif" font-weight="800" font-size="${fs}" fill="${txt}">${id}</text><text x="50" y="87" text-anchor="middle" font-size="9" font-weight="700" fill="${txt}" opacity=".75">元</text></symbol>`;
 d.innerHTML='<svg width="0" height="0">'+mk(10,['#fff3c4','#e8c04a','#b88a1c'],['#f4f4f6','#c9ccd4','#8d93a3'],'#8a6410','#5b4a14',34)+mk(5,['#fbfbfd','#cfd3dc','#9097a6'],['#fbfbfd','#d9dce4','#a2a8b6'],'#767d8e','#4c5262',38)+mk(1,['#ffd9b0','#d98a4a','#9b5524'],['#f0b27a','#cf7a38','#93501f'],'#7a4217','#6b3510',40)+'<symbol id="gmcP" viewBox="0 0 100 100"><circle cx="50" cy="50" r="46" fill="#f2c040" stroke="#a87410" stroke-width="6"/><circle cx="50" cy="50" r="32" fill="#ffe07a" stroke="#c99a1c" stroke-width="4"/><path d="M28 40 A26 26 0 0 1 48 26" stroke="#fff" stroke-opacity=".8" stroke-width="6" fill="none" stroke-linecap="round"/></symbol></svg>';
 document.body.appendChild(d)}
const beepCoin=()=>{tone(988,.08,'square',.07);tone(1319,.22,'square',.07,.08)};
const pileN=t=>Math.min(70,Math.max(0,Math.ceil(t/5)));
const pilePos=i=>{const r=Math.floor(i/9),c=i%9;return[33+c*5.6+(r%2?2.8:0)+((i*37)%7-3)*.35,86-r*2.7+((i*53)%5-2)*.3]};
function renderPile(box,t,anim){const p=box.querySelector('.gm-pile');if(!p)return;const n=pileN(t);while(p.children.length>n)p.lastChild.remove();while(p.children.length<n){const[x,y]=pilePos(p.children.length);p.insertAdjacentHTML('beforeend',`<svg class="gm-pc ${anim?'new':''}" viewBox="0 0 100 100" style="left:${x}%;top:${y}%"><use href="#gmcP"/></svg>`)}}

/* ===== 偷錢箱（仿影片：放錢到圓盤 → 蓋子打開 → 長頸鹿探頭伸蹄抓錢 → 蓋子關上）===== */
const BOXC={yellow:['#ffd34a','#f0b323','#ffe58a'],pink:['#ff9cc2','#f06a9d','#ffc2da'],blue:['#8fd0ff','#4ea6e8','#bfe5ff'],purple:['#c3adff','#9275e6','#ddd0ff'],green:['#86e0a8','#45bd78','#b9f0cf']};
const TRAYC={10:38,5:34,1:28};
function boxSvg(col){
  const C=BOXC[col]||BOXC.yellow,SP='#8a5a2b';
  const spots=[[88,176,15,11,-20],[132,236,17,12,15],[246,168,13,10,30],[290,246,16,11,-10],[322,196,12,9,0],[78,246,12,9,25],[186,252,13,9,-15]].map(s=>`<ellipse cx="${s[0]}" cy="${s[1]}" rx="${s[2]}" ry="${s[3]}" fill="${SP}" opacity=".85" transform="rotate(${s[4]} ${s[0]} ${s[1]})"/>`).join('');
  return `<svg id="gmBox" class="gm-boxsvg" viewBox="0 0 400 300" role="img" aria-label="長頸鹿存錢箱">
  <defs><clipPath id="gmClip"><rect x="0" y="0" width="400" height="152"/></clipPath></defs>
  <ellipse cx="205" cy="278" rx="178" ry="14" fill="#0003"/>
  <polygon points="60,150 250,150 275,112 85,112" fill="#3a2010"/>
  <polygon points="250,150 340,150 365,112 275,112" fill="${C[2]}" stroke="${C[1]}" stroke-width="2"/>
  <polygon id="gmLid" points="60,150 250,150 275,112 85,112" fill="${C[2]}" stroke="${C[1]}" stroke-width="3" stroke-linejoin="round"/>
  <g id="gmLidSp"><ellipse cx="130" cy="132" rx="14" ry="5" fill="${SP}" opacity=".8"/><ellipse cx="200" cy="130" rx="11" ry="4" fill="${SP}" opacity=".8"/></g>
  <g id="gmChar" clip-path="url(#gmClip)">
    <g id="gmHead" transform="translate(0,170)">
      <rect x="148" y="40" width="40" height="230" rx="14" fill="#f4c24a"/><ellipse cx="160" cy="130" rx="8" ry="6" fill="${SP}" opacity=".7"/><ellipse cx="176" cy="190" rx="9" ry="7" fill="${SP}" opacity=".7"/>
      <line x1="154" y1="12" x2="150" y2="-12" stroke="#c9922a" stroke-width="6" stroke-linecap="round"/><circle cx="150" cy="-14" r="7" fill="${SP}"/>
      <line x1="176" y1="10" x2="182" y2="-14" stroke="#c9922a" stroke-width="6" stroke-linecap="round"/><circle cx="182" cy="-16" r="7" fill="${SP}"/>
      <ellipse cx="136" cy="30" rx="16" ry="9" fill="#f4c24a" transform="rotate(-25 136 30)"/><ellipse cx="198" cy="28" rx="14" ry="8" fill="#f4c24a" transform="rotate(20 198 28)"/>
      <ellipse cx="170" cy="36" rx="38" ry="32" fill="#f7c948" stroke="#c9922a" stroke-width="2.5"/>
      <ellipse cx="190" cy="52" rx="26" ry="18" fill="#fbe5a6" stroke="#c9922a" stroke-width="2"/><circle cx="183" cy="52" r="2.6" fill="#7a4a1a"/><circle cx="197" cy="52" r="2.6" fill="#7a4a1a"/>
      <ellipse cx="150" cy="22" rx="7" ry="5" fill="${SP}" opacity=".75"/><ellipse cx="178" cy="12" rx="6" ry="4" fill="${SP}" opacity=".75"/>
      <g id="gmEyeO"><circle cx="176" cy="30" r="8" fill="#fff" stroke="#6b4a1a" stroke-width="1.5"/><circle id="gmPupil" cx="180" cy="31" r="4.4" fill="#222"/><circle cx="182" cy="29" r="1.5" fill="#fff"/></g>
      <path id="gmEyeC" d="M168 31 Q176 22 184 31" fill="none" stroke="#3a2010" stroke-width="3.5" stroke-linecap="round" style="display:none"/>
      <ellipse cx="160" cy="46" rx="7" ry="4.5" fill="#ff9aa8" opacity=".7"/>
    </g>
    <path id="gmArm" d="M205 175 Q250 170 290 120" fill="none" stroke="#f4c24a" stroke-width="19" stroke-linecap="round" style="display:none"/>
    <path id="gmArm2" d="M205 175 Q250 170 290 120" fill="none" stroke="#c9922a" stroke-width="2" stroke-linecap="round" stroke-dasharray="1 15" style="display:none"/>
    <g id="gmHoof" style="display:none"><ellipse cx="0" cy="0" rx="13" ry="11" fill="#4a2c12"/><path d="M0 -10 V8" stroke="#2a1608" stroke-width="2"/><ellipse cx="-4" cy="-4" rx="4" ry="2.6" fill="#fff" opacity=".35"/></g>
    <g id="gmCarry" style="display:none"><use id="gmCarryU" href="#gmc10" x="-18" y="-18" width="36" height="36"/></g>
  </g>
  <polygon points="340,150 365,112 365,236 340,270" fill="${C[1]}"/>
  <rect x="60" y="150" width="280" height="120" rx="6" fill="${C[0]}" stroke="${C[1]}" stroke-width="3"/>
  ${spots}
  <circle cx="200" cy="212" r="40" fill="#fffaf0" stroke="${C[1]}" stroke-width="5"/>
  <g transform="translate(200,212)"><line x1="-13" y1="-26" x2="-15" y2="-36" stroke="#c9922a" stroke-width="4" stroke-linecap="round"/><circle cx="-15" cy="-38" r="4" fill="${SP}"/><line x1="11" y1="-26" x2="14" y2="-36" stroke="#c9922a" stroke-width="4" stroke-linecap="round"/><circle cx="14" cy="-38" r="4" fill="${SP}"/><ellipse cx="0" cy="-6" rx="26" ry="22" fill="#f7c948" stroke="#c9922a" stroke-width="2"/><ellipse cx="0" cy="8" rx="15" ry="10" fill="#fbe5a6" stroke="#c9922a" stroke-width="1.5"/><circle cx="-5" cy="8" r="1.8" fill="#7a4a1a"/><circle cx="5" cy="8" r="1.8" fill="#7a4a1a"/><circle cx="-10" cy="-10" r="3.4" fill="#222"/><circle cx="10" cy="-10" r="3.4" fill="#222"/><ellipse cx="-16" cy="-16" rx="5" ry="3" fill="${SP}" opacity=".7"/></g>
  <ellipse cx="302" cy="136" rx="42" ry="13" fill="#c98f0e"/><rect x="260" y="128" width="84" height="8" fill="#e0a812"/><ellipse cx="302" cy="128" rx="42" ry="13" fill="#ffd02e" stroke="#e0a812" stroke-width="2"/><ellipse cx="302" cy="128" rx="30" ry="8" fill="#ffe36a" opacity=".7"/>
  <g id="gmTrayCoin" transform="translate(302,121)" style="display:none"><use id="gmTrayU" href="#gmc10" x="-19" y="-19" width="38" height="38"/></g>
  <ellipse id="gmTrayHit" cx="302" cy="124" rx="56" ry="34" fill="transparent"/>
  </svg>`}
function boxCtl(root){
  const $q=s=>root.querySelector(s);
  const lid=$q('#gmLid'),lidSp=$q('#gmLidSp'),head=$q('#gmHead'),arm=$q('#gmArm'),arm2=$q('#gmArm2'),hoof=$q('#gmHoof'),carry=$q('#gmCarry'),carryU=$q('#gmCarryU'),tc=$q('#gmTrayCoin'),tcU=$q('#gmTrayU'),eo=$q('#gmEyeO'),ec=$q('#gmEyeC'),pupil=$q('#gmPupil');
  const ease=t=>t<.5?2*t*t:1-Math.pow(-2*t+2,2)/2,eo2=t=>1-Math.pow(1-t,3);
  const S0={L:0,H:0,A:0,Cs:1};let st={...S0},isOpen=false,closeT=null,alive=true;
  const lerp=(a,b,t)=>a+(b-a)*t;
  const HOOF=[292,120],REST=[205,176];
  function paint(){
    const L=st.L,fy=150-106*L,x0=60+14*L,x1=250+14*L;
    lid.setAttribute('points',`${x0},${fy} ${x1},${fy} 275,112 85,112`);
    lid.setAttribute('fill',L>.45?'#c98f0e':(lid.dataset.top||lid.getAttribute('fill')));
    lidSp.style.display=L>.05?'none':'';
    head.setAttribute('transform',`translate(0,${lerp(170,18,st.H)})`);
    const a=st.A;
    if(a>0.001){const hx=lerp(REST[0],HOOF[0],a),hy=lerp(REST[1],HOOF[1],a)-Math.sin(a*Math.PI)*8,cx=(REST[0]+hx)/2+8,cy=Math.min(REST[1],hy)-26*Math.sin(Math.min(1,a)*Math.PI/1.4)+10;
      const d=`M${REST[0]} ${REST[1]} Q${cx} ${cy} ${hx} ${hy}`;arm.setAttribute('d',d);arm2.setAttribute('d',d);arm.style.display=arm2.style.display=hoof.style.display='';hoof.setAttribute('transform',`translate(${hx},${hy})`);
      if(st.carrying){carry.style.display='';carry.setAttribute('transform',`translate(${hx-2},${hy-10}) scale(${st.Cs})`)}else carry.style.display='none'}
    else{arm.style.display=arm2.style.display=hoof.style.display=carry.style.display='none'}
    const look=Math.max(0,Math.min(1,st.H));pupil.setAttribute('cx',String(lerp(176,181,look)));}
  lid.dataset.top=lid.getAttribute('fill');paint();
  const tw=(ms,fn,e=ease)=>new Promise(r=>{const t0=performance.now();(function f(n){if(!alive)return r();const k=Math.min(1,(n-t0)/ms);fn(e(k));paint();k<1?requestAnimationFrame(f):r()})(t0)});
  const sleep=ms=>new Promise(r=>setTimeout(r,ms));
  const T=(f,d,ty,v,a)=>tone(f,d,ty,v,a);
  async function open(){if(isOpen)return;isOpen=true;clearTimeout(closeT);T(220,.25,'sawtooth',.05);T(330,.2,'sawtooth',.04,.12);await tw(420,k=>st.L=k);T(520,.12,'triangle',.1);await tw(520,k=>st.H=k,eo2);T(660,.1,'triangle',.1);T(880,.1,'triangle',.1,.08)}
  async function close(){if(!isOpen)return;clearTimeout(closeT);await tw(420,k=>st.H=1-k);await tw(380,k=>st.L=1-k);T(150,.12,'square',.09);isOpen=false}
  function placeCoin(v){tc.style.display='';tcU.setAttribute('href','#gmc'+v);const s=TRAYC[v]||34;tcU.setAttribute('x',-s/2);tcU.setAttribute('y',-s/2);tcU.setAttribute('width',s);tcU.setAttribute('height',s);tc.setAttribute('transform','translate(302,121)');T(1200,.07,'square',.07)}
  async function eat(v,onTaken){
    clearTimeout(closeT);await open();placeCoin(v);await sleep(260);
    await tw(520,k=>{st.A=k});ec.style.display='';eo.style.display='none';T(300,.06,'square',.08);
    tc.style.display='none';st.carrying=true;carryU.setAttribute('href','#gmc'+v);const s=(TRAYC[v]||34)*.95;carryU.setAttribute('x',-s/2);carryU.setAttribute('y',-s/2);carryU.setAttribute('width',s);carryU.setAttribute('height',s);st.Cs=1;paint();
    await sleep(120);
    await tw(560,k=>{st.A=1-k;st.Cs=1-.25*k},ease);
    st.carrying=false;eo.style.display='';ec.style.display='none';paint();
    await tw(160,k=>{},ease);beep2();if(onTaken)onTaken();
    st.A=0;paint();
    closeT=setTimeout(()=>{close()},1100)}
  const beep2=()=>{T(988,.08,'square',.07);T(1319,.22,'square',.07,.08)};
  async function settle(){clearTimeout(closeT);await close()}
  return {eat,open,close,settle,destroy(){alive=false;clearTimeout(closeT)},isOpen:()=>isOpen,trayRect:()=>$q('#gmTrayHit').getBoundingClientRect()}}

function tallyHtml(p){const c={10:0,5:0,1:0};(p.log||[]).forEach(x=>{if(c[x.a]!==undefined)c[x.a]++});return [10,5,1].map(v=>`<span class="gm-tl">${coinSvg(v,26)}×${c[v]}</span>`).join('')}
function piggy(name,coins,title,src){
  defs();return new Promise(res=>{
  const p=pig(name),o=ov('gm-pg');let shown=p.tot,dropped=0,chain=Promise.resolve();
  o.innerHTML=`<div class="gm-card"><div class="gm-ttl">${E(title||'🦒 長頸鹿存錢箱')}</div>
   <div class="gm-who">全班的存錢箱<span>${name&&coins.length?'　'+E(name)+' 存入':''}</span></div>
   <div class="gm-grid"><div class="gm-pigcol"><div class="gm-pigbox">${boxSvg(p.col)}</div>
   <div class="gm-tot">NT$ <b id="gmTot">${shown}</b></div><div class="gm-tally" id="gmTally">${tallyHtml(p)}</div>
   <div class="gm-cols">${PIGCOL.map(c=>`<button type="button" class="gm-colb ${c===p.col?'on':''}" data-c="${c}">${PIGNM[c]}</button>`).join('')}</div></div>
   <div class="gm-trayc"><div class="gm-hint" id="gmHint">${coins.length?'把錢幣<b>拖到黃色圓盤</b>上放開，或<b>點一下</b>錢幣，長頸鹿就會伸蹄來拿！':'這是目前的存款。'}</div>
   <div class="gm-tray" id="gmTray">${coins.map((v,i)=>`<button type="button" class="gm-coin" data-i="${i}" data-v="${v}" style="width:${COINPX[v]+14}px;height:${COINPX[v]+14}px">${coinSvg(v,COINPX[v])}</button>`).join('')}</div>
   <div class="gm-acts">${coins.length>1?'<button type="button" class="gm-btn alt" id="gmAll">全部投入</button>':''}<button type="button" class="gm-btn" id="gmDone" ${coins.length?'disabled':''}>${coins.length?'完成':'關閉'}</button></div></div></div></div>`;
  const ctl=boxCtl(o);
  const rest=()=>o.querySelectorAll('.gm-coin:not([data-gone])').length;
  o.querySelectorAll('.gm-colb').forEach(b=>b.onclick=()=>{if(dropped||chain!==null&&false)return;p.col=b.dataset.c;save();const bx=o.querySelector('.gm-pigbox');ctl.destroy();bx.innerHTML=boxSvg(p.col);Object.assign(ctl,boxCtl(o));o.querySelectorAll('.gm-colb').forEach(x=>x.classList.toggle('on',x===b))});
  const trayXY=()=>{const r=ctl.trayRect();return{x:r.left+r.width/2,y:r.top+r.height/2,r}};
  function eatCoin(btn,rect){return new Promise(done=>{if(!btn||btn.dataset.gone){done();return}btn.dataset.gone='1';const v=+btn.dataset.v,sz=COINPX[v];const r0=rect||btn.getBoundingClientRect();
    const fl=document.createElement('div');fl.className='gm-fly';fl.innerHTML=coinSvg(v,sz);document.body.appendChild(fl);btn.style.visibility='hidden';
    const s=trayXY(),x0=r0.left+(r0.width-sz)/2,y0=r0.top+(r0.height-sz)/2,tz=Math.max(26,Math.round(s.r.width*.22));
    const an=fl.animate([{left:x0+'px',top:y0+'px',transform:'scale(1)'},{left:(x0+s.x)/2-sz/2+'px',top:Math.min(y0,s.y)-60+'px',transform:'scale(1.1)',offset:.55},{left:s.x-sz/2+'px',top:s.y-sz/2-6+'px',transform:'scale(.6)'}],{duration:rect?260:560,easing:'ease-out',fill:'forwards'});
    an.onfinish=()=>{fl.remove();btn.remove();
      ctl.eat(v,()=>{pigAdd(name,v,src||'chest');dropped+=v;const from0=shown;shown=p.tot;
        const t=o.querySelector('#gmTot');if(t){const st=performance.now();(function tick(n){const k=Math.min(1,(n-st)/350);t.textContent=Math.round(from0+(shown-from0)*k);if(k<1)requestAnimationFrame(tick)})(st)}
        const tl=o.querySelector('#gmTally');if(tl)tl.innerHTML=tallyHtml(p);const pb=o.querySelector('.gm-pigbox');if(pb)pb.animate([{transform:'scale(1)'},{transform:'scale(1.04,.97)'},{transform:'scale(1)'}],220)})
      .then(()=>{if(!rest()){const h=o.querySelector('#gmHint');if(h)h.innerHTML='🎉 都存進去了！';const a=o.querySelector('#gmAll');if(a)a.remove();ctl.settle().then(()=>{const d=o.querySelector('#gmDone');if(d)d.disabled=false;tone(784,.15,'triangle',.15);tone(1047,.25,'triangle',.15,.12)})}done()})}})}
  const enqueue=(btn,rect)=>{chain=chain.then(()=>eatCoin(btn,rect));return chain};
  function wire(btn){let sx=0,sy=0,drag=null,moved=false;
    btn.addEventListener('pointerdown',e=>{if(btn.dataset.gone)return;e.preventDefault();try{btn.setPointerCapture(e.pointerId)}catch(x){}sx=e.clientX;sy=e.clientY;moved=false;
      const sz=COINPX[+btn.dataset.v];drag=document.createElement('div');drag.className='gm-fly drag';drag.innerHTML=coinSvg(+btn.dataset.v,sz);drag.style.display='none';document.body.appendChild(drag)});
    btn.addEventListener('pointermove',e=>{if(!drag)return;if(!moved&&Math.hypot(e.clientX-sx,e.clientY-sy)>8){moved=true;drag.style.display='block';btn.style.opacity='.25'}
      if(moved){const sz=COINPX[+btn.dataset.v];drag.style.left=e.clientX-sz/2+'px';drag.style.top=e.clientY-sz/2+'px';const r=trayXY().r;drag.classList.toggle('hot',Math.hypot(e.clientX-(r.left+r.width/2),e.clientY-(r.top+r.height/2))<r.width*.55)}});
    btn.addEventListener('pointerup',e=>{if(!drag)return;const wm=moved,d=drag;drag=null;d.remove();btn.style.opacity='';
      if(!wm){enqueue(btn,null);return}
      const r=trayXY().r,inside=Math.hypot(e.clientX-(r.left+r.width/2),e.clientY-(r.top+r.height/2))<r.width*.6;
      if(inside){const sz=COINPX[+btn.dataset.v];enqueue(btn,{left:e.clientX-sz/2,top:e.clientY-sz/2,width:sz,height:sz})}});
    btn.addEventListener('pointercancel',()=>{if(drag){drag.remove();drag=null;btn.style.opacity=''}})}
  o.querySelectorAll('.gm-coin').forEach(wire);
  const all=o.querySelector('#gmAll');if(all)all.onclick=()=>{all.disabled=true;[...o.querySelectorAll('.gm-coin:not([data-gone])')].forEach(b=>enqueue(b,null))};
  o.querySelector('#gmDone').onclick=()=>{ctl.destroy();ovClose();res(dropped)}})}

function chests(name,why){
  defs();return new Promise(res=>{
  const o=ov('gm-ch'),vals=[0,5,10].sort(()=>Math.random()-.5);let picked=-1;
  const chestSvg=`<svg viewBox="0 0 120 110" class="gm-chsvg"><ellipse cx="60" cy="102" rx="46" ry="6" fill="#0003"/><g class="gm-lid"><path d="M12 44 Q12 14 60 14 Q108 14 108 44 Z" fill="#b8742c" stroke="#6b3d12" stroke-width="3"/><path d="M36 17 V44 M84 17 V44" stroke="#f2c14e" stroke-width="7"/></g><rect x="12" y="44" width="96" height="52" rx="6" fill="#c98534" stroke="#6b3d12" stroke-width="3"/><path d="M12 62 H108" stroke="#8a5420" stroke-width="3"/><path d="M36 44 V96 M84 44 V96" stroke="#f2c14e" stroke-width="7"/><rect x="50" y="52" width="20" height="22" rx="4" fill="#ffd45a" stroke="#6b3d12" stroke-width="3"/><circle cx="60" cy="62" r="3.5" fill="#6b3d12"/></svg>`;
  o.innerHTML=`<div class="gm-card"><div class="gm-ttl">🎁 ${E(why||'訂正完成！')}</div><div class="gm-who">${E(name)}<span>，選一個寶盒！</span></div>
   <div class="gm-chests">${[0,1,2].map(i=>`<button type="button" class="gm-chest" data-i="${i}">${chestSvg}<div class="gm-chlbl">${'①②③'[i]}</div><div class="gm-reveal" id="gmRv${i}"></div></button>`).join('')}</div>
   <div class="gm-hint" id="gmChH">裡面可能是 0 元、5 元或 10 元，點一個打開看看！</div><div class="gm-acts" id="gmChA"><button type="button" class="gm-btn alt" id="gmSkip">先跳過</button></div></div>`;
  o.querySelector('#gmSkip').onclick=()=>{ovClose();res(0)};
  o.querySelectorAll('.gm-chest').forEach(b=>b.onclick=async()=>{if(picked>=0)return;picked=+b.dataset.i;tone(300,.08,'square',.08);b.classList.add('shake');await new Promise(r=>setTimeout(r,700));b.classList.remove('shake');b.classList.add('open');
    const v=vals[picked];o.querySelector('#gmRv'+picked).innerHTML=(v?coinSvg(v,76):'<span style="font-size:58px;line-height:76px">💨</span>')+`<b>${v} 元</b>`;tone(660,.12,'triangle',.15);tone(990,.2,'triangle',.15,.1);if(v===10)tone(1319,.3,'triangle',.15,.22);
    o.querySelectorAll('.gm-chest').forEach(x=>{if(x!==b){x.classList.add('dim');x.disabled=true}});
    if(!v){o.querySelector('#gmChH').textContent='哎呀，這次是 0 元，下次再加油！';o.querySelector('#gmChA').innerHTML='<button type="button" class="gm-btn" id="gmGo">好吧 ➜</button>';o.querySelector('#gmGo').onclick=()=>{ovClose();res(0)};return}o.querySelector('#gmChH').textContent='太棒了！接著把錢投進全班的長頸鹿存錢筒 ➜';o.querySelector('#gmChA').innerHTML='<button type="button" class="gm-btn" id="gmGo">去存錢 ➜</button>';
    o.querySelector('#gmGo').onclick=async()=>{await piggy(name,[v],'🎁 寶盒獎金','chest');res(v)}})})}

function stats(){
  defs();const o=ov('gm-st'),p=pig();const t=todayOf(p);
  const by={};t.forEach(x=>{const w=x.w||'（舊紀錄）';(by[w]=by[w]||{ch:0,mg:0});if(x.s==='chest')by[w].ch+=x.a;else if(x.s==='mario')by[w].mg+=x.a});
  const rows=Object.keys(by).map(n=>({n,ch:by[n].ch,mg:by[n].mg,td:by[n].ch+by[n].mg})).sort((a,b)=>b.td-a.td);
  const T=rows.reduce((a,r)=>({td:a.td+r.td,ch:a.ch+r.ch,mg:a.mg+r.mg}),{td:0,ch:0,mg:0});const d=new Date();
  o.innerHTML=`<div class="gm-card wide"><div class="gm-ttl">💰 全班存錢筒</div><div class="gm-date">${d.getFullYear()}/${d.getMonth()+1}/${d.getDate()}　${E(H.className)}</div>
   <div class="gm-bigsum">全班今天共賺 <b id="gmSumT">${T.td}</b> 元<small>（寶盒 ${T.ch} 元＋瑪利歐 ${T.mg} 元）</small></div>
   <div class="gm-bigsum" style="margin-top:6px">存錢筒累積總額 <b>${p.tot||0}</b> 元</div>
   <div class="gm-stwrap"><table class="gm-tbl"><tr><th>今天誰拿了</th><th>寶盒</th><th>瑪利歐</th><th>合計</th></tr>${rows.length?rows.map(r=>`<tr><td>${E(r.n)}</td><td>${r.ch}</td><td>${r.mg}</td><td><b>${r.td}</b></td></tr>`).join(''):'<tr class="zero"><td colspan="4">今天還沒有人拿到錢</td></tr>'}</table></div>
   <div class="gm-acts"><button type="button" class="gm-btn alt" id="gmSee">🦒 看長頸鹿</button><button type="button" class="gm-btn" id="gmStC">關閉</button></div></div>`;
  o.querySelector('#gmStC').onclick=ovClose;o.querySelector('#gmSee').onclick=async()=>{await piggy('',[],'🦒 全班存錢箱');stats()}}


function init(o){o=o||{};if(o.storeKey)H.storeKey=o.storeKey;if(o.className)H.className=o.className;if(o.onChange)H.onChange=o.onChange;if(o.save)H.hostSave=o.save;ST=o.state||null;if(o.vol!=null)H.vol=o.vol;pig();return API}
const API={init,open:(name,coins,title,src)=>piggy(name||"",coins||[],title,src),deposit:async(name,amount,title,src)=>{const a=Math.max(0,Math.round(amount||0));if(!a)return 0;return piggy(name,coinsOf(a),title,src||"game")},chests,stats,total:()=>pig().tot,coinsOf,state:pig,close:ovClose};
window.GiraffePiggy=API;
})();
