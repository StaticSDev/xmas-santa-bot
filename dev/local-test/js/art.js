/* Графіка гри: піксельні спрайти, об'єкти, силуети міст України. Усе намальовано кодом. */
(function(){
const PAL={R:'#d8322f',r:'#9a1d1f',W:'#f6f6f2',w:'#cfd6e2',S:'#f1c09a',K:'#1b1b22',Y:'#f4c430',O:'#f07a22',G:'#2f9e4f',g:'#1e6b35',B:'#2b62c9',b:'#1c3f86',T:'#7a4a24',D:'#4a4f5a',L:'#b8e0a8',N:'#e8e2d0',I:'#241f52',i:'#3b3480',C:'#cdeeff',c:'#8cc8f0',H:'#1b1b22'};
function mk(rows,over){const pal=Object.assign({},PAL,over||{});const h=rows.length,w=Math.max(...rows.map(r=>r.length));const c=document.createElement('canvas');c.width=w;c.height=h;const x=c.getContext('2d');rows.forEach((row,j)=>{[...row].forEach((ch,i)=>{if(ch!=='.'&&pal[ch]){x.fillStyle=pal[ch];x.fillRect(i,j,1,1)}})});return c}
function cvs(w,h,fn){const c=document.createElement('canvas');c.width=w;c.height=h;const g=c.getContext('2d');fn(g);return c}

const SANTA_TOP=["......RRRR....","....RRRRRRR...",".WWRRRRRRRRR..",".WW.WWWWWWWWW.","....SSSSSKSS..","....SSSSSSSSS.","...WWWSSSSWWW.","...WWWWWWWWWW.","..RRWWWWWWWRR.",".RRRRWWWWWRRRR",".SRRRRRRRRRRS.","..KKKKKYKKKK..","..RRRRRRRRRR..","..RRRRRRRRRR.."];
const SNOW=["....HHHHH.....","....HHHHH.....","...HHHHHHH....","....WWWWW.....","...WKWWWKW....","...WWWOOOW....","....WWWWW.....","...RRRRRRRR...","..WWWWWWWWRR..","T.WWWWKWWWW.T.",".TWWWWWWWWWT..","..WWWWKWWWW...","..WWWWWWWWW...","...WWWWWWW...."];
const SNOW2=["..............","....HHHHH.....","....HHHHH.....","...HHHHHHH....","....WWWWW.....","...WKWWWKW....","...WWWOOOW....","....WWWWW.....","...RRRRRRRR...",".TWWWWWWWWRRT.","..TWWWKWWWWT..","..WWWWKWWWW...","..WWWWWWWWW...","...WWWWWWW...."];
const GIFT=["..Z....Z..","...Z..Z...","XXXXZZXXXX","XXXXZZXXXX","ZZZZZZZZZZ","XXXXZZXXXX","XXXXZZXXXX","XXXXZZXXXX","XXXXZZXXXX","XXXXZZXXXX"];
const DV=["..RRRRRRR...",".RKKRRRKKR..","RRWKRRRWKRR.","RRRRRRRRRRR.","RR..KKK.RRRR","......RRRRR.",".....RRRR...","....RRRR....","...RRRR.....","..RRRR......",".RRRRRRRRRRR",".RRRRRRRRRRR"];
const ON=["...BBBB..","..BBBBB..",".BKBBKB..","BBWKBWKB.","BB.BBBB..","...BBBB..","...BBBB..","...BBBB..","...BBBB..","...BBBB..",".BBBBBBBB",".BBBBBBBB"];
const SPR={
  santaA:mk(SANTA_TOP.concat(["..RRRR..RRRR..","..KKK....KKK..",".KKKK....KKKK."])),
  santaB:mk(SANTA_TOP.concat(["...RRRRRRRR...","....KKK.KKK...","...KKKK.KKKK.."])),
  santaJ:mk(SANTA_TOP.concat([".RRRR....RRRR.","KKKK......KKKK",".............."])),
  santaSit:mk(SANTA_TOP),
  snowA:mk(SNOW),snowB:mk(SNOW2),
  throwA:mk(SNOW,{H:'#2b62c9',R:'#2f9e4f'}),throwB:mk(SNOW2,{H:'#2b62c9',R:'#2f9e4f'}),
  goodSnow:mk(SNOW,{K:'#1b1b22',H:'#d8322f'}),
  dvA:mk(DV),dvB:mk(DV.map((r,i)=>i===4?"RR.KKKKKRRRR":r)),
  onA:mk(ON),onB:mk(ON.slice(0,10).concat(["BBBBBBBBB","K.......K"])),
  // ті самі Одиниці, що дивляться ліворуч (зрачки зліва)
  onAL:mk(ON.map((r,i)=>i===3?"BBKWBKWB.":r)),onBL:mk(ON.slice(0,10).concat(["BBBBBBBBB","K.......K"]).map((r,i)=>i===3?"BBKWBKWB.":r)),
  inkA:mk(["....IIII......","..IIIIIIII.I..",".IIWKIIWKIII..","IIIIIIIIIIIII.","IIIIiiiiiIIIII",".I.III.III.II."]),
  inkB:mk(["..............","...IIIIIII....",".IIWKIIWKIIII.","IIIIIIIIIIIIII","IIIIiiiiiiIIII","II.IIII.III.II"]),
  alarmA:mk([".YY....YY...","YYY.KK.YYY..","..RRRRRRR...",".RRWWWWWRR..","RRWWWKWWWRR.","RRWWWKWWWRR.","RRWKWKKKWRR.","RRWWWWWWWRR.",".RRWWWWWRR..","..RRRRRRR...","..K.....K...",".KK.....KK.."]),
  alarmB:mk([".YY....YY...","YYY.KK.YYY..","..RRRRRRR...",".RRWWWWWRR..","RRWWWKWWWRR.","RRWWWKWWWRR.","RRWKWKKKWRR.","RRWWWWWWWRR.",".RRWWWWWRR..","..RRRRRRR...","...K...K....","...KK..KK..."]),
  crowA:mk(["....KKK.....",".....KKK....","YYKKKKKKKKK.",".KWKKKKKKKKK","..KKKKKKKK..","......KK...."]),
  crowB:mk(["............","............","YYKKKKKKKKK.",".KWKKKKKKKKK","..KKKKKKKK..","....KKKKK..."]),
  heart:mk([".RR.RR.","RRRRRRR","RRRRRRR",".RRRRR.","..RRR..","...R..."]),
  heartE:mk([".KK.KK.","KDDKDDK","KDDDDDK",".KDDDK.","..KDK..","...K..."]),
  book:mk(["BBBBBBBBB.","BYYYYYYYBW","BBBBBBBBBW","BBYYYYYBBW","BBBBBBBBBW","BBBBBBBBBW","BBBBBBBBBW","BBBBBBBBBW","bbbbbbbbbW",".WWWWWWWWW"]),
  calc:mk(["DDDDDDDD","DLLLLLLD","DLLKLKLD","DDDDDDDD","DWDWDWOD","DDDDDDDD","DWDWDWOD","DDDDDDDD","DWDWDWOD","DDDDDDDD","DWWWDWOD","DDDDDDDD"]),
  globe:mk(["...BBBB...",".BBGGBBB..",".BGGGBBBB.","BBGGBBBGGB","BBBGBBGGGB","BBBBBBBGGB",".BBBGBBBB.",".BBBGGBBB.","...BBBB...","....TT....","...TTTT..."]),
  star:mk([".....Y.....","....YYY....","....YYY....","YYYYYYYYYYY",".YYYYYYYYY.","..YYYYYYY..","..YYYYYYY..",".YYYY.YYYY.",".YYY...YYY.","YY.......YY"]),
  snowball:mk([".W.","WWW",".W."]),
  icicle:mk(["CCCCC","CCCCC",".CCC.",".CCc.",".CCc.","..C..","..C.."]),
  gap:mk(["DDD....DDD","DDD....DDD","DDD.RR.DDD","DDD.RR.DDD","DDD....DDD","DDD....DDD"]),
  gifts:[mk(GIFT,{X:'#d8322f',Z:'#f4c430'}),mk(GIFT,{X:'#2f9e4f',Z:'#f6f6f2'}),mk(GIFT,{X:'#2b62c9',Z:'#f4c430'}),mk(GIFT,{X:'#f6f6f2',Z:'#d8322f'})]
};

/* ---------- об'єкти, що малюються кодом (g — контекст, x,y — лівий верх) ---------- */
const DR={
  books(g,x,y,w,h){const cols=['#c62828','#1d3f8f','#2f9e4f','#f4b400','#5b2a86','#e07a22'];let yy=y+h;let k=0;
    while(yy>y){const bh=Math.min(6,yy-y);const off=(k%2)?1:0;g.fillStyle=cols[(k*7+Math.round(x))%cols.length];g.fillRect(x+off,yy-bh,w-1,bh);g.fillStyle='#f6f2e4';g.fillRect(x+off+1,yy-bh+1,w-3,1);g.fillStyle='rgba(0,0,0,.25)';g.fillRect(x+off,yy-1,w-1,1);yy-=bh;k++}
    g.fillStyle='#dfe6f2';g.fillRect(x,y-1,w,2)},
  sled(g,x,y,w){g.fillStyle='#9a1d1f';g.fillRect(x+2,y+2,w-4,5);g.fillStyle='#d8322f';g.fillRect(x+2,y,w-4,3);g.fillStyle='#f4c430';g.fillRect(x+4,y+3,w-8,1);
    g.fillStyle='#c9d2e2';g.fillRect(x,y+8,w,1);g.fillRect(x-1,y+6,1,3);g.fillRect(x+w,y+5,1,3);g.fillRect(x+w+1,y+4,1,2);g.fillRect(x+5,y+7,1,1);g.fillRect(x+w-6,y+7,1,1)},
  lift(g,x,y,w,t){const lc=['#ff5a4e','#ffd24a','#5be37a','#5ab4ff'];g.fillStyle='#4a3a2a';g.fillRect(x+3,17,1,y-17);g.fillRect(x+w-4,17,1,y-17);
    for(let yy=20,k=0;yy<y;yy+=6,k++){g.fillStyle=lc[(k+Math.floor(t*3))%4];g.fillRect(x+2,yy,3,2);g.fillRect(x+w-5,yy+3,3,2)}
    g.fillStyle='#7a4a24';g.fillRect(x,y,w,4);g.fillStyle='#a8703a';g.fillRect(x,y,w,1);g.fillStyle='#dfe6f2';g.fillRect(x+1,y-1,w-2,1)},
  cloud(g,x,y,w,a){g.globalAlpha=a;g.fillStyle='#c9d6ea';g.fillRect(x,y+3,w,5);g.fillStyle='#f6f8fc';g.fillRect(x+2,y+1,w-4,5);
    for(let i=4;i<w-4;i+=8){g.fillRect(x+i,y-1,6,3)}g.globalAlpha=1},
  icePlat(g,x,y,w){g.fillStyle='#8cc8f0';g.fillRect(x,y,w,4);g.fillStyle='#cdeeff';g.fillRect(x+1,y,w-2,2);
    for(let i=1;i<w-1;i+=4){const hh=2+((i*7)%5);g.fillStyle='#cdeeff';g.fillRect(x+i,y+4,2,hh);g.fillRect(x+i,y+4+hh,1,1)}},
  spring(g,x,y,k,w){// k 0..1 стиснення, w — ширина
    w=w||14;const coil=Math.round(6-4*k),cx=x+Math.floor(w/2)-1;g.fillStyle='#c9d2e2';for(let i=0;i<coil;i+=2)g.fillRect(x+3,y+10+i-coil+6,w-6,1);
    const by=y+(6-coil);g.fillStyle='#d8322f';g.fillRect(x,by,w,8);g.fillStyle='#f4c430';g.fillRect(cx,by,2,8);g.fillRect(x,by+3,w,2);g.fillRect(cx-3,by-2,2,2);g.fillRect(cx+3,by-2,2,2);g.fillStyle='rgba(255,255,255,.3)';g.fillRect(x+1,by+1,3,1)},
  fan(g,x,y,t){g.fillStyle='#4a4f5a';g.fillRect(x,y+2,20,6);g.fillStyle='#8e93a3';g.fillRect(x,y+1,20,2);
    const f=Math.floor(t*20)%2;g.fillStyle='#cfd6e2';if(f){g.fillRect(x+3,y,6,1);g.fillRect(x+11,y,6,1)}else{g.fillRect(x+6,y,8,1)}
    g.fillStyle='rgba(205,238,255,.35)';for(let i=0;i<5;i++){const yy=y-((t*90+i*22)%96);g.fillRect(x+3+((i*5)%14),yy,1,5)}},
  chimney(g,x,y,black,warn,t){const sx=warn?Math.round(Math.sin(t*60)):0;g.fillStyle='#7a3a2a';g.fillRect(x+sx,y,10,14);g.fillStyle='#5a2a1e';g.fillRect(x+sx,y+4,10,1);g.fillRect(x+sx,y+9,10,1);
    g.fillStyle=black?'#2a2a32':'#9a5a44';g.fillRect(x-1+sx,y,12,3);g.fillStyle='#dfe6f2';g.fillRect(x-1+sx,y-1,12,1);
    if(warn){g.fillStyle=Math.floor(t*12)%2?'#ffb347':'#ff5a4e';g.fillRect(x+2+((t*40|0)%6),y-3,2,2)}},
  pushbox(g,x,y,w,h){w=w||22;h=h||22;const cx=x+Math.floor(w/2)-2;g.fillStyle='#2f9e4f';g.fillRect(x,y,w,h);g.fillStyle='#1e6b35';g.fillRect(x,y+h-4,w,4);g.fillRect(x,y,1,h);g.fillStyle='#d8322f';g.fillRect(cx,y,4,h);g.fillRect(x,y+Math.floor(h*.35),w,4);
    g.fillRect(cx-4,y-3,4,3);g.fillRect(cx+4,y-3,4,3);g.fillStyle='rgba(255,255,255,.25)';g.fillRect(x+2,y+2,6,1);g.fillStyle='#dfe6f2';g.fillRect(x,y-1,w,1)},
  school(g,x,gy,num){const w=70,h=50,y=gy-h;g.fillStyle='#6a3a3a';g.fillRect(x,y,w,h);g.fillStyle='#542c2c';g.fillRect(x,y,w,3);
    for(let r=0;r<3;r++)for(let c=0;c<6;c++){g.fillStyle=(r*6+c+num)%3?'#f7d774':'#1d2033';g.fillRect(x+5+c*11,y+8+r*12,6,7)}
    g.fillStyle='#1d3f8f';g.fillRect(x+12,y-9,46,9);g.fillStyle='#fff';g.font='5px "Press Start 2P", monospace';g.textBaseline='top';g.textAlign='center';g.fillText('ШКОЛА №'+num,x+35,y-7);g.textAlign='left';
    g.fillStyle='#3a2a1e';g.fillRect(x+29,gy-12,12,12);g.fillStyle='#dfe6f2';g.fillRect(x-1,y-1,w+2,2)},
  kiosk(g,x,gy,t){const y=gy-26;g.fillStyle='#8a5a2a';g.fillRect(x,y+6,26,20);g.fillStyle='#d8322f';g.fillRect(x-2,y,30,6);g.fillStyle='#fff';for(let i=0;i<30;i+=6)g.fillRect(x-2+i,y,3,6);
    g.fillStyle='#f7d774';g.fillRect(x+4,y+9,18,8);g.fillStyle='#fff';g.font='4px "Press Start 2P", monospace';g.textBaseline='top';g.fillText('КАКАО',x+3,y+19);
    g.fillStyle='rgba(255,255,255,.5)';for(let i=0;i<3;i++){const yy=y-4-((t*14+i*5)%14);g.fillRect(x+10+i*3+Math.round(Math.sin(t*3+i)),yy,1,2)}},
  people(g,x,gy,k){const cols=['#d8322f','#2b62c9','#2f9e4f','#f4b400','#5b2a86'];for(let i=0;i<2;i++){const px=x+i*8,c=cols[(k+i*2)%5],h=i?10:12;
    g.fillStyle='#1b1b22';g.fillRect(px+1,gy-3,1,3);g.fillRect(px+3,gy-3,1,3);g.fillStyle=c;g.fillRect(px,gy-h+3,5,h-6);g.fillStyle='#f1c09a';g.fillRect(px+1,gy-h,3,3);g.fillStyle=cols[(k+i+1)%5];g.fillRect(px,gy-h-1,5,2);g.fillStyle='#fff';g.fillRect(px+2,gy-h-2,1,1)}},
  didukh(g,x,gy){g.fillStyle='#c99a3a';for(let i=0;i<9;i++){g.fillRect(x+i,gy-22+Math.abs(4-i),1,22-Math.abs(4-i))}g.fillStyle='#e9c46a';for(let i=0;i<9;i+=2)g.fillRect(x+i,gy-24+Math.abs(4-i),1,3);
    g.fillStyle='#d8322f';g.fillRect(x,gy-9,9,2);g.fillStyle='#8a5a2a';g.fillRect(x+1,gy-3,7,3)},
  vertep(g,x,gy,t){const y=gy-24;g.fillStyle='#7a4a24';g.fillRect(x,y+8,26,16);for(let i=0;i<8;i++){g.fillRect(x-2+i*2,y+8-i,30-i*4,1)}g.fillStyle='#dfe6f2';for(let i=0;i<8;i++){g.fillRect(x-2+i*2,y+7-i,2,1);g.fillRect(x+26-i*2,y+7-i,2,1)}
    g.fillStyle='#2a1a10';g.fillRect(x+7,y+12,12,12);g.fillStyle='#f7d774';g.fillRect(x+10,y+18,6,4);g.fillStyle='#f4c430';const s=Math.floor(t*3)%2;g.fillRect(x+12,y-6,2,6);g.fillRect(x+10,y-4,6,2);if(s){g.fillRect(x+11,y-7,4,1)}},
  carolers(g,x,gy,t){DR.people(g,x,gy,1);DR.people(g,x+16,gy,3);const sx=x+14;g.fillStyle='#4a3a2a';g.fillRect(sx,gy-24,1,20);g.save();g.translate(sx,gy-27);g.rotate(t*1.5);g.fillStyle='#f4c430';
    for(let i=0;i<8;i++){g.rotate(Math.PI/4);g.fillRect(0,-1,5,2)}g.restore();g.fillStyle='#d8322f';g.fillRect(sx-1,gy-28,3,3)},
  tree(g,x,gy,t){g.fillStyle='#5a3a1e';g.fillRect(x+6,gy-6,4,6);g.fillStyle='#1e6b35';for(let i=0;i<22;i++){const hw=Math.floor((i%8)+1+Math.floor(i/8)*2);g.fillRect(x+8-hw,gy-28+i,hw*2,1)}
    g.fillStyle='#f4c430';g.fillRect(x+7,gy-31,2,3);const lc=['#ff5a4e','#ffd24a','#5ab4ff'];[[5,-20],[10,-15],[4,-11],[12,-9],[8,-24]].forEach(([a,b],k)=>{g.fillStyle=lc[(k+Math.floor(t*2))%3];g.fillRect(x+a,gy+b,2,2)})},
  lamp(g,x,gy){const gr=g.createRadialGradient(x+3,gy-38,1,x+3,gy-38,26);gr.addColorStop(0,'rgba(255,214,120,.45)');gr.addColorStop(1,'rgba(255,214,120,0)');g.fillStyle=gr;g.fillRect(x-24,gy-64,54,60);
    g.fillStyle='#2b2e38';g.fillRect(x+2,gy-36,2,36);g.fillRect(x,gy-40,6,4);g.fillStyle='#ffe39a';g.fillRect(x+1,gy-37,4,2)},
  sign(g,x,gy,name){g.font='5px "Press Start 2P", monospace';const w=Math.max(34,Math.ceil(g.measureText(name).width)+8);g.fillStyle='#4a4f5a';g.fillRect(x+3,gy-26,2,26);g.fillRect(x+w-5,gy-26,2,26);
    g.fillStyle='#fff';g.fillRect(x,gy-38,w,14);g.fillStyle='#1d5fbf';g.fillRect(x+1,gy-37,w-2,12);g.fillStyle='#fff';g.textBaseline='top';g.textAlign='center';g.fillText(name,x+w/2,gy-33);g.textAlign='left';g.fillStyle='#dfe6f2';g.fillRect(x,gy-39,w,1)},
  reindeer(g,x,y,t,nose){const leg=Math.floor(t*10)%2;g.fillStyle='#8a5a2a';g.fillRect(x,y+2,10,4);g.fillRect(x+9,y-1,3,4);g.fillStyle='#6a4020';g.fillRect(x+1,y+6,1,leg?3:2);g.fillRect(x+3,y+6,1,leg?2:3);g.fillRect(x+7,y+6,1,leg?3:2);g.fillRect(x+9,y+6,1,leg?2:3);
    g.fillStyle='#c9a06a';g.fillRect(x+9,y-4,1,3);g.fillRect(x+11,y-4,1,3);g.fillRect(x+8,y-4,1,1);g.fillRect(x+12,y-4,1,1);g.fillStyle=nose?'#ff3b30':'#1b1b22';g.fillRect(x+12,y,1,1)},
  sleighFly(g,x,y,t,santa){// x,y — лівий верх саней
    DR.reindeer(g,x+34,y-2,t,false);DR.reindeer(g,x+50,y-4,t,true);g.fillStyle='#c9a06a';g.fillRect(x+22,y+2,14,1);g.fillRect(x+38,y,14,1);
    if(santa)g.drawImage(santa,x+4,y-12);DR.sled(g,x,y,24)},
  medal(g,x,y){g.fillStyle='#0057b7';g.fillRect(x+1,y,2,5);g.fillRect(x+7,y,2,5);g.fillStyle='#ffd500';g.fillRect(x+3,y,2,5);g.fillRect(x+9,y,2,5);g.fillStyle='#b8730c';g.fillRect(x+1,y+5,10,7);g.fillRect(x+2,y+4,8,9);g.fillStyle='#e8a317';g.fillRect(x+2,y+6,8,5);g.fillRect(x+3,y+5,6,7);g.fillStyle='#c62828';g.font='4px "Press Start 2P", monospace';g.textBaseline='top';g.fillText('x2',x+2,y+6)},
  sledIcon(g,x,y,t){DR.reindeer(g,x+9,y+1,t,true);DR.sled(g,x,y+5,9)}
};

/* ---------- силуети пам'яток (малюються в окремі полотна один раз) ---------- */
const S='#2b3560',HL='#3b4778',DK='#1a2140',WIN='#f2cf6b',GOLD='#d9a521',SNOWC='#dfe6f2',LIGHT='#c9d2e2',ROOF='#7a3a2a',WATER='#3a5a9a',JET='#9fd3ff';
function L(w,h,fn){return cvs(w,h,x=>{
  const R=(a,b,cw,ch,col)=>{x.fillStyle=col||S;x.fillRect(Math.round(a),Math.round(b),cw,ch)};
  const T=(cx,by,hw,th,col)=>{x.fillStyle=col||S;for(let i=0;i<th;i++){const ww=Math.max(0.5,hw*(1-i/th));x.fillRect(Math.round(cx-ww),by-i-1,Math.max(1,Math.round(ww*2)),1)}};
  const D=(cx,by,r,col)=>{x.fillStyle=col||S;for(let yy=0;yy<=r;yy++){const hw=Math.round(Math.sqrt(r*r-yy*yy));x.fillRect(cx-hw,by-yy-1,hw*2,1)}};
  const C=(cx,cy,r,col)=>{x.fillStyle=col||S;for(let yy=-r;yy<=r;yy++){const hw=Math.round(Math.sqrt(r*r-yy*yy));x.fillRect(cx-hw,cy+yy,hw*2,1)}};
  const O=(cx,by,r,col)=>{D(cx,by,r,col);T(cx,by-r,Math.max(1,Math.round(r*.55)),Math.round(r*1.1),col)};
  const X=(cx,ty,col)=>{R(cx,ty,1,6,col||GOLD);R(cx-2,ty+2,5,1,col||GOLD)};
  const Wn=(a,b,cw,ch,sx,sy,pr)=>{for(let yy=b;yy<b+ch-2;yy+=sy)for(let xx=a;xx<a+cw-1;xx+=sx){x.fillStyle=Math.random()<(pr||.5)?WIN:DK;x.fillRect(xx,yy,2,2)}};
  const CR=(a,b,cw)=>{for(let i=0;i<cw;i+=4)R(a+i,b-3,2,3)};
  const SN=(a,b,cw)=>R(a,b,cw,1,SNOWC);
  fn({x,R,T,D,C,O,X,Wn,CR,SN,w,h})})}
const LM={
  motherland:()=>L(60,166,({R,T,C,Wn,SN})=>{R(14,120,32,46);Wn(16,124,28,40,5,6,.3);SN(14,120,32);T(30,120,9,52);R(27,62,6,12);C(30,58,3);R(33,34,2,28);R(34,6,2,30,LIGHT);R(19,66,8,2);C(17,70,7,HL);C(17,70,4)}),
  lavra:()=>L(44,150,({R,D,X,SN})=>{R(8,100,28,50);R(10,72,24,28);R(12,50,20,22);R(14,36,16,14);D(22,36,7,GOLD);R(21,20,2,10,GOLD);X(21,13);[[13,108],[27,108],[15,80],[25,80],[18,56]].forEach(([a,b])=>R(a,b,4,8,DK));SN(8,100,28);SN(10,72,24);SN(12,50,20)}),
  tvtower:()=>L(30,170,({R})=>{for(let yy=0;yy<150;yy++){const hw=Math.round(12*(1-yy/150))+1;R(15-hw,169-yy,1,1,HL);R(15+hw-1,169-yy,1,1,HL);if(yy%12===0)R(15-hw,169-yy,hw*2,1,HL)}R(10,60,10,6,HL);R(14,6,2,16,HL);R(14,3,2,2,'#e0352b')}),
  derzhprom:()=>L(124,112,({R,Wn,SN})=>{R(0,52,32,60);R(38,22,44,90);R(88,42,36,70);R(32,64,6,4,HL);R(82,58,6,4,HL);Wn(3,56,28,54,5,6,.45);Wn(41,26,40,84,5,6,.45);Wn(91,46,32,64,5,6,.45);R(59,6,2,16,HL);SN(0,52,32);SN(38,22,44);SN(88,42,36)}),
  dzerkalnyi:()=>L(54,74,({R,D})=>{R(2,66,50,8,HL);for(let i=0;i<6;i++)R(6+i*8,40,3,26,LIGHT);R(2,34,50,6,LIGHT);D(27,34,10,LIGHT);R(26,44,2,22,JET);R(24,42,6,2,'#ffffff');R(10,64,34,2,JET)}),
  ratusha_lviv:()=>L(54,170,({R,T,C,Wn,SN})=>{R(4,112,46,58);R(16,44,22,68);R(19,32,16,12);C(27,62,5,'#efe9d2');R(27,59,1,4,DK);T(27,32,5,20);R(26,6,2,8,GOLD);Wn(6,116,42,52,6,7,.45);Wn(18,74,18,36,6,7,.4);SN(4,112,46)}),
  opera_lviv:()=>L(104,84,({R,T,D,Wn,SN})=>{R(0,46,104,38);R(32,30,40,16);T(52,46,30,10,HL);D(52,30,12);R(51,6,2,12,GOLD);R(47,10,10,2,GOLD);Wn(4,52,96,30,7,8,.55);SN(0,46,104)}),
  opera_odesa:()=>L(104,82,({R,D,Wn,SN})=>{R(0,40,104,42);D(14,40,10);D(90,40,10);D(52,36,18);R(51,12,2,8,GOLD);for(let i=0;i<6;i++)R(31+i*8,44,3,30,HL);Wn(4,48,22,30,6,8,.55);Wn(78,48,22,30,6,8,.55);SN(0,40,104)}),
  potemkin:()=>L(96,56,({R})=>{for(let r=0;r<27;r++){const ww=96-r*2;R((96-ww)/2,54-2*(r+1),ww,2,r%6===5?LIGHT:(r%2?HL:S))}}),
  lighthouse:()=>L(16,76,({R,T})=>{for(let yy=0;yy<60;yy++){const hw=Math.round(5-yy/20);R(8-hw,75-yy,hw*2,1,yy%14<7?LIGHT:'#d8322f')}R(4,9,8,6,'#ffe39a');R(3,7,10,2);T(8,7,5,5)}),
  church_gold:()=>L(54,86,({R,O,X,Wn,SN})=>{R(10,46,34,40);R(22,32,10,14);O(27,32,8,GOLD);O(15,46,4,GOLD);O(39,46,4,GOLD);X(27,12);Wn(12,54,30,30,6,8,.4);SN(10,46,34)}),
  wheel:()=>L(84,98,({R})=>{const cx=42,cy=42;for(let k=0;k<8;k++){const a=k*Math.PI/4;for(let r=0;r<36;r+=2)R(cx+Math.cos(a)*r,cy+Math.sin(a)*r,1,1,HL)}
    for(let a=0;a<Math.PI*2;a+=0.04)R(cx+Math.cos(a)*36,cy+Math.sin(a)*36,2,2,LIGHT);const cc=['#ff5a4e','#ffd24a','#5be37a','#5ab4ff'];for(let k=0;k<12;k++){const a=k*Math.PI/6;R(cx+Math.cos(a)*36-1,cy+Math.sin(a)*36+2,4,4,cc[k%4])}
    for(let i=0;i<56;i++){R(cx-i*0.4,cy+i,2,1,HL);R(cx+i*0.4,cy+i,2,1,HL)}R(cx-2,cy-2,4,4,LIGHT)}),
  dniprohes:()=>L(170,62,({R,SN})=>{R(0,22,170,40);R(0,19,170,3,HL);SN(0,18,170);for(let i=0;i<13;i++){R(5+i*12,32,7,24,DK);R(5+i*12,56,7,2,JET)}R(0,58,170,4,WATER)}),
  chernivtsi:()=>L(104,92,({R,T,Wn,SN})=>{R(10,46,84,46);R(8,22,16,70);R(80,22,16,70);T(16,22,9,16,ROOF);T(88,22,9,16,ROOF);T(52,46,42,20,'#4a6a4a');for(let i=0;i<9;i++)R(30+i*5,38+(i%2)*3,2,2,GOLD);Wn(12,52,80,38,7,8,.5);Wn(10,28,12,60,5,8,.4);Wn(82,28,12,60,5,8,.4)}),
  ratusha_if:()=>L(44,142,({R,Wn,SN})=>{R(4,82,36,60);R(10,42,24,40);R(15,22,14,20);R(21,4,2,18,HL);Wn(6,86,32,54,5,7,.45);Wn(12,46,20,34,5,7,.45);SN(4,82,36);SN(10,42,24)}),
  castle_uzh:()=>L(114,62,({R,T,CR})=>{R(0,32,114,30);R(0,16,22,46);R(92,16,22,46);CR(0,16,22);CR(92,16,22);R(36,20,42,12);T(57,20,24,10,ROOF);R(52,40,10,22,DK)}),
  castle_lutsk:()=>L(104,92,({R,CR})=>{R(0,52,104,40);R(40,10,24,82);R(0,36,16,56);R(88,40,16,52);CR(40,10,24);CR(0,36,16);CR(88,40,16);CR(16,52,72);R(49,26,6,8,DK);R(49,70,6,22,DK)}),
  castle_tern:()=>L(94,66,({R,T})=>{R(8,30,64,28);T(40,30,34,10,ROOF);R(62,14,16,44);T(70,14,9,10,ROOF);R(0,58,94,8,WATER);for(let i=0;i<8;i++)R(10+i*9,61+(i%2)*2,5,1,JET)}),
  rocket:()=>L(32,124,({R,T,C})=>{R(12,32,8,78,LIGHT);T(16,32,4,18,LIGHT);R(8,92,4,14,'#d8322f');R(20,92,4,14,'#d8322f');C(16,52,2,'#5ab4ff');R(6,110,20,14)}),
  artynov:()=>L(32,134,({R,T,C,Wn})=>{R(7,44,18,90);R(5,34,22,10);C(16,60,4,'#efe9d2');T(16,34,6,24);R(15,6,2,6,GOLD);Wn(9,72,14,60,5,8,.4)}),
  fountain:()=>L(84,56,({R})=>{R(0,50,84,6,HL);for(let i=0;i<10;i++){const hg=10+((i*37)%30);R(4+i*8,50-hg,2,hg,JET);R(3+i*8,49-hg,4,1,'#ffffff')}}),
  column_poltava:()=>L(32,124,({R})=>{R(6,104,20,20);R(12,30,8,74,LIGHT);R(10,26,12,4,LIGHT);R(12,16,8,10,GOLD);R(9,18,14,2,GOLD)}),
  rotunda:()=>L(54,66,({R,D})=>{R(4,58,46,8,LIGHT);for(let i=0;i<6;i++)R(8+i*7,34,3,24,LIGHT);R(4,30,46,4,LIGHT);D(27,30,14,LIGHT)}),
  altanka_sumy:()=>L(54,80,({R,D})=>{R(4,72,46,8,LIGHT);for(let i=0;i<6;i++)R(8+i*7,48,3,24,LIGHT);R(4,44,46,4,LIGHT);D(27,44,14,LIGHT);R(26,14,2,16,GOLD);R(24,12,6,2,GOLD)}),
  pyatnytska:()=>L(54,96,({R,T,O,X,Wn})=>{R(10,54,34,42);T(27,54,20,8,HL);R(19,32,16,22);O(27,32,9,'#cfd6e2');X(27,8,'#cfd6e2');Wn(12,62,30,32,6,8,.4)}),
  taras_hill:()=>L(90,58,({R})=>{for(let yy=0;yy<44;yy++){const hw=Math.round(45*Math.sqrt(1-(yy/44)**2));R(45-hw,57-yy,hw*2,1,'#1e3a2a')}R(42,6,7,8);R(44,0,3,7)}),
  theatre_kr:()=>L(94,66,({R,T,Wn,SN})=>{R(0,32,94,34);T(47,32,40,14,HL);for(let i=0;i<7;i++)R(16+i*10,36,3,28,LIGHT);Wn(2,38,12,26,5,8,.5);Wn(82,38,12,26,5,8,.5);SN(0,32,94)}),
  observatory:()=>L(74,64,({R,D,Wn})=>{R(0,34,74,30);D(37,34,15,'#cfd6e2');R(36,20,3,14,DK);Wn(3,40,68,22,6,8,.5)}),
  watertower:()=>L(32,116,({R,T,Wn})=>{R(11,36,10,80);R(5,20,22,16);T(16,20,12,8,ROOF);Wn(13,42,6,70,4,8,.3)}),
  tunnel:()=>L(124,56,({R,x})=>{for(let yy=0;yy<48;yy++){const hw=Math.round(62*Math.sqrt(1-(yy/48)**2));R(62-hw,55-yy,hw*2,1,'#1e6b35')}
    for(let yy=0;yy<30;yy++){const hw=Math.round(22*Math.sqrt(1-(yy/30)**2));R(62-hw,55-yy,hw*2,1,'#0c2416')}for(let i=0;i<70;i++)R(Math.random()*120+2,Math.random()*30+20,1,1,'#2f8a4f');R(40,54,44,1,LIGHT);R(48,52,28,1,LIGHT)}),
  fortress:()=>L(124,96,({R,T})=>{for(let yy=60;yy<96;yy++){const k=(yy-60)/36;R(8-k*8,yy,108+k*16,1,'#1f2440')}R(14,40,96,24);R(10,24,16,40);R(56,14,14,50);R(96,28,16,36);T(18,24,9,14,ROOF);T(63,14,8,16,ROOF);T(104,28,9,14,ROOF);R(60,30,4,6,DK);R(16,36,3,5,DK)}),
  arena:()=>L(124,54,({R})=>{for(let yy=0;yy<40;yy++){const hw=Math.round(60*Math.sqrt(Math.max(0,1-((yy-20)/20)**2)));R(62-hw,12+yy,hw*2,1,yy%6<2?'#5ab4ff':S)}}),
  terikon:()=>L(110,66,({T})=>{T(30,66,30,50,'#262636');T(80,66,28,58,'#262636');T(30,26,6,10,SNOWC);T(80,18,6,10,SNOWC)}),
  drama_mariupol:()=>L(104,76,({R,T,D,X,Wn,SN})=>{R(0,36,104,40);T(52,36,40,12,LIGHT);for(let i=0;i<7;i++)R(24+i*9,38,3,30,LIGHT);R(40,16,24,20);D(52,16,8);X(52,0);Wn(2,42,20,32,5,8,.5);Wn(84,42,18,32,5,8,.5);SN(0,36,104)}),
  swallow:()=>L(84,106,({R,T,CR})=>{for(let yy=40;yy<100;yy++){const k=(yy-40);R(22-k/3,yy,46+k/2,1,'#1f2440')}R(36,18,24,22,LIGHT);CR(36,18,24);T(48,18,4,12,LIGHT);R(48,2,1,5,'#d8322f');R(40,26,3,5,DK);R(52,26,3,5,DK);R(0,100,84,6,WATER)})
};
const lmCache={};function landmark(k){if(!lmCache[k])lmCache[k]=LM[k]();return lmCache[k]}

/* ---------- міста: назва, пам'ятки, цікавий факт ---------- */
const CITIES=[
  {n:'Київ',l:['motherland','lavra','tvtower'],f:'Монумент «Батьківщина-Мати» в Києві разом із постаментом має висоту понад 100 метрів.'},
  {n:'Харків',l:['derzhprom','dzerkalnyi'],f:'Держпром у Харкові — одна з перших висоток СРСР, її збудували 1928 року.'},
  {n:'Львів',l:['ratusha_lviv','opera_lviv'],f:'Історичний центр Львова внесено до списку Світової спадщини ЮНЕСКО.'},
  {n:'Одеса',l:['opera_odesa','potemkin','lighthouse'],f:'Потьомкінські сходи в Одесі мають 192 сходинки.'},
  {n:'Дніпро',l:['church_gold','wheel'],f:'Місто Дніпро стоїть на обох берегах Дніпра — найдовшої річки України.'},
  {n:'Запоріжжя',l:['dniprohes'],f:'Хортиця в Запоріжжі — найбільший острів на Дніпрі, колиска запорозького козацтва.'},
  {n:'Чернівці',l:['chernivtsi'],f:'Резиденція буковинських митрополитів у Чернівцях — пам\'ятка ЮНЕСКО, тепер тут університет.'},
  {n:'Івано-Франківськ',l:['ratusha_if'],f:'Раніше Івано-Франківськ називався Станиславів.'},
  {n:'Ужгород',l:['castle_uzh'],f:'В Ужгороді росте одна з найдовших липових алей Європи.'},
  {n:'Луцьк',l:['castle_lutsk'],f:'Замок Любарта в Луцьку зображено на банкноті 200 гривень.'},
  {n:'Тернопіль',l:['castle_tern'],f:'Великий став у центрі Тернополя місцеві жартома називають «Тернопільським морем».'},
  {n:'Житомир',l:['rocket'],f:'У Житомирі народився Сергій Корольов — головний конструктор перших космічних ракет.'},
  {n:'Вінниця',l:['artynov','fountain'],f:'Плавучий фонтан у Вінниці — один із найбільших у Європі.'},
  {n:'Полтава',l:['column_poltava','rotunda'],f:'Колону Слави в Полтаві встановили до 100-річчя Полтавської битви.'},
  {n:'Чернігів',l:['pyatnytska'],f:'Чернігів — одне з найдавніших міст України, його згадано в літописі 907 року.'},
  {n:'Суми',l:['altanka_sumy'],f:'Альтанка — символ Сум: з неї видно долину річки Псел.'},
  {n:'Черкаси',l:['wheel','taras_hill'],f:'Неподалік Черкас, у Каневі, на Тарасовій горі похований Тарас Шевченко.'},
  {n:'Кропивницький',l:['theatre_kr'],f:'Кропивницький називають колискою українського професійного театру.'},
  {n:'Миколаїв',l:['observatory'],f:'Миколаївська обсерваторія — одна з найстаріших у Європі, її заснували 1821 року.'},
  {n:'Херсон',l:['watertower'],f:'Херсон стоїть на Дніпрі неподалік від місця, де річка впадає в Чорне море.'},
  {n:'Рівне',l:['tunnel'],f:'Тунель кохання біля Клевані — це залізниця, над якою дерева сплелися в зелену арку.'},
  {n:'Кам\'янець-Подільський',l:['fortress'],f:'Кам\'янець-Подільська фортеця стоїть на скелі, оточеній каньйоном річки Смотрич.'},
  {n:'Донецьк',l:['arena','terikon'],f:'Терикони — штучні гори з породи, яку піднімали з вугільних шахт.'},
  {n:'Луганськ',l:['church_gold','terikon'],f:'Луганськ отримав назву від річки Лугань.'},
  {n:'Маріуполь',l:['drama_mariupol'],f:'Маріуполь стоїть на березі Азовського моря — наймілкішого моря у світі.'},
  {n:'Ялта',l:['swallow'],f:'Замок «Ластівчине гніздо» стоїть на скелі Аврора над Чорним морем.'}
];

window.ART={PAL,mk,cvs,SPR,DR,landmark,CITIES};
})();
