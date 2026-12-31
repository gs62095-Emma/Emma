/* ClearPiggy — 透明小鹿存錢筒模組（從「數學2上」網站 gs62095-Emma/math2 抽出）
 * 透明的長頸鹿撲滿：金幣一枚一枚掉進牠的肚子裡、每存 5 枚肚子裡多堆一枚；可換 5 種顏色；點長頸鹿可換裝（派對帽／蝴蝶結／眼鏡，解鎖條件由宿主決定）。
 * 用法：
 *   <link rel="stylesheet" href="clearpiggy/clearpiggy.css"><script src="clearpiggy/clearpiggy.js"></script>
 *   ClearPiggy.init({ base:"clearpiggy/", goal:350, onWear(wear){…存檔…}, state:()=>({bs:3,cl:0}) });
 *   const pg=ClearPiggy.mount(容器, { color:"pink", total:120, wear:["hat"] });
 *   await pg.deposit(8);              // 動畫：金幣飛進肚子，總數 +8，回傳 Promise
 *   pg.setTotal(n); pg.setWear([...]); pg.setColor("blue");
 *   ClearPiggy.pickColor(容器, 目前顏色, c=>{…});   // 選顏色畫面
 * 解鎖條件：init({accessories:[{k,n,need,ok:state=>bool,css}]})；ok() 會收到 state() 的回傳值。預設 hat(bs>=3) bow(cl>=3) glasses(bs>=7)。
 */
(function(){
"use strict";
const COLORS=[["yellow","小黃"],["pink","小粉"],["blue","小藍"],["purple","小紫"],["green","小綠"]];
const ACC0=[
 {k:"hat",n:"派對帽",need:"連續登入 3 天",ok:a=>(a.bs|0)>=3,css:"left:23%;top:-14%;width:46%;transform:rotate(-8deg)"},
 {k:"bow",n:"蝴蝶結",need:"多次錯題區清掉 3 題",ok:a=>(a.cl|0)>=3,css:"left:68%;top:7%;width:28%;transform:rotate(14deg)"},
 {k:"glasses",n:"眼鏡",need:"連續登入 7 天",ok:a=>(a.bs|0)>=7,css:"left:6%;top:19%;width:82%"}];
const H={base:"clearpiggy/",goal:350,per:5,acc:ACC0,state:()=>({}),onWear:null,sfx:true};
const esc=s=>String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
let AC=null;
function beep(){if(!H.sfx)return;try{const C=AC||(AC=new(window.AudioContext||window.webkitAudioContext)());if(C.state==="suspended")C.resume();[[988,0,.07],[1319,.07,.14]].forEach(([f,d,l])=>{const o=C.createOscillator(),g=C.createGain(),t=C.currentTime+d;o.type="square";o.frequency.value=f;g.gain.setValueAtTime(.05,t);g.gain.exponentialRampToValueAtTime(.0001,t+l);o.connect(g);g.connect(C.destination);o.start(t);o.stop(t+l+.02)})}catch(e){}}
function defs(){if(document.getElementById("cpDefs"))return;const d=document.createElement("div");d.id="cpDefs";d.style.cssText="position:absolute;width:0;height:0;overflow:hidden";d.innerHTML='<svg width="0" height="0" aria-hidden="true"><defs><symbol id="cpCoin" viewBox="0 0 40 40"><circle cx="20" cy="20" r="18" fill="#FFC83D"/><circle cx="20" cy="20" r="13" fill="#FFDA6B" stroke="#E8A800" stroke-width="2"/><path d="M20 12v16M15 16h8a3 3 0 0 1 0 6h-6a3 3 0 0 0 0 6h8" stroke="#C98A00" stroke-width="2.6" fill="none" stroke-linecap="round"/></symbol></defs></svg>';document.body.appendChild(d)}
const img=n=>H.base+"img/"+n+".webp";
const pileN=t=>Math.min(70,Math.max(0,Math.ceil(t/H.per)));
const pilePos=i=>{const r=Math.floor(i/9),c=i%9;return[33+c*5.6+(r%2?2.8:0)+((i*37)%7-3)*.35,86-r*2.7+((i*53)%5-2)*.3]};
function init(o){o=o||{};["base","goal","per","state","onWear","sfx"].forEach(k=>{if(o[k]!=null)H[k]=o[k]});if(o.accessories)H.acc=o.accessories;if(H.base&&!H.base.endsWith("/"))H.base+="/";return API}
function mount(el,o){
  defs();o=o||{};let color=COLORS.some(c=>c[0]===o.color)?o.color:"pink",total=o.total|0,wear=(o.wear||[]).slice();
  el.innerHTML=`<div class="cp-note"></div><div class="cp-box"></div><div class="cp-total"><span class="cp-n">0</span><small> 枚</small></div><div class="cp-prog"><div></div></div><p class="cp-tip">👆 點長頸鹿可以換裝</p><div class="cp-dress hide"></div>`;
  const q=s=>el.querySelector(s),box=q(".cp-box"),dress=q(".cp-dress"),tip=q(".cp-tip");let shown=total,alive=true;
  const accImgs=()=>H.acc.filter(x=>wear.includes(x.k)).map(x=>`<img src="${img("a_"+x.k)}" alt="" style="${x.css}">`).join("");
  function art(){box.innerHTML=`<div class="cp-wrap"><img src="${H.base}img/pig-${color}.webp" alt="透明小鹿存錢筒"><div class="cp-accs">${accImgs()}</div><div class="cp-pile"></div></div>`;pile(shown,false)}
  function pile(t,anim){const p=q(".cp-pile");if(!p)return;const n=pileN(t);while(p.children.length>n)p.lastChild.remove();while(p.children.length<n){const[x,y]=pilePos(p.children.length);p.insertAdjacentHTML("beforeend",`<svg class="cp-pc ${anim?"new":""}" viewBox="0 0 40 40" style="left:${x}%;top:${y}%"><use href="#cpCoin" width="40" height="40"/></svg>`)}}
  const prog=v=>{q(".cp-prog div").style.width=Math.min(100,v/H.goal*100)+"%"};
  const num=v=>{q(".cp-n").textContent=v};
  function renderDress(){const a=H.state()||{};dress.innerHTML=H.acc.map(x=>{const open=x.ok(a),on=wear.includes(x.k);return `<button type="button" data-k="${x.k}" class="${open?(on?"on":""):"lock"}"><img src="${img("a_"+x.k)}" alt="">${open?esc(x.n)+(on?" ✓":""):"🔒 "+esc(x.n)}<div class="cp-need">${open?(on?"點一下脫掉":"點一下戴上"):esc(x.need)}</div></button>`}).join("");const w=q(".cp-accs");if(w)w.innerHTML=accImgs()}
  box.addEventListener("click",()=>{dress.classList.toggle("hide");tip.classList.toggle("hide",!dress.classList.contains("hide"));renderDress()});
  dress.addEventListener("click",e=>{const b=e.target.closest("button[data-k]");if(!b)return;const x=H.acc.find(y=>y.k===b.dataset.k),a=H.state()||{};if(!x.ok(a))return;wear=wear.includes(x.k)?wear.filter(k=>k!==x.k):wear.concat(x.k);beep();renderDress();try{H.onWear&&H.onWear(wear.slice())}catch(err){console.error(err)}});
  art();num(shown);prog(shown);
  const api={
    el,get total(){return total},
    setTotal(n){total=shown=n|0;num(shown);prog(shown);pile(shown,false)},
    setWear(w){wear=(w||[]).slice();renderDress()},
    setColor(c){if(COLORS.some(x=>x[0]===c)){color=c;art()}},
    note(t){q(".cp-note").textContent=t||""},
    deposit(add,opt){add=Math.max(0,add|0);opt=opt||{};return new Promise(res=>{if(!add){res();return}total+=add;api.note(opt.note||`存入 ${add} 枚金幣！`);let done=0;
      const slot=()=>{const r=box.getBoundingClientRect();return{x:r.left+r.width*.6,y:r.top+r.height*.6}};
      for(let k=0;k<add;k++)setTimeout(()=>{if(!alive||!document.body.contains(el)){res();return}
        const c=document.createElementNS("http://www.w3.org/2000/svg","svg");c.setAttribute("class","cp-fly");c.innerHTML='<use href="#cpCoin"/>';document.body.appendChild(c);
        const s=slot(),x0=s.x+(Math.random()*240-120),y0=s.y-220;
        const an=c.animate([{left:x0+"px",top:y0+"px",opacity:1,transform:"scale(1.2) rotate(0)"},{left:s.x-17+"px",top:s.y-17+"px",opacity:1,transform:"scale(.7) rotate(360deg)"},{left:s.x-17+"px",top:s.y+10+"px",opacity:0,transform:"scale(.3)"}],{duration:900,easing:"ease-in"});
        an.onfinish=()=>{c.remove();shown++;num(shown);prog(shown);pile(shown,true);beep();box.animate([{transform:"scale(1)"},{transform:"scale(1.05,.95)"},{transform:"scale(1)"}],200);if(++done===add){setTimeout(()=>{num(total);prog(total);pile(total,true);res()},120)}}},k*180)})},
    destroy(){alive=false;el.innerHTML=""}};
  return api}
function pickColor(el,cur,cb){el.innerHTML=`<div class="cp-picks">${COLORS.map(c=>`<button type="button" class="cp-pick ${c[0]===cur?"on":""}" data-p="${c[0]}"><img src="${H.base}img/pig-${c[0]}.webp" alt="${c[1]}">${c[1]}</button>`).join("")}</div>`;el.querySelectorAll(".cp-pick").forEach(b=>b.onclick=()=>{el.querySelectorAll(".cp-pick").forEach(x=>x.classList.toggle("on",x===b));beep();cb&&cb(b.dataset.p)})}
const API={init,mount,pickColor,colors:COLORS};
window.ClearPiggy=API;
})();
