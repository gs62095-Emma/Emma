/* MarioMG — 馬力歐風格獎勵小遊戲模組（從「英語冒險島」抽出）
 * 用法：
 *   <link rel="stylesheet" href="minigame/mg-theme.css">
 *   <script src="minigame/mg-module.js"></script>
 *   MarioMG.init({ base:"minigame/", students:[{name,img,cls}], onDone(r){...} });
 *   MarioMG.invite();            // 抽一位學生，10 秒倒數後開始
 *   MarioMG.start({name:"小明"}); // 直接讓指定的人玩（不倒數）
 *   MarioMG.schedule(true);      // 每 15–25 分鐘自動邀請（可關）
 * 完成後 onDone({name,coins,bonus,points}) ，points = (coins+bonus)/10。
 * 依賴（可由 init 覆寫）：S.set{sfx,vol,castMode,cls,miniGame}、store、STUDENTS、VIEW、blobUrl。
 */
(function(){
"use strict";
const H={base:"minigame/",students:[],onDone:null,onLater:null,view:{name:"play"},settings:{sfx:true,vol:1,miniGame:true,castMode:"",cls:""},blobUrl:u=>u};
const S={set:H.settings};
let STUDENTS=H.students;
const VIEW=H.view;
const $=q=>document.querySelector(q);
const esc=s=>String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const r1=x=>Math.round(x*10)/10;
const assetUrl=u=>H.base+u;
const blobUrl=u=>H.blobUrl(u);
const store={get(k,d){try{const v=localStorage.getItem(k);return v==null?d:JSON.parse(v)}catch(e){return d}},set(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}}};
let AC=null;
function ac(){try{if(!AC)AC=new(window.AudioContext||window.webkitAudioContext)();if(AC.state==="suspended")AC.resume()}catch(e){}return AC}
function tone(f,d,type,vol,delay){try{if(!S.set.sfx)return;const c=ac();if(!c)return;const t=c.currentTime+(delay||0),o=c.createOscillator(),g=c.createGain();o.type=type||"square";o.frequency.value=f;const v=(vol||.08)*(S.set.vol==null?1:S.set.vol);g.gain.setValueAtTime(v,t);g.gain.exponentialRampToValueAtTime(.0001,t+d);o.connect(g);g.connect(c.destination);o.start(t);o.stop(t+d+.02)}catch(e){}}
const sfx={coin(){tone(988,.06,"square",.08);tone(1319,.12,"square",.08,.06)},ok(){tone(660,.08,"square",.08);tone(880,.12,"square",.08,.08)},pop(){tone(520,.06,"triangle",.1)},soft(){tone(300,.1,"sine",.08)},tick(){tone(800,.03,"square",.05)},fan(){[523,659,784,1047].forEach((f,i)=>tone(f,.18,"square",.09,i*.1))}};
const MG={due:0,usedKey:"gq-mgused"};
function mgPlan(){MG.due=Date.now()+(15+Math.random()*10)*60000}
function mgPool(){
  const cm=S.set.castMode;
  let list=[];
  if(cm&&cm!=="book")list=STUDENTS.filter(s=>s.cls===cm&&s.name);
  if(!list.length&&S.set.cls)list=STUDENTS.filter(s=>s.cls===S.set.cls&&s.name);
  if(!list.length)list=STUDENTS.filter(s=>s.name);
  return list;
}
function mgPick(skip){
  const pool=mgPool();if(!pool.length)return {name:"Little Hero",img:null};
  let used=store.get(MG.usedKey,[]);
  let cand=pool.filter(s=>!used.includes(s.name)&&s.name!==skip);
  if(!cand.length){used=[];cand=pool.filter(s=>s.name!==skip);if(!cand.length)cand=pool}
  const st=cand[Math.floor(Math.random()*cand.length)];
  used.push(st.name);store.set(MG.usedKey,used);return st;
}
function mgSeconds(){let s;do{s=61+Math.floor(Math.random()*59)}while(s%10===0);return s}
const mgFmt=s=>Math.floor(s/60)+":"+String(s%60).padStart(2,"0");
function mgTick(){
  if(S.set.miniGame===false||!MG.due||Date.now()<MG.due)return;
  if(VIEW.name==="select"||document.getElementById("mgOv"))return;
  mgInvite();
}
function mgInvite(){
  ac();const ov=document.createElement("div");ov.id="mgOv";ov.className="mg-ov";document.body.appendChild(ov);
  let st=mgPick(),left=10,tid=null,stopped=false;
  const face=s=>s.img?`<img src="${blobUrl(s.img)}" alt="">`:`<span class="mg-noface">😀</span>`;
  const draw=()=>{ov.innerHTML=`<div class="mg-invite"><div class="mg-kicker">🎮 Surprise game time!</div><div class="mg-face">${face(st)}</div>
    <h2><b>${esc(st.name)}</b>, come to the TV!</h2><p>Starts in ${left} s. Bump blocks, grab power-ups and eat as many coins as you can!</p>
    <div class="mg-count"><i style="transform:scaleX(${left/10})"></i></div>
    <div class="mg-btns"><button class="btn go big" id="mgGo" type="button">Start</button><button class="btn ghost" id="mgSkip" type="button">Pick another student</button><button class="btn ghost" id="mgLater" type="button">Play later</button></div></div>`;
    $("#mgGo").onclick=go;$("#mgSkip").onclick=()=>{st=mgPick(st.name);left=10;draw();sfx.pop()};$("#mgLater").onclick=()=>{stopped=true;clearInterval(tid);ov.remove();MG.due=Date.now()+2*60000;try{H.onLater&&H.onLater()}catch(e){console.error(e)}}};
  const fit=()=>{const p=ov.querySelector(".mg-invite");if(!p){return}p.style.zoom=1;const r=p.getBoundingClientRect(),k=Math.min(1,(innerHeight-14)/r.height,(innerWidth-14)/r.width);if(k<1)p.style.zoom=Math.max(.42,k)};
  const fitMO=new MutationObserver(fit);fitMO.observe(ov,{childList:true});window.addEventListener("resize",function rz(){if(!ov.isConnected){window.removeEventListener("resize",rz);return}fit()});
  const go=()=>{if(stopped)return;stopped=true;clearInterval(tid);help()};
  const help=()=>{ov.innerHTML=`<div class="mg-invite mg-help"><div class="mg-kicker">🎮 How to play</div><h2><b>${esc(st.name)}</b>, get ready!</h2>
    <table class="mg-keys"><tr><th>Action</th><th>Keyboard</th><th>On screen</th></tr>
    <tr><td>Run left / right</td><td><kbd>←</kbd> <kbd>→</kbd> or <kbd>A</kbd> <kbd>D</kbd></td><td>◀ ▶ (tap once to keep running, tap again to stop)</td></tr>
    <tr><td>Jump (bump blocks from below)</td><td><kbd>Space</kbd> or <kbd>↑</kbd> or <kbd>W</kbd></td><td>Jump</td></tr>
    <tr><td>Shoot fire 🔥 (after eating the 🌼)</td><td><kbd>Alt</kbd></td><td>🔥</td></tr></table>
    <p>🍄 grow bigger · 🌼 fire power · ⭐ invincible · reach the flag for a big bonus! In level 3, step on the red switch in the castle!<br>🐢 🐌 slow for 15 s · 🔥 lose 1 ❤️ · 🌋 stone for 5 s</p>
    <div class="mg-btns"><button class="btn go big" id="mgOk" type="button">OK</button></div></div>`;
    $("#mgOk").onclick=()=>mgPlay(ov,st)};
  draw();sfx.fan();
  tid=setInterval(()=>{if(!ov.isConnected){clearInterval(tid);return}if(stopped)return;left--;if(left<=0){go();return}sfx.tick();draw()},1000);
}
function mgPlay(ov,st){
  const W=1280,H=720,GY=600,T=60,SEC=mgSeconds();let LEN=11000;
  ov.innerHTML=`<div class="mg-wrap"><canvas id="mgCv" width="${W}" height="${H}"></canvas>
   <div class="mg-pad"><button type="button" id="mgL">◀</button><button type="button" id="mgR">▶</button><button type="button" id="mgF">🔥</button><button type="button" id="mgJ" class="mg-j">Jump</button></div></div>`;
  const cv=$("#mgCv"),cx=cv.getContext("2d");
  const img=new Image();let imgOk=false;if(st.img){img.onload=()=>imgOk=true;img.src=blobUrl(st.img)}
  const BS={};for(const k of ["small","big","fire"]){const im=new Image();im.onload=()=>{BS[k]=im};im.src=assetUrl("img/mg-body-"+k+".webp")}
  const MGM={"small": [[128, 30, 241, 152], [176, 25, 286, 157], [149, 17, 261, 158], [174, 46, 280, 195]], "big": [[173, 40, 322, 219], [180, 23, 320, 216], [182, 26, 323, 221], [209, 40, 318, 240]], "fire": [[178, 36, 322, 225], [181, 23, 320, 224], [180, 26, 323, 228], [208, 43, 318, 240]]};
  const PN=["stand","walkA","walkB","jump"],BP={};
  for(const f of ["small","big","fire"])for(const q of PN){const im=new Image();im.onload=()=>{BP[f+q]=im};im.src=assetUrl("img/mg-p-"+f+"-"+q+".webp")}
  const BPOK=()=>["small","big","fire"].every(f=>PN.every(q=>BP[f+q]));
  let FACE=null;if(st.img){const im=new Image();im.onload=()=>{FACE=im};im.src=blobUrl(st.img)}else{const nm=(st.name||"").toLowerCase().replace(/[^a-z0-9]/g,"");if(nm){const cl=(st.cls||"").toLowerCase().replace(/[^a-z0-9]/g,"");const ld=(u,fb)=>{const im=new Image();im.onload=()=>{FACE=im};if(fb)im.onerror=fb;im.src=assetUrl(u)};const base=()=>ld("img/mg-face-"+nm+".webp");if(cl&&cl!=="gh07")ld("img/mg-face-"+cl+"-"+nm+".webp",base);else base()}}
  let walkPh=0,shake=0,wasOn=true,lastVy=0;
  const SC={},SNAMES=["cloudBig","cloudSmall","bush1","bushes3","treeApple","treePine","flowers","sign","rainbow","house","fence","sun"];
  for(const n of SNAMES){const im=new Image();im.onload=()=>{SC[n]=im};im.src=assetUrl("img/mg-s-"+n+".webp")}
  const SCOK=()=>SNAMES.every(n=>SC[n]);
  const X={},XN=["castle","pole","flag","birdUp","birdDown","butterfly","bee","ground","mushrooms","balloon","rock","tuft","windmill","snail","ladybug","puff"];
  for(const n of XN){const im=new Image();im.onload=()=>{X[n]=im};im.src=assetUrl("img/mg-x-"+n+".webp")}
  const IMF=k=>SC[k]||X[k];
  const FX=[];
  const dust=(x,y,n,s=1)=>{for(let i=0;i<n;i++)FX.push({t:"dust",x:x+(Math.random()-.5)*20,y:y-4,vx:(Math.random()-.5)*2.4*s,vy:-Math.random()*1.4*s,life:0,max:22+Math.random()*10,r:5+Math.random()*6*s})};
  const spark=(x,y,n,cols,sp=6)=>{for(let i=0;i<n;i++){const a=Math.random()*6.283,v=2+Math.random()*sp;FX.push({t:"spark",x,y,vx:Math.cos(a)*v,vy:Math.sin(a)*v-1,life:0,max:26+Math.random()*16,r:3+Math.random()*4,c:cols[i%cols.length]})}};
  const ring=(x,y,col)=>FX.push({t:"ring",x,y,vx:0,vy:0,life:0,max:20,r:10,c:col});
  const FWC=["#ff5a5f","#ffd93b","#5fc7ff","#7be07b","#b58cff","#ff9a4a","#ff6fa3"];
  const firework=(x,y)=>{const c0=FWC[Math.floor(Math.random()*FWC.length)],c1=FWC[Math.floor(Math.random()*FWC.length)];spark(x,y,26,[c0,c1,"#fff"],7);ring(x,y,c0);sx.fire()};
  const N={};for(const n of ["turtA","turtB","snlA","snlB","btur","bsnl","pillar","volc"]){const im=new Image();im.onload=()=>{N[n]=im};im.src=assetUrl("img/mg-n-"+n+".webp")}
  const SLOW=900,STONE=300;
  const O={},ONAMES=["slimeA","slimeB","slimeFlat","mush","flower","star","coin","fireball","qblock","brick","empty","pipe"];
  for(const n of ONAMES){const im=new Image();im.onload=()=>{O[n]=im};im.src=assetUrl("img/mg-o-"+n+".webp")}
  const OBJOK=()=>ONAMES.every(n=>O[n]);
  function drawPipe(x,y,w,h){const im=O.pipe,s=(w+10)/im.width,rimH=im.height*.47*s,sx0=0,sw=im.width;
    const by=y+rimH-4;cx.drawImage(im,0,im.height*.56,sw,im.height*.36,x-5,by,w+10,Math.max(4,y+h-by+6));
    cx.drawImage(im,0,0,sw,im.height*.5,x-5,y,w+10,im.height*.5*s)}
  const keys={l:false,r:false,j:false,f:false};let jumpHeld=false,fireHeld=false;
  const kmap={ArrowLeft:"l",a:"l",A:"l",ArrowRight:"r",d:"r",D:"r",ArrowUp:"j",w:"j",W:"j"," ":"j",Alt:"f",f:"f",F:"f",z:"f",Z:"f"};
  const kd=e=>{const k=kmap[e.key];if(!k)return;e.preventDefault();e.stopPropagation();keys[k]=true};
  const ku=e=>{const k=kmap[e.key];if(!k)return;e.preventDefault();e.stopPropagation();keys[k]=false};
  window.addEventListener("keydown",kd,true);window.addEventListener("keyup",ku,true);
  const bind=(id,k)=>{const b=$(id);const on=e=>{e.preventDefault();try{b.setPointerCapture(e.pointerId)}catch(_){}keys[k]=true};const off=e=>{e.preventDefault();keys[k]=false};b.addEventListener("pointerdown",on);["pointerup","pointercancel","lostpointercapture"].forEach(t=>b.addEventListener(t,off));b.addEventListener("contextmenu",e=>e.preventDefault())};
  bind("#mgJ","j");bind("#mgF","f");
  /* 手指點一下:◀ ▶ 為「持續跑」開關(單指也能邊跑邊跳);再點同一鍵停止,點另一方向則換向 */
  const runBtn=(id,k,o)=>{const b=$(id),ob=$(o.id);b.addEventListener("pointerdown",e=>{e.preventDefault();const was=keys[k];keys.l=keys.r=false;ob.classList.remove("on");if(!was){keys[k]=true;b.classList.add("on")}else b.classList.remove("on")});b.addEventListener("contextmenu",e=>e.preventDefault())};
  runBtn("#mgL","l",{id:"#mgR"});runBtn("#mgR","r",{id:"#mgL"});
  /* ---------- original 8-bit style music + sfx ---------- */
  const mf=m=>440*Math.pow(2,(m-69)/12),NM={C:0,D:2,E:4,F:5,G:7,A:9,B:11};
  const nn=s=>s==="_"?null:12*(+s[1]+1)+NM[s[0]];
  const MEL=("E5 G5 A5 G5 E5 D5 C5 _ D5 E5 G5 E5 D5 C5 A4 _ A4 C5 D5 E5 G5 E5 D5 C5 D5 G5 E5 D5 C5 A4 G4 _ "+
    "C5 C5 E5 G5 C6 G5 E5 G5 A5 A5 G5 E5 D5 E5 C5 _ F5 A5 C6 A5 F5 A5 G5 E5 D5 E5 G5 D5 C5 _ C5 _").split(" ").map(nn);
  const BASS=[48,43,45,40,48,41,43,48];
  let mStep=0,mNext=0,mTmr=0;
  const mvol=()=>.06*Math.max(.25,(S.set.vol||60)/100);
  function musicStart(){const c=ac();if(!c||S.set.sfx===false)return;mNext=c.currentTime+.15;
    mTmr=setInterval(()=>{while(mNext<c.currentTime+.5){const s=mStep%64,at=Math.max(0,mNext-c.currentTime),m=MEL[s];
      if(m!=null)tone(mf(m),.17,"square",mvol(),at);
      if(s%2===0){const r=BASS[Math.floor(s/8)];tone(mf((s%4===0?r:r+7)),.3,"triangle",mvol()*1.7,at)}
      if(s%4===2)tone(8000,.02,"square",mvol()*.25,at);
      mStep++;mNext+=.2}},120)}
  const musicStop=()=>clearInterval(mTmr);
  const sx={
    power(){if(!S.set.sfx)return;[392,494,587,784,988].forEach((f,i)=>tone(f,.12,"square",.09,i*.07))},
    fire(){if(!S.set.sfx)return;tone(900,.08,"square",.07);tone(500,.1,"square",.06,.05)},
    bump(){if(!S.set.sfx)return;tone(150,.1,"square",.1)},
    brk(){if(!S.set.sfx)return;tone(220,.07,"sawtooth",.09);tone(140,.12,"sawtooth",.08,.05)},
    star(){if(!S.set.sfx)return;[523,659,784,1047,784,659].forEach((f,i)=>tone(f,.08,"square",.08,i*.06))},
    snip(){if(!S.set.sfx)return;tone(2200,.04,"square",.07);tone(1500,.05,"square",.07,.06)},
    flag(){if(!S.set.sfx)return;[523,659,784,1047,1319,1568].forEach((f,i)=>tone(f,.16,"square",.09,i*.11))}
  };
  /* ---------- level ---------- */
  const G={ground:[],rects:[],coins:[],foes:[],items:[],balls:[],parts:[],pops:[],mp:[],jets:[],planks:[],bags:[],eb:[],bridge:null,sw:null};
  let units=0,bonus=0,coins=0;
  const rc=(x,y,type,content)=>G.rects.push({x,y,w:T,h:T,type,content,bump:0,gone:false});
  const arc=(x0,w,yb,n)=>{const low=yb>=GY-100,pz=lvl===1?.35:lvl===2?.45:.55,pv=lvl===1?.25:lvl===2?.35:.45;for(let i=0;i<n;i++){if(low&&Math.random()<pz)continue;const t=n>1?i/(n-1):.5;G.coins.push({x:x0+w*t,y:yb-Math.sin(t*Math.PI)*70,got:false,ph:Math.random()*6,vf:!low&&Math.random()<pv})}};
  let lvl=1,bannerT=0;
  /* ---------- v2: foes with kinds, moving/falling platforms, lava jets, bridge+switch (level 3) ---------- */
  const mkFoe=(x,mn,mx,dir,ph,pf)=>{const r=Math.random(),f={x,min:mn,max:mx,dir,alive:true,sq:0,sp:lvl===1?1.6:lvl===2?1.9:2.2,yo:0,vy:0,t:Math.floor(Math.random()*60)};
    if(r<pf){f.kind="fly";f.base=130+Math.random()*60;f.min=x-170;f.max=x+170;f.sp+=.3}else if(r<pf+ph){f.kind="hop"}f.sp+=.2;f.chase=Math.random()<(lvl===1?.35:lvl===2?.65:.9);f.rng=lvl===1?400:lvl===2?470:540;return f};
  const mkAmb=(x)=>({x,min:x-300,max:x+300,dir:-1,alive:true,sq:0,sp:(lvl===1?2.3:lvl===2?2.7:3.1),yo:-80,vy:0,t:0,kind:"amb",hid:true,chase:true,rng:900});
  /* money-bag stairs: a pit with high stair platforms over it; the bag (10 coins) sits on the top; a miss = fall = lose a life */
  const cdT=()=>(lvl===2?170:130)+Math.floor(Math.random()*(lvl===2?90:70));
  const mkDrag=(x)=>({x,min:x-210,max:x+210,dir:Math.random()<.5?1:-1,alive:true,sq:0,sp:1.3,yo:0,base:210+Math.random()*50,vy:0,t:0,kind:"drag",ph:0,pt:0,cd:50+Math.floor(Math.random()*70)});
  const mkSpir=(x)=>({x,min:x-280,max:x+280,dir:-1,alive:true,sq:0,sp:1.1,yo:0,base:150+Math.random()*90,vy:0,t:0,kind:"spir",ph:0,pt:0,cd:50+Math.floor(Math.random()*70),chase:true,air:true,rng:650});
  const mkFire=(x)=>Math.random()<.5?mkDrag(x):mkSpir(x);
  const mkTurret=(x)=>({x,min:x,max:x,dir:-1,alive:true,sq:0,sp:0,yo:0,vy:0,t:0,kind:"turret",ph:0,pt:0,cd:60+Math.floor(Math.random()*70)});
  const mkShooter=(x)=>{const f=mkFoe(x,x-200,x+200,1,0,1);f.kind="fly";f.base=170+Math.random()*50;f.chase=false;f.shoot=true;f.sp=1.2;f.ph=0;f.pt=0;f.cd=50+Math.floor(Math.random()*70);return f};
  const fireZone=(x)=>{G.foes.push(mkFire(x+200));G.foes.push(mkFire(x+560));arc(x+60,180,GY-90,4);arc(x+380,180,GY-90,4);return 760};
  const shootZone=(x)=>{G.foes.push(mkTurret(x+170));G.foes.push(mkShooter(x+430));G.foes.push(mkFire(x+520));G.foes.push(mkTurret(x+740));arc(x+250,180,GY-90,4);arc(x+560,160,GY-90,4);return 900};
  const scPipe=(x)=>{const h=Math.random()<.5?90:150;G.rects.push({x,y:GY-h,w:90,h,type:"pipe",bump:0,gone:false,sc:{st:0,cd:30+Math.floor(Math.random()*90),ext:0}});arc(x-30,150,GY-h-80,4);return 420};
  const bagStair=(x,gaps)=>{const g0=x,lx=x+130,ux=lx+3*T+90,g1=ux+3*T+150;gaps.push([g0,g1]);for(let i=0;i<3;i++)rc(lx+i*T,GY-210,"brick",null);for(let i=0;i<3;i++)rc(ux+i*T,GY-400,"brick",null);arc(lx,2*T,GY-270,3);G.bags.push({x:ux+1.5*T,y:GY-400,got:false});return g1-x+260};
  const stair=(x0)=>{for(let i=0;i<3;i++)rc(x0+i*T,GY-210,"brick",null);const x1=x0+3*T+90;for(let i=0;i<3;i++)rc(x1+i*T,GY-400,i===1?"q":"brick",i===1?"coin":null);arc(x1,2*T,GY-470,5);arc(x0,2*T,GY-270,3)};
  const mkCrawl=(kind,x)=>({x,min:x-130,max:x+130,dir:Math.random()<.5?1:-1,alive:true,sq:0,sp:kind==="turt"?1:.6,yo:0,vy:0,t:Math.floor(Math.random()*60),kind,chase:false,rng:0});
  /* crawlers are put on open ground, spread over the whole level */
  const putCrawl=(kinds,gaps)=>{const used=[];const free=x=>x>700&&x<LEN-260&&!gaps.some(([a,b])=>x>a-170&&x<b+170)&&!G.rects.some(r=>r.y+r.h>GY-70&&x>r.x-160&&x<r.x+r.w+160)&&!used.some(u=>Math.abs(u-x)<330);
    kinds.forEach((k,i)=>{const c=700+(LEN-1100)*(i+.5)/kinds.length;for(let d=0;d<LEN;d+=30){const x=free(c+d)?c+d:free(c-d)?c-d:0;if(x){used.push(x);G.foes.push(mkCrawl(k,x));break}}})};
  /* level 3: a crater on the ground that spits lava every few seconds; jump over it while it is quiet */
  const volcZone=x=>{G.rects.push({x:x+150,y:GY-58,w:150,h:58,type:"volc",bump:0,gone:false,vt:Math.floor(Math.random()*230)});arc(x+120,210,GY-210,5);return 500};
  const volcPh=r=>(clock+r.vt)%230,volcH=r=>{const p=volcPh(r);return p<170?0:240*Math.min(1,(p-170)/9,(230-p)/9)};
  function buildLevel(L){
    G.ground.length=0;G.rects.length=0;G.coins.length=0;G.foes.length=0;G.items.length=0;G.balls.length=0;G.parts.length=0;G.pops.length=0;G.mp.length=0;G.jets.length=0;G.planks.length=0;G.bags.length=0;G.eb.length=0;G.bridge=null;G.sw=null;LEN=L===3?9400:11000;
    const gaps=[];let x=800,k=0;
    const row=(x0,n,cont)=>{const qi=Math.floor(n/2);for(let i=0;i<n;i++)rc(x0+i*T,GY-240,i===qi?"q":"brick",i===qi?cont:null);arc(x0,(n-1)*T,GY-300,n)};
    row(x,4,"power");x+=620;
    while(x<LEN-(L===3?1900:700)){
      k++;const r=Math.random();
      if(L===1){
        if(k===3){row(x,5,"power");x+=620;continue}
        if(k===7){row(x,3,"star");x+=520;continue}
        if(k===5){stair(x);x+=3*T+90+3*T+300;continue}
        if(k===9){x+=bagStair(x,gaps);continue}
        if(k===2||k===6||k===11){x+=scPipe(x);continue}
        if(r<.34){const n=3+Math.floor(Math.random()*3),c=Math.random();row(x,n,c<.2?"power":"coin");x+=n*T+320}
        else if(r<.52){const h=Math.random()<.5?90:150;G.rects.push({x,y:GY-h,w:90,h,type:"pipe",bump:0,gone:false,sc:Math.random()<.5?{st:0,cd:40+Math.floor(Math.random()*120),ext:0}:null});arc(x-30,150,GY-h-80,4);x+=420}
        else if(r<.66){const gw=150+Math.random()*65;gaps.push([x,x+gw]);arc(x-40,gw+80,GY-110,5);x+=gw+340}
        else if(r<.92){const n=2+Math.floor(Math.random()*2);for(let i=0;i<n;i++){const fx=x+i*130;G.foes.push(mkFoe(fx,fx-90,fx+130,i%2?1:-1,.25,.08))}if(Math.random()<.5)G.foes.push(mkAmb(x+n*130+120));arc(x,200,GY-90,5);x+=380+n*130}
        else{arc(x,300,GY-70,7);x+=520}
      }else if(L===2){
        /* level 2: cave - more foes, wider gaps, springs */
        if(k===3){row(x,5,"power");x+=620;continue}
        if(k===8){row(x,3,"star");x+=520;continue}
        if(k===5){stair(x);x+=3*T+90+3*T+300;continue}
        if(k===10){x+=bagStair(x,gaps);continue}
        if(k===2||k===6||k===12){x+=scPipe(x);continue}
        if((k===4||k===7||k===11)&&x<LEN-1700){x+=fireZone(x);continue}
        if(r<.18){const n=3+Math.floor(Math.random()*3),c=Math.random();row(x,n,c<.15?"power":"coin");x+=n*T+300}
        else if(r<.34){const h=Math.random()<.5?90:150;G.rects.push({x,y:GY-h,w:90,h,type:"pipe",bump:0,gone:false,sc:Math.random()<.5?{st:0,cd:40+Math.floor(Math.random()*120),ext:0}:null});arc(x-30,150,GY-h-80,4);x+=400}
        else if(r<.56){const gw=205+Math.random()*65;gaps.push([x,x+gw]);arc(x-40,gw+80,GY-120,5);x+=gw+320}
        else if(r<.68){G.rects.push({x,y:GY-34,w:T,h:34,type:"spring",bump:0,gone:false});arc(x-70,200,GY-390,6);x+=470}
        else if(r<.94){const n=3+Math.floor(Math.random()*2);for(let i=0;i<n;i++){const fx=x+i*120;G.foes.push(mkFoe(fx,fx-80,fx+130,i%2?1:-1,.3,.25))}G.foes.push(mkAmb(x+n*120+110));if(Math.random()<.5)G.foes.push(mkAmb(x+n*120+330));if(Math.random()<.4)G.foes.push(mkFire(x+n*120+260));arc(x,200,GY-90,5);x+=420+n*120}
        else{arc(x,300,GY-70,7);x+=460}
      }else{
        /* level 3: volcano castle - lava, moving + falling platforms, jets, bats */
        if(k===3){row(x,5,"power");x+=620;continue}
        if((k===5||k===8)&&x<LEN-2700){x+=bagStair(x,gaps);continue}
        if(k===1){x+=volcZone(x);continue}
        if(k===4){x+=shootZone(x);x+=volcZone(x);continue}
        if(k===6){x+=fireZone(x);continue}
        if(k===2||k===7){x+=scPipe(x);if(k===7)x+=volcZone(x);continue}
        if(r<.12){const n=3+Math.floor(Math.random()*3),c=Math.random();row(x,n,c<.12?"power":"coin");x+=n*T+260}
        else if(r<.22){stair(x);x+=3*T+90+3*T+300}
        else if(r<.40){const h=Math.random()<.5?90:150;G.rects.push({x,y:GY-h,w:90,h,type:"pipe",bump:0,gone:false,sc:Math.random()<.5?{st:0,cd:40+Math.floor(Math.random()*120),ext:0}:null});arc(x-30,150,GY-h-80,4);x+=380}
        else if(r<.54){const gw=330+Math.random()*80;gaps.push([x,x+gw]);const rx=gw/2-75;G.mp.push({kind:"move",x:x+gw/2,y:GY,w:120,ox:x+gw/2,rx,sp:.018+Math.random()*.008,t:Math.random()*6,dx:0});arc(x+20,gw-40,GY-150,6);x+=gw+300}
        else if(r<.64){const gw=215+Math.random()*60;gaps.push([x,x+gw]);G.jets.push({x:x+gw/2,t:Math.floor(Math.random()*170),u:-1,fy:0});arc(x-30,gw+60,GY-170,5);x+=gw+320}
        else if(r<.76){const gw=440;gaps.push([x,x+gw]);for(let i=0;i<3;i++)G.mp.push({kind:"fall",x:x+40+i*135,y:GY,w:90,h:30,state:0,cd:0,vy:0,dx:0});arc(x+30,gw-60,GY-140,6);x+=gw+300}
        else if(r<.93){const n=3+Math.floor(Math.random()*2);for(let i=0;i<n;i++){const fx=x+i*115;G.foes.push(mkFoe(fx,fx-80,fx+130,i%2?1:-1,.3,.4))}G.foes.push(mkAmb(x+n*115+100));G.foes.push(mkAmb(x+n*115+320));G.foes.push(Math.random()<.5?mkShooter(x+n*115+200):mkTurret(x+n*115+240));if(Math.random()<.6)G.foes.push(mkFire(x+n*115+420));arc(x,200,GY-90,5);x+=440+n*115}
        else{arc(x,300,GY-70,7);x+=440}
      }
    }
    if(L===3){const bs=LEN-1500,be=LEN-760;gaps.push([bs,be]);G.bridge={x0:bs,x1:be};arc(bs+120,500,GY-130,6);G.foes.push(mkFoe(bs+330,bs+200,bs+470,-1,0,0));G.foes.push(mkFoe(bs+520,bs+420,bs+640,1,.5,0));G.sw={x:LEN-380,on:false};G.jets.push({x:bs-120,t:0,u:-1,fy:0})}
    if(L===1)putCrawl(["turt","turt","turt","turt"],gaps);else if(L===2)putCrawl(["turt","snl","turt","snl","turt","snl","turt","snl"],gaps);
    let a=-400;for(const [g0,g1] of gaps){G.ground.push({x0:a,x1:g0});a=g1}G.ground.push({x0:a,x1:LEN+1200});if(G.bridge)G.ground.push({x0:G.bridge.x0,x1:G.bridge.x1,bridge:true});
  }
  buildLevel(1);
  const hasGround=x=>G.ground.some(g=>x>=g.x0-6&&x<=g.x1+6);
  const SCN=[],CLD=[];
  (function(){const W2={bush1:34,bushes3:26,flowers:26,fence:14,treeApple:22,treePine:22,house:4,sign:5,mushrooms:18,rock:12,tuft:26,windmill:5,snail:8,ladybug:8,puff:12};const bag=[];for(const k in W2)for(let i=0;i<W2[k];i++)bag.push(k);
    let x=240;SCN.push({k:"sign",x:200,sc:1});
    while(x<LEN+1300){const k=bag[Math.floor(Math.random()*bag.length)];if(hasGround(x)&&hasGround(x+60))SCN.push({k,x,sc:.85+Math.random()*.35,back:k==="treeApple"||k==="treePine"||k==="house"||k==="windmill",ph:Math.random()*6});x+=120+Math.random()*260}
    for(let i=0;i<7;i++)CLD.push({k:i%3?"cloudSmall":"cloudBig",x:i*(W+700)/7+Math.random()*80,y:34+(i%3)*50+Math.random()*30,sc:.7+Math.random()*.4,sp:.1+Math.random()*.2,par:.18+Math.random()*.14});
  })();
  /* ---------- player ---------- */
  let lives=5,lostAll=false;
  const P={x:120,y:GY,vx:0,vy:0,on:true,face:1,inv:0,knock:0,safeX:120,pw:0,star:0,grow:0,sq:0,slow:0,sk:"",stone:0};
  const safe=()=>P.slow>0||P.stone>0;
  const SPR=()=>!!(BS.small&&BS.big&&BS.fire);
  const dims=()=>{const big=P.pw>0,r=big?50:44;if(SPR()){const bh=big?80:58;return {r,bh,hh:Math.round(bh+r*1.75)}}return {r,bh:0,hh:big?150:100}};
  const dm=()=>({w:P.pw?46:42,h:dims().hh});
  window.__mgd={P,G,info:()=>({lives,lvl,coins,LEN})};
  let alertV=0,hbT=0;let left=SEC,camX=-100,over=false,raf=0,last=performance.now(),acc=0,clock=0,flagT=0;
  const pop=(x,y,t)=>G.pops.push({x,y,t:0,s:t});
  const burst=(x,y,c)=>{for(let i=0;i<8;i++)G.parts.push({x,y,vx:(Math.random()-.5)*8,vy:-4-Math.random()*5,t:0,c})};
  function spawnFrom(r){
    r.type="empty";r.bump=10;const cx0=r.x+T/2;
    if(r.content==="coin"){coins++;units++;sfx.coin();pop(cx0,r.y-20,"+1");spark(cx0,r.y-10,9,["#ffe14d","#fff"],5);G.pops.push({x:cx0,y:r.y-10,t:0,s:"",coin:true})}
    else if(r.content==="star"){G.items.push({k:"star",x:cx0,y:r.y,vx:2.6,vy:-8})}
    else{sx.bump();G.items.push(P.pw===0?{k:"mush",x:cx0,y:r.y,vx:2.2,vy:0}:{k:"flower",x:cx0,y:r.y,vx:0,vy:0})}
  }
  function hitBlock(r){
    if(r.type==="q")spawnFrom(r);
    else if(r.type==="brick"){if(P.pw){r.gone=true;sx.brk();burst(r.x+T/2,r.y+T/2,"#d9722f");dust(r.x+T/2,r.y+T,5);shake=Math.max(shake,5)}else{r.bump=8;sx.bump()}}
    else sx.bump();
  }
  function moveItem(o,w,g){
    o.x+=o.vx;
    for(const r of G.rects){if(r.gone)continue;if(o.x+w/2>r.x&&o.x-w/2<r.x+r.w&&o.y>r.y+2&&o.y-w<r.y+r.h){o.vx=-o.vx;o.x+=o.vx*2;break}}
    const pb=o.y;o.vy+=g;o.y+=o.vy;
    if(o.vy>=0){
      if(o.y>=GY&&pb<=GY+16&&hasGround(o.x)){o.y=GY;o.vy=o.k==="star"?-9:0}
      else for(const r of G.rects){if(r.gone)continue;if(o.x>r.x&&o.x<r.x+r.w&&pb<=r.y+2&&o.y>=r.y){o.y=r.y;o.vy=o.k==="star"?-9:0;break}}
    }
  }
  function hurt(){
    if(P.inv||P.star||safe())return;shake=Math.max(shake,7);spark(P.x,P.y-60,12,["#fff","#ffb199"],5);
    if(P.pw>0)P.pw--;
    P.knock=16;P.vy=-9;P.inv=100;sfx.soft();
    lives--;pop(P.x,GY-200,"Lives: "+Math.max(0,lives));loseCoins(true);if(lives<=0){lostAll=true;over=true}
  }
  function fireHit(){hurt()}
  function morph(k){P.slow=SLOW;P.sk=k;P.grow=24;shake=Math.max(shake,4);pop(P.x,P.y-150,k==="turt"?"TURTLE!":"SNAIL!");spark(P.x,P.y-50,22,k==="turt"?["#7ed321","#ff8a1e","#fff"]:["#2f8bff","#ffe9b8","#fff"],6);if(S.set.sfx)[440,370,311,262].forEach((f,i)=>tone(f,.16,"triangle",.14,i*.12))}
  function petrify(x){if(P.inv||P.star||safe())return;P.stone=STONE;P.vx=0;P.vy=0;P.knock=0;if(x!=null){P.x=x;P.y=GY}shake=Math.max(shake,9);pop(P.x,GY-290,"STONE!");spark(P.x,P.y-60,26,["#ff9a1e","#ffd93b","#5a4b66"],7);dust(P.x,P.y,14,1.6);if(S.set.sfx){tone(120,.3,"sawtooth",.14);tone(70,.45,"square",.12,.12)}}
  const volcSide=r=>{const c=r.x+r.w/2,L0=r.x-52,R0=r.x+r.w+52;const ok=x=>hasGround(x-30)&&hasGround(x+30);return P.x<c?(ok(L0)?L0:R0):(ok(R0)?R0:L0)};
  function loseCoins(drop,nn){const n=Math.min(coins,nn||(lvl+1));if(!n)return;coins-=n;units=Math.max(0,units-n);pop(P.x,GY-260,"-"+n+" coins");if(drop)for(let i=0;i<n;i++)G.coins.push({x:P.x+(i-(n-1)/2)*46,y:P.y-90-i%2*40,got:false,ph:Math.random()*6,vf:true,vt:200,dl:26})}
  
  function triggerSwitch(){const sw=G.sw;sw.on=true;flagT=1;shake=14;bonus+=30;sx.flag();pop(P.x,GY-260,"SWITCH +30");
    const br=G.bridge;if(br){let i=0;for(let x=br.x0;x<br.x1;x+=40,i++)G.planks.push({x,y:GY,vy:0,rot:0,d:Math.floor(i*1.5)});G.ground=G.ground.filter(g=>!g.bridge);
      for(const f of G.foes)if(f.alive&&f.x>br.x0-30&&f.x<br.x1+30){f.alive=false;f.sq=0;f.fall=true;f.vy=0;bonus+=2;pop(f.x,GY-70,"+2")}}}
  function platUpdate(){
    for(const m of G.mp){if(m.gone)continue;
      if(m.kind==="move"){const nx=m.ox+Math.sin(clock*m.sp+m.t)*m.rx;m.dx=nx-m.x;m.x=nx}
      else if(m.kind==="fall"){m.dx=0;if(m.state===1){m.cd--;if(m.cd<=0){m.state=2;m.vy=0}}else if(m.state===2){m.vy+=1.1;m.y+=m.vy;if(m.y>GY+320)m.gone=true}}}
    for(const j of G.jets){const ph=(clock+j.t)%170,u=ph/100;j.u=u<1?u:-1;
      if(u<1){j.fy=GY+90-Math.sin(u*Math.PI)*430;if(!P.inv&&!P.star&&!safe()&&Math.abs(P.x-j.x)<34&&Math.abs((P.y-55)-j.fy)<58)petrify(P.safeX)}}
    for(const p of G.planks){if(p.d>0)p.d--;else{p.vy+=.7;p.y+=p.vy;p.rot+=.06}}
    if(lvl===3&&G.sw&&!G.sw.on&&!flagT&&Math.abs(P.x-G.sw.x)<34&&P.y>=GY-4)triggerSwitch();
  }
  function step(){
    clock++;platUpdate();
    if(P.slow>0&&--P.slow===0){P.inv=Math.max(P.inv,90);P.grow=24;sx.power();spark(P.x,P.y-60,20,["#fff","#ffd93b","#5fc7ff"],6)}
    if(P.stone>0&&--P.stone===0){P.inv=Math.max(P.inv,120);sx.brk();shake=Math.max(shake,7);for(let i=0;i<3;i++)burst(P.x,P.y-40-i*60,i%2?"#ff8a1e":"#5a4b66")}
    const ts=P.slow>0?.5:1;
    for(const r of G.rects)if(r.type==="volc"&&!flagT){const p=volcPh(r),vh=volcH(r);if(p===140&&Math.abs(r.x-P.x)<800&&S.set.sfx)tone(80,.4,"sawtooth",.09);
      if(vh>20){const c0=r.x+r.w/2;if(clock%2===0)spark(c0+(Math.random()-.5)*50,r.y-vh*.8,1,["#ffd93b","#ff7a1e"],4);if(Math.abs(P.x-c0)<62&&P.y>r.y-vh&&P.y-dm().h<GY&&!P.inv&&!P.star&&!safe())petrify(volcSide(r))}}
    if(P.stone>0){P.vx=0}else if(P.knock>0){P.knock--}else{const ax=(keys.r?1:0)-(keys.l?1:0);P.vx+=(ax*5.6-P.vx)*.22;if(ax)P.face=ax}
    if(flagT){P.vx=0}
    if(P.inv>0)P.inv--;if(P.star>0)P.star--;
    if(P.on)walkPh+=Math.abs(P.vx)*.05*ts;
    if(keys.j&&P.on&&!jumpHeld&&!flagT&&!P.stone){P.vy=-22;P.on=false;sfx.pop();dust(P.x,P.y,6,1.2);P.sq=-.9}
    jumpHeld=keys.j;if(!keys.j&&P.vy<-6)P.vy*=ts<1?.927:.86;
    if(keys.f&&!fireHeld&&P.pw===2&&G.balls.length<2&&!flagT&&!P.stone){G.balls.push({x:P.x+P.face*30,y:P.y-70,vx:7.5*P.face,vy:0,t:0});sx.fire()}
    fireHeld=keys.f;
    const {w,h}=dm();
    const pb=P.y;P.x+=P.vx*ts;
    for(const r of G.rects){if(r.gone)continue;if(P.x+w/2>r.x&&P.x-w/2<r.x+r.w&&P.y>r.y+1&&P.y-h<r.y+r.h){if(P.vx>0)P.x=r.x-w/2;else if(P.vx<0)P.x=r.x+r.w+w/2;P.vx=0}}
    P.vy+=.82*ts;P.y+=P.vy*ts;P.on=false;
    if(P.vy>=0){
      if(P.y>=GY&&pb<=GY+16&&hasGround(P.x)){P.y=GY;P.vy=0;P.on=true;if(hasGround(P.x-60)&&hasGround(P.x+60))P.safeX=P.x}
      else for(const r of G.rects){if(r.gone)continue;if(P.x+w/2>r.x+4&&P.x-w/2<r.x+r.w-4&&pb<=r.y+2&&P.y>=r.y){P.y=r.y;P.vy=0;P.on=true;if(r.type==="volc"){if(!P.inv&&!P.star&&!safe()){petrify(volcSide(r))}else{P.x=volcSide(r)}}
        if(r.type==="spring"){P.vy=-27;P.on=false;P.sq=-.9;r.bump=10;sfx.pop();dust(P.x,P.y,8,1.4);spark(P.x,P.y-10,8,["#ff5a5f","#ffd93b","#fff"],5)}break}}
    }else{
      for(const r of G.rects){if(r.gone)continue;if(P.x+w/2>r.x+6&&P.x-w/2<r.x+r.w-6&&P.y-h<=r.y+r.h&&pb-h>=r.y+r.h-4){P.y=r.y+r.h+h;P.vy=1;hitBlock(r);break}}
    }
    if(P.vy>=0&&!P.on){for(const m of G.mp){if(m.gone)continue;if(P.x+w/2>m.x+6&&P.x-w/2<m.x+m.w-6&&pb<=m.y+4&&P.y>=m.y){P.y=m.y;P.vy=0;P.on=true;P.x+=m.dx||0;if(m.kind==="fall"&&!m.state){m.state=1;m.cd=40;sfx.soft()}break}}}
    if(P.on&&!wasOn&&lastVy>5){dust(P.x,P.y,8,1.4);P.sq=Math.min(1,lastVy/15);if(lastVy>13)shake=Math.max(shake,3)}
    wasOn=P.on;lastVy=P.vy;P.sq*=.82;
    if(P.on&&Math.abs(P.vx)>3.2&&clock%5===0)dust(P.x-P.face*16,P.y,1);
    if(P.star>0&&clock%2===0)FX.push({t:"spark",x:P.x+(Math.random()-.5)*30,y:P.y-Math.random()*dm().h,vx:-P.face*1.5,vy:(Math.random()-.5)*1.5,life:0,max:30,r:4+Math.random()*3,c:`hsl(${clock*14%360},100%,65%)`});
    if(P.x<camX+40){P.x=camX+40;P.vx=Math.max(0,P.vx)}
    if(P.y>900){shake=10;if(!safe()){lives--;loseCoins(false)}if(lives<=0){lostAll=true;over=true}else{P.x=Math.max(60,P.safeX);P.y=GY-120;P.vy=0;P.vx=0;P.inv=120;sfx.soft();pop(P.x,GY-200,"Lives: "+lives)}}
    for(const r of G.rects)if(r.bump>0)r.bump--;
    for(const c of G.coins){if(c.got)continue;if(c.dl>0)c.dl--;if(c.vf){if(c.vt==null&&c.x-P.x<700&&c.x-P.x>-200)c.vt=lvl===1?230:lvl===2?190:160;if(c.vt!=null&&--c.vt<=0){c.got=true;continue}}const dx=c.x-P.x,dy=c.y-(P.y-h/2);if(!(c.dl>0)&&dx*dx+dy*dy<(46+h/4)*(46+h/4)){c.got=true;coins++;units++;sfx.coin();pop(c.x,c.y,"+1");spark(c.x,c.y,7,["#ffe14d","#fff","#ffb300"],4)}}
    for(const bg of G.bags){if(bg.got)continue;if(Math.abs(bg.x-P.x)<(w/2+34)&&P.y>bg.y-20&&P.y-h<bg.y+4){bg.got=true;coins+=10;units+=10;sx.star();pop(bg.x,bg.y-90,"+10 coins!");spark(bg.x,bg.y-40,26,["#ffd93b","#fff","#ffb300"],8);ring(bg.x,bg.y-40,"#ffd93b")}}
    for(const r of G.rects){const s=r.sc;if(!s||r.gone)continue;
      if(--s.cd<=0){if(s.st===0){s.st=1;s.cd=(lvl===1?52:lvl===2?60:68);if(Math.abs(r.x-P.x)<900)sx.snip()}else{s.st=0;s.cd=(lvl===1?95:lvl===2?70:50)+Math.floor(Math.random()*(lvl===1?150:lvl===2?110:80))}}
      s.ext+=((s.st?1:0)-s.ext)*.5;
      if(s.ext>.55&&!P.inv&&!P.star&&!safe()&&Math.abs(P.x-(r.x+r.w/2))<(w/2+26)&&P.y>r.y-84*s.ext&&P.y-h<r.y){hurt();P.vx=(P.x<r.x+r.w/2?-1:1)*8}}
    /* tension: nearest awake monster -> heartbeat + red screen edges */
    {let nd=1e9;for(const f of G.foes){if(!f.alive||f.hid)continue;const d=Math.abs(f.x-P.x)+(f.kind==="fly"?0:0);if(d<nd)nd=d}
     const tg=nd<340?1-nd/340:0;alertV+=(tg-alertV)*.12;
     if(alertV>.08){if(--hbT<=0){hbT=Math.round(58-38*alertV);if(S.set.sfx){tone(70,.12,"sine",.2);tone(60,.14,"sine",.2,.16)}}}else hbT=0}
    for(const it of G.items){
      if(it.k!=="flower")moveItem(it,44,it.k==="star"?.5:.6);
      if(Math.abs(it.x-P.x)<(w/2+26)&&it.y>P.y-h-10&&it.y-44<P.y){it.dead=true;
        if(it.k==="star"){P.star=600;bonus+=20;sx.star();pop(P.x,P.y-h-30,"+20 ★");spark(P.x,P.y-h/2,30,["#ff5a5f","#ffd93b","#5fc7ff","#7be07b","#b58cff"],8);ring(P.x,P.y-h/2,"#ffd93b")}
        else{if(it.k==="mush"){if(P.pw<1)P.pw=1}else P.pw=2;bonus+=10;P.grow=24;sx.power();pop(P.x,P.y-h-30,"+10");spark(P.x,P.y-h/2,22,it.k==="mush"?["#ff5a5f","#fff","#ffd93b"]:["#ff9a4a","#ffd93b","#fff"],7);ring(P.x,P.y-h/2,it.k==="mush"?"#ff5a5f":"#ff9a4a")}}
      if(it.y>900)it.dead=true;
    }
    G.items=G.items.filter(i=>!i.dead);
    for(const b of G.balls){b.t++;b.x+=b.vx;b.vy+=.6;b.y+=b.vy;
      if(b.y>=GY-8&&hasGround(b.x)){b.y=GY-8;b.vy=-8}
      for(const r of G.rects){if(r.gone)continue;if(b.x>r.x-8&&b.x<r.x+r.w+8&&b.y>r.y-8&&b.y<r.y+r.h+8){if(b.y<r.y+6&&b.vy>0){b.y=r.y-8;b.vy=-8}else b.dead=true}}
      for(const f of G.foes){if(f.alive&&!f.hid&&Math.abs(b.x-f.x)<36&&Math.abs(b.y-(GY-(f.yo||0)-30))<55){f.alive=false;f.sq=30;b.dead=true;bonus+=2;sfx.ok();pop(f.x,GY-50,"+2");spark(f.x,GY-30,14,["#ff9a4a","#ffd93b","#fff"],6)}}
      if(b.t>150||b.x<camX-60||b.x>camX+W+60||b.y>900)b.dead=true}
    for(const b of G.balls)if(clock%2===0)FX.push({t:"spark",x:b.x,y:b.y,vx:-b.vx*.1,vy:0,life:0,max:14,r:5,c:"#ffb347"});
    G.balls=G.balls.filter(b=>!b.dead);
    for(const e of G.eb){e.t++;e.x+=e.vx;e.y+=e.vy;
      if(Math.abs(e.x-P.x)<w/2+16&&e.y>P.y-h-10&&e.y<P.y+10){if(P.star||safe())e.dead=true;else if(!P.inv){if(e.k==="fire")fireHit();else hurt();e.dead=true}}
      for(const b of G.balls)if(!b.dead&&Math.abs(b.x-e.x)<30&&Math.abs(b.y-e.y)<30){b.dead=true;e.dead=true;bonus+=1;pop(e.x,e.y-20,"+1");spark(e.x,e.y,10,["#fff","#ffb02e"],5)}
      if(e.t>330||e.x<camX-250||e.x>camX+W+250||e.y>GY+30||e.y<-120)e.dead=true}
    G.eb=G.eb.filter(e=>!e.dead);
    for(const f of G.foes){if(!f.alive){f.sq++;if(f.fall){f.vy+=.7;f.yo-=f.vy}continue}
      f.t=(f.t||0)+1;
      if(f.hid){if(P.x>f.x-250&&P.x<f.x+80){f.hid=false;f.yo=0;f.vy=11;f.al=60;shake=Math.max(shake,5);sfx.soft&&sfx.soft();dust(f.x,GY,8,1.4)}else continue}
      if(f.kind==="amb"){f.yo+=f.vy;f.vy-=.6;if(f.yo<=0){f.yo=0;f.vy=0}}
      const dxp=P.x-f.x;
      if(f.chase&&Math.abs(dxp)<(f.rng||400)){if(!f.seen){f.seen=1;f.al=50}f.dir=dxp>0?1:-1;const nx=f.x+f.dir*(f.sp||1.4)*1.55;if(f.kind==="fly"||f.air||hasGround(nx+f.dir*30))f.x=nx;f.min=Math.min(f.min,f.x-60);f.max=Math.max(f.max,f.x+60)}
      else if(!(f.kind==="drag"&&f.ph>0)){f.x+=f.dir*(f.sp||1.4);if(f.x<f.min||f.x>f.max)f.dir*=-1}
      if(f.al>0)f.al--;
      if(f.kind==="hop"){if(f.yo<=0&&f.t%(lvl===1?70:lvl===2?55:42)===0)f.vy=13;f.yo+=f.vy;f.vy-=.6;if(f.yo<=0){f.yo=0;f.vy=0}}
      else if(f.kind==="fly"){f.yo=(f.base||140)+Math.sin(f.t/22)*55}
      else if(f.kind==="drag"||f.kind==="spir"){f.yo=f.base+Math.sin(f.t/28)*18}
      if(f.kind==="drag"||f.kind==="spir"||f.kind==="turret"||f.shoot){
        const nr=Math.abs(P.x-f.x)<780&&f.x>camX-60&&f.x<camX+W+60,my=GY-f.yo-30;
        if(f.ph===0){if(nr&&--f.cd<=0){f.ph=1;f.pt=f.kind==="drag"?34:26;f.al=f.pt}}
        else if(f.ph===1){if(--f.pt<=0){
          if(f.kind==="drag"){f.ph=2;f.pt=50;tone(150,.5,"sawtooth",.12)}
          else{const ax=P.x-f.x,ay=(P.y-h*.5)-my,L=Math.hypot(ax,ay)||1,sp=f.kind==="spir"?(lvl===2?5.2:6):6.8;G.eb.push({x:f.x,y:my,vx:ax/L*sp,vy:ay/L*sp,t:0,k:f.kind==="spir"?"fire":"bul"});if(S.set.sfx)tone(f.kind==="spir"?320:520,.12,"sawtooth",.1);f.ph=0;f.cd=cdT()}}}
        else if(f.ph===2){const cxp=f.x+(f.dir<0?-1:1)*46;
          if(Math.abs(P.x-cxp)<(w/2+38)&&P.y>my+20&&P.y-h<GY+4)fireHit();
          if(--f.pt<=0){f.ph=0;f.cd=cdT()}}
      }
      const fy=GY-(f.yo||0);
      if(Math.abs(P.x-f.x)<(w/2+30)&&P.y>fy-60&&P.y-h<fy+10&&P.y<fy+40){
        if(P.star){f.alive=false;f.sq=30;bonus+=2;sfx.ok();pop(f.x,fy-50,"+2")}
        else if(P.vy>1&&pb<=fy-26){f.alive=false;P.vy=-11;bonus+=2;sfx.ok();pop(f.x,fy-50,"+2");dust(f.x,fy,7,1.4);spark(f.x,fy-30,10,["#b86be0","#fff","#ffd93b"],5);shake=Math.max(shake,3)}
        else if(f.kind==="turt"||f.kind==="snl"){if(!P.inv&&!safe())morph(f.kind)}
        else if(!P.inv&&!safe()){hurt();P.vx=(P.x<f.x?-1:1)*8}
      }}
    for(const p of G.parts){p.t++;p.x+=p.vx;p.vy+=.6;p.y+=p.vy}G.parts=G.parts.filter(p=>p.t<40);
    G.pops=G.pops.filter(p=>++p.t<32);
    for(const f of FX){f.life++;f.x+=f.vx;f.y+=f.vy;if(f.t==="spark")f.vy+=.18;if(f.t==="dust"){f.vx*=.96;f.r+=.3}}
    for(let i=FX.length-1;i>=0;i--)if(FX[i].life>=FX[i].max)FX.splice(i,1);
    if(flagT&&flagT%14===1)firework(LEN+60+Math.random()*320,GY-380+Math.random()*220);
    if(shake>0)shake*=.86;if(shake<.3)shake=0;
    if(P.grow>0)P.grow--;
    if(!flagT&&lvl<3&&P.x>=LEN-6){flagT=1;shake=8;bonus+=30;sx.flag();pop(P.x,GY-300,"FLAG +30")}
    if(flagT){flagT++;P.x=Math.min(P.x+2,LEN+240)}
    camX+=((P.x-440)-camX)*.12;if(camX<-100)camX=-100;
  }
  /* ---------- drawing ---------- */
  function cloud(x,y,s){cx.beginPath();cx.arc(x,y,26*s,0,7);cx.arc(x+30*s,y-12*s,32*s,0,7);cx.arc(x+62*s,y,26*s,0,7);cx.fill()}
  function star5(x,y,r,col){cx.fillStyle=col;cx.beginPath();for(let i=0;i<10;i++){const a=-Math.PI/2+i*Math.PI/5,rr=i%2?r*.45:r;cx.lineTo(x+Math.cos(a)*rr,y+Math.sin(a)*rr)}cx.closePath();cx.fill();cx.lineWidth=3;cx.strokeStyle="#7a4a00";cx.stroke()}
  function drawBody(){
    const big=P.pw>0,fire=P.pw===2,{hh,r,bh}=dims();
    const sp=SPR()&&BS[fire?"fire":big?"big":"small"];
    if(sp){const bw=bh*sp.naturalWidth/sp.naturalHeight;cx.save();cx.scale(P.face<0?-1:1,1);cx.drawImage(sp,-bw*.42,-bh,bw,bh);cx.restore()}
    else{
      const c1=fire?"#fff3e0":"#ff6a4d",c2=fire?"#ff6a4d":"#ffb199";
      const ty=big?-78:-52,th=big?54:34,lg=big?22:16;
      cx.fillStyle="#3b6fd8";cx.beginPath();cx.moveTo(-8*P.face,ty+6);cx.quadraticCurveTo(-46*P.face,ty+th*.9,-34*P.face,ty+th+6);cx.lineTo(-6*P.face,ty+th-4);cx.fill();
      cx.fillStyle="#5a3a22";[[-12],[12]].forEach(([dx])=>{cx.beginPath();cx.roundRect(dx-9,-lg,18,lg,6);cx.fill()});
      cx.fillStyle=c1;cx.beginPath();cx.roundRect(-21,ty,42,th,16);cx.fill();cx.lineWidth=3;cx.strokeStyle="#4a3b52";cx.stroke();
      cx.fillStyle=c2;cx.fillRect(-21,ty+th*.55,42,7);
      cx.fillStyle=c1;[[-26],[26]].forEach(([dx])=>{cx.beginPath();cx.ellipse(dx,ty+th*.4,8,12,0,0,7);cx.fill();cx.stroke()});
      cx.fillStyle="#ffe0b8";[[-26],[26]].forEach(([dx])=>{cx.beginPath();cx.arc(dx,ty+th*.4+12,6,0,7);cx.fill()});
    }
  }
  const _fsC={};let _skin=null;
  function faceSkin(){if(_skin&&_skin.f===FACE)return _skin;try{const c=document.createElement("canvas");c.width=c.height=1;const g=c.getContext("2d");g.drawImage(FACE,FACE.width*.38,FACE.height*.5,FACE.width*.24,FACE.height*.14,0,0,1,1);const d=g.getImageData(0,0,1,1).data;_skin=[`rgb(${d[0]},${d[1]},${d[2]})`,`rgb(${d[0]*.8|0},${d[1]*.74|0},${d[2]*.7|0})`];}catch(e){_skin=["#f0c29a","#c9946c"]}_skin.f=FACE;return _skin}
  function faceSprite(fw,fh){const k=FACE.src+"|"+(fw|0)+"x"+(fh|0);if(_fsC[k])return _fsC[k];const pad=7,c=document.createElement("canvas");c.width=Math.ceil(fw)+pad*2;c.height=Math.ceil(fh)+pad*2;const g=c.getContext("2d");
    for(let i=0;i<24;i++){const a=i/24*6.2832;g.drawImage(FACE,pad+Math.cos(a)*3.5,pad+Math.sin(a)*3.5,fw,fh)}
    g.globalCompositeOperation="source-in";g.fillStyle="#3a1f45";g.fillRect(0,0,c.width,c.height);g.globalCompositeOperation="source-over";
    g.filter="saturate(1.2) contrast(1.06) brightness(1.04)";g.drawImage(FACE,pad,pad,fw,fh);g.filter="none";
    g.globalCompositeOperation="source-atop";const lg=g.createLinearGradient(0,pad,0,pad+fh);lg.addColorStop(0,"rgba(255,235,200,.16)");lg.addColorStop(.6,"rgba(255,235,200,0)");lg.addColorStop(1,"rgba(90,40,70,.2)");g.fillStyle=lg;g.fillRect(0,0,c.width,c.height);
    const rg=g.createRadialGradient(pad+fw/2,pad+fh*.55,fw*.3,pad+fw/2,pad+fh*.55,fw*.75);rg.addColorStop(0,"rgba(0,0,0,0)");rg.addColorStop(1,"rgba(60,25,60,.22)");g.fillStyle=rg;g.fillRect(0,0,c.width,c.height);
    g.globalCompositeOperation="source-over";return _fsC[k]=c}
  function drawHeadAt(r){
    if(FACE){const fh=2*r*.7,fw=fh*FACE.width/FACE.height,sp=faceSprite(fw,fh);cx.drawImage(sp,-sp.width/2,-sp.height+9);return}
    const q=r*.72;cx.save();cx.translate(0,-q+4);cx.beginPath();cx.arc(0,0,q+4,0,7);cx.fillStyle="#fff";cx.fill();cx.lineWidth=3;cx.strokeStyle="#3a1f45";cx.stroke();cx.beginPath();cx.arc(0,0,q,0,7);cx.clip();
    if(imgOk&&img.naturalWidth){const m=Math.min(img.naturalWidth,img.naturalHeight);cx.drawImage(img,(img.naturalWidth-m)/2,(img.naturalHeight-m)*.3,m,m,-q,-q,2*q,2*q)}
    else{cx.fillStyle="#ffe0b8";cx.fillRect(-q,-q,2*q,2*q);cx.fillStyle="#2a1f14";cx.beginPath();cx.arc(-10,-3,4,0,7);cx.arc(10,-3,4,0,7);cx.fill();cx.beginPath();cx.arc(0,6,11,.15,Math.PI-.15);cx.lineWidth=3;cx.strokeStyle="#2a1f14";cx.stroke()}
    cx.restore()}
  /* student's head on a turtle / snail / stone pillar body */
  function drawMorph(){
    const stone=P.stone>0,k=stone?"pillar":P.sk==="turt"?"btur":"bsnl",im=N[k],r=dims().r,mv=P.on&&Math.abs(P.vx)>.8,d=P.face<0?-1:1;
    const bh=stone?215:k==="btur"?100:80,bw=im.width*bh/im.height,ax=stone?.5:k==="btur"?.55:.845,ay=stone?.04:k==="btur"?.1:.31;
    const rise=stone?Math.min(1,(STONE-P.stone)/12):1,sc=P.grow>0?1+Math.sin(P.grow/24*Math.PI*3)*.1:1;
    cx.save();cx.translate(P.x-camX+(stone&&P.stone<50?Math.sin(clock*1.7)*3:0),P.y+(stone?6:3));cx.scale(sc,sc);
    if(P.star>0){cx.shadowColor=`hsl(${clock*14%360},100%,60%)`;cx.shadowBlur=26}
    const wob=mv?Math.sin(walkPh*Math.PI):0,sq=k==="bsnl"&&mv?1+wob*.08:1,hh=bh*rise;
    cx.save();cx.scale(stone?1:d,1);
    const ox=k==="bsnl"?-bw*.56:-bw*ax;                      /* where the body's left edge sits */
    const hx=ox+bw*ax*(k==="bsnl"?sq:1),hy=-hh*(1-ay);
    cx.save();cx.rotate(k==="btur"?wob*.05:0);
    cx.drawImage(im,ox,-hh,bw*(k==="bsnl"?sq:1),hh);
    cx.save();cx.translate(hx,hy+4-Math.abs(wob)*2);cx.scale(stone?1:d,1);cx.rotate(wob*.06);drawHeadAt(r);cx.restore();
    cx.restore();cx.restore();
    cx.shadowBlur=0;
    /* how long it still lasts */
    const p=stone?P.stone/STONE:P.slow/SLOW,ty=-hh*(1-ay)-2*r*.7-26;cx.fillStyle="#0008";cx.beginPath();cx.roundRect(-46,ty,92,14,7);cx.fill();cx.fillStyle=stone?"#ff8a1e":P.sk==="turt"?"#7ed321":"#4aa3ff";cx.beginPath();cx.roundRect(-43,ty+3,Math.max(8,86*p),8,4);cx.fill();
    cx.restore()}
  function drawCrawl(f,x){const t=f.kind==="turt",im=N[(t?"turt":"snl")+(Math.floor(f.t/(t?14:24))%2?"B":"A")],y=GY-(f.yo||0);
    if(!f.alive){if(f.sq<40&&im){cx.globalAlpha=1-f.sq/40;cx.save();cx.translate(x,GY);cx.scale(1,.3);cx.drawImage(im,-42,-60,84,60);cx.restore();cx.globalAlpha=1}return}
    if(!im)return;const w=t?100:96,h=w*im.height/im.width;cx.save();cx.translate(x,y+4);cx.scale(f.dir<0?-1:1,1);cx.drawImage(im,-w/2,-h,w,h);cx.restore()}
  function drawVolc(r){const x=r.x-camX+r.w/2,p=volcPh(r),vh=volcH(r),warn=p>=130&&p<170,jx=warn?Math.sin(clock*1.9)*3:0;
    if(vh>4){const top=r.y+8-vh,g=cx.createLinearGradient(0,top,0,r.y+10);g.addColorStop(0,"#fff3a0");g.addColorStop(.4,"#ffae2e");g.addColorStop(1,"#f0461e");cx.fillStyle=g;
      const w1=Math.sin(clock/3)*6;cx.beginPath();cx.moveTo(x-30,r.y+12);cx.quadraticCurveTo(x-24,top+60,x-46+w1,top+18);cx.quadraticCurveTo(x-20,top-14,x+w1*.4,top);cx.quadraticCurveTo(x+22,top-14,x+46+w1,top+18);cx.quadraticCurveTo(x+24,top+60,x+30,r.y+12);cx.closePath();cx.fill();cx.lineWidth=4;cx.strokeStyle="#8a1f12";cx.stroke();
      cx.fillStyle="#fff3a0";cx.beginPath();cx.moveTo(x-9,r.y+8);cx.quadraticCurveTo(x+w1*.5,top+30,x+9,r.y+8);cx.fill();
      for(let i=0;i<5;i++){const a=(clock*3+i*37)%60/60,sx1=x+(i-2)*(18+a*34),sy=top+20-Math.sin(a*Math.PI)*46+a*70;cx.fillStyle=i%2?"#ffb02e":"#ff6a22";cx.beginPath();cx.arc(sx1,sy,8-a*3,0,7);cx.fill()}}
    if(warn){cx.globalAlpha=.5;cx.fillStyle="#6b5a66";for(let i=0;i<3;i++){const a=((clock*2+i*20)%60)/60;cx.beginPath();cx.arc(x+Math.sin(clock/9+i*2)*16,r.y-10-a*70,8+a*14,0,7);cx.fill()}cx.globalAlpha=1;
      cx.save();cx.font="800 46px Baloo 2, sans-serif";cx.textAlign="center";cx.strokeStyle="#fff";cx.lineWidth=7;cx.fillStyle="#e5484d";cx.strokeText("!",x,r.y-90);cx.fillText("!",x,r.y-90);cx.restore()}
    const im=N.volc,w=r.w+44;if(im){const h=w*im.height/im.width;cx.drawImage(im,x-w/2+jx,GY-h+10,w,h)}else{cx.fillStyle="#4a3b52";cx.fillRect(r.x-camX,r.y,r.w,r.h)}}
  function drawPlayer(){
    if(P.inv>0&&clock%6<3)return;
    if(safe()&&N.btur&&N.bsnl&&N.pillar)return drawMorph();
    const {hh,r,bh}=dims();
    const form=P.pw===2?"fire":P.pw?"big":"small";
    const sc=P.grow>0?1+Math.sin(P.grow/24*Math.PI*3)*.1:1;
    cx.save();cx.translate(P.x-camX,P.y);cx.scale(sc*(1+P.sq*.2),sc*(1-P.sq*.2));
    if(P.star>0){cx.shadowColor=`hsl(${clock*14%360},100%,60%)`;cx.shadowBlur=26}
    let hy;const moving=P.on&&Math.abs(P.vx)>.8;
    if(BPOK()){
      const pose=!P.on?"jump":(moving?(Math.floor(walkPh)%2?"walkB":"walkA"):"stand"),m=MGM[form][PN.indexOf(pose)],k=bh/MGM[form][0][3],dh=m[3]*k;
      hy=-(dh-m[1]*k)-r*.8+(moving?-Math.abs(Math.sin(walkPh*Math.PI))*5-Math.sin(walkPh*Math.PI*2)*1.2:0)+(P.on?0:-2);
      if(FACE){cx.save();cx.translate(0,hy);cx.rotate(P.on?(moving?Math.sin(walkPh*Math.PI)*.05:0):-.13*P.face);
        const fh=2*r*.7,fw=fh*FACE.width/FACE.height;cx.translate(0,r*.02);
        const sk=faceSkin(),nw=fw*.4,ny=fh*.28;
        const gr=cx.createLinearGradient(0,ny-4,0,ny+fh*.32);gr.addColorStop(0,sk[1]);gr.addColorStop(1,sk[0]);
        cx.beginPath();cx.roundRect(-nw/2,ny-4,nw,fh*.32,6);cx.fillStyle=gr;cx.fill();cx.lineWidth=3;cx.strokeStyle="#3a1f45";cx.stroke();
        if(P.star>0)cx.shadowBlur=26;
        const sp=faceSprite(fw,fh);cx.drawImage(sp,-sp.width/2,-sp.height/2);cx.restore()}
      cx.save();cx.scale(P.face<0?-1:1,1);cx.drawImage(BP[form+pose],-m[0]*k,-dh,m[2]*k,dh);cx.restore();
      if(FACE){const fh=2*r*.7,fw=fh*FACE.width/FACE.height,yy=hy+r*.02+fh/2-5;cx.save();cx.translate(0,yy);cx.scale(1,.3);
        const sg=cx.createRadialGradient(0,0,0,0,0,fw*.34);sg.addColorStop(0,"rgba(45,18,55,.38)");sg.addColorStop(1,"rgba(45,18,55,0)");
        cx.fillStyle=sg;cx.beginPath();cx.arc(0,0,fw*.34,0,7);cx.fill();cx.restore()}
    }else{cx.save();drawBody();cx.restore();hy=-(hh-r)}
    cx.translate(0,hy);cx.rotate(P.on?(moving?Math.sin(walkPh*Math.PI)*.05:0):-.13*P.face);
    if(FACE){if(BPOK()){}else{const fh=2*r*.7,fw=fh*FACE.width/FACE.height;cx.translate(0,r*.18);
      if(P.star>0){cx.shadowBlur=26}
      cx.drawImage(FACE,-fw/2,-fh/2,fw,fh)}}
    else{
      cx.beginPath();cx.arc(0,0,r+5,0,7);cx.fillStyle=P.star>0?`hsl(${clock*14%360},100%,70%)`:"#fff";cx.fill();
      cx.save();cx.beginPath();cx.arc(0,0,r,0,7);cx.clip();
      if(imgOk&&img.naturalWidth){const s=Math.min(img.naturalWidth,img.naturalHeight);cx.drawImage(img,(img.naturalWidth-s)/2,(img.naturalHeight-s)*.3,s,s,-r,-r,2*r,2*r)}
      else{cx.fillStyle="#ffe0b8";cx.fillRect(-r,-r,2*r,2*r);cx.fillStyle="#2a1f14";cx.beginPath();cx.arc(-14,-4,5,0,7);cx.arc(14,-4,5,0,7);cx.fill();cx.beginPath();cx.arc(0,8,16,.15,Math.PI-.15);cx.lineWidth=4;cx.strokeStyle="#2a1f14";cx.stroke()}
      cx.restore();cx.fillStyle="#e5484d";cx.fillRect(-r-2,-r*.62,2*r+4,12);
    }
    cx.restore();
  }
  function drawSpring(x,y,b){const k=b>0?.55:1,h=34*k,top=y+34-h;
    cx.fillStyle="#3b3550";cx.fillRect(x+6,y+28,T-12,6);
    cx.strokeStyle="#c9c9d6";cx.lineWidth=5;cx.beginPath();const n=4;for(let i=0;i<=n;i++){const yy=top+8+(h-16)*i/n;cx.lineTo(i%2?x+14:x+T-14,yy)}cx.stroke();
    cx.fillStyle="#e5484d";cx.beginPath();cx.roundRect(x+2,top,T-4,10,5);cx.fill();cx.strokeStyle="#7a1f22";cx.lineWidth=3;cx.stroke()}
  
  function drawLava(){const y0=GY+34,g=cx.createLinearGradient(0,y0,0,H);g.addColorStop(0,"#ffc044");g.addColorStop(.3,"#ff6a22");g.addColorStop(1,"#7d1608");cx.fillStyle=g;
    cx.beginPath();cx.moveTo(0,H);cx.lineTo(0,y0);for(let x=0;x<=W;x+=20)cx.lineTo(x,y0+Math.sin((x+camX)/40+clock/14)*5);cx.lineTo(W,H);cx.closePath();cx.fill();
    cx.fillStyle="#fff0a8";for(let i=0;i<16;i++){const x=((i*97-camX*.9+clock*.5)%(W+80)+W+80)%(W+80)-40,y=y0+16+(i*31%70)+Math.sin(clock/18+i)*4;cx.globalAlpha=.55;cx.beginPath();cx.ellipse(x,y,22,4,0,0,7);cx.fill()}cx.globalAlpha=1}
  function volcBg(){
    const g=cx.createLinearGradient(0,0,0,H);g.addColorStop(0,"#1a0b14");g.addColorStop(.55,"#5a1d1d");g.addColorStop(1,"#c2501f");cx.fillStyle=g;cx.fillRect(0,0,W,H);
    for(let i=-1;i<5;i++){const bx=i*420-((camX*.2)%420)+210;cx.fillStyle="#2a0f14";cx.beginPath();cx.moveTo(bx-210,GY+40);cx.lineTo(bx-40,GY-250);cx.lineTo(bx+40,GY-250);cx.lineTo(bx+210,GY+40);cx.closePath();cx.fill();
      cx.fillStyle="#ff7b2e";cx.beginPath();cx.moveTo(bx-40,GY-250);cx.lineTo(bx+40,GY-250);cx.lineTo(bx+22,GY-218);cx.lineTo(bx-6,GY-232);cx.lineTo(bx-26,GY-214);cx.closePath();cx.fill()}
    for(let i=0;i<26;i++){const px=(((i*163+40-camX*.25)%(W+160))+W+160)%(W+160)-80,py=H-((clock*(.5+(i%5)*.25)+i*71)%(H+40));cx.globalAlpha=.6;cx.fillStyle=i%3?"#ffb347":"#ff6a3a";cx.beginPath();cx.arc(px,py,2+(i%3),0,7);cx.fill()}cx.globalAlpha=1;
  }
  function drawBridge(gr){const x0=Math.max(gr.x0,camX-60),x1=Math.min(gr.x1,camX+W+60);
    for(let x=Math.floor(x0/40)*40;x<x1;x+=40){if(x<gr.x0)continue;const sx0=x-camX;cx.fillStyle="#8a5a2b";cx.fillRect(sx0,GY,38,22);cx.strokeStyle="#4a2c12";cx.lineWidth=3;cx.strokeRect(sx0+1.5,GY+1.5,35,19);cx.fillStyle="#6a4220";cx.fillRect(sx0,GY+22,38,6)}
    cx.strokeStyle="#3a2412";cx.lineWidth=5;cx.beginPath();cx.moveTo(gr.x0-camX,GY+34);for(let x=gr.x0;x<=gr.x1;x+=80)cx.quadraticCurveTo(x+40-camX,GY+58,x+80-camX,GY+34);cx.stroke()}
  function drawMP(){
    for(const m of G.mp){if(m.gone||m.x<camX-200||m.x>camX+W+200)continue;const x=m.x-camX;
      if(m.kind==="move"){cx.fillStyle="#3b3040";cx.beginPath();cx.roundRect(x,m.y,m.w,26,8);cx.fill();cx.strokeStyle="#ff8a3d";cx.lineWidth=4;cx.stroke();cx.fillStyle="#ffcf6b";cx.fillRect(x+10,m.y+4,m.w-20,4)}
      else{const sh=m.state===1?Math.sin(clock*1.6)*2.5:0;cx.fillStyle="#b89a78";cx.fillRect(x+sh,m.y,m.w,30);cx.strokeStyle="#6b5238";cx.lineWidth=3;cx.strokeRect(x+sh+1.5,m.y+1.5,m.w-3,27);cx.beginPath();cx.moveTo(x+sh+m.w*.3,m.y);cx.lineTo(x+sh+m.w*.4,m.y+12);cx.lineTo(x+sh+m.w*.33,m.y+30);cx.moveTo(x+sh+m.w*.7,m.y);cx.lineTo(x+sh+m.w*.6,m.y+14);cx.stroke()}}
    for(const p of G.planks){if(p.y>H+80)continue;cx.save();cx.translate(p.x-camX+19,p.y+11);cx.rotate(p.rot);cx.fillStyle="#8a5a2b";cx.fillRect(-19,-11,38,22);cx.strokeStyle="#4a2c12";cx.lineWidth=3;cx.strokeRect(-17.5,-9.5,35,19);cx.restore()}}
  function drawJets(){for(const j of G.jets){if(j.u<0||j.x<camX-60||j.x>camX+W+60)continue;const x=j.x-camX,y=j.fy;const g=cx.createRadialGradient(x,y,4,x,y,34);g.addColorStop(0,"#fff6b0");g.addColorStop(.45,"#ffae2e");g.addColorStop(1,"rgba(255,80,20,0)");cx.fillStyle=g;cx.beginPath();cx.arc(x,y,34,0,7);cx.fill();
      cx.fillStyle="#ff6a22";cx.beginPath();cx.moveTo(x-18,y+8);cx.quadraticCurveTo(x,y-46,x+18,y+8);cx.fill();cx.fillStyle="#ffe27a";cx.beginPath();cx.moveTo(x-9,y+6);cx.quadraticCurveTo(x,y-24,x+9,y+6);cx.fill();
      cx.fillStyle="#ffcf6b";cx.fillRect(x-4,GY+34,8,Math.max(0,y-GY-34+60)>0?0:0)}}
  function drawCastle3(){const fx=LEN-camX;
    if(fx>-700&&fx<W+500){if(X.castle){const cw=430,ch=cw*X.castle.height/X.castle.width;cx.save();cx.filter="brightness(.5) sepia(.7) hue-rotate(-25deg) saturate(2)";cx.drawImage(X.castle,fx+80,GY-ch+4,cw,ch);cx.restore()}
      else{cx.fillStyle="#3a2430";cx.fillRect(fx+90,GY-240,360,240);for(let i=0;i<6;i++)cx.fillRect(fx+90+i*64,GY-280,40,40);cx.fillStyle="#120a10";cx.beginPath();cx.roundRect(fx+230,GY-120,80,120,[40,40,0,0]);cx.fill()}}
    const sw=G.sw;if(sw){const x=sw.x-camX;if(x>-120&&x<W+120){cx.fillStyle="#3a3040";cx.fillRect(x-44,GY-14,88,14);cx.fillStyle="#241c2a";cx.fillRect(x-30,GY-22,60,10);
      const down=sw.on;cx.fillStyle=down?"#8a1f1f":"#ff3b3b";cx.beginPath();cx.ellipse(x,GY-(down?20:34),26,down?6:14,0,0,7);cx.fill();cx.strokeStyle="#ffd1d1";cx.lineWidth=3;cx.stroke();
      if(!down){cx.fillStyle="#fff";cx.strokeStyle="#000a";cx.lineWidth=5;cx.font="800 26px Baloo 2, sans-serif";cx.textAlign="center";const by=Math.sin(clock/10)*6;cx.strokeText("STEP ON IT!",x,GY-96+by);cx.fillText("STEP ON IT!",x,GY-96+by);cx.strokeText("▼",x,GY-66+by);cx.fillText("▼",x,GY-66+by)}}}}
  function drawBat(f,x){const y=GY-f.yo-34;if(!f.alive){if(f.sq<14){cx.globalAlpha=1-f.sq/14;cx.fillStyle="#6a3d9a";cx.beginPath();cx.ellipse(x,y+f.sq,26,8,0,0,7);cx.fill();cx.globalAlpha=1}return}
    const fl=Math.sin(f.t/3.2);cx.save();cx.translate(x,y);cx.fillStyle="#4b2a73";cx.beginPath();cx.moveTo(-8,0);cx.quadraticCurveTo(-34,-26-fl*18,-52,-4+fl*10);cx.quadraticCurveTo(-36,6,-28,2);cx.quadraticCurveTo(-22,14,-8,8);cx.fill();
    cx.beginPath();cx.moveTo(8,0);cx.quadraticCurveTo(34,-26-fl*18,52,-4+fl*10);cx.quadraticCurveTo(36,6,28,2);cx.quadraticCurveTo(22,14,8,8);cx.fill();
    cx.fillStyle="#6a3d9a";cx.beginPath();cx.ellipse(0,2,20,19,0,0,7);cx.fill();cx.beginPath();cx.moveTo(-14,-12);cx.lineTo(-10,-30);cx.lineTo(-3,-16);cx.moveTo(14,-12);cx.lineTo(10,-30);cx.lineTo(3,-16);cx.fill();
    cx.fillStyle="#fff";cx.beginPath();cx.arc(-7,-2,6,0,7);cx.arc(7,-2,6,0,7);cx.fill();cx.fillStyle="#e5253a";cx.beginPath();cx.arc(-7+f.dir*1.5,-2,3,0,7);cx.arc(7+f.dir*1.5,-2,3,0,7);cx.fill();cx.restore()}
  function drawSlimeAt(f,x){
    if(OBJOK()){if(!f.alive){if(f.sq<40){const im=O.slimeFlat,w=76,h=w*im.height/im.width;cx.drawImage(im,x-w/2,GY-h,w,h)}return}
      const im=O[Math.floor(clock/12+f.x/50)%2?"slimeB":"slimeA"],w=74,h=w*im.height/im.width;cx.drawImage(im,x-w/2,GY-h+2,w,h);return}
    if(!f.alive){if(f.sq<40){cx.fillStyle="#b86be0";cx.beginPath();cx.ellipse(x,GY-6,32,8,0,0,7);cx.fill()}return}
    const b=Math.sin(clock/8)*3;cx.fillStyle="#b86be0";cx.beginPath();cx.ellipse(x,GY-22,30,24+b,0,Math.PI,0);cx.lineTo(x+30,GY);cx.lineTo(x-30,GY);cx.fill();cx.fillStyle="#fff";cx.beginPath();cx.arc(x-10,GY-28,7,0,7);cx.arc(x+10,GY-28,7,0,7);cx.fill();cx.fillStyle="#2a1f14";cx.beginPath();cx.arc(x-10+f.dir*2,GY-28,3.5,0,7);cx.arc(x+10+f.dir*2,GY-28,3.5,0,7);cx.fill()}
  function drawScissors(x,y,e){const L=(40+72*e),op=.22+.2*Math.sin(clock*.55)+.12;cx.save();cx.translate(x,y+36);
    for(const sg of [-1,1]){cx.save();cx.rotate(sg*op);cx.fillStyle="#e5484d";cx.beginPath();cx.ellipse(sg*-10,34,10,15,sg*.3,0,7);cx.fill();cx.strokeStyle="#7a1f22";cx.lineWidth=4;cx.stroke();
      cx.fillStyle="#d8dee6";cx.strokeStyle="#4a5568";cx.lineWidth=4;cx.beginPath();cx.moveTo(-16,20);cx.lineTo(-4,-L);cx.lineTo(14,20);cx.closePath();cx.fill();cx.stroke();cx.restore()}
    cx.fillStyle="#4a5568";cx.beginPath();cx.arc(0,20,6,0,7);cx.fill();cx.restore()}
  function drawBag(x,y){const bob=Math.sin(clock/14)*4,yy=y-6+bob;cx.save();cx.translate(x,yy);
    cx.shadowColor="#ffd93b";cx.shadowBlur=22+8*Math.sin(clock/9);cx.fillStyle="#d19a3c";cx.beginPath();cx.moveTo(-16,-62);cx.quadraticCurveTo(-44,-30,-34,-4);cx.quadraticCurveTo(0,8,34,-4);cx.quadraticCurveTo(44,-30,16,-62);cx.closePath();cx.fill();cx.shadowBlur=0;
    cx.strokeStyle="#7a4a12";cx.lineWidth=4;cx.stroke();cx.fillStyle="#b57a26";cx.fillRect(-18,-66,36,10);cx.strokeRect(-18,-66,36,10);
    cx.fillStyle="#fff3b0";cx.font="800 30px Baloo 2, sans-serif";cx.textAlign="center";cx.strokeStyle="#7a4a12";cx.lineWidth=4;cx.strokeText("$10",0,-20);cx.fillText("$10",0,-20);cx.restore()}
  function puff(f,x,y,c){if(f.sq<14){cx.globalAlpha=1-f.sq/14;cx.fillStyle=c;cx.beginPath();cx.ellipse(x,y+f.sq*2,34,10,0,0,7);cx.fill();cx.globalAlpha=1}}
  function drawDrag(f,x){const y=GY-f.yo-30;if(!f.alive){puff(f,x,y,"#2fae6a");return}
    const d=f.dir<0?-1:1,fl=Math.sin(clock/4)*16,mo=f.ph>0;
    if(f.ph===2){const mx=x+d*46,top=y+14,wv=Math.sin(clock/2)*6,g=cx.createLinearGradient(0,top,0,GY);g.addColorStop(0,"#fff6b0");g.addColorStop(.35,"#ffb02e");g.addColorStop(1,"#e5484d");
      cx.globalAlpha=.93;cx.fillStyle=g;cx.beginPath();cx.moveTo(mx-16,top);cx.lineTo(mx+16,top);cx.lineTo(mx+36+wv,GY);cx.lineTo(mx-36-wv,GY);cx.closePath();cx.fill();cx.fillStyle="#fff6b0";cx.globalAlpha=.7;cx.beginPath();cx.moveTo(mx-6,top);cx.lineTo(mx+6,top);cx.lineTo(mx+14,GY);cx.lineTo(mx-14,GY);cx.fill();cx.globalAlpha=1}
    cx.save();cx.translate(x,y);cx.scale(d,1);cx.lineWidth=4;cx.strokeStyle="#1b6e45";
    cx.fillStyle="#7be0a0";cx.beginPath();cx.moveTo(-6,-10);cx.quadraticCurveTo(-44,-60+fl,-62,-12+fl*.6);cx.quadraticCurveTo(-30,-22,-6,6);cx.fill();cx.stroke();
    cx.beginPath();cx.moveTo(-30,4);cx.quadraticCurveTo(-60,20,-58,40+Math.sin(clock/6)*6);cx.stroke();
    cx.fillStyle="#2fae6a";cx.beginPath();cx.ellipse(0,0,38,26,0,0,7);cx.fill();cx.stroke();
    cx.fillStyle="#d9f5b0";cx.beginPath();cx.ellipse(6,9,24,13,0,0,7);cx.fill();
    cx.fillStyle="#2fae6a";cx.beginPath();cx.ellipse(34,-10,22,18,0,0,7);cx.fill();cx.stroke();
    cx.fillStyle="#ffd93b";cx.beginPath();cx.moveTo(26,-26);cx.lineTo(30,-42);cx.lineTo(36,-26);cx.fill();
    cx.fillStyle="#fff";cx.beginPath();cx.arc(42,-18,7,0,7);cx.fill();cx.fillStyle="#2a1f14";cx.beginPath();cx.arc(44,-18,3.5,0,7);cx.fill();
    if(mo){cx.fillStyle="#7a1f22";cx.beginPath();cx.ellipse(50,-2,9,10,0,0,7);cx.fill();cx.fillStyle="#ffb02e";cx.beginPath();cx.arc(52,0,6+Math.sin(clock/2)*2,0,7);cx.fill()}
    cx.restore()}
  function drawSpir(f,x){const y=GY-f.yo-30;if(!f.alive){puff(f,x,y,"#ff8a3d");return}
    const ch=f.ph===1,pl=ch?1+Math.sin(clock/2)*.16:1;cx.save();cx.translate(x,y);cx.scale(pl,pl);
    const gl=cx.createRadialGradient(0,0,6,0,0,64);gl.addColorStop(0,"rgba(255,150,40,.6)");gl.addColorStop(1,"rgba(255,150,40,0)");cx.fillStyle=gl;cx.fillRect(-64,-64,128,128);
    const wb=Math.sin(clock/5)*5,g=cx.createLinearGradient(0,-50,0,26);g.addColorStop(0,"#ffe14d");g.addColorStop(1,"#ff5a2e");cx.fillStyle=g;cx.strokeStyle="#9a2a10";cx.lineWidth=4;
    cx.beginPath();cx.moveTo(wb,-52);cx.quadraticCurveTo(34,-14,30,8);cx.quadraticCurveTo(0,34,-30,8);cx.quadraticCurveTo(-34,-14,wb,-52);cx.fill();cx.stroke();
    cx.fillStyle="#fff";cx.beginPath();cx.ellipse(-11,-4,8,10,0,0,7);cx.ellipse(11,-4,8,10,0,0,7);cx.fill();cx.fillStyle="#2a1f14";const dd=P.x>f.x?2:-2;cx.beginPath();cx.arc(-11+dd,-2,4,0,7);cx.arc(11+dd,-2,4,0,7);cx.fill();
    cx.strokeStyle="#7a1f22";cx.lineWidth=4;cx.beginPath();cx.moveTo(-20,-18);cx.lineTo(-4,-11);cx.moveTo(20,-18);cx.lineTo(4,-11);cx.stroke();
    if(ch){cx.fillStyle="#fff";cx.beginPath();cx.arc(0,16,7,0,7);cx.fill()}
    cx.restore()}
  function drawTurret(f,x){if(!f.alive){puff(f,x,GY-20,"#555069");return}
    const by=GY-36,a=Math.atan2((P.y-60)-by,P.x-f.x);cx.save();cx.translate(x,by);
    cx.save();cx.rotate(a);cx.fillStyle="#6b6580";cx.strokeStyle="#1d1a26";cx.lineWidth=4;cx.fillRect(14,-11,48,22);cx.strokeRect(14,-11,48,22);cx.fillStyle=f.ph===1?"#e5484d":"#1d1a26";cx.fillRect(58,-13,8,26);cx.restore();
    cx.fillStyle="#3b3548";cx.strokeStyle="#1d1a26";cx.lineWidth=4;cx.beginPath();cx.arc(0,0,34,0,7);cx.fill();cx.stroke();
    cx.fillStyle="#fff";cx.beginPath();cx.ellipse(-12,-6,8,9,0,0,7);cx.ellipse(12,-6,8,9,0,0,7);cx.fill();cx.fillStyle=f.ph===1?"#e5484d":"#2a1f14";cx.beginPath();cx.arc(-12+(P.x>f.x?3:-3),-4,4,0,7);cx.arc(12+(P.x>f.x?3:-3),-4,4,0,7);cx.fill();
    cx.strokeStyle="#fff";cx.lineWidth=4;cx.beginPath();cx.moveTo(-22,-18);cx.lineTo(-4,-12);cx.moveTo(22,-18);cx.lineTo(4,-12);cx.stroke();
    cx.fillStyle="#555069";cx.fillRect(-34,28,68,10);cx.restore()}
  function drawEB(){for(const e of G.eb){const x=e.x-camX;if(x<-40||x>W+40)continue;
    if(e.k==="fire"){const g=cx.createRadialGradient(x,e.y,2,x,e.y,26);g.addColorStop(0,"#fff6b0");g.addColorStop(.5,"#ffb02e");g.addColorStop(1,"rgba(229,72,77,0)");cx.fillStyle=g;cx.beginPath();cx.arc(x,e.y,26,0,7);cx.fill();for(let i=1;i<4;i++){cx.globalAlpha=.4/i;cx.beginPath();cx.arc(x-e.vx*i*2.2,e.y-e.vy*i*2.2,18-i*3,0,7);cx.fill()}cx.globalAlpha=1}
    else{cx.save();cx.shadowColor="#ff7a2e";cx.shadowBlur=14;cx.fillStyle="#2a2433";cx.beginPath();cx.arc(x,e.y,14,0,7);cx.fill();cx.shadowBlur=0;cx.strokeStyle="#ff7a2e";cx.lineWidth=4;cx.stroke();cx.fillStyle="#fff";cx.beginPath();cx.arc(x-4,e.y-4,3.5,0,7);cx.fill();cx.restore()}}}
  function drawFoes(){for(const f of G.foes){if(f.x<camX-80||f.x>camX+W+80)continue;const x=f.x-camX;
      if(f.hid){cx.fillStyle="#9a6a3a";cx.beginPath();cx.ellipse(x,GY+1,30,9,0,Math.PI,0);cx.fill();cx.strokeStyle="#6b4423";cx.lineWidth=3;cx.stroke();continue}
      if(f.alive&&f.al>0){const bb=Math.sin(clock/3)*4;cx.save();cx.font="800 46px Baloo 2, sans-serif";cx.textAlign="center";cx.strokeStyle="#fff";cx.lineWidth=7;cx.fillStyle="#e5484d";const ay=GY-(f.yo||0)-(f.kind==="fly"?70:90)+bb;cx.strokeText("!",x,ay);cx.fillText("!",x,ay);cx.restore()}
      if(f.alive&&f.ph===1&&(f.kind==="turret"||f.shoot)){cx.save();cx.setLineDash([10,10]);cx.strokeStyle="rgba(229,72,77,.75)";cx.lineWidth=4;cx.beginPath();cx.moveTo(x,GY-f.yo-30);cx.lineTo(P.x-camX,P.y-50);cx.stroke();cx.restore()}
      if(f.kind==="turt"||f.kind==="snl"){drawCrawl(f,x);continue}
      if(f.kind==="drag"){drawDrag(f,x);continue}
      if(f.kind==="spir"){drawSpir(f,x);continue}
      if(f.kind==="turret"){drawTurret(f,x);continue}
      if(f.kind==="fly"){if(f.shoot){cx.save();cx.filter="hue-rotate(-100deg) saturate(2.4) brightness(.75)";drawBat(f,x);cx.restore()}else drawBat(f,x);continue}
      cx.save();cx.translate(0,-(f.yo||0));if(f.kind==="hop")cx.filter="hue-rotate(150deg) saturate(1.6)";drawSlimeAt(f,x);cx.restore()}}
  function caveBg(){
    const g=cx.createLinearGradient(0,0,0,H);g.addColorStop(0,"#1b1536");g.addColorStop(1,"#3a2b63");cx.fillStyle=g;cx.fillRect(0,0,W,H);
    for(let i=0;i<14;i++){const px=(((i*191+60-camX*.12+clock*.05)%(W+200))+W+200)%(W+200)-100,py=90+((i*97)%320)+Math.sin(clock/50+i)*10;cx.globalAlpha=.55+.35*Math.sin(clock/20+i);cx.fillStyle=i%2?"#8fe3ff":"#ffe58a";cx.beginPath();cx.arc(px,py,3,0,7);cx.fill()}
    cx.globalAlpha=1;
    for(let i=-1;i<9;i++){const bx=i*210-((camX*.35)%210),hh=70+((i+20)*53%110);cx.fillStyle="#2b2150";cx.beginPath();cx.moveTo(bx,0);cx.lineTo(bx+105,0);cx.lineTo(bx+52,hh);cx.closePath();cx.fill()}
    for(let i=-1;i<12;i++){const bx=i*150-((camX*.6)%150),hh=40+((i+30)*37%90);cx.fillStyle="#463775";cx.beginPath();cx.moveTo(bx,0);cx.lineTo(bx+80,0);cx.lineTo(bx+40,hh);cx.closePath();cx.fill()}
    for(let i=0;i<6;i++){const P7=W+900,cxp=(((i*430+120-camX*.5)%P7)+P7)%P7-200,cyp=GY-10;cx.globalAlpha=.8;cx.fillStyle=["#7be7ff","#b58cff","#ff8fd0"][i%3];cx.beginPath();cx.moveTo(cxp,cyp);cx.lineTo(cxp+14,cyp-52-i%3*10);cx.lineTo(cxp+28,cyp);cx.closePath();cx.fill();cx.globalAlpha=1}
  }
  function draw(){
    cx.save();if(shake>0)cx.translate((Math.random()-.5)*shake*2,(Math.random()-.5)*shake*2);
    const g=cx.createLinearGradient(0,0,0,H);g.addColorStop(0,"#5ec8ff");g.addColorStop(1,"#d9f4ff");cx.fillStyle=g;cx.fillRect(0,0,W,H);
    if(lvl===3){volcBg()}else if(lvl===2){caveBg()}else if(SCOK()){
      {const sun=SC.sun,sw=124,sh=sw*sun.height/sun.width;cx.save();cx.translate(120,118);cx.rotate(Math.sin(clock/90)*.12);cx.drawImage(sun,-sw/2,-sh/2,sw,sh);cx.restore()}
      {const rb=SC.rainbow,rw=470,rh=rw*rb.height/rb.width,P2=2800,rx=((1000-camX*.16)%P2+P2)%P2-600;cx.globalAlpha=.7;cx.drawImage(rb,rx,GY-rh-40,rw,rh);cx.globalAlpha=1}
      CLD.forEach((cl,i)=>{const im=SC[cl.k],w=(cl.k==="cloudBig"?170:125)*cl.sc,h=w*im.height/im.width,P3=W+700,x=(((cl.x-camX*cl.par+clock*cl.sp)%P3)+P3)%P3-350;cx.globalAlpha=.9;cx.drawImage(im,x,cl.y+Math.sin(clock/55+i)*6,w,h);cx.globalAlpha=1})
    }else{cx.fillStyle="#fff8";for(let i=0;i<7;i++){const x=((i*430-camX*.25)%(W+500)+W+500)%(W+500)-200;cloud(x,90+(i%3)*55,1+(i%2)*.3)}}
    if(lvl===1&&X.balloon){for(let i=0;i<2;i++){const P4=W+1400,x=(((i*900+300-camX*.1+clock*.18)%P4)+P4)%P4-300,y=130+i*90+Math.sin(clock/70+i*2)*14,w=82,h=w*X.balloon.height/X.balloon.width;cx.globalAlpha=.92;cx.drawImage(X.balloon,x,y,w,h);cx.globalAlpha=1}}
    if(lvl===1&&X.birdUp&&X.birdDown){for(let i=0;i<4;i++){const P5=W+800,x=(((i*370+200-camX*.55+clock*(1.4+i*.2))%P5)+P5)%P5-300,y=90+i*38+Math.sin(clock/30+i*1.7)*16,im=Math.floor(clock/9+i)%2?X.birdUp:X.birdDown,w=54,h=w*im.height/im.width;cx.drawImage(im,x,y,w,h)}}
    cx.fillStyle=lvl===1?"#a6e3a1":lvl===2?"#2a2147":"#2c1517";for(let i=-1;i<5;i++){const x=i*520-((camX*.45)%520);cx.beginPath();cx.ellipse(x+260,GY+40,330,150,0,Math.PI,0);cx.fill()}
    cx.fillStyle=lvl===1?"#7fd08a":lvl===2?"#392c63":"#3d1c1c";for(let i=-1;i<6;i++){const x=i*380-((camX*.7)%380);cx.beginPath();cx.ellipse(x+190,GY+40,230,95,0,Math.PI,0);cx.fill()}
    const drawScn=back=>{if(!SCOK()||lvl!==1)return;const WW={bush1:112,bushes3:150,flowers:112,fence:112,treeApple:150,treePine:128,house:172,sign:100,mushrooms:82,rock:92,tuft:80,windmill:160,snail:64,ladybug:54,puff:70};
      for(const s of SCN){if(!!s.back!==back)continue;const x0=s.x-camX;if(x0<-300||x0>W+300)continue;const im=IMF(s.k);if(!im)continue;const w=WW[s.k]*s.sc,h=w*im.height/im.width,sw=back?Math.sin(clock/40+s.x)*.012:0,mv=(s.k==="snail"||s.k==="ladybug")?Math.sin(clock/(s.k==="snail"?120:50)+s.ph)*(s.k==="snail"?26:50):0;
        cx.save();cx.translate(x0+mv,GY+(back?6:9));if(mv&&Math.cos(clock/(s.k==="snail"?120:50)+s.ph)<0)cx.scale(-1,1);cx.rotate(sw);cx.drawImage(im,-w/2,-h,w,h);cx.restore()}};
    drawScn(true);
    if(lvl===3)drawLava();
    for(const gr of G.ground){if(gr.x1<camX-20||gr.x0>camX+W+20)continue;if(gr.bridge){drawBridge(gr);continue}const x0=Math.max(gr.x0,camX-20)-camX,x1=Math.min(gr.x1,camX+W+20)-camX;
      if(X.ground&&lvl===1){const gi=X.ground,sw0=gi.width-26,sh0=gi.height-18,TW=118,TH=H-GY+4;cx.save();cx.beginPath();cx.rect(x0,GY-6,x1-x0,H);cx.clip();
        for(let wx=Math.floor((camX-20)/TW)*TW;wx<camX+W+TW;wx+=TW)cx.drawImage(gi,13,6,sw0,sh0,wx-camX,GY-2,TW+1,TH);cx.restore()}
      else{cx.fillStyle=lvl===1?"#a0622d":lvl===2?"#4a3a5e":"#3a2626";cx.fillRect(x0,GY,x1-x0,H-GY);cx.fillStyle=lvl===1?"#3fc15a":lvl===2?"#8a7bb0":"#d2562b";cx.fillRect(x0,GY,x1-x0,16);
      cx.fillStyle=lvl===1?"#8a5324":lvl===2?"#37294a":"#241616";for(let x=Math.floor((gr.x0+camX*0)/70)*70;x<gr.x1;x+=70){const sx0=x-camX;if(sx0<x0-60||sx0>x1)continue;cx.fillRect(sx0+10,GY+42,34,10)}}}
    drawScn(false);
    if(lvl===1&&X.butterfly&&X.bee){for(let i=0;i<5;i++){const im=i%2?X.bee:X.butterfly,P6=3200,wx=((i*1100+500+clock*(.5+i*.1))%P6)+Math.floor(camX/P6)*P6-300,x=wx-camX,y=GY-120-((i*53)%110)+Math.sin(clock/(24+i*4)+i)*26,w=i%2?40:50,h=w*im.height/im.width,fl=1+Math.sin(clock/(i%2?2:5))*.12;
      if(x<-80||x>W+80)continue;cx.save();cx.translate(x,y);cx.scale(1,fl);cx.drawImage(im,-w/2,-h/2,w,h);cx.restore()}}
    /* flag + castle */
    if(lvl===3){drawCastle3()}else{const fx=LEN-camX;if(fx>-200&&fx<W+200&&X.castle&&X.pole&&X.flag){const ph=340,pw=X.pole.width*ph/X.pole.height;cx.drawImage(X.pole,fx-pw/2,GY-ph,pw,ph);const fy=flagT?Math.min(GY-100,GY-ph+34+flagT*3):GY-ph+34,fw=96,fh=fw*X.flag.height/X.flag.width;cx.drawImage(X.flag,fx-fw-2,fy,fw,fh);const cw=310,ch=cw*X.castle.height/X.castle.width;cx.drawImage(X.castle,fx+170,GY-ch+4,cw,ch)}
      else if(fx>-200&&fx<W+200){cx.fillStyle="#ddd";cx.fillRect(fx-4,GY-330,8,330);cx.beginPath();cx.arc(fx,GY-336,10,0,7);cx.fillStyle="#ffd93b";cx.fill();
      const fy=flagT?Math.min(GY-70,GY-310+flagT*3):GY-310;cx.fillStyle="#e5484d";cx.beginPath();cx.moveTo(fx-4,fy);cx.lineTo(fx-84,fy+28);cx.lineTo(fx-4,fy+56);cx.fill();
      cx.fillStyle="#c98a56";cx.fillRect(fx+240,GY-180,170,180);cx.fillStyle="#b97a46";for(let i=0;i<4;i++)cx.fillRect(fx+240+i*46,GY-210,34,34);cx.fillStyle="#4a3b52";cx.beginPath();cx.roundRect(fx+296,GY-90,58,90,[29,29,0,0]);cx.fill()}}
    for(const r of G.rects){const s=r.sc;if(!s||r.gone||s.ext<.03||r.x<camX-120||r.x>camX+W+60)continue;drawScissors(r.x-camX+r.w/2,r.y,s.ext)}
    for(const r of G.rects){if(r.gone||r.x<camX-120||r.x>camX+W+60)continue;const x=r.x-camX,by=r.bump?-Math.sin(r.bump/10*Math.PI)*14:0,y=r.y+by;
      if(r.type==="spring"){drawSpring(x,r.y,r.bump);continue}
      if(r.type==="volc"){drawVolc(r);continue}
      if(OBJOK()){if(r.type==="pipe")drawPipe(x,y,r.w,r.h);else cx.drawImage(O[r.type==="q"?"qblock":r.type],x-1,y-1,T+2,T+2);continue}
      if(r.type==="pipe"){cx.fillStyle="#2fae4e";cx.fillRect(x+6,y+28,r.w-12,r.h-28);cx.fillStyle="#46d368";cx.fillRect(x,y,r.w,32);cx.strokeStyle="#1b6e32";cx.lineWidth=4;cx.strokeRect(x+2,y+2,r.w-4,28);cx.strokeRect(x+8,y+30,r.w-16,r.h-30)}
      else if(r.type==="brick"){cx.fillStyle="#d9722f";cx.fillRect(x,y,T,T);cx.strokeStyle="#7a3a14";cx.lineWidth=3;cx.strokeRect(x+1.5,y+1.5,T-3,T-3);cx.beginPath();cx.moveTo(x,y+T/2);cx.lineTo(x+T,y+T/2);cx.moveTo(x+T/2,y);cx.lineTo(x+T/2,y+T/2);cx.moveTo(x+T/4,y+T/2);cx.lineTo(x+T/4,y+T);cx.moveTo(x+T*.75,y+T/2);cx.lineTo(x+T*.75,y+T);cx.stroke()}
      else if(r.type==="q"){const f=.85+.15*Math.sin(clock/10);cx.fillStyle=`hsl(44,100%,${50*f+10}%)`;cx.fillRect(x,y,T,T);cx.strokeStyle="#9a5a00";cx.lineWidth=3;cx.strokeRect(x+1.5,y+1.5,T-3,T-3);cx.fillStyle="#fff";cx.font="800 40px Baloo 2, sans-serif";cx.textAlign="center";cx.fillText("?",x+T/2,y+T-14);cx.fillStyle="#9a5a00";[[6,6],[T-6,6],[6,T-6],[T-6,T-6]].forEach(([a,b])=>{cx.beginPath();cx.arc(x+a,y+b,3,0,7);cx.fill()})}
      else{cx.fillStyle="#b89a78";cx.fillRect(x,y,T,T);cx.strokeStyle="#6b5238";cx.lineWidth=3;cx.strokeRect(x+1.5,y+1.5,T-3,T-3)}}
    drawMP();drawJets();drawEB();
    for(const bg of G.bags){if(!bg.got&&bg.x>camX-80&&bg.x<camX+W+80)drawBag(bg.x-camX,bg.y)}
    for(const c of G.coins){if(c.got||c.x<camX-40||c.x>camX+W+40)continue;if(c.vt!=null&&c.vt<70&&clock%8<4)continue;const w=Math.abs(Math.cos(clock/14+c.ph))*13+3;if(OBJOK()){cx.drawImage(O.coin,c.x-camX-(w+4),c.y-21,(w+4)*2,42);continue}cx.fillStyle="#ffb300";cx.beginPath();cx.ellipse(c.x-camX,c.y,w+2,17,0,0,7);cx.fill();cx.fillStyle="#ffe14d";cx.beginPath();cx.ellipse(c.x-camX,c.y,w,14,0,0,7);cx.fill()}
    for(const it of G.items){const x=it.x-camX,y=it.y;
      if(OBJOK()){const nm=it.k==="mush"?"mush":it.k==="flower"?"flower":"star",im=O[nm],w=nm==="star"?62:58,h=w*im.height/im.width;cx.save();cx.translate(x,y);if(nm==="star")cx.rotate(Math.sin(clock/8)*.25);cx.drawImage(im,-w/2,-h+(nm==="star"?-6:2),w,h);cx.restore();continue}
      if(it.k==="mush"){cx.fillStyle="#fff";cx.fillRect(x-14,y-22,28,22);cx.fillStyle="#e5484d";cx.beginPath();cx.ellipse(x,y-24,30,24,0,Math.PI,0);cx.fill();cx.fillStyle="#fff";cx.beginPath();cx.arc(x-12,y-34,6,0,7);cx.arc(x+12,y-34,6,0,7);cx.arc(x,y-44,5,0,7);cx.fill();cx.fillStyle="#2a1f14";cx.fillRect(x-8,y-14,4,8);cx.fillRect(x+4,y-14,4,8)}
      else if(it.k==="flower"){cx.fillStyle="#2fae4e";cx.fillRect(x-4,y-24,8,24);for(let i=0;i<6;i++){const a=i*Math.PI/3+clock/30;cx.fillStyle=i%2?"#ff7a2e":"#ffd93b";cx.beginPath();cx.arc(x+Math.cos(a)*16,y-40+Math.sin(a)*16,11,0,7);cx.fill()}cx.fillStyle="#e5484d";cx.beginPath();cx.arc(x,y-40,10,0,7);cx.fill()}
      else star5(x,y-24,28,`hsl(${clock*12%360},100%,60%)`)}
    drawFoes();
    for(const b of G.balls){const x=b.x-camX;
      if(OBJOK()){const im=O.fireball,w=44,h=w*im.height/im.width;cx.save();cx.translate(x,b.y);cx.scale(b.vx<0?-1:1,1);cx.drawImage(im,-w/2,-h/2,w,h);cx.restore();continue}cx.fillStyle="#ff6a00";cx.beginPath();cx.arc(x,b.y,11,0,7);cx.fill();cx.fillStyle="#ffd93b";cx.beginPath();cx.arc(x,b.y,6,0,7);cx.fill()}
    for(const f of FX){if(f.t==="dust"){cx.globalAlpha=.55*(1-f.life/f.max);cx.fillStyle="#fff";cx.beginPath();cx.arc(f.x-camX,f.y,f.r,0,7);cx.fill()}
      else if(f.t==="ring"){cx.globalAlpha=1-f.life/f.max;cx.strokeStyle=f.c;cx.lineWidth=6*(1-f.life/f.max)+1;cx.beginPath();cx.arc(f.x-camX,f.y,f.r+f.life*4.5,0,7);cx.stroke()}}
    cx.globalAlpha=1;
    drawPlayer();
    for(const f of FX){if(f.t!=="spark")continue;const k=1-f.life/f.max,r=f.r*(.4+k)*1.5,x=f.x-camX;cx.globalAlpha=Math.min(1,k*1.6);cx.fillStyle=f.c;cx.beginPath();cx.moveTo(x,f.y-r);cx.lineTo(x+r*.35,f.y-r*.35);cx.lineTo(x+r,f.y);cx.lineTo(x+r*.35,f.y+r*.35);cx.lineTo(x,f.y+r);cx.lineTo(x-r*.35,f.y+r*.35);cx.lineTo(x-r,f.y);cx.lineTo(x-r*.35,f.y-r*.35);cx.closePath();cx.fill()}
    cx.globalAlpha=1;
    for(const p of G.parts){cx.fillStyle=p.c;cx.fillRect(p.x-camX-6,p.y-6,12,12)}
    for(const p of G.pops){if(p.coin&&OBJOK()){const t=p.t/32,yy=p.y-Math.sin(t*Math.PI)*100;cx.globalAlpha=1;cx.drawImage(O.coin,p.x-camX-16,yy-16,32,32);continue}cx.globalAlpha=1-p.t/32;cx.fillStyle="#fff";cx.strokeStyle="#4a3b52";cx.lineWidth=5;cx.font="800 30px Baloo 2, sans-serif";cx.textAlign="center";cx.strokeText(p.s,p.x-camX,p.y-p.t*1.6);cx.fillText(p.s,p.x-camX,p.y-p.t*1.6);cx.globalAlpha=1}
    cx.restore();
    if(alertV>.05){const a=alertV*(.5+.25*Math.sin(clock/(9-6*alertV)));const g=cx.createRadialGradient(W/2,H/2,H*.38,W/2,H/2,H*.95);g.addColorStop(0,"rgba(229,72,77,0)");g.addColorStop(1,"rgba(229,72,77,"+a.toFixed(3)+")");cx.fillStyle=g;cx.fillRect(0,0,W,H)}
    /* HUD */
    cx.fillStyle="#0007";cx.beginPath();cx.roundRect(W-250,14,236,70,35);cx.fill();
    cx.fillStyle="#ffd93b";cx.beginPath();cx.arc(W-212,49,20,0,7);cx.fill();cx.fillStyle="#b36b00";cx.font="800 26px Baloo 2, sans-serif";cx.textAlign="center";cx.fillText("¢",W-212,58);
    cx.fillStyle="#fff";cx.font="800 44px Baloo 2, Noto Sans TC, sans-serif";cx.textAlign="right";cx.fillText("× "+coins,W-30,60);
    if(bonus){cx.font="800 22px Baloo 2, sans-serif";cx.fillStyle="#ffd93b";cx.fillText("Bonus +"+bonus,W-30,104)}
    cx.textAlign="center";const tl=Math.ceil(left);if(tl<=10&&clock%60<32){cx.strokeStyle="rgba(229,72,77,.6)";cx.lineWidth=14;cx.strokeRect(7,7,W-14,H-14)}cx.fillStyle=tl<=10?"#e5484d":"#0007";cx.beginPath();cx.roundRect(W/2-85,14,170,64,32);cx.fill();cx.fillStyle="#fff";cx.font="800 44px Baloo 2, sans-serif";cx.fillText(mgFmt(tl),W/2,60);
    cx.textAlign="left";cx.fillStyle="#0007";cx.beginPath();cx.roundRect(14,14,Math.max(160,st.name.length*30+40),56,28);cx.fill();cx.fillStyle="#fff";cx.font="700 30px Noto Sans TC, sans-serif";cx.fillText(st.name,34,53);
    cx.textAlign="left";cx.font="34px sans-serif";for(let i=0;i<5;i++){cx.globalAlpha=i<lives?1:.28;cx.fillText(i<lives?"❤️":"🖤",16+i*42,112)}cx.globalAlpha=1;
    cx.textAlign="center";cx.font="800 22px Baloo 2, sans-serif";cx.fillStyle="#fff";cx.strokeStyle="#0009";cx.lineWidth=5;cx.strokeText("LEVEL "+lvl+" / 3",W/2,110);cx.fillText("LEVEL "+lvl+" / 3",W/2,110);
    if(bannerT>0){bannerT--;const a=Math.min(1,bannerT/30,(170-bannerT)/20);cx.globalAlpha=a;cx.fillStyle="#000a";cx.beginPath();cx.roundRect(W/2-360,250,720,170,30);cx.fill();cx.fillStyle="#ffd93b";cx.strokeStyle="#4a3b52";cx.lineWidth=8;cx.font="800 84px Baloo 2, sans-serif";cx.strokeText("LEVEL "+lvl,W/2,345);cx.fillText("LEVEL "+lvl,W/2,345);cx.fillStyle="#fff";cx.lineWidth=0;cx.font="700 32px Baloo 2, sans-serif";cx.fillText(lvl===2?"Turtles, snails and fire breathers!":"Jump over the craters! Find the switch!",W/2,395);cx.globalAlpha=1}
    if(clock<240){cx.textAlign="center";cx.fillStyle="#0009";cx.beginPath();cx.roundRect(W/2-440,290,880,130,24);cx.fill();cx.fillStyle="#fff";cx.font="800 32px Noto Sans TC, sans-serif";cx.fillText("🐢 Touch a turtle = slow for 15 seconds! | 💰 = 10 coins",W/2,342);cx.fillText("⭐ invincible | Reach the flag for a big bonus! ("+Math.floor(SEC/60)+":"+String(SEC%60).padStart(2,"0")+")",W/2,392)}
  }
  function loop(now){
    if(over)return;
    acc+=Math.min(100,now-last);last=now;
    while(acc>=16.667){acc-=16.667;step();left-=1/60;if(left<=0){left=0;over=true;break}if(flagT>110){if(lvl<3){nextLevel()}else{over=true;break}}}
    draw();
    if(over){finish();return}
    raf=requestAnimationFrame(loop);
  }
  function nextLevel(){lvl++;flagT=0;buildLevel(lvl);P.x=120;P.y=GY;P.vx=0;P.vy=0;P.on=true;P.safeX=120;P.inv=90;P.knock=0;P.slow=0;P.stone=0;camX=-100;FX.length=0;bannerT=170;sx.power();shake=0}
  function cleanup(){cancelAnimationFrame(raf);musicStop();window.removeEventListener("keydown",kd,true);window.removeEventListener("keyup",ku,true)}
  function finish(){cleanup();keys.l=keys.r=keys.j=keys.f=false;sfx.fan();mgTally(ov,st,coins,bonus,lostAll)}
  musicStart();
  raf=requestAnimationFrame(loop);
}
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
async function mgTally(ov,st,coins,bonus=0,noLives=false){const units=coins+bonus;
  const box=document.createElement("div");box.className="mg-tally";
  box.innerHTML=`<div class="mg-t1">${noLives?"💔 No lives left!":"⏰ Time is up!"}</div><div class="mg-t2">${esc(st.name)} ate <b>${coins}</b> coins${bonus?` + <b>${bonus}</b> bonus`:""}</div><div class="mg-t3">Converting to points...</div><div class="mg-num" id="mgNum">0.0</div><div class="mg-bar"><i id="mgBar"></i></div><div class="mg-t4" id="mgT4"></div>`;
  ov.appendChild(box);
  const num=$("#mgNum"),bar=$("#mgBar"),t3=box.querySelector(".mg-t3");
  await sleep(1200);
  for(let i=0;i<14;i++){num.textContent=(Math.random()*9.9).toFixed(1);tone(300+Math.random()*500,.05,"square",.05);await sleep(70)}
  num.textContent="0.0";
  const nst=Math.max(1,Math.min(units,70));
  for(let i=1;i<=nst;i++){
    const p=i/nst;num.textContent=(units*p/10).toFixed(1);bar.style.width=(p*100)+"%";
    tone(380+p*900,.07,"square",.07);num.classList.remove("bump");void num.offsetWidth;num.classList.add("bump");
    let d=35+260*Math.pow(p,4);if(nst-i<3)d+=520;await sleep(d);
  }
  t3.textContent="Calculation done...";
  for(let i=0;i<10;i++){tone(180+i*40,.09,"sawtooth",.08);await sleep(80)}
  await sleep(450);
  const pts=r1(units/10);
  box.classList.add("reveal");t3.textContent=units?"🎉 Total earned":"Do better next time!";num.textContent=pts.toFixed(1);$("#mgT4").innerHTML=units?`<span class="mg-unit">pts</span>`:"";
  sfx.fan();if(units){for(let i=0;i<46;i++){const c=document.createElement("i");c.className="mg-conf";c.textContent=["✨","🪙","⭐","🎉"][i%4];c.style.left=Math.random()*100+"%";c.style.animationDelay=Math.random()*.8+"s";c.style.fontSize=(18+Math.random()*26)+"px";box.appendChild(c)}}
  await sleep(900);
  const act=document.createElement("div");act.className="mg-act";
  act.innerHTML=`<button class="btn go big" id="mgClose" type="button">OK</button>`;
  box.appendChild(act);
  $("#mgClose").onclick=()=>{ov.remove();mgPlan();try{H.onDone&&H.onDone({name:st.name,coins:coins,bonus:bonus,points:pts})}catch(e){console.error(e)}};
}




function init(o){o=o||{};if(o.base!=null)H.base=(o.base===""||o.base.endsWith("/"))?o.base:o.base+"/";if(o.students){H.students=o.students;STUDENTS=H.students}
if(o.settings)Object.assign(H.settings,o.settings);if(o.onDone)H.onDone=o.onDone;if(o.onLater!==undefined)H.onLater=o.onLater;if(o.view)Object.assign(H.view,o.view);if(o.blobUrl)H.blobUrl=o.blobUrl;return API}
let timer=null;
function schedule(on){if(timer){clearInterval(timer);timer=null}if(on!==false){mgPlan();timer=setInterval(mgTick,5000)}return API}
function start(st){if(document.getElementById("mgOv"))return;ac();const ov=document.createElement("div");ov.id="mgOv";ov.className="mg-ov";document.body.appendChild(ov);mgPlay(ov,Object.assign({name:"Little Hero",img:null},st||{}))}
const API={init,schedule,start,invite(){if(document.getElementById("mgOv"))return;ac();mgInvite()},_host:H};
window.MarioMG=API;
})();
