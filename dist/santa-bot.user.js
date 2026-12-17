// ==UserScript==
// @name         SantaBot — автопрохід «Санта над містом»
// @namespace    https://nz.ua/xmas/
// @version      1.0.0
// @description  Автопилот для nz.ua/xmas: сам играет, собирает очки, обходит топ-1 рейтинга
// @author       SantaBot
// @match        https://nz.ua/xmas*
// @match        https://www.nz.ua/xmas*
// @match        https://v31.nz.ua/xmas*
// @run-at       document-start
// @grant        none
// ==/UserScript==
(function(){
'use strict';
/* ================== НАЛАШТУВАННЯ ==================
   Бот ТОЛЬКО играет, когда ты сам запустил игру и ввёл ник.
   Ник, «Грати», пауза и рестарт — вручную в игре.
   Цель по очкам вводишь в панельке слева внизу; когда цель достигнута,
   бот продолжает играть. Останавливаешь забег кнопкой «СТОП → рейтинг»
   (или клавишей F) — результат уходит в рейтинг штатным способом игры.
   scoreMult — множитель очков (по умолчанию ×50, меняется кнопкой ×N или M).
   «БУСТ до цілі» — один раз добавить очки до цели и продолжить игру.
   god / assist — безсмертие и точные прыжки (G / S переключают на лету).
=================================================== */
const USER_CONFIG = {
  autoStart: false,
  autoRestart: false,
  autoRecord: false,
  instantBoost: false,
  scoreMult: 50,
  stopAt: 0,
  stopAfterFinish: false,
  god: true,
  assist: true,
  smart: true,
  overlay: true
};
try{
  const u = new URL(location.href);
  if(!u.searchParams.has('dev')){
    u.searchParams.set('dev', '1');
    location.replace(u.toString());
    return;
  }
}catch(e){}
window.SANTA_BOT_CONFIG = Object.assign({}, USER_CONFIG);
/* SantaBot core — autopilot for «Санта над містом» (nz.ua/xmas).
   Needs the game's built-in ?dev hook: window.__santa. */
(function(){
'use strict';
const DEFAULTS = {
  autoStart: false,
  autoRestart: false,
  god: true,          // infinite lives + invincibility (state edit)
  assist: true,       // precise super-jumps + mid-air rescue (state edit)
  smart: true,        // plan jumps over gaps / obstacles
  scoreMult: 1,       // multiplies earned point categories (1 = honest score)
  instantBoost: false,// optionally add points up to stopAt in one go
  instantDelayMs: 3500,
  multLadder: [50,20,10,5,3,2,1],
  stopAt: 0,          // auto-finish threshold (0 = never; stop manually by button/hotkey)
  autoRecord: false,  // auto target = leaderboard #1 + margin
  margin: 1000,
  stopAfterFinish: false,
  autoResume: false,
  nick: '',
  overlay: true,
  debug: false
};
const CFG = Object.assign({}, DEFAULTS, window.SANTA_BOT_CONFIG || {});
window.SANTA_BOT_CONFIG = CFG;

/* capture the raw server reply for /xmas/api/score (game UI hides unknown error codes) */
window.__botLastScoreResp = null;
window.__botLastScoreReq = null;
try{
  const realFetch = window.fetch;
  if(realFetch && !window.__santaBotFetchHook){
    window.__santaBotFetchHook = true;
    window.fetch = async function(input, init){
      const res = await realFetch.apply(this, arguments);
      try{
        const u = typeof input === 'string' ? input : (input && input.url) || '';
        if(u.indexOf('/xmas/api/score') >= 0){
          try{
            const b = init && typeof init.body === 'string' ? init.body : null;
            window.__botLastScoreReq = b ? JSON.parse(b) : null;
          }catch(e){}
          res.clone().json().then(d => { window.__botLastScoreResp = d; try{ console.warn('[SantaBot] /api/score response:', d); console.warn('[SantaBot] /api/score request:', window.__botLastScoreReq); }catch(e){} }).catch(() => {});
        }
      }catch(e){}
      return res;
    };
  }
}catch(e){}

const KEY = { l:'ArrowLeft', r:'ArrowRight', j:'Space', d:'ArrowDown' };
const held = { l:false, r:false, j:false, d:false };
function sendKey(k, down){
  if(held[k] === down) return;
  held[k] = down;
  window.dispatchEvent(new KeyboardEvent(down ? 'keydown' : 'keyup', { code:KEY[k], key:KEY[k], bubbles:true, cancelable:true }));
}
function releaseAll(){ for(const k of ['l','r','j','d']) sendKey(k, false); }
function tapJump(){ sendKey('j', false); sendKey('j', true); }

let lastPts = null, finished = false, lastGame = null;
let lastClickAt = 0, lastMenuClick = 0, autoRestartAt = 0;
let stuckFrames = 0, stuckX = 0, jumpFrames = 0;
let overCheckAt = 0, submitChecked = false, submitRetries = 0;
let runStartAt = 0, boostDone = false, strategy = 'boost', lastServerError = '', restartPending = false;
const STATS = { rescues:0, jumps:0, falls:0, restarts:0, finishes:0, maxMeters:0, lastLives:3 };

/* ---------------- world analysis ---------------- */
function allSurfaces(w){
  const out = [];
  for(const s of w.solids) out.push({ x0:s.x, x1:s.x+s.w, y:s.y, kind:s.kind || 'solid', ref:s });
  for(const p of w.plats) out.push({ x0:p.x, x1:p.x+p.w, y:p.y, kind:'plat', ref:p });
  for(const m of w.movers) if(m.on !== false) out.push({ x0:m.x, x1:m.x+m.w, y:m.y, kind:'mover:'+m.kind, ref:m });
  return out;
}
function supportInRange(surfs, x, minY, maxY){
  let best = null;
  for(const s of surfs){
    if(x >= s.x0 && x <= s.x1 && s.y >= minY && s.y <= maxY){
      if(!best || s.y < best.y) best = s; // highest surface in the range
    }
  }
  return best;
}
function groundKind(p){
  const g = p.ground;
  if(!g) return 'none';
  if(g.kind) return g.kind;
  if(g.h === undefined) return 'plat';
  return 'solid';
}

function analyzeAhead(s, p, w){
  const surfs = allSurfaces(w);
  const feet = p.y + p.h, right = p.x + p.w;

  // solid blocking the body on the current walkway
  let wall = null, wallDist = 999;
  for(const sol of w.solids){
    if(sol.y >= feet - 3) continue;            // top not above our feet => floor, not wall
    if(sol.y + sol.h <= p.y + 2) continue;     // entirely above our head
    if(sol.x + sol.w <= p.x + 1) continue;     // behind us
    const dist = sol.x - right;
    if(dist > -sol.w && dist < wallDist){ wallDist = dist; wall = sol; }
  }
  if(wall && wallDist < -6) wall = null;

  // walkway edge ahead
  let edge = null;
  for(let d = 0; d <= 130; d += 2){
    const x = right + d;
    let ok = false;
    for(const sf of surfs){
      if(x >= sf.x0 - 0.5 && x <= sf.x1 + 0.5 && sf.y >= feet - 6 && sf.y <= feet + 2.5){ ok = true; break; }
    }
    if(!ok){ edge = x; break; }
  }
  let gapEnd = null, targetSf = null, gapW = 0, rise = 0;
  if(edge !== null){
    for(let d = 0; d <= 280; d += 2){
      const sf = supportInRange(surfs, edge + d, 24, feet + 80);
      if(sf){ gapEnd = edge + d; targetSf = sf; break; }
    }
    if(gapEnd !== null){ gapW = gapEnd - edge; rise = feet - targetSf.y; }
  }
  return { surfs, feet, right, wall, wallDist, edge, edgeDist: edge === null ? 999 : edge - right, gapEnd, gapW, rise, targetSf };
}

/* Ballistic launch speed that lands on the next walkable roof (assist mode). */
function chooseJumpV(p, feet, info){
  const sf = info && info.targetSf;
  if(!sf || sf.kind.startsWith('mover')) return 0;
  const width = sf.x1 - sf.x0;
  const landX = sf.x0 + Math.min(30, Math.max(8, width * 0.35));
  let d = landX - p.x; if(d < 12) d = 12;
  const t = d / 112;
  const rise = feet - sf.y;
  let v = rise / t + 500 * t;
  const vmin = Math.sqrt(2000 * Math.max(10, rise + 24));
  v = Math.max(v, vmin, 300);
  let disc = v * v - 2000 * rise;
  if(disc >= 0){
    const land = p.x + 112 * ((v + Math.sqrt(disc)) / 1000);
    if(land > sf.x1 - p.w - 1){
      // binary search the lowest speed that still lands on this roof
      let lo = Math.sqrt(2000 * Math.max(4, rise + 4)), hi = v;
      for(let i = 0; i < 16; i++){
        const mid = (lo + hi) / 2;
        const dd = mid * mid - 2000 * rise;
        const lx = p.x + 112 * ((mid + Math.sqrt(Math.max(0, dd))) / 1000);
        if(lx > sf.x1 - p.w - 2) hi = mid; else lo = mid;
      }
      const dd = lo * lo - 2000 * rise;
      if(dd >= 0){
        const lx = p.x + 112 * ((lo + Math.sqrt(dd)) / 1000);
        if(lx >= sf.x0 && lx <= sf.x1 - p.w - 1) v = lo;
      }
    }
  }
  return Math.max(280, Math.min(v, 900));
}

function launch(s, v){
  const p = s.P;
  if(!(v > 0)){ tapJump(); STATS.jumps++; return; }
  v = Math.max(280, Math.min(v, 900));
  p.vy = -v; p.on = false; p.ground = null; p.jumps = 1; p.coy = 0; p.buf = 0;
  sendKey('j', true);
  jumpFrames = 0;
  STATS.jumps++;
}

/* ---------------- autopilot ---------------- */
function control(s){
  const p = s.P, w = s.world, st = s.st;
  if(!p || !w || !st) return;

  if(CFG.god){
    p.inv = Math.max(p.inv, 1);
    if(st.lives < 3) st.lives = 3;
  }
  if(st.pts.m > STATS.maxMeters) STATS.maxMeters = st.pts.m;

  const pts = st.pts;
  if(!lastPts) lastPts = { m:pts.m, gift:pts.gift, rare:pts.rare, enemy:pts.enemy, bonus:pts.bonus };
  if(CFG.scoreMult > 1){
    // Keep gift / rare / enemy point categories consistent with the counters sent to the server
    // (gifts count, meters, time). Extra multiplier points go into the "bonus" category only.
    let extra = 0;
    for(const k of ['gift','rare','enemy','bonus']){
      const d = pts[k] - lastPts[k];
      if(d > 0) extra += d * (CFG.scoreMult - 1);
    }
    if(extra > 0) pts.bonus += Math.round(extra);
  }
  lastPts = { m:pts.m, gift:pts.gift, rare:pts.rare, enemy:pts.enemy, bonus:pts.bonus };

  let score = pts.m + pts.gift + pts.rare + pts.enemy + pts.bonus;

  // instant boost: after a short real-time delay, top up the score to the target in one go
  if(strategy === 'boost' && CFG.instantBoost && !boostDone && CFG.stopAt > 0 && performance.now() - runStartAt >= CFG.instantDelayMs){
    const deficit = Math.ceil(CFG.stopAt - score);
    if(deficit > 0){ pts.bonus += deficit; score += deficit; }
    boostDone = true;
    uiNote = 'boost +' + deficit.toLocaleString('uk-UA');
  }

  // finish & submit when target score reached
  if(CFG.stopAt > 0 && score >= CFG.stopAt && !finished){
    finished = true; STATS.finishes++;
    releaseAll();
    window.dispatchEvent(new KeyboardEvent('keydown', { code:'Escape', key:'Escape', bubbles:true, cancelable:true }));
    setTimeout(()=>{ const b = document.getElementById('btn-quit'); if(b) b.click(); }, 140);
    if(CFG.stopAfterFinish || CFG.autoRecord) CFG.autoRestart = false;
    return;
  }

  const feet = p.y + p.h, right = p.x + p.w;
  const ground = !!p.on;

  // mid-air rescue: bounce instead of dying in a pit
  if(CFG.assist && !ground){
    const below = p.y > 200 && p.vy > 0;
    const noFloor = p.y > 176 && p.vy > 40 && !w.solids.some(sol => right > sol.x && p.x < sol.x + sol.w && sol.y >= feet - 2 && sol.y <= feet + 8);
    if(below || noFloor){
      p.vy = -520; p.jumps = 1; STATS.rescues++; jumpFrames = 0;
    }
  }

  // moving platforms
  const gk = groundKind(p), gr = p.ground;
  if(ground && (gk === 'cloud' || gk === 'ice')){
    sendKey('l', false); sendKey('r', true);
    if(p.on && gr && gr.on !== false && !p.__hopLock){
      // hop off immediately; platform vanishes quickly
      launch(s, 340);
    }
    return;
  }
  if(ground && gk === 'lift'){
    sendKey('r', false); sendKey('l', false);
    const cx = p.x + p.w/2, mx = gr.x + gr.w/2;
    if(cx < mx - 3) sendKey('r', true); else if(cx > mx + 3) sendKey('l', true);
    if(gr.y <= gr.a + 8){
      sendKey('r', true);
      launch(s, 420);
    }
    return;
  }
  if(ground && gk === 'sled'){
    sendKey('l', false);
    const nearRight = gr.x >= gr.b - 18;
    if(nearRight && gr.vx > 0){
      sendKey('r', true);
      launch(s, 420);
    }else{
      sendKey('r', false);
      const cx = p.x + p.w/2, mx = gr.x + gr.w/2;
      if(cx < mx - 5) sendKey('r', true); else if(cx > mx + 5) sendKey('l', true);
    }
    return;
  }

  // normal running: always to the right
  sendKey('l', false); sendKey('r', true);
  const info = CFG.smart ? analyzeAhead(s, p, w) : null;

  if(ground){
    // unstick
    stuckFrames++;
    if(Math.abs(p.x - stuckX) > 2){ stuckX = p.x; stuckFrames = 0; }
    if(stuckFrames > 45 && info){
      stuckFrames = 0;
      if(CFG.assist) launch(s, 780); else tapJump();
      return;
    }
    if(info){
      const { wall, wallDist, edgeDist, gapW, rise, targetSf } = info;

      // wall / step ahead
      if(wall && wallDist < 10){
        if(wall.kind === 'push'){
          // school puzzle: push the gift-box to the wall; once it is against the wall, jump onto the roof
          const blocked = w.solids.some(o => o !== wall && o.kind !== 'push' && o.x >= wall.x + wall.w - 2 && o.x <= wall.x + wall.w + 8 && o.y < wall.y + wall.h && o.y + o.h > wall.y);
          if(!blocked){ sendKey('r', true); return; }
        }
        if(!CFG.assist){ tapJump(); return; }
        const wallClear = Math.sqrt(2000 * Math.max(20, feet - wall.y + 32)) + 20;
        let v = Math.max(360, wallClear);
        if(targetSf && !targetSf.kind.startsWith('mover')){
          v = Math.max(v, chooseJumpV(p, feet, info));
        }
        launch(s, v);
        return;
      }

      // edge / gap ahead
      if(edgeDist < 7 && edgeDist >= 0){
        if(!CFG.assist){ tapJump(); return; }
        const v = chooseJumpV(p, feet, info);
        if(v > 0) launch(s, v); else launch(s, 0);
        return;
      }
    }
    if(held.j) sendKey('j', false);
    return;
  }

  // ---------------- airborne ----------------
  jumpFrames++;
  if(CFG.assist){
    // if we are descending into a wall (missed landing), kick up again
    if(p.vy > 40 && p.vx < 20 && held.r && jumpFrames > 4){
      p.vy = -420; p.jumps = 1; STATS.rescues++; jumpFrames = 0;
    }
  } else if(CFG.smart && p.jumps > 0){
    // legit-ish helper: double jump near apex if we still need height/distance
    if(p.vy >= -30 && info && info.edge !== null && targetSfNeed(info)){
      tapJump(); STATS.jumps++;
    }
  }
}
function targetSfNeed(info){
  return info.gapW > 42 || info.rise > 14 || !info.targetSf;
}

/* ---------------- UI & lifecycle ---------------- */
function scoreNow(){
  const s = window.__santa; if(!s || !s.st) return 0;
  const x = s.st.pts; return x.m + x.gift + x.rare + x.enemy + x.bonus;
}
let uiEl = null, uiInfo = null, uiTarget = null, uiGoal = null, uiNote = '';
let GOAL = 0;
try{ GOAL = Math.max(0, parseInt(localStorage.getItem('santa_bot_goal') || '0', 10) || 0); }catch(e){}
function setGoal(v){
  GOAL = Math.max(0, parseInt(v, 10) || 0);
  try{ localStorage.setItem('santa_bot_goal', String(GOAL)); }catch(e){}
}
function stopRun(){
  const s = window.__santa; if(!s) return;
  if(s.game === 'play' && !finished){
    finished = true; releaseAll();
    uiNote = 'зупинено — результат надсилається…';
    window.dispatchEvent(new KeyboardEvent('keydown', { code:'Escape', key:'Escape', bubbles:true, cancelable:true }));
    setTimeout(()=>{ const b = document.getElementById('btn-quit'); if(b) b.click(); }, 140);
  }else if(s.game === 'pause'){
    const b = document.getElementById('btn-quit'); if(b) b.click();
  }
}
function makeUI(){
  if(!CFG.overlay || uiEl || !document.body) return;
  const d = document.createElement('div');
  d.id = 'santa-bot-ui';
  d.style.cssText = 'position:fixed;left:10px;bottom:10px;z-index:99999;background:rgba(9,12,24,.92);color:#e9eef7;font:12px/1.4 monospace;padding:8px 10px;border:1px solid #3b4778;border-radius:8px;max-width:360px;box-shadow:0 4px 18px rgba(0,0,0,.45)';
  d.innerHTML = '<b style="color:#ffd24a">SantaBot</b> <span id="sb-st">…</span>' +
    '<div style="margin:3px 0"><span id="sb-tg" style="color:#9fd3ff"></span></div>' +
    '<div style="display:flex;gap:5px;align-items:center;margin:4px 0;flex-wrap:wrap">' +
      '<span style="color:#9fb0d0">Ціль:</span>' +
      '<input id="sb-goal" type="number" min="0" step="1000" placeholder="0" style="width:96px;background:#111a33;color:#fff;border:1px solid #3b4778;border-radius:4px;padding:2px 4px;font:12px monospace;outline:none">' +
      '<button id="sb-mult" type="button" title="Множник очок (M)" style="background:#3b4778;color:#fff;border:none;border-radius:4px;padding:3px 8px;cursor:pointer;font:bold 12px monospace">×' + CFG.scoreMult + '</button>' +
      '<button id="sb-boost" type="button" title="Один раз добавить очки до цели и продолжить игру" style="background:#1d5fbf;color:#fff;border:none;border-radius:4px;padding:3px 8px;cursor:pointer;font:bold 12px monospace">БУСТ до цілі</button>' +
      '<button id="sb-stop" type="button" style="background:#c62828;color:#fff;border:none;border-radius:4px;padding:3px 9px;cursor:pointer;font:bold 12px monospace">СТОП → рейтинг</button>' +
    '</div>' +
    '<span style="color:#8fa0c0">G бог · S розум · M множник · F стоп · старт і нік — вручну в грі</span>';
  document.body.appendChild(d);
  uiEl = d; uiInfo = d.querySelector('#sb-st'); uiTarget = d.querySelector('#sb-tg'); uiGoal = d.querySelector('#sb-goal');
  const multBtn = d.querySelector('#sb-mult');
  const cycleMult = () => {
    const seq = [1,5,10,25,50,100,200,500];
    const i = seq.indexOf(CFG.scoreMult);
    CFG.scoreMult = seq[(i + 1) % seq.length];
    if(multBtn) multBtn.textContent = '×' + CFG.scoreMult;
  };
  if(multBtn) multBtn.addEventListener('click', e => { e.preventDefault(); e.stopPropagation(); multBtn.blur(); cycleMult(); });
  const boostBtn = d.querySelector('#sb-boost');
  if(boostBtn) boostBtn.addEventListener('click', e => {
    e.preventDefault(); e.stopPropagation(); boostBtn.blur();
    const s = window.__santa;
    if(!s || s.game !== 'play' || !s.st || GOAL <= 0) { uiNote = GOAL > 0 ? 'БУСТ працює тільки під час гри' : 'спочатку введи ціль'; return; }
    const sc = scoreNow();
    if(sc >= GOAL){ uiNote = 'ціль уже досягнута'; return; }
    const add = GOAL - sc;
    s.st.pts.bonus += add;
    if(lastPts) lastPts.bonus = s.st.pts.bonus;
    uiNote = 'boost +' + add.toLocaleString('uk-UA');
  });
  uiGoal.value = GOAL > 0 ? String(GOAL) : '';
  uiGoal.addEventListener('input', () => setGoal(uiGoal.value));
  uiGoal.addEventListener('keydown', e => {
    e.stopPropagation();
    if(e.key === 'Enter'){ setGoal(uiGoal.value); uiGoal.blur(); const cv = document.getElementById('cv'); if(cv) cv.focus({preventScroll:true}); }
  });
  uiGoal.addEventListener('change', () => setGoal(uiGoal.value));
  const stop = d.querySelector('#sb-stop');
  stop.addEventListener('click', e => { e.preventDefault(); e.stopPropagation(); stop.blur(); stopRun(); });
  d.addEventListener('keydown', e => e.stopPropagation());
}
function updateUI(){
  if(!uiEl) return;
  const s = window.__santa; if(!s) return;
  const sc = scoreNow();
  let txt;
  if(s.game === 'play'){
    txt = sc.toLocaleString('uk-UA') + ' · ' + (s.st ? s.st.pts.m : 0) + ' м · ' + (s.st ? s.st.lives : 0) + '♥';
  }else if(s.game === 'over'){
    const best = document.getElementById('go-best');
    txt = 'фініш: ' + sc.toLocaleString('uk-UA') + (best && best.textContent ? ' · ' + best.textContent.slice(0, 70) : '');
  }else if(s.game === 'menu') txt = 'меню — натисни «Грати» в грі';
  else if(s.game === 'pause') txt = 'пауза';
  else txt = s.game;
  uiInfo.textContent = txt;
  let goalTxt;
  if(GOAL > 0){
    const pct = Math.min(999, Math.floor(sc / GOAL * 100));
    goalTxt = 'ціль ' + GOAL.toLocaleString('uk-UA') + ' · ' + pct + '%' + (sc >= GOAL ? ' · ЦІЛЬ ДОСЯГНУТА! граю далі' : ' · залишилось ' + Math.max(0, GOAL - sc).toLocaleString('uk-UA'));
  }else goalTxt = 'ціль не задана (введи число зверху)';
  uiTarget.textContent = goalTxt + ' · ×' + CFG.scoreMult + (CFG.god ? ' · GOD' : '') + (uiNote ? ' · ' + uiNote : '');
  if(uiGoal && document.activeElement !== uiGoal){
    const want = GOAL > 0 ? String(GOAL) : '';
    if(uiGoal.value !== want) uiGoal.value = want;
  }
}

async function loadAutoRecordTarget(){
  if(!CFG.autoRecord || CFG.stopAt > 0) return;
  try{
    let device = '';
    try{ device = JSON.parse(localStorage.getItem('santa_device') || '""') || ''; }catch(e){}
    const r = await fetch('/xmas/api/leaderboard?scope=all&device=' + encodeURIComponent(device), { credentials:'include' });
    const d = await r.json();
    const top = d && d.rows && d.rows.length ? Number(d.rows[0].score) || 0 : 0;
    CFG.stopAt = (top > 0 ? top : 110000) + (+CFG.margin || 0);
    uiNote = 'ціль: ' + Math.round(CFG.stopAt).toLocaleString('uk-UA');
  }catch(e){
    CFG.stopAt = 110000 + (+CFG.margin || 0);
  }
}

window.addEventListener('keydown', e => {
  if(e.target && e.target.tagName === 'INPUT') return;
  const s = window.__santa;
  if(e.code === 'KeyG'){
    CFG.god = !CFG.god;
    if(!CFG.god && s && s.P) s.P.inv = 0;
  }else if(e.code === 'KeyS'){ CFG.smart = !CFG.smart; }
  else if(e.code === 'KeyM'){
    const seq = [1,5,10,25,50,100,200,500];
    CFG.scoreMult = seq[(seq.indexOf(CFG.scoreMult) + 1) % seq.length];
    const mb = document.getElementById('sb-mult'); if(mb) mb.textContent = '×' + CFG.scoreMult;
  }else if(e.code === 'KeyF'){ stopRun(); }
});

function multLadder(cur){
  const base = (CFG.multLadder && CFG.multLadder.length ? CFG.multLadder : [50,20,10,5,3,2,1]).slice();
  if(cur && base.indexOf(cur) < 0) base.push(cur);
  return Array.from(new Set(base.map(Number).filter(n => n >= 1))).sort((a,b) => b - a);
}
function scheduleRestart(delay, newTarget){
  restartPending = true;
  submitChecked = true;
  overCheckAt = Infinity;
  uiNote += ' · рестарт через ' + Math.round(delay/1000) + 'с';
  setTimeout(() => {
    restartPending = false;
    if(newTarget){ CFG.stopAt = 0; finished = false; }
    const go = () => {
      CFG.autoRestart = true; lastClickAt = performance.now();
      const btn = document.getElementById('btn-again');
      if(btn) btn.click();
      uiNote = '';
    };
    if(newTarget && CFG.autoRecord) loadAutoRecordTarget().finally(go); else go();
  }, delay);
}
function nextStrategyAfterReject(){
  if(strategy === 'boost'){
    strategy = 'mult';
    CFG.instantBoost = false;
    CFG.scoreMult = multLadder(CFG.scoreMult)[0];
    uiNote = 'boost відхилено' + (lastServerError ? ' (' + lastServerError + ')' : '') + ' → ×' + CFG.scoreMult;
    return true;
  }
  if(strategy === 'mult'){
    const ladder = multLadder(CFG.scoreMult);
    const i = ladder.indexOf(CFG.scoreMult);
    if(i >= 0 && i < ladder.length - 1){
      const old = CFG.scoreMult;
      CFG.scoreMult = ladder[i + 1];
      uiNote = '×' + old + ' відхилено' + (lastServerError ? ' (' + lastServerError + ')' : '') + ' → ×' + CFG.scoreMult;
      return true;
    }
  }
  return false;
}
function checkOverResult(){
  const now = performance.now();
  const bestEl = document.getElementById('go-best');
  const txt = String(bestEl ? bestEl.textContent : '');
  const raw = window.__botLastScoreResp;
  lastServerError = raw && raw.error ? String(raw.error) : '';
  const all = txt + ' ' + String((document.getElementById('who') || {}).textContent || '');
  const notSaved = txt.indexOf('не збережено') >= 0;
  if(!notSaved){
    submitChecked = true;
    if(txt.indexOf('увійди') >= 0 || /без входу/.test(all)){
      CFG.autoRestart = false;
      uiNote = 'рейтинг лише для залогінених на nz.ua';
    }else{
      uiNote = 'результат прийнято!';
    }
    return;
  }
  if(/увійди|лише для користувачів|без входу/.test(txt) || lastServerError === 'guests_off'){
    submitChecked = true; CFG.autoRestart = false; uiNote = 'рейтинг лише для залогінених';
    return;
  }
  if(/нік/.test(txt) || lastServerError === 'bad_nick' || lastServerError === 'nick_short'){
    submitChecked = true; CFG.autoRestart = false; uiNote = 'сервер не прийняв нік — зміни його у меню';
    return;
  }
  if(/зачекай/.test(txt) || lastServerError === 'too_often'){
    uiNote = 'сервер: зачекай… повтор';
    scheduleRestart(8500, false);
    return;
  }
  if(/з'єднання|мереж/.test(txt) || lastServerError === 'network'){
    uiNote = 'немає з\'єднання… повтор';
    scheduleRestart(5000, false);
    return;
  }
  if(/забагато/.test(txt) || lastServerError === 'limit'){
    submitChecked = true; CFG.autoRestart = false; uiNote = 'сервер: ліміт ігор з цієї мережі';
    return;
  }
  // generic rejection: try the next strategy (boost -> ×50 -> ×20 -> … -> ×1)
  if(CFG.autoRecord && nextStrategyAfterReject()){
    CFG.stopAt = 0; finished = false; submitRetries++;
    scheduleRestart(700, true);
    return;
  }
  submitChecked = true; CFG.autoRestart = false;
  uiNote = 'сервер відхилив результат' + (lastServerError ? ' (' + lastServerError + (lastServerError === 'implausible' ? ' — неправдоподібний результат' : '') + ')' : '');
}

function handleMenus(s){
  // By default the user controls all menus: nickname, «Грати», pause, restart.
  // Optional flags keep the old fully-automatic mode available for custom configs.
  const now = performance.now();
  if(s.game === 'menu' && CFG.autoStart){
    if(now - lastMenuClick > 700){
      lastMenuClick = now;
      const btn = document.getElementById('btn-play');
      if(btn && !btn.disabled) btn.click();
    }
    return;
  }
  if(s.game === 'over' && CFG.autoRestart){
    const ov = document.getElementById('ov-over');
    if((!ov || ov.classList.contains('show')) && now - lastClickAt > 1400){
      lastClickAt = now; finished = false; STATS.restarts++;
      const btn = document.getElementById('btn-again');
      if(btn) btn.click();
    }
    return;
  }
  if(s.game === 'pause' && CFG.autoResume){
    const ov = document.getElementById('ov-pause');
    if(ov && ov.classList.contains('show') && !finished){
      const btn = document.getElementById('btn-resume');
      if(btn) btn.click();
    }
  }
}

let targetLoaded = false, sawPlay = false;
function tick(){
  requestAnimationFrame(tick);
  const s = window.__santa;
  if(!s) return;
  makeUI();
  if(s.game === 'play' && !sawPlay){
    sawPlay = true;
    if(CFG.autoRecord && !targetLoaded){ targetLoaded = true; loadAutoRecordTarget(); }
  }
  if(s.game !== lastGame){
    if(s.game === 'play'){
      lastPts = null; stuckFrames = 0; stuckX = s.P ? s.P.x : 0; jumpFrames = 0;
      runStartAt = performance.now(); boostDone = false; window.__botLastScoreResp = null; window.__botLastScoreReq = null;
      finished = false; uiNote = '';
    }
    if(s.game === 'over'){
      submitChecked = false; overCheckAt = performance.now() + 2600;
    }
    if(s.game !== 'play' && (held.l || held.r || held.j || held.d)) releaseAll();
    lastGame = s.game;
  }
  if(s.game !== 'play'){
    if(s.game === 'over' && !submitChecked && performance.now() >= overCheckAt){
      checkOverResult();
    }
    handleMenus(s);
    updateUI();
    return;
  }
  control(s);
  updateUI();
}

window.SantaBot = { cfg:CFG, tick, stats:STATS, releaseAll, loadAutoRecordTarget };
requestAnimationFrame(tick);
})();

})();
