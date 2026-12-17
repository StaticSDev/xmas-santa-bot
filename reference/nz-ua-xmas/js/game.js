/* «Санта над містом» — ігровий рушій */
(function(){
const CONFIG=window.CONFIG,{SPR,DR,landmark,CITIES,cvs}=window.ART;
const W=384,H=216,GROUND=192,PXM=8,CITY_LEN=(CONFIG.cityMeters||300)*PXM,LPF=0.2;
const PH={JUMP:345,JUMP2:300,MAXV:112,ACC:900,FRIC:1000,AIR:0.7,G:1000,MAXFALL:480,COYOTE:0.1,BUFFER:0.12,CUT:2.4};
const FONT='"Press Start 2P", monospace';
const $=id=>document.getElementById(id);
const clamp=(v,a,b)=>v<a?a:v>b?b:v;
const store={get(k,d){try{const v=localStorage.getItem(k);return v==null?d:JSON.parse(v)}catch(e){return d}},set(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}}};
function dailySeed(){try{const s=new Intl.DateTimeFormat('en-CA',{timeZone:'Europe/Kyiv',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());return +s.replace(/\D/g,'')}catch(e){const d=new Date();return d.getFullYear()*10000+(d.getMonth()+1)*100+d.getDate()}}
const SEED=CONFIG.seed==='daily'?dailySeed():(+CONFIG.seed||2026);
function mulberry(a){return()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}

/* ---------------- полотно ---------------- */
const cv=$('cv'),ctx=cv.getContext('2d'),frame=$('frame'),stage=$('stage');let K=1;
function resize(){const r=stage.getBoundingClientRect(),cs=getComputedStyle(stage),pw=parseFloat(cs.paddingLeft)*2,ph=parseFloat(cs.paddingTop)*2;
  let w=r.width-pw,h=w*9/16;if(h>r.height-ph){h=r.height-ph;w=h*16/9}
  frame.style.width=Math.floor(w)+'px';frame.style.height=Math.floor(h)+'px';
  // на весь екран рамка займає весь екран — чіткість рахуємо за ним
  if((document.fullscreenElement||document.webkitFullscreenElement)===frame){const fr=frame.getBoundingClientRect();w=Math.min(fr.width,fr.height*16/9)}
  K=Math.max(1,Math.round(w*(window.devicePixelRatio||1)/W));cv.width=W*K;cv.height=H*K;ctx.setTransform(K,0,0,K,0,0);ctx.imageSmoothingEnabled=false}
window.addEventListener('resize',resize);
function onFs(){const on=!!(document.fullscreenElement||document.webkitFullscreenElement);document.body.classList.toggle('is-fs',on);if(on){try{sessionStorage.setItem('santa_fs','1')}catch(e){}const t=document.getElementById('fs-tip');if(t)t.classList.remove('show')}setTimeout(resize,60)}
document.addEventListener('fullscreenchange',onFs);document.addEventListener('webkitfullscreenchange',onFs);

/* ---------------- фон ---------------- */
const brng=mulberry(7);
function tile(fn){return cvs(768,H,fn)}
const SKY=cvs(W,H,x=>{const g=x.createLinearGradient(0,0,0,H);g.addColorStop(0,'#070914');g.addColorStop(.6,'#141a33');g.addColorStop(1,'#232a4a');x.fillStyle=g;x.fillRect(0,0,W,H);
  for(let i=0;i<90;i++){x.fillStyle=brng()<.2?'#fff':'#8f97c0';x.fillRect(Math.floor(brng()*W),Math.floor(brng()*130),1,1)}
  const mx=336,my=38,r=13;for(let yy=-r;yy<=r;yy++){const hw=Math.floor(Math.sqrt(r*r-yy*yy));x.fillStyle='#eee8cf';x.fillRect(mx-hw,my+yy,hw*2,1)}
  x.fillStyle='#d4cdb0';[[-4,-4,3],[4,2,2],[-2,5,2],[5,-6,1]].forEach(([a,b,s])=>x.fillRect(mx+a,my+b,s,s))});
const FAR=tile(x=>{let px=0;while(px<768){const w=18+Math.floor(brng()*30),h=36+Math.floor(brng()*70);x.fillStyle='#161d36';x.fillRect(px,H-h-20,w,h+20);
  x.fillStyle='#2a3458';for(let yy=H-h-14;yy<H-20;yy+=6)for(let xx=px+3;xx<px+w-3;xx+=5)if(brng()<.25)x.fillRect(xx,yy,2,2);px+=w+2}});
const MID=tile(x=>{const cols=['#2a2f4c','#33304d','#2b3a4d','#3a2f42','#2e3b45'];let px=0;
  while(px<768){const w=26+Math.floor(brng()*30),h=40+Math.floor(brng()*36),top=H-24-h;x.fillStyle=cols[Math.floor(brng()*cols.length)];x.fillRect(px,top,w,h+24);
    for(let i=0;i<8;i++)x.fillRect(px+i,top-i,w-2*i,1);x.fillStyle='#dfe6f2';for(let i=0;i<8;i++){x.fillRect(px+i,top-i,2,1);x.fillRect(px+w-i-2,top-i,2,1)}
    for(let yy=top+8;yy<H-24;yy+=11)for(let xx=px+4;xx<px+w-5;xx+=8){x.fillStyle=brng()<.55?'#e9c46a':'#1a1e33';x.fillRect(xx,yy,4,5)}
    px+=w+(brng()<.3?6:0)}
  const lc=['#ff5a4e','#ffd24a','#5be37a','#5ab4ff'];for(let xx=0;xx<768;xx+=6){const yy=H-62+Math.round(Math.sin(xx/40)*5);x.fillStyle='#222';x.fillRect(xx,yy,6,1);x.fillStyle=lc[(xx/6)%4];x.fillRect(xx+2,yy+1,2,2)}});

/* ---------------- стан ---------------- */
let rng,world,P,cam,st,game='menu',t=0,playTime=0,startBanner=0,cityBanner=0,cityOrder=[],curCity=0,lms=[];
const R=(a,b)=>a+rng()*(b-a),RI=(a,b)=>Math.floor(R(a,b+1)),pick=a=>a[Math.floor(rng()*a.length)];
const FACADES=['#5b4a7a','#3e5a7a','#7a4a3e','#3f6b5a','#806a3a','#5a3f5f','#46506e','#6a3a3a'];
const CAR={billboard:{w:96,h:50},citylight:{w:28,h:44,solid:true},shelter:{w:64,h:40},dooh:{w:64,h:54}};
const EN={snow:{w:12,h:14,pts:25,name:'Сніговик'},thrower:{w:12,h:14,pts:25,name:'Сніговик'},dv:{w:12,h:12,pts:30,name:'Двійка'},on:{w:9,h:12,pts:40,name:'Одиниця'},ink:{w:14,h:6,pts:20,name:'Клякса'},alarm:{w:12,h:12,pts:30,name:'Будильник'},crow:{w:12,h:6,pts:30,name:'Ворона'}};
const cityOf=k=>CITIES[cityOrder[((k%cityOrder.length)+cityOrder.length)%cityOrder.length]];
const meters=()=>world.genX/PXM;
function diff(){return Math.min(1,world.genX/9000)}

/* ---------------- генерація світу ---------------- */
function newWorld(){
  rng=mulberry(SEED);
  world={solids:[],plats:[],movers:[],carriers:[],items:[],enemies:[],hazards:[],shots:[],springs:[],fans:[],chims:[],decor:[],smoke:[],
    genX:0,lastY:GROUND,bi:0,nextSign:CITY_LEN+40,nextPow:RI(3000,4400),lastPuzzle:0,last:null};
  introStreet();world.genX=600;
}
function addItem(kind,x,y){world.items.push({kind,x,y:Math.max(y,26),w:10,h:10,c:RI(0,3),ph:rng()*6})}
function decor(kind,x,y,o){world.decor.push(Object.assign({kind,x,y,k:RI(0,9)},o||{}))}
function enemy(type,x,y,o){const d=EN[type];world.enemies.push(Object.assign({type,x,y,w:d.w,h:d.h,vx:0,vy:0,alive:true,dead:0,t:rng()*6,by:y,sy:y,min:x-30,max:x+30,cd:RI(1,3)},o||{}))}
function carrier(kind,x,baseY){
  const d=CAR[kind],top=baseY-d.h;world.carriers.push({kind,x,top,w:d.w,h:d.h,baseY,b:world.bi++%CONFIG.banners.length});
  if(d.solid)world.solids.push({x,y:top,w:d.w,h:d.h,kind:'box'});else world.plats.push({x,y:top,w:d.w});
  if(meters()>600&&kind!=='citylight'&&rng()<.45){const by=kind==='billboard'?top+34:kind==='dooh'?top+38:top+4;world.hazards.push({x:x+R(8,d.w-12),y:by,oy:by,st:'hang',vy:0,tm:0})}
  return top;
}
function placeSign(x,w,y){if(world.nextSign<x+w-34){const sx=clamp(world.nextSign,x+4,x+w-40);decor('sign',sx,y,{name:cityOf(Math.round((world.nextSign-40)/CITY_LEN)).n});world.nextSign+=CITY_LEN}}
function placePower(x,w,y){if(world.genX>world.nextPow){addItem(rng()<.5?'sled':'x2',x+w/2-6,y-34);world.nextPow+=RI(3200,4800)}}
function introStreet(){
  world.solids.push({x:0,y:GROUND,w:600,h:60,kind:'street'});
  [100,118,136].forEach(gx=>addItem('gift',gx,GROUND-14));
  const tp=carrier('billboard',190,GROUND);[205,222,239,256].forEach(gx=>addItem('gift',gx,tp-16));
  decor('tree',310,GROUND);decor('lamp',60,GROUND);decor('kiosk',330,GROUND);
  const tc=carrier('citylight',380,GROUND);addItem('book',389,tc-18);
  decor('carolers',430,GROUND);const sh=carrier('shelter',500,GROUND);addItem('gift',527,sh-16);decor('lamp',580,GROUND);
}
function groundEnemy(minX,maxX,surf){if(maxX-minX<30)return;const m=meters();const o=['snow','snow'];if(m>150)o.push('thrower');if(m>300)o.push('ink');if(m>600)o.push('on','alarm');
  const tp=pick(o),d=EN[tp],x=R(minX,maxX-d.w),sp={snow:16,thrower:0,ink:12,on:0,alarm:52}[tp]*(1+0.4*diff())*(rng()<.5?-1:1);
  enemy(tp,x,surf-d.h,{vx:sp,min:minX,max:maxX-d.w,sy:surf-d.h})}
function flyer(x,surf){if(meters()<60)return;const y=surf-RI(30,54);enemy('dv',x,y,{by:y,vx:(rng()<.5?-1:1)*20,min:x-40,max:x+40})}
function street(x,w){
  world.solids.push({x,y:GROUND,w,h:60,kind:'street'});
  const m=meters(),hasEnemy=rng()<.45+.3*diff();let cx=x+RI(30,60);
  while(cx<x+w-110){
    const kind=hasEnemy?pick(['billboard','shelter','dooh']):pick(['billboard','citylight','shelter','dooh','billboard']);const d=CAR[kind];const tp=carrier(kind,cx,GROUND);
    if(rng()<.25+.1*diff())addItem(pick(['book','calc','globe']),cx+d.w/2-5,tp-18);else for(let gx=cx+8;gx<cx+d.w-12;gx+=18)addItem('gift',gx,tp-16);
    const dx=cx+d.w+RI(6,16);const dk=pick(['tree','lamp','people','kiosk','didukh','vertep','carolers','goodsnow','tree','people']);decor(dk,dx,GROUND);
    cx+=d.w+RI(46,90);
  }
  if(rng()<.22)decor('school',x+R(10,Math.max(12,w-80)),GROUND,{num:RI(1,150)});
  if(m>50&&!hasEnemy&&rng()<.4){const bx=x+R(40,w-40),bh=RI(16,26);world.solids.push({x:bx,y:GROUND-bh,w:18,h:bh,kind:'books'})}
  for(let gx=x+20;gx<x+w-20;gx+=RI(40,70))if(rng()<.5)addItem('gift',gx,GROUND-14);
  if(hasEnemy)groundEnemy(x+10,x+w-10,GROUND);
  if(rng()<.3+.2*diff())flyer(x+w/2,GROUND);
  if(m>600&&rng()<.25+.2*diff())enemy('crow',x+w,RI(50,120),{by:0});
  placeSign(x,w,GROUND);placePower(x,w,GROUND);world.last={x,w,y:GROUND};
}
function building(x,w,y,o){
  o=o||{};const m=meters();const b={x,y,w,h:H-y+60,kind:'roof',col:pick(FACADES),lights:rng()<.45,seed:RI(1,9999),school:!o.noSchool&&rng()<.14?RI(1,150):0};world.solids.push(b);
  let used=false,blocked=false;
  if(!o.bare&&w>=86&&y>=86&&rng()<.38){const kind=w>=110?pick(['billboard','dooh','citylight','shelter']):pick(['citylight','shelter']);const d=CAR[kind];const cx=x+R(8,w-d.w-8);const tp=carrier(kind,cx,y);used=true;blocked=kind==='citylight';
    if(rng()<.3+.1*diff())addItem(pick(['book','calc','globe']),cx+d.w/2-5,tp-18);else for(let gx=cx+6;gx<cx+d.w-10;gx+=16)addItem('gift',gx,tp-16)}
  else if(rng()<.6){const n=RI(2,4),sx=x+w/2-n*8;for(let i=0;i<n;i++)addItem('gift',sx+i*16,y-14)}
  if(!o.bare&&w>=60&&rng()<.38){const cxp=x+R(6,w-16);const ch={x:cxp,y:y-14,w:10,h:14,kind:'chim',black:m>150&&rng()<.45,off:rng()*3.6};world.solids.push(ch);world.chims.push(ch);blocked=true}
  if(!o.bare&&!used&&m>120&&w>=80&&rng()<.12){const fx=x+w/2-10;world.fans.push({x:fx,y:y-8});addItem(pick(['book','calc','globe']),fx+5,y-104);blocked=true}
  if(!o.bare&&!used&&!blocked&&m>50&&w>=70&&y>=80&&rng()<.22){const bh=RI(16,26);world.solids.push({x:x+R(20,w-38),y:y-bh,w:18,h:bh,kind:'books'});blocked=true}
  if(!o.bare&&!blocked&&w>=96&&rng()<.28+.35*diff())groundEnemy(x+4,x+w-4,y);
  if(!o.bare&&rng()<.25+.2*diff())flyer(x+w/2,y);
  if(rng()<.035+.02*diff())addItem('star',x+w/2-5,y-92);
  placeSign(x,w,y);placePower(x,w,y);world.last={x,w,y};
  return b;
}
function gapItems(x0,x1,y0,y1){const top=Math.min(y0,y1);
  if(rng()<.65){for(let i=0;i<3;i++){const f=(i+1)/4;addItem('gift',x0+(x1-x0)*f-5,top-26-Math.sin(f*Math.PI)*12)}}
  if(rng()<.1+.08*diff())addItem(pick(['book','calc','globe']),(x0+x1)/2-5,top-58)}
function gapW(rise){return clamp(R(22,34+40*diff())-Math.max(0,rise)*.35,18,74)}
function makeGap(prevY,ny){
  const m=meters(),x0=world.genX,r=rng();let kind=null;
  if(m>200&&r<.1)kind='cloud';else if(m>300&&r<.19)kind='ice';else if(m>250&&r<.27)kind='sled';
  if(!kind){const g=gapW(prevY-ny);gapItems(x0,x0+g,prevY,ny);return g}
  const top=Math.min(prevY,ny);
  if(kind==='sled'){const g=RI(120,170),y=top-10;world.movers.push({kind:'sled',x:x0+4,y,w:34,h:9,a:x0+4,b:x0+g-38,vx:45,vy:0,dx:0,dy:0,on:true});
    for(let i=1;i<4;i++)addItem('gift',x0+g*i/4-5,y-24);return g}
  const n=RI(2,3),g=40+n*46;
  for(let i=0;i<n;i++){const px=x0+22+i*46,py=top-6-(i%2)*14;world.movers.push({kind,x:px,y:py,ox:px,oy:py,w:30,h:6,vx:0,vy:0,dx:0,dy:0,on:true,s:0,tm:0});addItem('gift',px+10,py-18)}
  return g;
}
function tallStep(prevY){// висока будівля: ліфт-гірлянда або подарунок-пружина
  const ny=Math.max(48,prevY-RI(84,110));
  if(rng()<.5){const g=52,x0=world.genX;world.movers.push({kind:'lift',x:x0+11,y:prevY,w:30,h:4,a:ny,b:prevY,vx:0,vy:-36,dx:0,dy:0,on:true});
    const x=x0+g,w=RI(80,140);building(x,w,ny,{bare:true,noSchool:true});world.genX=x+w;return ny}
  // окремий чистий дах із пружиною за 50 px до стіни, висока будівля впритул — без провалля, промахнутися не страшно
  const gap=gapW(0),bx=world.genX+gap,bw=RI(100,130);gapItems(world.genX,bx,prevY,prevY);building(bx,bw,prevY,{bare:true,noSchool:true});
  world.springs.push({x:bx+bw-56,y:prevY-10,w:24,k:0});decor('hint',bx+bw-64,prevY-34,{txt:'Пружина ↑'});
  const x=bx+bw,w=RI(90,140);building(x,w,ny,{bare:true});addItem(pick(['book','calc','globe']),x+24,ny-18);world.genX=x+w;return ny;
}
function puzzle(){// вулиця, ящик-подарунок і висока школа: штовхни ящик, щоб застрибнути
  const prevY=world.lastY,gap=gapW(prevY-GROUND),x=world.genX+gap,w=300;gapItems(world.genX,x,prevY,GROUND);
  world.solids.push({x,y:GROUND,w,h:60,kind:'street'});
  const bx=x+196,BH=38;world.solids.push({x:bx,y:GROUND-BH,w:24,h:BH,kind:'push',ox:bx,oy:GROUND-BH,vy:0});
  decor('hint',bx-14,GROUND-BH-18);decor('lamp',x+40,GROUND);decor('tree',x+120,GROUND);
  for(let gx=x+30;gx<x+180;gx+=24)addItem('gift',gx,GROUND-14);
  // висота 108 > макс. подвійного стрибка (~99); з ящика (38) треба лише ~70
  const ty=GROUND-108,tw=RI(120,150);const b=building(x+w,tw,ty,{bare:true,noSchool:true});b.school=RI(1,150);
  addItem(pick(['book','calc','globe']),x+w+20,ty-18);addItem(pick(['book','calc','globe']),x+w+44,ty-18);for(let i=0;i<3;i++)addItem('gift',x+w+70+i*16,ty-14);
  placeSign(x,w,GROUND);world.genX=x+w+tw;world.lastY=ty;world.lastPuzzle=world.genX;
}
function fixItems(){for(const it of world.items){if(it.ok)continue;it.ok=true;
  for(const s of world.solids){if(s.kind==='street'||s.kind==='roof'||!ov(it,s))continue;if(s.kind==='chim')it.x=s.x+s.w+4;else it.y=Math.max(26,s.y-14)}}}
function gen(){genSeg();fixItems()}
function genSeg(){
  const prevY=world.lastY,m=meters();
  if(m>400&&world.genX-world.lastPuzzle>4500&&rng()<.22){puzzle();return}
  if(rng()<.26){const gap=makeGap(prevY,GROUND),x=world.genX+gap,w=RI(230,380);street(x,w);world.genX=x+w;world.lastY=GROUND;return}
  const n=RI(2,4);let y=prevY;
  for(let i=0;i<n;i++){
    if(m>150&&i>0&&rng()<.12&&y>120){y=tallStep(y);continue}
    let ny=clamp(y+RI(-42,36),108,178);ny=Math.max(ny,y-46);
    const gap=makeGap(y,ny),x=world.genX+gap,w=RI(58,160);building(x,w,ny);world.genX=x+w;y=ny;
  }
  world.lastY=y;
}
function prune(){const lim=cam.x-160;
  for(const k of ['solids','plats','carriers','items','hazards','springs','fans','chims','movers'])world[k]=world[k].filter(o=>(o.kind==='sled'?o.b+40:o.x+(o.w||20))>lim);
  world.enemies=world.enemies.filter(e=>e.x+e.w>lim-60&&!(e.type==='crow'&&e.x<cam.x-60));
  world.decor=world.decor.filter(o=>o.x>lim-80);world.shots=world.shots.filter(s=>s.x>lim&&s.x<cam.x+W+60&&s.y<H+20);
  world.smoke=world.smoke.filter(s=>s.l>0);lms=lms.filter(l=>l.lx-cam.x*LPF+l.spr.width>-20);
}

/* ---------------- значки ---------------- */
const BADGES=[
  {id:'first',n:'Перший подарунок',d:'Збери перший подарунок',ic:()=>SPR.gifts[0]},
  {id:'gifts100',n:'100 подарунків',d:'Збери 100 подарунків за всі ігри',ic:()=>SPR.gifts[1]},
  {id:'books',n:'Книголюб',d:'Збери 10 книг',ic:()=>SPR.book},
  {id:'calcs',n:'Математик',d:'Збери 10 калькуляторів',ic:()=>SPR.calc},
  {id:'globes',n:'Географ',d:'Збери 10 глобусів',ic:()=>SPR.globe},
  {id:'star',n:'Золота 12',d:'Знайди золоту «12»',ic:()=>SPR.star},
  {id:'dv10',n:'Гроза двійок',d:'Переможи 10 Двійок',ic:()=>SPR.dvA},
  {id:'sn10',n:'Сніговий воїн',d:'Переможи 10 сніговиків',ic:()=>SPR.snowA},
  {id:'m1000',n:'1000 метрів',d:'Пробіжи 1000 м за одну гру',ic:()=>SPR.santaB},
  {id:'cities5',n:'Мандрівник',d:'Відвідай 5 міст за одну гру',ic:()=>ICON.sign},
  {id:'allcities',n:'Вся Україна',d:'Відвідай усі міста гри',ic:()=>ICON.signGold},
  {id:'noscratch',n:'Без жодної подряпини',d:'Пробіжи 500 м, не втративши життя',ic:()=>SPR.heart},
  {id:'pts1000',n:'Відмінник',d:'Набери 1000 балів за гру',ic:()=>ICON.medal},
  {id:'sled',n:'Політ з оленями',d:'Політай на санях з оленями',ic:()=>ICON.sled},
  {id:'dj100',n:'Подвійний стрибок ×100',d:'Зроби 100 подвійних стрибків',ic:()=>SPR.santaJ}
];
const ICON={medal:cvs(12,14,g=>DR.medal(g,0,0)),sled:cvs(24,14,g=>DR.sledIcon(g,0,2,0)),
  sign:cvs(20,16,g=>{g.fillStyle='#4a4f5a';g.fillRect(4,9,2,7);g.fillRect(14,9,2,7);g.fillStyle='#fff';g.fillRect(0,0,20,10);g.fillStyle='#1d5fbf';g.fillRect(1,1,18,8);g.fillStyle='#fff';g.fillRect(4,4,12,2)}),
  signGold:cvs(20,16,g=>{g.fillStyle='#4a4f5a';g.fillRect(4,9,2,7);g.fillRect(14,9,2,7);g.fillStyle='#f4c430';g.fillRect(0,0,20,10);g.fillStyle='#1d5fbf';g.fillRect(1,1,18,4);g.fillStyle='#f4c430';g.fillRect(1,5,18,4)})};
let prog=store.get('santa_prog',{gifts:0,books:0,calcs:0,globes:0,dv:0,sn:0,dj:0,cities:[]}),got=store.get('santa_badges',{});
function unlock(id){if(got[id])return;got[id]=Date.now();store.set(pk('santa_badges'),got);const b=BADGES.find(x=>x.id===id);st&&st.newB.push(id);toast(b);AU.sfx('oneup')}
function saveProg(){store.set(pk('santa_prog'),prog)}
function checkBadges(){if(!st)return;
  if(prog.gifts>=1)unlock('first');if(prog.gifts>=100)unlock('gifts100');if(prog.books>=10)unlock('books');if(prog.calcs>=10)unlock('calcs');if(prog.globes>=10)unlock('globes');
  if(prog.dv>=10)unlock('dv10');if(prog.sn>=10)unlock('sn10');if(prog.dj>=100)unlock('dj100');if(st.pts.m>=1000)unlock('m1000');if(st.cities>=5)unlock('cities5');
  if(prog.cities.length>=CITIES.length)unlock('allcities');if(st.pts.m-st.safeFrom>=500)unlock('noscratch');if(score()>=1000)unlock('pts1000')}
let toastT=null;
function toast(b){const el=$('toast');el.textContent='';el.append(iconImg(b.ic(),3));const s=document.createElement('span');s.innerHTML='<small>Новий значок</small>';const n=document.createElement('b');n.textContent=b.n;s.append(n);el.append(s);el.classList.add('show');clearTimeout(toastT);toastT=setTimeout(()=>el.classList.remove('show'),2600)}

/* ---------------- гравець і хід ---------------- */
function resetRun(){
  cityOrder=CITIES.map((_,i)=>i);for(let i=cityOrder.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[cityOrder[i],cityOrder[j]]=[cityOrder[j],cityOrder[i]]}
  newWorld();
  P={x:40,y:GROUND-16,w:10,h:16,vx:0,vy:0,on:false,coy:0,buf:0,jumps:0,face:1,inv:0,anim:0,ground:null,safe:{x:40,y:GROUND-16},fly:0,flyExt:0,x2:0};
  cam={x:0};curCity=0;lms=[];spawnLms(0,90);
  st={lives:3,gifts:0,rare:0,stars:0,kills:0,snow:0,maxX:40,cities:1,safeFrom:0,newB:[],pts:{m:0,gift:0,rare:0,enemy:0,bonus:0}};
  addCity(cityOf(0).n);playTime=0;cityBanner=2.6;
  while(world.genX<W+320)gen();
}
function spawnLms(ci,base){const l=cityOf(ci).l,list=l.length>1?l:[l[0],l[0]],gap=Math.max(170,440/list.length);list.forEach((k,i)=>lms.push({spr:landmark(k),lx:base+i*gap}))}
function addCity(n){if(!prog.cities.includes(n)){prog.cities.push(n);saveProg()}}
const keys={l:false,r:false,j:false,d:false};
function jumpPress(){if(P)P.buf=PH.BUFFER}
function score(){const p=st.pts;return p.m+p.gift+p.rare+p.enemy+p.bonus}
function addPts(cat,n,x,y,label,col){const v=n*(P.x2>0?2:1);st.pts[cat]+=v;if(x!==undefined)pop(x,y,'+'+v+(label?' '+label:''),col)}
const parts=[],pops=[],fx=[];let shake=0;
function burst(x,y,col,n,sp){for(let i=0;i<n;i++)parts.push({x,y,vx:R2(-60,60)*(sp||1),vy:R2(-90,-20)*(sp||1),l:R2(.3,.7),c:col})}
const R2=(a,b)=>a+Math.random()*(b-a);
function pop(x,y,txt,col){pops.push({x,y,txt,col:col||'#fff',l:1})}
function hurt(dir){if(P.inv>0||P.fly>0)return;st.lives--;st.safeFrom=st.pts.m;AU.sfx('hurt');P.inv=1.6;shake=.25;if(dir!==undefined){P.vx=-dir*150;P.vy=-170}if(st.lives<=0)gameOver()}
function ov(a,b){return a.x<b.x+b.w&&a.x+a.w>b.x&&a.y<b.y+b.h&&a.y+a.h>b.y}
function killEnemy(e){e.alive=false;st.kills++;if(e.type==='dv')prog.dv++;if(e.type==='snow'||e.type==='thrower')prog.sn++;saveProg();addPts('enemy',EN[e.type].pts,e.x,e.y-6);AU.sfx('stomp');burst(e.x+6,e.y+4,e.type==='ink'?'#3b3480':'#fff',14)}
function surfaceBelow(x){let best=null;for(const s of world.solids)if(s.kind!=='push'&&x+5>=s.x&&x+5<=s.x+s.w)if(!best||s.y<best)best=s.y;for(const p of world.plats)if(x+5>=p.x&&x+5<=p.x+p.w)if(!best||p.y<best)best=p.y;return best}

function update(dt){
  t+=dt;animFx(dt);
  if(game!=='play')return;
  playTime+=dt;if(startBanner>0)startBanner-=dt;if(cityBanner>0)cityBanner-=dt;if(P.x2>0)P.x2-=dt;
  const p=P;
  // рухомі платформи
  for(const m of world.movers){const px=m.x,py=m.y;
    if(m.kind==='sled'){m.x+=m.vx*dt;if(m.x<m.a){m.x=m.a;m.vx*=-1}if(m.x>m.b){m.x=m.b;m.vx*=-1}}
    else if(m.kind==='lift'){m.y+=m.vy*dt;if(m.y<m.a){m.y=m.a;m.vy*=-1}if(m.y>m.b){m.y=m.b;m.vy*=-1}}
    else{// хмаринка / крижана платформа
      if(m.s===1){m.tm-=dt;if(m.tm<=0){m.s=2;m.tm=m.kind==='cloud'?3:4;m.on=false}}
      else if(m.s===2){if(m.kind==='ice'){m.vy+=PH.G*dt;m.y+=m.vy*dt}m.tm-=dt;if(m.tm<=0){m.s=0;m.on=true;m.x=m.ox;m.y=m.oy;m.vy=0}}}
    m.dx=m.x-px;m.dy=m.y-py;
    if(p.on&&p.ground===m&&!p.fly){p.x+=m.dx;p.y+=m.dy}}
  // ящики-подарунки
  for(const b of world.solids)if(b.kind==='push'){b.vy=Math.min(b.vy+PH.G*dt,PH.MAXFALL);b.y+=b.vy*dt;
    for(const s of world.solids)if(s!==b&&s.kind!=='push'&&ov(b,s)&&b.vy>=0){b.y=s.y-b.h;b.vy=0}
    if(b.y>H+40){b.x=b.ox;b.y=b.oy;b.vy=0}}
  if(p.fly>0)flyUpdate(dt);else walkUpdate(dt);
  if(game!=='play')return;
  if(p.inv>0)p.inv-=dt;p.anim+=Math.abs(p.vx)*dt;
  // камера, метри, міста
  cam.x=Math.max(cam.x,p.x-(document.body.classList.contains('is-touch')?160:130));
  if(p.x>st.maxX){st.maxX=p.x;st.pts.m=Math.floor((st.maxX-40)/PXM)}
  const ci=Math.floor((st.maxX-40)/CITY_LEN);if(ci>curCity){curCity=ci;st.cities++;const c=cityOf(ci);addCity(c.n);cityBanner=2.6;AU.sfx('rare');spawnLms(ci,cam.x*LPF+W+10)}
  while(world.genX<cam.x+W+320)gen();
  prune();
  // предмети
  for(const it of world.items){if(it.taken)continue;
    if(p.x<it.x+it.w+2&&p.x+p.w>it.x-2&&p.y<it.y+it.h+2&&p.y+p.h>it.y-2){it.taken=true;collect(it)}}
  world.items=world.items.filter(i=>!i.taken);
  enemiesUpdate(dt);hazardsUpdate(dt);mechUpdate(dt);
  checkBadges();
}
function collect(it){const p=P;
  if(it.kind==='gift'){st.gifts++;prog.gifts++;addPts('gift',10,it.x,it.y);AU.sfx('gift');burst(it.x+5,it.y+5,'#f4c430',6)}
  else if(it.kind==='star'){st.stars++;addPts('bonus',200,it.x-10,it.y,'Золота 12','#f4c430');AU.sfx('oneup');burst(it.x+5,it.y+5,'#f4c430',18);unlock('star')}
  else if(it.kind==='sled'){p.fly=5;p.flyExt=0;p.vy=-60;AU.sfx('oneup');pop(it.x-10,it.y,'Сани з оленями!','#ffd24a');unlock('sled')}
  else if(it.kind==='x2'){p.x2=10;AU.sfx('oneup');pop(it.x-10,it.y,'Відмінник ×2','#ffd24a')}
  else{st.rare++;const nm={book:'Книга',calc:'Калькулятор',globe:'Глобус'}[it.kind];if(it.kind==='book')prog.books++;if(it.kind==='calc')prog.calcs++;if(it.kind==='globe')prog.globes++;
    addPts('rare',50,it.x-10,it.y,nm,'#9fd3ff');AU.sfx('rare');burst(it.x+5,it.y+5,'#9fd3ff',12);
    if(st.rare%5===0){st.pts.bonus+=100;if(st.lives<5){st.lives++;pop(p.x-10,p.y-14,'+1 життя','#ff7a6e')}else pop(p.x-10,p.y-14,'+100','#ff7a6e')}}
  saveProg();
}
function walkUpdate(dt){
  const p=P,dir=(keys.r?1:0)-(keys.l?1:0),air=p.on?1:PH.AIR;
  if(dir){p.vx+=dir*PH.ACC*air*dt;p.face=dir}else{const f=PH.FRIC*air*dt;p.vx=Math.abs(p.vx)<=f?0:p.vx-Math.sign(p.vx)*f}
  p.vx=clamp(p.vx,-PH.MAXV,PH.MAXV);
  if(p.on){p.coy=PH.COYOTE;p.jumps=1}else p.coy-=dt;
  if(p.buf>0){if(p.on||p.coy>0){p.vy=-PH.JUMP;p.coy=0;p.buf=0;p.on=false;AU.sfx('jump')}
    else if(p.jumps>0){p.vy=-PH.JUMP2;p.jumps=0;p.buf=0;prog.dj++;AU.sfx('jump2');burst(p.x+5,p.y+16,'#fff',6)}else p.buf-=dt}
  p.vy+=PH.G*(p.vy<0&&!keys.j&&!p.boost?PH.CUT:1)*dt;if(p.vy>=0)p.boost=false;p.vy=Math.min(p.vy,PH.MAXFALL);
  const near=world.solids.filter(s=>s.x<p.x+70&&s.x+s.w>p.x-70);
  p.x+=p.vx*dt;
  for(const s of near)if(ov(p,s)){
    if(s.kind==='push'&&p.on&&p.vx!==0){const nx=p.vx>0?p.x+p.w:p.x-s.w;const test={x:nx,y:s.y,w:s.w,h:s.h-1};
      if(!near.some(o=>o!==s&&ov(test,o))){s.x=nx;p.vx=clamp(p.vx,-55,55);continue}}
    if(p.vx>0)p.x=s.x-p.w;else if(p.vx<0)p.x=s.x+s.w;p.vx=0}
  if(p.x<cam.x+2){p.x=cam.x+2;if(p.vx<0)p.vx=0}
  const pb=p.y+p.h;p.y+=p.vy*dt;p.on=false;
  for(const s of near)if(ov(p,s)){if(p.vy>0){p.y=s.y-p.h;p.vy=0;p.on=true;p.ground=s}else if(p.vy<0){p.y=s.y+s.h;p.vy=0}}
  if(p.vy>=0){for(const pl of world.plats)if(p.x+p.w>pl.x&&p.x<pl.x+pl.w&&pb<=pl.y+.5&&p.y+p.h>=pl.y){p.y=pl.y-p.h;p.vy=0;p.on=true;p.ground=pl}
    for(const m of world.movers)if(m.on&&p.x+p.w>m.x&&p.x<m.x+m.w&&pb<=m.y-m.dy+1&&p.y+p.h>=m.y){p.y=m.y-p.h;p.vy=0;p.on=true;p.ground=m;if((m.kind==='cloud'||m.kind==='ice')&&m.s===0){m.s=1;m.tm=m.kind==='cloud'?.55:.4}}}
  if(p.on&&p.ground&&(p.ground.kind==='street'||p.ground.kind==='roof'||p.ground.y!==undefined&&!world.movers.includes(p.ground))){const g=p.ground;if(p.x>=g.x+2&&p.x+p.w<=g.x+g.w-2&&g.kind!=='push')p.safe={x:p.x,y:g.y-p.h,g}}
  if(p.y>H+24){st.lives--;st.safeFrom=st.pts.m;AU.sfx('fall');shake=.3;if(st.lives<=0){gameOver();return}
    const g=p.safe.g;let sx=p.safe.x;if(g)sx=clamp(Math.max(sx,cam.x+6),g.x+2,g.x+g.w-p.w-2);p.x=sx;p.y=(g?g.y:p.safe.y+p.h)-p.h;p.vx=p.vy=0;p.inv=2}
}
function flyUpdate(dt){const p=P;
  p.fly-=dt;p.vx=170;if(keys.j)p.vy=Math.max(p.vy-700*dt,-140);else p.vy=Math.min(p.vy+(keys.d?900:420)*dt,keys.d?160:100);
  p.x+=p.vx*dt;p.y=clamp(p.y+p.vy*dt,24,150);p.face=1;
  if(Math.random()<.6)parts.push({x:p.x,y:p.y+12,vx:-40,vy:R2(-10,10),l:.5,c:Math.random()<.5?'#ffd24a':'#fff'});
  if(p.fly<=0){const s=surfaceBelow(p.x);if(s!==null&&s>p.y+p.h||p.flyExt>3){p.fly=0;p.vy=0;p.vx=80;p.inv=Math.max(p.inv,.8)}else{p.fly=.15;p.flyExt+=.15}}
}
function enemiesUpdate(dt){const p=P,pb=p.y+p.h-p.vy*dt;
  for(const e of world.enemies){
    if(!e.alive){e.dead+=dt;continue}e.t+=dt;
    switch(e.type){
      case 'snow':case 'ink':case 'alarm':e.x+=e.vx*dt;if(e.x<e.min){e.x=e.min;e.vx*=-1}if(e.x>e.max){e.x=e.max;e.vx*=-1}break;
      case 'thrower':e.cd-=dt;{const dx=p.x-e.x;if(e.cd<=0&&Math.abs(dx)<220&&e.x<cam.x+W+10){e.cd=2.6;e.throwT=.3;world.shots.push({x:e.x+6,y:e.y+4,vx:Math.sign(dx||-1)*130,vy:-150})}}if(e.throwT>0)e.throwT-=dt;break;
      case 'dv':e.x+=e.vx*dt;if(e.x<e.min){e.x=e.min;e.vx*=-1}if(e.x>e.max){e.x=e.max;e.vx*=-1}e.y=e.by+Math.sin(e.t*2.2)*16;break;
      case 'on':if(e.y>=e.sy&&e.vy>=0){e.y=e.sy;e.vy=0;e.vx=0;e.cd-=dt;if(e.cd<=0&&e.x<cam.x+W){e.vy=-250;e.vx=Math.sign(p.x-e.x||1)*55;e.cd=1.1}}else{e.vy+=PH.G*dt;e.y+=e.vy*dt}
        e.x=clamp(e.x+e.vx*dt,e.min,e.max);if(e.y>e.sy)e.y=e.sy;break;
      case 'crow':if(e.x<cam.x+W+40){e.x-=48*dt}if(!e.by)e.by=e.y;e.y=e.by+Math.sin(e.t*3)*4;break;
    }
    if(ov(p,e)){
      if(p.fly>0)killEnemy(e);
      else if(p.vy>0&&pb<=e.y+6){killEnemy(e);p.vy=-230;p.jumps=1}
      else hurt(Math.sign(e.x-p.x)||1);
    }
  }
  world.enemies=world.enemies.filter(e=>e.dead<.6);
  for(const s of world.shots){s.vy+=420*dt;s.x+=s.vx*dt;s.y+=s.vy*dt;
    if(ov(p,{x:s.x,y:s.y,w:3,h:3})){s.dead=true;hurt(Math.sign(s.vx));burst(s.x,s.y,'#fff',6)}
    else if(world.solids.some(o=>ov({x:s.x,y:s.y,w:3,h:3},o))){s.dead=true;burst(s.x,s.y,'#fff',5)}}
  world.shots=world.shots.filter(s=>!s.dead);
}
function hazardsUpdate(dt){const p=P;
  for(const h of world.hazards){
    if(h.st==='hang'){if(Math.abs(p.x+5-(h.x+2))<28&&p.y>h.y){h.st='shake';h.tm=.35}}
    else if(h.st==='shake'){h.tm-=dt;if(h.tm<=0)h.st='fall'}
    else if(h.st==='fall'){h.vy+=PH.G*dt;h.y+=h.vy*dt;const hb={x:h.x,y:h.y,w:5,h:7};
      if(ov(p,hb)){hurt(0);h.st='gone';burst(h.x+2,h.y+4,'#cdeeff',8)}
      else if(h.y>H||world.solids.some(o=>ov(hb,o))||world.plats.some(o=>h.x+2>=o.x&&h.x+2<=o.x+o.w&&h.y+7>=o.y&&h.y+7<=o.y+8)){h.st='gone';burst(h.x+2,h.y+5,'#cdeeff',8)}}
  }
  world.hazards=world.hazards.filter(h=>h.st!=='gone');
}
function mechUpdate(dt){const p=P,pb=p.y+p.h;
  for(const s of world.springs){if(s.k>0)s.k=Math.max(0,s.k-dt*4);
    // спрацьовує, коли наступаєш, забігаєш або падаєш на пружину; висота не залежить від утримання кнопки
    if(p.fly<=0&&p.vy>=0&&p.x+p.w>s.x+1&&p.x<s.x+(s.w||14)-1&&pb>=s.y-7&&pb<=s.y+12){p.y=Math.min(p.y,s.y-6-p.h);p.vy=-560;p.boost=true;p.jumps=1;p.on=false;s.k=1;AU.sfx('spring');burst(s.x+(s.w||14)/2,s.y-6,'#f4c430',8)}}
  for(const f of world.fans){if(p.fly<=0&&p.x+p.w>f.x+2&&p.x<f.x+18&&p.y+p.h<f.y+2&&p.y+p.h>f.y-100){p.vy=Math.max(p.vy-1900*dt,-220);p.on=false}}
  for(const c of world.chims){const ph=(t+c.off)%3.6;c.warn=c.black&&ph>1.5&&ph<2.4;c.emit=c.black?(ph>=2.4):(ph<1.3);
    if(c.emit&&Math.random()<.5)world.smoke.push({x:c.x+5+R2(-2,2),y:c.y-2,vx:R2(-6,6),vy:c.black?-50:-70,l:1.1,r:2,c:c.black?'#24242c':'#eef2f8'});
    else if(!c.emit&&Math.random()<.04)world.smoke.push({x:c.x+5,y:c.y-2,vx:R2(-3,3),vy:-18,l:1.4,r:1,c:'rgba(220,226,240,.5)'});
    if(c.emit&&p.fly<=0&&p.x+p.w>c.x-3&&p.x<c.x+13&&p.y<c.y&&p.y+p.h>c.y-(c.black?54:72)){if(c.black)hurt(Math.sign(c.x-p.x)||1);else{p.vy=Math.min(p.vy,-360);p.on=false}}}
}
function animFx(dt){
  for(const q of parts){q.x+=q.vx*dt;q.y+=q.vy*dt;q.vy+=300*dt;q.l-=dt}for(let i=parts.length;i--;)if(parts[i].l<=0)parts.splice(i,1);
  for(const q of pops){q.y-=22*dt;q.l-=dt}for(let i=pops.length;i--;)if(pops[i].l<=0)pops.splice(i,1);
  if(world)for(const s of world.smoke){s.x+=s.vx*dt;s.y+=s.vy*dt;s.r+=dt*4;s.l-=dt}
  for(const q of fx){q.x+=q.vx*dt;q.y+=q.vy*dt;q.vy+=40*dt;q.l-=dt}for(let i=fx.length;i--;)if(fx[i].l<=0)fx.splice(i,1);
  if(Math.random()<dt*.4){const x=R2(30,W-30),y=R2(20,80),c=['#ff5a4e','#ffd24a','#5be37a','#5ab4ff','#ff8ad8'][Math.floor(Math.random()*5)];for(let i=0;i<22;i++){const a=i/22*Math.PI*2,v=R2(25,40);fx.push({x,y,vx:Math.cos(a)*v,vy:Math.sin(a)*v,l:R2(.8,1.3),c})}}
  if(!sky.on&&Math.random()<dt/18){sky.on=true;sky.x=-50;sky.y=R2(24,44)}if(sky.on){sky.x+=38*dt;if(sky.x>W+20)sky.on=false}
  if(shake>0)shake-=dt;
}
const sky={on:false,x:0,y:0};

/* ---------------- малювання ---------------- */
const flakes=Array.from({length:80},()=>({x:Math.random()*W,y:Math.random()*H,s:Math.random()<.25?2:1,v:12+Math.random()*22,o:Math.random()*6}));
const imgCache={};
function img(src){if(!src)return null;if(!imgCache[src]){const im=new Image();im.src=src;imgCache[src]=im}const im=imgCache[src];return im.complete&&im.naturalWidth?im:null}
function drawBanner(i,x,y,w,h){
  const b=CONFIG.banners[((i%CONFIG.banners.length)+CONFIG.banners.length)%CONFIG.banners.length];ctx.save();ctx.beginPath();ctx.rect(x,y,w,h);ctx.clip();ctx.fillStyle=b.bg||'#222';ctx.fillRect(x,y,w,h);
  const tall=h>w,im=b.type==='img'?img(tall&&b.srcTall?b.srcTall:b.src):null;
  if(im){ctx.imageSmoothingEnabled=true;const s=Math.max(w/im.naturalWidth,h/im.naturalHeight),iw=im.naturalWidth*s,ih=im.naturalHeight*s;ctx.drawImage(im,x+(w-iw)/2,y+(h-ih)/2,iw,ih);ctx.imageSmoothingEnabled=false}
  else if(b.lines){const lines=w<40?b.lines.join(' ').split(' '):b.lines;
    const sizes=lines.map((ln,j)=>{let fs=j===0?9:6;ctx.font=fs+'px '+FONT;while(fs>3&&ctx.measureText(ln).width>w-6){fs--;ctx.font=fs+'px '+FONT}return fs});
    let yy=y+(h-sizes.reduce((a,s)=>a+s+3,-3))/2;ctx.fillStyle=b.fg||'#fff';ctx.textAlign='center';ctx.textBaseline='top';
    lines.forEach((ln,j)=>{ctx.font=sizes[j]+'px '+FONT;ctx.fillText(ln,x+w/2,yy);yy+=sizes[j]+3});ctx.textAlign='left'}
  ctx.restore();
}
function drawCarrier(c){const x=Math.round(c.x-cam.x),y=c.top;if(x>W||x+c.w<0)return;
  if(c.kind==='billboard'){ctx.fillStyle='#3b3f4c';ctx.fillRect(x+22,y+34,3,c.baseY-y-34);ctx.fillRect(x+70,y+34,3,c.baseY-y-34);ctx.fillStyle='#8e93a3';ctx.fillRect(x,y,c.w,3);ctx.fillStyle='#262a35';ctx.fillRect(x,y+3,c.w,31);drawBanner(c.b,x+2,y+4,c.w-4,28);ctx.fillStyle='#f4e7a1';ctx.fillRect(x+12,y-2,4,2);ctx.fillRect(x+c.w-16,y-2,4,2)}
  else if(c.kind==='citylight'){ctx.fillStyle='#262a35';ctx.fillRect(x,y,c.w,c.h);ctx.fillStyle='#8e93a3';ctx.fillRect(x,y,c.w,2);drawBanner(c.b,x+3,y+4,c.w-6,c.h-8);ctx.fillStyle='rgba(255,255,255,.12)';ctx.fillRect(x+3,y+4,4,c.h-8)}
  else if(c.kind==='shelter'){ctx.fillStyle='rgba(150,190,230,.18)';ctx.fillRect(x+4,y+4,c.w-26,c.h-6);ctx.fillStyle='#3b3f4c';ctx.fillRect(x+2,y+2,2,c.h-2);ctx.fillRect(x+c.w-4,y+2,2,c.h-2);ctx.fillRect(x+8,c.baseY-10,26,2);ctx.fillStyle='#8e93a3';ctx.fillRect(x,y,c.w,4);ctx.fillStyle='#dfe6f2';ctx.fillRect(x,y-2,c.w,2);ctx.fillStyle='#262a35';ctx.fillRect(x+c.w-22,y+6,18,c.h-8);drawBanner(c.b,x+c.w-20,y+8,14,c.h-12)}
  else if(c.kind==='dooh'){ctx.fillStyle='#3b3f4c';ctx.fillRect(x+c.w/2-3,y+38,6,c.baseY-y-38);ctx.fillStyle='#111319';ctx.fillRect(x,y,c.w,38);ctx.fillStyle='#8e93a3';ctx.fillRect(x,y,c.w,2);drawBanner(c.b+Math.floor(t/4),x+3,y+4,c.w-6,31);ctx.fillStyle='rgba(0,0,0,.18)';for(let yy=y+4;yy<y+35;yy+=2)ctx.fillRect(x+3,yy,c.w-6,1)}}
function hash(a,b,c){let h=(a*374761393+b*668265263+c*2147483647)|0;h=(h^(h>>>13))*1274126177;return((h^(h>>>16))>>>0)%100}
function drawSolid(s){const x=Math.round(s.x-cam.x);if(x>W||x+s.w<0)return;
  if(s.kind==='street'){ctx.fillStyle='#3a3d4a';ctx.fillRect(x,s.y,s.w,H-s.y);ctx.fillStyle='#4a4e5d';for(let r=0;r<4;r++)for(let xx=(r%2)*6;xx<s.w;xx+=12){const sx=x+xx;if(sx>-12&&sx<W)ctx.fillRect(sx,s.y+5+r*6,10,4)}ctx.fillStyle='#e9eef7';ctx.fillRect(x,s.y,s.w,3);ctx.fillStyle='#c9d2e2';ctx.fillRect(x,s.y+3,s.w,1)}
  else if(s.kind==='roof'){ctx.fillStyle=s.col;ctx.fillRect(x,s.y,s.w,H-s.y);ctx.fillStyle='rgba(0,0,0,.25)';ctx.fillRect(x+s.w-3,s.y,3,H-s.y);
    for(let j=0,yy=s.y+10;yy<H;j++,yy+=14)for(let i=0,xx=x+6;xx<x+s.w-9;i++,xx+=13){if(xx<-8||xx>W)continue;if(s.school&&j===0)continue;const lit=hash(s.seed,i,j)<55;ctx.fillStyle=lit?'#f7d774':'#1d2033';ctx.fillRect(xx,yy,6,8);if(lit){ctx.fillStyle='#c99a3a';ctx.fillRect(xx,yy+4,6,1)}}
    if(s.school){const lw=Math.min(s.w-8,56);ctx.fillStyle='#1d3f8f';ctx.fillRect(x+(s.w-lw)/2,s.y+7,lw,10);ctx.fillStyle='#fff';ctx.font='4px '+FONT;ctx.textBaseline='top';ctx.textAlign='center';ctx.fillText('ШКОЛА №'+s.school,x+s.w/2,s.y+10);ctx.textAlign='left'}
    ctx.fillStyle='#e9eef7';ctx.fillRect(x-1,s.y-2,s.w+2,4);for(let xx=4;xx<s.w-2;xx+=9)if(hash(s.seed,xx,7)<50)ctx.fillRect(x+xx,s.y+2,2,2+hash(s.seed,xx,3)%3);
    if(s.lights){const lc=['#ff5a4e','#ffd24a','#5be37a','#5ab4ff'];for(let xx=3,k=0;xx<s.w-2;xx+=6,k++){ctx.fillStyle=lc[(k+Math.floor(t*3))%4];ctx.fillRect(x+xx,s.y+5,2,2)}}}
  else if(s.kind==='books')DR.books(ctx,x,s.y,s.w,s.h);
  else if(s.kind==='push')DR.pushbox(ctx,x,Math.round(s.y),s.w,s.h);
  else if(s.kind==='chim')DR.chimney(ctx,x,s.y,s.black,s.warn,t);
  else{ctx.fillStyle='#262a35';ctx.fillRect(x,s.y,s.w,s.h)}}
function drawDecor(d){const x=Math.round(d.x-cam.x);if(x<-80||x>W+30)return;const gy=d.y;
  switch(d.kind){case 'tree':DR.tree(ctx,x,gy,t);break;case 'lamp':DR.lamp(ctx,x,gy);break;case 'school':DR.school(ctx,x,gy,d.num);break;case 'kiosk':DR.kiosk(ctx,x,gy,t);break;
    case 'people':DR.people(ctx,x,gy,d.k);break;case 'didukh':DR.didukh(ctx,x,gy);break;case 'vertep':DR.vertep(ctx,x,gy,t);break;case 'carolers':DR.carolers(ctx,x,gy,t);break;
    case 'goodsnow':spr(SPR.goodSnow,x,gy-14,false);ctx.fillStyle='#7a4a24';ctx.fillRect(x+13,gy-16,1,14);ctx.fillStyle='#c99a3a';ctx.fillRect(x+11,gy-18,5,3);break;
    case 'sign':DR.sign(ctx,x,gy,d.name);break;
    case 'hint':txt(d.txt||'Штовхни до стіни →',x-10,gy-4+Math.round(Math.sin(t*3)),5,'#ffd24a');break}}
function spr(c,x,y,flip){x=Math.round(x);y=Math.round(y);if(flip){ctx.save();ctx.translate(x+c.width,y);ctx.scale(-1,1);ctx.drawImage(c,0,0);ctx.restore()}else ctx.drawImage(c,x,y)}
function txt(s,x,y,size,col,align){ctx.font=size+'px '+FONT;ctx.textAlign=align||'left';ctx.textBaseline='top';ctx.fillStyle='#000';ctx.fillText(s,x+1,y+1);ctx.fillStyle=col;ctx.fillText(s,x,y);ctx.textAlign='left'}
function render(){
  ctx.setTransform(K,0,0,K,0,0);const sx=shake>0?Math.round((Math.random()-.5)*4):0;
  ctx.drawImage(SKY,0,0);
  for(const q of fx){ctx.globalAlpha=Math.min(1,q.l);ctx.fillStyle=q.c;ctx.fillRect(Math.round(q.x),Math.round(q.y),1,1)}ctx.globalAlpha=1;
  {const o=-Math.floor((cam.x*.12)%768);ctx.drawImage(FAR,o,0);ctx.drawImage(FAR,o+768,0)}
  for(const l of lms){const x=Math.round(l.lx-cam.x*LPF);if(x<W&&x+l.spr.width>0)ctx.drawImage(l.spr,x,H-26-l.spr.height)}
  if(sky.on){ctx.save();ctx.globalAlpha=.7;ctx.translate(Math.round(sky.x),Math.round(sky.y));ctx.scale(.5,.5);DR.sleighFly(ctx,0,0,t,SPR.santaSit);ctx.restore()}
  {const o=-Math.floor((cam.x*.35)%768);ctx.drawImage(MID,o,0);ctx.drawImage(MID,o+768,0);ctx.fillStyle='rgba(8,10,26,.38)';ctx.fillRect(0,0,W,H)}
  ctx.save();ctx.translate(sx,0);
  world.decor.forEach(drawDecor);
  world.solids.forEach(drawSolid);
  world.carriers.forEach(drawCarrier);
  for(const s of world.smoke){ctx.globalAlpha=Math.max(0,Math.min(1,s.l));ctx.fillStyle=s.c;const r=Math.round(s.r);ctx.fillRect(Math.round(s.x-cam.x-r/2),Math.round(s.y-r/2),r,r)}ctx.globalAlpha=1;
  for(const f of world.fans)DR.fan(ctx,Math.round(f.x-cam.x),f.y,t);
  for(const s of world.springs)DR.spring(ctx,Math.round(s.x-cam.x),s.y-6,s.k,s.w);
  for(const m of world.movers){const x=Math.round(m.x-cam.x),y=Math.round(m.y);if(x>W+40||x+m.w<-40)continue;
    if(m.kind==='sled')DR.sled(ctx,x,y,m.w);else if(m.kind==='lift')DR.lift(ctx,x,y,m.w,t);
    else if(m.kind==='cloud'){if(m.s!==2)DR.cloud(ctx,x,y,m.w,m.s===1?.4+.6*Math.abs(Math.sin(t*20)):1)}
    else if(m.kind==='ice'){if(m.s!==2||m.y<H)DR.icePlat(ctx,x+(m.s===1?Math.round(Math.sin(t*50)):0),y,m.w)}}
  for(const it of world.items){const x=it.x-cam.x;if(x<-14||x>W)continue;const by=Math.sin(t*3+it.ph)*1.5;
    if(it.kind==='gift')spr(SPR.gifts[it.c],x,it.y+by);
    else{ctx.fillStyle='rgba(255,240,170,'+(0.25+0.15*Math.sin(t*5))+')';ctx.fillRect(Math.round(x)-2,Math.round(it.y+by)-2,14,14);
      if(it.kind==='sled'){ctx.drawImage(ICON.sled,Math.round(x)-6,Math.round(it.y+by)-2)}else if(it.kind==='x2'){DR.medal(ctx,Math.round(x),Math.round(it.y+by)-2)}
      else{spr({book:SPR.book,calc:SPR.calc,globe:SPR.globe,star:SPR.star}[it.kind],x,it.y+by);if(it.kind==='star')txt('12',x+1,it.y+by+3,4,'#c62828')}}}
  for(const h of world.hazards){const x=h.x-cam.x;if(x<-8||x>W)continue;spr(SPR.icicle,x+(h.st==='shake'?Math.round(Math.sin(t*60)):0),h.y)}
  for(const e of world.enemies){const x=e.x-cam.x;if(x<-16||x>W)continue;
    if(!e.alive){ctx.globalAlpha=1-e.dead/.6;ctx.fillStyle=e.type==='ink'?'#241f52':e.type==='dv'?'#d8322f':'#f6f6f2';ctx.fillRect(Math.round(x),Math.round(e.y+e.h-4),e.w+1,4);ctx.globalAlpha=1;continue}
    const f=Math.floor(t*4+e.t)%2;
    switch(e.type){case 'snow':spr(f?SPR.snowA:SPR.snowB,x-1,e.y,e.vx>0);break;
      case 'thrower':spr(f?SPR.throwA:SPR.throwB,x-1,e.y,P.x>e.x);if(e.throwT>0){ctx.fillStyle='#fff';ctx.fillRect(Math.round(x+(P.x>e.x?12:-2)),Math.round(e.y+4),3,3)}break;
      case 'dv':spr(f?SPR.dvA:SPR.dvB,x,e.y,false);ctx.fillStyle='#fff';const wy=Math.round(e.y+3+(f?-1:1));ctx.fillRect(Math.round(x)-3,wy,3,2);ctx.fillRect(Math.round(x)+12,wy,3,2);break;
      case 'on':{const air=e.y<e.sy,left=air?e.vx<0:P.x<e.x;spr(air?(left?SPR.onBL:SPR.onB):(left?SPR.onAL:SPR.onA),x,e.y,false)}break;
      case 'ink':spr(f?SPR.inkA:SPR.inkB,x,e.y,e.vx>0);break;
      case 'alarm':spr(f?SPR.alarmA:SPR.alarmB,x,e.y+(f?-1:0),false);break;
      case 'crow':spr(f?SPR.crowA:SPR.crowB,x,e.y,false);break}}
  for(const s of world.shots)spr(SPR.snowball,s.x-cam.x,s.y,false);
  if(P&&!(P.inv>0&&Math.floor(t*14)%2)){
    if(P.fly>0)DR.sleighFly(ctx,Math.round(P.x-cam.x-8),Math.round(P.y+6),t,SPR.santaSit);
    else{const f=!P.on?SPR.santaJ:(Math.abs(P.vx)>5&&Math.floor(P.anim/7)%2?SPR.santaB:SPR.santaA);spr(f,P.x-cam.x-2,P.y-1,P.face<0)}
    if(P.x2>0)txt('x2',P.x-cam.x-1,P.y-9,4,'#ffd24a')}
  for(const q of parts){ctx.fillStyle=q.c;ctx.fillRect(Math.round(q.x-cam.x),Math.round(q.y),2,2)}
  for(const q of pops){ctx.globalAlpha=Math.min(1,q.l*2);txt(q.txt,q.x-cam.x,q.y,5,q.col);ctx.globalAlpha=1}
  ctx.restore();
  ctx.fillStyle='#fff';for(const f of flakes){f.y+=f.v/60;f.x+=Math.sin(t+f.o)*.15;if(f.y>H){f.y=-2;f.x=Math.random()*W}ctx.globalAlpha=f.s>1?.9:.6;ctx.fillRect(Math.round((f.x-cam.x*.5%W+W*2)%W),Math.round(f.y),f.s,f.s)}ctx.globalAlpha=1;
  if(st&&game!=='menu'){
    ctx.fillStyle='rgba(6,8,16,.6)';ctx.fillRect(0,0,W,17);
    spr(SPR.gifts[0],5,3);txt(String(st.gifts),18,5,7,'#fff');spr(SPR.book,52,3);txt(String(st.rare),66,5,7,'#fff');
    txt('РАХУНОК',132,5,7,'#ff7a6e');txt(String(score()).padStart(6,'0'),188,5,7,'#fff');
    if(P.x2>0)txt('x2 '+Math.ceil(P.x2),236,5,7,'#ffd24a');
    txt(st.pts.m+' м',318,5,7,'#fff','right');
    for(let i=0;i<Math.max(3,st.lives);i++)spr(i<st.lives?SPR.heart:SPR.heartE,330+i*10,5);
    txt(cityOf(curCity).n,5,21,5,'#c9d2e2');
    if(P.fly>0)txt('Сани: '+Math.ceil(P.fly)+' · тримай «стрибок» — вгору',W/2,21,5,'#ffd24a','center');
  }
  if(game==='play'&&cityBanner>0){const a=Math.min(1,cityBanner*1.5);ctx.globalAlpha=a;const n=cityOf(curCity).n.toUpperCase();txt(n,W/2,46,n.length>12?9:12,'#ffd24a','center');ctx.globalAlpha=1}
  if(game==='play'&&startBanner>0){ctx.globalAlpha=Math.min(1,startBanner*2);txt('Старт!',W/2,80,16,'#ff5a4e','center');ctx.globalAlpha=1}
}

/* ---------------- звук ---------------- */
const AU={ctx:null,on:store.get('santa_sound',true),tune:0,idx:0,t0:0,
  init(){if(this.ctx){this.ctx.resume&&this.ctx.resume();return}const C=window.AudioContext||window.webkitAudioContext;if(!C)return;try{this.ctx=new C()}catch(e){return}const c=this.ctx;
    this.m=c.createGain();this.m.gain.value=this.on?1:0;this.m.connect(c.destination);this.mus=c.createGain();this.mus.gain.value=.55;this.mus.connect(this.m);this.fx=c.createGain();this.fx.gain.value=.8;this.fx.connect(this.m);
    this.t0=c.currentTime+.1;setInterval(()=>this.sched(),80)},
  setOn(v){this.on=v;store.set('santa_sound',v);if(this.m)this.m.gain.value=v?1:0},
  freq(n){const M={C:0,D:2,E:4,F:5,G:7,A:9,B:11};const m=n.match(/^([A-G])(#|b)?(\d)$/);const s=M[m[1]]+(m[2]==='#'?1:m[2]==='b'?-1:0);return 440*Math.pow(2,(s+12*(+m[3]+1)-69)/12)},
  note(f,t0,d,type,vol,dest){const c=this.ctx,o=c.createOscillator(),g=c.createGain();o.type=type;o.frequency.value=f;g.gain.setValueAtTime(0,t0);g.gain.linearRampToValueAtTime(vol,t0+.008);g.gain.setValueAtTime(vol*.7,t0+Math.min(.08,d*.4));g.gain.linearRampToValueAtTime(0,t0+d*.92);o.connect(g);g.connect(dest);o.start(t0);o.stop(t0+d)},
  sched(){const c=this.ctx;if(!c||c.state!=='running')return;const tn=TUNES[this.tune],spb=60/tn.bpm,mute=game==='pause'||game==='over';
    while(this.idx<tn.ev.length&&this.t0+tn.ev[this.idx].b*spb<c.currentTime+.3){const e=tn.ev[this.idx++],at=this.t0+e.b*spb;if(at<c.currentTime-.05||mute)continue;this.note(e.f,at,e.d*spb,e.v?'triangle':'square',e.v?.16:.06,this.mus)}
    if(this.idx>=tn.ev.length&&c.currentTime>this.t0+tn.len*spb){this.t0+=(tn.len+2)*spb;this.tune=(this.tune+1)%TUNES.length;this.idx=0;if(this.t0<c.currentTime)this.t0=c.currentTime+.1}},
  sfx(k){const c=this.ctx;if(!c||!this.on)return;const n=c.currentTime,s=(f1,f2,d,type,v)=>{const o=c.createOscillator(),g=c.createGain();o.type=type||'square';o.frequency.setValueAtTime(f1,n);o.frequency.exponentialRampToValueAtTime(f2,n+d);g.gain.setValueAtTime(v||.12,n);g.gain.exponentialRampToValueAtTime(.001,n+d);o.connect(g);g.connect(this.fx);o.start(n);o.stop(n+d)},
    arp=(fs,d,v)=>fs.forEach((f,i)=>this.note(f,n+i*d,d*1.1,'square',v||.09,this.fx));
    ({jump:()=>s(280,620,.12),jump2:()=>s(420,900,.12),spring:()=>s(200,1200,.25,'triangle',.2),gift:()=>arp([1046,1568],.06),rare:()=>arp([784,988,1175,1568],.06),oneup:()=>arp([523,659,784,1046,1318],.07),stomp:()=>s(500,90,.18,'triangle',.25),hurt:()=>s(320,70,.35,'sawtooth',.12),fall:()=>s(600,60,.6,'triangle',.22),over:()=>arp([523,440,349,262],.16,.1)})[k]()}};
function buildTune(bpm,mel,bass){const ev=[];let b=0;for(const [n,d] of mel){if(n!=='-')ev.push({b,d,f:AU.freq(n)});b+=d}const len=b;b=0;for(const [n,d] of bass){if(n!=='-')ev.push({b,d,f:AU.freq(n),v:1});b+=d}ev.sort((a,z)=>a.b-z.b);return{bpm,ev,len}}
const q=s=>s.trim().split(/\s+/).map(x=>{const [n,d]=x.split(':');return[n,d?+d:1]});
const TUNES=[
  buildTune(150,q(`E5 E5 E5:2 E5 E5 E5:2 E5 G5 C5:1.5 D5:.5 E5:4 F5 F5 F5:1.5 F5:.5 F5 E5 E5 E5:.5 E5:.5 E5 D5 D5 E5 D5:2 G5:2 E5 E5 E5:2 E5 E5 E5:2 E5 G5 C5:1.5 D5:.5 E5:4 F5 F5 F5:1.5 F5:.5 F5 E5 E5 E5:.5 E5:.5 G5 G5 F5 D5 C5:4`),q(`C3:2 G2:2 C3:2 G2:2 C3:2 G2:2 C3:2 G2:2 F2:2 C3:2 C3:2 G2:2 D3:2 A2:2 G2:2 D3:2 C3:2 G2:2 C3:2 G2:2 C3:2 G2:2 C3:2 G2:2 F2:2 C3:2 C3:2 G2:2 G2:2 G2:2 C3:4`)),
  buildTune(132,q(`Bb4 A4:.5 Bb4:.5 G4 Bb4 A4:.5 Bb4:.5 G4 Bb4 A4:.5 Bb4:.5 G4 Bb4 A4:.5 Bb4:.5 G4 D5 C5:.5 D5:.5 Bb4 D5 C5:.5 D5:.5 Bb4 D5 C5:.5 D5:.5 Bb4 D5 C5:.5 D5:.5 Bb4 G5 F5:.5 Eb5:.5 D5 F5 Eb5:.5 D5:.5 C5 Eb5 D5:.5 C5:.5 Bb4 D5 C5:.5 Bb4:.5 A4 Bb4 A4:.5 Bb4:.5 G4 Bb4 A4:.5 Bb4:.5 G4:4`),q(`G2:3 G2:3 G2:3 G2:3 G2:3 F2:3 Eb2:3 D2:3 Eb2:3 F2:3 G2:3 F2:3 D2:3 G2:3 G2:3 G2:2 -:2`)),
  buildTune(140,q(`D5 G5 G5:.5 A5:.5 G5:.5 F#5:.5 E5 E5 E5 A5 A5:.5 B5:.5 A5:.5 G5:.5 F#5 D5 D5 B5 B5:.5 C6:.5 B5:.5 A5:.5 G5 E5 D5:.5 D5:.5 E5 A5 F#5 G5:3`),q(`-:1 G2:3 C3:3 A2:3 D3:3 B2:3 E3:3 C3:1.5 D3:1.5 G2:3`))];

/* ---------------- гравець nz.ua і рейтинг ---------------- */
const USER={};const API=(CONFIG.api&&CONFIG.api.base)||'';
const FIELDS=['uid','nick','region_id','region_name','school_id','school_name','class_id','class_name','ts','sig'];
(function(){try{const u=new URLSearchParams(location.search);let got=false;FIELDS.forEach(f=>{const v=u.get(f);if(v){USER[f]=v.slice(0,120);got=true;u.delete(f)}});
  if(got){try{sessionStorage.setItem('santa_ctx',JSON.stringify(USER))}catch(e){}const q=u.toString();history.replaceState(null,'',location.pathname+(q?'?'+q:'')+location.hash)}
  else{try{const c=JSON.parse(sessionStorage.getItem('santa_ctx')||'null');if(c&&typeof c==='object')FIELDS.forEach(f=>{if(typeof c[f]==='string')USER[f]=c[f].slice(0,120)})}catch(e){}}}catch(e){}})();
window.addEventListener('message',e=>{if(e.source!==window.parent||window.parent===window||!(CONFIG.parentOrigins||[]).includes(e.origin))return;const d=e.data;if(d&&typeof d==='object'&&d.type==='nz-user'){FIELDS.forEach(f=>{if(typeof d[f]==='string'||typeof d[f]==='number')USER[f]=String(d[f]).slice(0,120)});try{sessionStorage.setItem('santa_ctx',JSON.stringify(USER))}catch(_){}onUser()}});
const SERVER={guests:true};
// Прогрес у браузері окремо для кожного користувача nz.ua: за одним комп'ютером можуть грати різні учні
const pk=k=>USER.uid?k+'_u'+USER.uid:k;
function loadProfile(u){
  got=store.get(pk('santa_badges'),{});prog=store.get(pk('santa_prog'),{gifts:0,books:0,calcs:0,globes:0,dv:0,sn:0,dj:0,cities:[]});
  (u.badges||[]).forEach(id=>{if(!got[id])got[id]=Date.now()});store.set(pk('santa_badges'),got);
  if(u.best>store.get(pk('santa_best'),0))store.set(pk('santa_best'),u.best);
  name=store.get(pk('santa_name'),'')||u.nick||''}
// До відповіді сервера невідомо, хто грає, тому нік до цього моменту не показуємо і гру не починаємо
const ME=API?fetch(API+'/me',{credentials:'include'}).then(r=>r.ok?r.json():Promise.reject()).then(d=>{FIELDS.forEach(f=>delete USER[f]);SERVER.guests=d.save_guest_results!==false;
  if(d.user){FIELDS.forEach(f=>{if(d.user[f]!=null)USER[f]=String(d.user[f]).slice(0,120)});loadProfile(d.user)}else if(SERVER.guests)name=store.get('santa_name','');
  onUser()}).catch(()=>{SERVER.down=true;renderWho()}):Promise.resolve();
const guestsOff=()=>API&&!SERVER.guests&&!USER.uid;
let DEVICE=store.get('santa_device',null);if(typeof DEVICE!=='string'||!/^[a-z0-9]{12,64}$/i.test(DEVICE)){const a=new Uint8Array(16);(window.crypto||{}).getRandomValues?crypto.getRandomValues(a):a.forEach((_,i)=>a[i]=Math.random()*256|0);DEVICE=[...a].map(b=>b.toString(16).padStart(2,'0')).join('');store.set('santa_device',DEVICE)}
function onUser(){if(!name&&USER.nick){$('name-in').value=USER.nick}renderWho()}
const scopes=()=>['all'].concat(USER.region_id?['region']:[],USER.school_id?['school']:[],USER.class_id?['class']:[]);
const SCOPE_N={all:'Загальний',region:'Область',school:'Школа',class:'Клас'};
function cleanNick(v){try{v=v.normalize('NFKC')}catch(e){}return v.replace(/[^\p{L}\p{N} _\-.!]/gu,'').replace(/\s+/g,' ').trim().slice(0,16).trim()}
function badNick(n){const s=n.toLowerCase().replace(/[\s._\-*0-9]/g,'').replace(/a/g,'а').replace(/e/g,'е').replace(/o/g,'о').replace(/p/g,'р').replace(/c/g,'с').replace(/x/g,'х').replace(/y/g,'у');const raw=n.toLowerCase();return(CONFIG.badWords||[]).some(w=>s.includes(w)||raw.includes(w))}
const LB={
  key(){return USER.uid?'u:'+USER.uid:'d:'+DEVICE},
  async submit(e){
    if(API){try{const r=await fetch(API+'/score',{method:'POST',credentials:'include',headers:{'Content-Type':'application/json'},body:JSON.stringify(Object.assign({},e,{device:DEVICE,ctx:USER,run:RUN}))});return await r.json()}catch(err){return{error:'network'}}}
    const l=store.get('santa_lb2',[]),k=this.key();let f=l.find(x=>x.key===k);
    if(!f){f={key:k,score:0};l.push(f)}if(e.score>f.score)f.score=e.score;Object.assign(f,{nick:e.nick,region_id:USER.region_id||'',region_name:USER.region_name||'',school_id:USER.school_id||'',class_id:USER.class_id||''});
    l.sort((a,b)=>b.score-a.score);store.set('santa_lb2',l.slice(0,500));return null},
  async board(scope){
    if(API){try{const qs=new URLSearchParams({scope,device:DEVICE});const r=await fetch(API+'/leaderboard?'+qs,{credentials:'include'});return await r.json()}catch(e){return{rows:[],me:null}}}
    let l=store.get('santa_lb2',[]);const m={region:'region_id',school:'school_id',class:'class_id'}[scope];if(m)l=l.filter(x=>x[m]&&x[m]===USER[m]);
    l.sort((a,b)=>b.score-a.score);const i=l.findIndex(x=>x.key===this.key());
    return{rows:l.slice(0,20).map(x=>({nick:x.nick,region_name:x.region_name,score:x.score,me:x.key===this.key()})),me:i>=0?{rank:i+1,score:l[i].score,total:l.length}:null,total:l.length}}
};

/* ---------------- інтерфейс ---------------- */
let name=API?'':store.get('santa_name',''),guest=false;
const OVS=['start','name','pause','over','rank','badges'];
function show(id){OVS.forEach(o=>$('ov-'+o).classList.toggle('show',o===id));document.body.classList.toggle('playing',game==='play'&&!id)}
function hideAll(){show(null)}
function renderWho(){const w=$('who');w.textContent=SERVER.down?'Рейтинг тимчасово недоступний — результат не збережеться.':guestsOff()?'Граєш без входу. Увійди на nz.ua, щоб потрапити в рейтинг.':'';if(name){w.append('Граєш як ');const b=document.createElement('b');b.textContent=name;w.append(b);if(USER.region_name){w.append(' · '+USER.region_name)}w.append(' · ');const a=document.createElement('a');a.textContent='змінити нік';a.onclick=()=>{afterName=false;$('name-in').value=name;$('name-sub').textContent='Новий нік з\'явиться в рейтингу після наступної гри.';show('name')};w.append(a)}}
function iconImg(c,k){k=k||4;const cc=document.createElement('canvas');cc.width=c.width*k;cc.height=c.height*k;const x=cc.getContext('2d');x.imageSmoothingEnabled=false;x.drawImage(c,0,0,cc.width,cc.height);const i=new Image();i.src=cc.toDataURL();i.alt='';return i}
function legend(el,list){list.forEach(([c,label,pts])=>{const d=document.createElement('div');d.append(iconImg(c));d.append(label);if(pts){const e=document.createElement('em');e.textContent=pts;d.append(e)}$(el).append(d)})}
legend('ic-collect',[[SPR.gifts[0],'подарунок','+10'],[SPR.book,'книга, калькулятор, глобус','+50'],[SPR.star,'золота «12»','+200'],[ICON.sled,'сани з оленями','політ 5 с'],[ICON.medal,'«Відмінник»','×2 на 10 с'],[SPR.heart,'5 шкільних речей','+100 і життя']]);
legend('ic-enemy',[[SPR.dvA,'Двійка','+30'],[SPR.onA,'Одиниця','+40'],[SPR.snowA,'сніговик','+25'],[SPR.inkA,'клякса','+20'],[SPR.alarmA,'будильник','+30'],[SPR.crowA,'ворона','+30']]);
legend('ic-avoid',[[SPR.gap,'провалля'],[SPR.icicle,'бурульки'],[SPR.snowball,'сніжки'],[cvs(12,16,g=>DR.chimney(g,1,2,true,false,0)),'чорний дим']]);
{const lg=$('logo');if(CONFIG.logo){lg.src=CONFIG.logo;lg.onerror=()=>{lg.hidden=true;$('logo-t').hidden=false};lg.onload=()=>{$('logo-t').hidden=true}}else{lg.hidden=true}$('logo-a').href=CONFIG.homeUrl||'#'}

let RUN=null;
function startGame(){AU.init();RUN=null;if(API)fetch(API+'/start',{method:'POST',credentials:'include',headers:{'Content-Type':'application/json'},body:'{}'}).then(r=>r.ok?r.json():null).then(d=>{if(d&&typeof d.run==='string')RUN=d.run}).catch(()=>{});resetRun();game='play';startBanner=1.3;hideAll();cv.focus({preventScroll:true});setTimeout(fsHint,300)}
let afterName=false;
async function requestPlay(){AU.init();await ME;if(name||guest||guestsOff()||SERVER.down)startGame();else{afterName=true;if(USER.nick&&!$('name-in').value)$('name-in').value=USER.nick;$('name-sub').textContent=USER.nick?'nz.ua пропонує нік — можеш змінити.':'Тільки нік — без імені та прізвища.';show('name');setTimeout(()=>$('name-in').focus(),50)}}
function pause(){if(game!=='play')return;game='pause';keys.l=keys.r=keys.j=keys.d=false;show('pause')}
function resume(){if(game!=='pause')return;game='play';hideAll();cv.focus({preventScroll:true})}
let helpFrom='menu';
function help(){helpFrom=game;if(game==='play')game='pause';const inGame=helpFrom==='play'||helpFrom==='pause';$('start-btns').hidden=inGame;$('help-btns').hidden=!inGame;show('start')}
const FACTS=['Кожна сніжинка має шість променів — так вишиковуються молекули води, коли замерзають.','«Щедрик» Миколи Леонтовича світ знає як Carol of the Bells — одну з найвідоміших різдвяних пісень.','Найдовша ніч року в Північній півкулі — у день зимового сонцестояння, 21 або 22 грудня.','Північні олені — єдиний вид оленів, у якого роги ростуть і в самців, і в самиць.','Глобус — найточніша модель Землі: на ньому не спотворюються ні форми, ні площі материків.','Один із перших механічних калькуляторів сконструював Вільгельм Шиккард ще 1623 року.','Слово «канікули» походить від латинського canicula — «собачка»: так називали зорю Сіріус.','Сніг білий, бо сніжинки розсіюють світло всіх кольорів майже однаково.','У холодному повітрі звук поширюється повільніше, ніж у теплому.'];
let lastScore=0;
async function gameOver(){
  game='over';AU.sfx('over');keys.l=keys.r=keys.j=keys.d=false;checkBadges();
  const sc=score(),best=Math.max(store.get(pk('santa_best'),0),sc);store.set(pk('santa_best'),best);lastScore=sc;
  $('go-score').textContent=sc.toLocaleString('uk-UA');$('go-gifts').textContent=st.gifts;$('go-m').textContent=st.pts.m;$('go-kills').textContent=st.kills;
  const s=Math.floor(playTime);$('go-time').textContent=Math.floor(s/60)+':'+String(s%60).padStart(2,'0');
  const c=cityOf(curCity);$('go-city').textContent='Добіг до міста '+c.n+' · відвідано міст: '+st.cities;
  const rows=[['Шлях',st.pts.m],['Подарунки',st.pts.gift],['Шкільні речі',st.pts.rare],['Вороги',st.pts.enemy],['Бонуси',st.pts.bonus]];const mx=Math.max(1,...rows.map(r=>r[1]));const bars=$('go-bars');bars.textContent='';
  rows.forEach(([l,v])=>{const d=document.createElement('div');d.className='bar';const a=document.createElement('span');a.textContent=l;const i=document.createElement('i');const se=document.createElement('s');se.style.width=(v/mx*100)+'%';i.append(se);const e=document.createElement('em');e.textContent=v;d.append(a,i,e);bars.append(d)});
  $('go-fact').textContent=Math.random()<.65?c.f:FACTS[Math.floor(Math.random()*FACTS.length)];
  const nb=$('go-newb');nb.textContent='';st.newB.forEach(id=>{const b=BADGES.find(x=>x.id===id);const ch=document.createElement('span');ch.className='chip';ch.append(iconImg(b.ic(),2));ch.append(b.n);nb.append(ch)});nb.parentElement.hidden=!st.newB.length;
  $('go-best').textContent='Твій найкращий результат: '+best.toLocaleString('uk-UA');closeShare();
  setTimeout(()=>show('over'),650);
  if(guestsOff()){$('go-best').textContent='Твій найкращий результат: '+best.toLocaleString('uk-UA')+' · щоб потрапити в рейтинг, увійди на nz.ua'}
  else if(name&&!guest){const badgesArr=Object.keys(got);const res=await LB.submit({nick:name,score:sc,meters:st.pts.m,gifts:st.gifts,time:s,badges:badgesArr,pts:Object.assign({},st.pts)});
    if(res&&res.error){$('go-best').textContent='Результат не збережено: '+({bad_nick:'нік не підходить, зміни його в меню',nick_short:'закороткий нік',too_often:'зачекай кілька секунд між іграми',limit:'забагато ігор з цієї мережі сьогодні',network:'немає з\'єднання з сервером',guests_off:'рейтинг лише для користувачів nz.ua — увійди на сайт'}[res.error]||'спробуй ще раз');return}
    const b=res&&res.rank?{me:res}:await LB.board('all');if(b&&b.me)$('go-best').textContent='Твій найкращий результат: '+best.toLocaleString('uk-UA')+' · місце в рейтингу: '+b.me.rank}
}
let rankBack=null,rankScope='all';
async function openRank(){const cur=OVS.find(o=>$('ov-'+o).classList.contains('show'))||null;if(cur!=='rank')rankBack=cur==='badges'?badgesBack:cur;if(game==='play'){pause();rankBack='pause'}
  const tabs=$('rk-tabs');tabs.textContent='';const sc=scopes();if(!sc.includes(rankScope))rankScope='all';
  if(sc.length>1)sc.forEach(s=>{const b=document.createElement('button');b.textContent=SCOPE_N[s];b.className=s===rankScope?'on':'';b.onclick=()=>{rankScope=s;openRank()};tabs.append(b)});
  show('rank');const ol=$('rk-list');ol.textContent='';const l0=document.createElement('li');l0.textContent='Завантаження…';ol.append(l0);
  const d=await LB.board(rankScope)||{rows:[]};ol.textContent='';
  const row=(rank,e,me)=>{const li=document.createElement('li');if(me)li.className='me';const a=document.createElement('span');a.textContent=rank;const n=document.createElement('div');n.className='nm';n.textContent=String(e.nick||'Санта').slice(0,24);
    if(rankScope==='all'&&e.region_name){const r=document.createElement('small');r.textContent=String(e.region_name).slice(0,40);n.append(r)}const b=document.createElement('b');b.textContent=Number(e.score||0).toLocaleString('uk-UA');li.append(a,n,b);ol.append(li)};
  if(!d.rows||!d.rows.length){const li=document.createElement('li');li.className='empty';li.textContent='Поки порожньо — зіграй першим!';ol.append(li)}
  (d.rows||[]).forEach((e,i)=>row(i+1,e,false));
  if(d.me&&d.me.rank>20)row(d.me.rank,{nick:name,region_name:USER.region_name,score:d.me.score},true);
  else if(d.me){const lis=ol.querySelectorAll('li');if(lis[d.me.rank-1])lis[d.me.rank-1].classList.add('me')}
  $('rk-note').textContent=(d.me?'Твоє місце: '+d.me.rank+' з '+(d.me.total||d.total||'')+' · ':'')+(API?'':'Тестовий режим: рейтинг цього пристрою')}
function openBadges(){const g=$('bd-grid');g.textContent='';let n=0;BADGES.forEach(b=>{const d=document.createElement('div');d.className='bd'+(got[b.id]?'':' off');if(got[b.id])n++;d.append(iconImg(b.ic(),3));const nm=document.createElement('b');nm.textContent=b.n;const ds=document.createElement('span');ds.textContent=b.d;d.append(nm,ds);g.append(d)});
  $('bd-count').textContent='Отримано '+n+' з '+BADGES.length;const cur=OVS.find(o=>$('ov-'+o).classList.contains('show'))||'start';if(cur!=='badges')badgesBack=cur==='rank'?rankBack||'start':cur;show('badges')}
let badgesBack='start';
/* ---------------- поділитися результатом ---------------- */
const fmt=n=>Number(n).toLocaleString('uk-UA');
// бал / бали / балів — за правилами української
const balWord=n=>{n=Math.abs(n)%100;const d=n%10;return n>10&&n<20?'балів':d===1?'бал':d>=2&&d<=4?'бали':'балів'};
const pts=n=>fmt(n)+' '+balWord(n);
// Посилання на гру — там, де вона зараз відкрита (v31.nz.ua/xmas/, nz.ua/xmas/, GitHub…), без службових параметрів
function shareUrl(){if(CONFIG.shareUrl){try{return new URL(CONFIG.shareUrl,location.href).toString()}catch(e){}}const u=new URL('./',location.href);u.search='';u.hash='';return u.toString()}
function shareText(){return(CONFIG.shareText||'').replace('{pts}',pts(lastScore)).replace('{score}',fmt(lastScore))}
const touch=()=>document.body.classList.contains('is-touch');
let card=null;
async function makeCard(){// картинка результату 1080×1080 у стилі гри
  if(card&&card.score===lastScore)return card.blob;
  try{await document.fonts.load('20px "Press Start 2P"','САНТА НАД МІСТОМ новорічна гра nz.ua балів Хто більше? 0123456789')}catch(e){}
  const c=document.createElement('canvas');c.width=c.height=1080;const g=c.getContext('2d');g.imageSmoothingEnabled=false;g.scale(4,4);
  const gr=g.createLinearGradient(0,0,0,270);gr.addColorStop(0,'#070914');gr.addColorStop(.7,'#18204a');gr.addColorStop(1,'#232a4a');g.fillStyle=gr;g.fillRect(0,0,270,270);
  const r=mulberry(lastScore+7);for(let i=0;i<70;i++){g.fillStyle=r()<.25?'#fff':'#8f97c0';g.fillRect(Math.floor(r()*270),Math.floor(r()*150),1,1)}
  for(let yy=-12;yy<=12;yy++){const hw=Math.floor(Math.sqrt(144-yy*yy));g.fillStyle='#eee8cf';g.fillRect(232-hw,40+yy,hw*2,1)}
  g.drawImage(FAR,0,40);g.drawImage(MID,0,40);g.fillStyle='rgba(8,10,26,.45)';g.fillRect(0,0,270,232);
  g.fillStyle='#3a3d4a';g.fillRect(0,232,270,38);g.fillStyle='#4a4e5d';for(let row=0;row<5;row++)for(let x=(row%2)*6;x<270;x+=12)g.fillRect(x,237+row*6,10,4);
  g.fillStyle='#e9eef7';g.fillRect(0,232,270,3);
  g.drawImage(SPR.santaB,20,232-17*3,14*3,17*3);[[74,0],[90,1],[106,2]].forEach(([x,k])=>g.drawImage(SPR.gifts[k],x,222));
  g.drawImage(SPR.book,126,222);g.drawImage(SPR.star,142,222);
  g.fillStyle='#fff';for(let i=0;i<40;i++)g.fillRect(Math.floor(r()*270),Math.floor(r()*230),r()<.3?2:1,r()<.3?2:1);
  const T=(s,y,size,col,max)=>{let fs=size;g.font=fs+'px "Press Start 2P", monospace';while(max&&fs>5&&g.measureText(s).width>max){fs--;g.font=fs+'px "Press Start 2P", monospace'}
    g.textAlign='center';g.textBaseline='top';g.fillStyle='#000';g.fillText(s,136,y+1);g.fillStyle=col;g.fillText(s,135,y)};
  T('САНТА НАД МІСТОМ',22,11,'#ffd24a',250);T('новорічна гра nz.ua',40,6,'#c9d2e2',250);
  T(fmt(lastScore),78,26,'#ffffff',250);T(balWord(lastScore),116,9,'#ff7a6e');T('Хто більше?',150,10,'#ffd24a',250);
  g.font='6px "Press Start 2P", monospace';g.textAlign='right';g.fillStyle='#fff';g.fillText(shareUrl().replace(/^https?:\/\//,'').replace(/\/$/,''),262,252);
  const blob=await new Promise(res=>c.toBlob(res,'image/png'));card={score:lastScore,blob};return blob}
let noteT=null;function note(t){const n=$('sh-note');n.textContent=t;clearTimeout(noteT);noteT=setTimeout(()=>n.textContent='',4000)}
function download(blob){const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download='santa-nad-mistom.png';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),5000)}
function closeShare(){$('share-box').hidden=true;document.body.classList.remove('sheet-open')}
async function share(){
  const box=$('share-box');if(!box.hidden){closeShare();return}
  const url=shareUrl(),text=shareText(),enc=encodeURIComponent;
  $('sh-tg').href='https://t.me/share/url?url='+enc(url)+'&text='+enc(text);$('sh-vb').href='viber://forward?text='+enc(text+' '+url);
  $('sh-fb').href='https://www.facebook.com/sharer/sharer.php?u='+enc(url);$('sh-wa').href='https://wa.me/?text='+enc(text+' '+url);
  $('sh-x').href='https://twitter.com/intent/tweet?text='+enc(text)+'&url='+enc(url);
  $('sh-native').hidden=!(touch()&&navigator.share);box.hidden=false;$('sh-note').textContent='';
  if(touch())document.body.classList.add('sheet-open');
  else requestAnimationFrame(()=>{const cd=box.closest('.card'),sm=!matchMedia('(prefers-reduced-motion: reduce)').matches;if(cd)cd.scrollTo({top:cd.scrollHeight,behavior:sm?'smooth':'auto'})});
  makeCard().then(b=>{if(!b)return;const im=$('sh-card');if(im.dataset.u)URL.revokeObjectURL(im.dataset.u);im.dataset.u=URL.createObjectURL(b);im.src=im.dataset.u;im.hidden=false}).catch(()=>{});
}
// ПК: соцмережі відкриваються невеликим вікном; телефон: звичайне посилання (відкриється застосунок)
document.querySelectorAll('#share-box [data-net]').forEach(a=>a.addEventListener('click',e=>{if(touch()||a.dataset.net==='vb')return;const w=window.open(a.href,'nzshare','width=640,height=640');if(w){w.opener=null;e.preventDefault()}}));
$('sh-native').onclick=async()=>{const url=shareUrl(),text=shareText();try{const b=await makeCard(),f=b&&new File([b],'santa-nad-mistom.png',{type:'image/png'});
  if(f&&navigator.canShare&&navigator.canShare({files:[f]}))await navigator.share({files:[f],text:text+' '+url});else await navigator.share({title:'Санта над містом',text,url})}catch(e){}};
$('sh-ig').onclick=async()=>{
  // лише телефон (на ПК кнопку приховано): Instagram не приймає публікації з інших сайтів
  const b=await makeCard().catch(()=>null);if(!b){note('Не вдалося створити картинку');return}
  const f=new File([b],'santa-nad-mistom.png',{type:'image/png'});
  if(touch()&&navigator.canShare&&navigator.canShare({files:[f]})){try{await navigator.share({files:[f]});return}catch(e){if(e&&e.name==='AbortError')return}}
  download(b);note('Картинку збережено. Відкрийте Instagram і додайте її в допис або історію.')};
$('sh-copy').onclick=async()=>{try{await navigator.clipboard.writeText(shareText()+' '+shareUrl());note('Текст і посилання скопійовано')}catch(e){note('Не вдалося скопіювати')}};
$('sh-cimg').onclick=async()=>{try{const b=await makeCard();await navigator.clipboard.write([new ClipboardItem({'image/png':b})]);note('Картинку скопійовано — вставте її в чат або допис (Ctrl+V)')}catch(e){note('Браузер не дозволив скопіювати картинку — завантажте її')}};
$('sh-dl').onclick=async()=>{try{download(await makeCard());note('Картинку завантажено')}catch(e){note('Не вдалося завантажити картинку')}};
$('sh-close').onclick=closeShare;$('sh-back').onclick=closeShare;

$('btn-play').onclick=requestPlay;
$('btn-help-ok').onclick=()=>{$('start-btns').hidden=false;$('help-btns').hidden=true;if(helpFrom==='play'){game='play';hideAll();cv.focus({preventScroll:true})}else show(helpFrom==='pause'?'pause':'start')};
$('name-form').onsubmit=e=>{e.preventDefault();const v=cleanNick($('name-in').value);const er=$('name-err');
  if(v.length<2){er.textContent='Мінімум 2 символи';return}if(badNick(v)){er.textContent='Цей нік не підходить — обери інший';return}er.textContent='';
  name=v;guest=false;store.set(pk('santa_name'),v);renderWho();if(afterName){afterName=false;startGame()}else show(game==='over'?'over':game==='pause'?'pause':'start')};
$('btn-guest').onclick=()=>{guest=true;startGame()};
$('btn-resume').onclick=resume;$('btn-restart').onclick=startGame;$('btn-quit').onclick=()=>gameOver();$('btn-again').onclick=startGame;$('btn-share').onclick=share;
document.querySelectorAll('[data-open=rank]').forEach(b=>b.onclick=openRank);document.querySelectorAll('[data-open=badges]').forEach(b=>b.onclick=openBadges);
document.querySelectorAll('[data-close]').forEach(b=>b.onclick=()=>{const id=b.closest('.ov').id;if(id==='ov-rank'&&rankBack)show(rankBack);else if(id==='ov-badges')show(badgesBack);else show(game==='over'?'over':game==='pause'?'pause':'start')});
const navEl=$('nav');const closeMenu=()=>{navEl.classList.remove('open');$('nav-menu').setAttribute('aria-expanded','false')};
$('nav-menu').onclick=e=>{e.stopPropagation();const o=navEl.classList.toggle('open');$('nav-menu').setAttribute('aria-expanded',String(o));if(o&&game==='play')pause()};
navEl.addEventListener('click',e=>{if(e.target.tagName==='BUTTON'&&e.target.id!=='nav-menu')closeMenu()});document.addEventListener('click',e=>{if(!navEl.contains(e.target))closeMenu()});
$('nav-rank').onclick=openRank;$('nav-new').onclick=requestPlay;$('nav-help').onclick=help;$('nav-badges').onclick=openBadges;
const snd=()=>$('nav-sound').textContent='Звук: '+(AU.on?'увімк.':'вимк.');snd();$('nav-sound').onclick=()=>{AU.init();AU.setOn(!AU.on);snd()};
const fsEl=frame.requestFullscreen||frame.webkitRequestFullscreen;if(!fsEl)$('nav-fs').hidden=true;else document.body.classList.add('can-fs');
function toggleFs(){try{if(document.fullscreenElement||document.webkitFullscreenElement)(document.exitFullscreen||document.webkitExitFullscreen).call(document);
  else{const r=fsEl.call(frame);if(r&&r.then)r.then(()=>{try{screen.orientation&&screen.orientation.lock&&screen.orientation.lock('landscape').catch(()=>{})}catch(e){}}).catch(()=>{})}}catch(e){}}
$('nav-fs').onclick=toggleFs;$('t-fs').addEventListener('click',e=>{e.preventDefault();toggleFs()});$('fs-tip').addEventListener('click',toggleFs);
// нагадування на телефоні: на старті гри, доки гравець жодного разу не розгорнув гру
let fsTipT=null;function fsHint(){if(!fsEl||!document.body.classList.contains('is-touch')||document.body.classList.contains('is-fs'))return;
  let used=false;try{used=sessionStorage.getItem('santa_fs')==='1'}catch(e){}if(used)return;
  const t=$('fs-tip');t.classList.add('show');clearTimeout(fsTipT);fsTipT=setTimeout(()=>t.classList.remove('show'),5000)}

/* ---------------- керування ---------------- */
const KM={ArrowLeft:'l',KeyA:'l',ArrowRight:'r',KeyD:'r',Space:'j',ArrowUp:'j',KeyW:'j',ArrowDown:'d',KeyS:'d'};
window.addEventListener('keydown',e=>{const k=KM[e.code];
  if((e.code==='Escape'||e.code==='KeyP')&&game==='play'){pause();return}if((e.code==='Escape'||e.code==='KeyP')&&game==='pause'){resume();return}
  if(e.target&&e.target.tagName==='INPUT')return;if(k){if(game!=='play')return;e.preventDefault();if(k==='j'&&!keys.j)jumpPress();keys[k]=true}});
window.addEventListener('keyup',e=>{const k=KM[e.code];if(k)keys[k]=false});
window.addEventListener('blur',()=>{keys.l=keys.r=keys.j=keys.d=false;pause()});document.addEventListener('visibilitychange',()=>{if(document.hidden)pause()});
function bindTouch(id,on,off){const el=$(id);const down=e=>{e.preventDefault();el.classList.add('on');AU.init();on();try{el.setPointerCapture(e.pointerId)}catch(_){}};const up=e=>{e.preventDefault();el.classList.remove('on');off&&off()};
  el.addEventListener('pointerdown',down);el.addEventListener('pointerup',up);['touchstart','touchmove','touchend'].forEach(ev=>el.addEventListener(ev,e=>e.preventDefault(),{passive:false}));el.addEventListener('selectstart',e=>e.preventDefault());el.addEventListener('pointercancel',up);el.addEventListener('lostpointercapture',up);el.addEventListener('contextmenu',e=>e.preventDefault())}
bindTouch('t-left',()=>keys.l=true,()=>keys.l=false);bindTouch('t-right',()=>keys.r=true,()=>keys.r=false);
bindTouch('t-jump',()=>{if(!keys.j)jumpPress();keys.j=true},()=>keys.j=false);bindTouch('t-pause',()=>pause());
if(matchMedia('(pointer:coarse)').matches||'ontouchstart' in window)document.body.classList.add('is-touch');
window.addEventListener('touchstart',()=>document.body.classList.add('is-touch'),{once:true,passive:true});
cv.addEventListener('pointerdown',()=>cv.focus({preventScroll:true}));

/* ---------------- цикл ---------------- */
resize();resetRun();renderWho();
let last=performance.now();
function loop(now){const dt=Math.min(1/30,(now-last)/1000);last=now;
  if(game==='menu'){t+=dt;animFx(dt);cam.x+=dt*14;P.x=cam.x+60;P.face=1;const g=world.solids.find(s=>(s.kind==='street'||s.kind==='roof')&&s.x<=P.x+5&&s.x+s.w>=P.x+5);P.y=g?g.y-16:GROUND-16;P.vx=0;P.on=true;
    for(const m of world.movers){if(m.kind==='sled'){m.x+=m.vx*dt;if(m.x<m.a||m.x>m.b)m.vx*=-1}else if(m.kind==='lift'){m.y+=m.vy*dt;if(m.y<m.a||m.y>m.b)m.vy*=-1}}
    while(world.genX<cam.x+W+320)gen();prune()}
  else update(dt);
  render();requestAnimationFrame(loop)}
(document.fonts&&document.fonts.load?document.fonts.load('8px "Press Start 2P"'):Promise.resolve()).catch(()=>{}).finally(()=>requestAnimationFrame(loop));
if(/[?&]dev(=|&|$)/.test(location.search))window.__santa={gen:()=>gen(),get cam(){return cam},get st(){return st},get P(){return P},get world(){return world},get game(){return game},resetRun,startGame};
})();
