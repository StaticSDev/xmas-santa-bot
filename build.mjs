#!/usr/bin/env node
// Builds dist/santa-bot.user.js from dev/bot.js + userscript header/wrapper.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname);
const core = fs.readFileSync(path.join(root, 'dev/bot.js'), 'utf8');
const meta = `// ==UserScript==
// @name         SantaBot — автопрохід «Санта над містом»
// @namespace    https://nz.ua/xmas/
// @version      1.2.0
// @description  Автопилот для nz.ua/xmas: сам играет, собирает очки, обходит топ-1 рейтинга
// @author       SantaBot
// @match        https://nz.ua/xmas*
// @match        https://www.nz.ua/xmas*
// @match        https://v31.nz.ua/xmas*
// @run-at       document-start
// @grant        none
// ==/UserScript==
`;
const wrapper = `(function(){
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
`;
const out = meta + wrapper + core + '\n})();\n';
fs.mkdirSync(path.join(root, 'dist'), { recursive: true });
fs.writeFileSync(path.join(root, 'dist/santa-bot.user.js'), out);
console.log('built dist/santa-bot.user.js', out.length, 'bytes');
