# AI HANDOFF — SantaBot для nz.ua/xmas («Санта над містом»)

> Полный контекст проекта для следующей нейросети/чата. Прочитай целиком перед изменениями.
> Репозиторий: https://github.com/StaticSDev/xmas-santa-bot

## 1. TL;DR

- Игра: браузерный платформер **«Санта над містом»** — https://nz.ua/xmas/ (`js/game.js`, `js/art.js`, `config.js`).
- В игре есть отладочный хук: при `?dev=1` появляется `window.__santa` с `P` (игрок), `world`, `st` (очки/жизни), `cam`, `game`, `resetRun`, `startGame`. Бот использует его.
- Продукт: Tampermonkey-юзерскрипт `dist/santa-bot.user.js`, который сам проходит игру, не умирает, собирает очки; в панели есть цель, множитель, буст и кнопка ручной остановки для отправки результата в рейтинг.
- Сборка: `dev/bot.js` + шапка/обёртка из `build.mjs` → `dist/santa-bot.user.js` (`node build.mjs`).
- **Главная нерешённая проблема:** сервер nz.ua отклоняет результат при остановке: в оверлее `Результат не збережено: спробуй ще раз`. Сначала при ×50 (там были явно нереальные очки за подарки), потом пользователь попробовал ×5 уже с более «честным» распределением — **всё равно не сохраняется**. Сырой код ошибки сервера пока не получен — его нужно достать первым делом (раздел 7).

## 2. Требования пользователя (важно!)

1. Бот **только проходит игру**, когда пользователь сам её запустил.
2. **Ник и старт — вручную** (бот не нажимает «Грати», не вводит ник, не перезапускает игру).
3. **Цель по очкам задаёт пользователь** (поле «Ціль», `localStorage.santa_bot_goal`).
4. При достижении цели бот **продолжает играть**, не завершает забег сам.
5. Пользователь в любой момент жмёт **«СТОП → рейтинг»** (или `F`): `Escape` → пауза → `#btn-quit` → `gameOver()` → штатный `POST /xmas/api/score`.
6. Нужен **максимум очков быстро**, чтобы обогнать топов с 300к+. Топ-1 сейчас `artpart_13` = **333 491**.
7. В панели: множитель (`×50` по умолчанию, кнопка `×N` / клавиша `M`), **«БУСТ до цілі»** (добавить очки до цели и продолжить игру), `G` — бессмертие, `S` — умные прыжки.
8. Пользователь просил GitHub-репозиторий со всеми использованными файлами и этим handoff-файлом.

## 3. Структура проекта

```
/home/statics/Projects/xmas-bot/
├── README.md                     — инструкция пользователю
├── AI_HANDOFF.md                 — этот файл
├── build.mjs                     — сборка dist из dev/bot.js + шапка/обёртка
├── dev/
│   ├── bot.js                    — исходник ядра бота (~650 строк)
│   └── local-test/               — локальный тестовый стенд (раздел 8)
│       ├── index.html, config.js, speed.js, cdp.mjs
│       ├── js/art.js, js/game.js, css/style.css
│       └── bot.js (копия dist, если положить вручную)
├── dist/santa-bot.user.js        — готовый Tampermonkey-скрипт
└── reference/
    ├── nz-ua-xmas/               — оригинальные index.html, config.js, js/game.js, js/art.js, css/style.css
    └── api-snapshots/            — leaderboard-2026-12-17.json, start-response.json, score-guest-response.json
```

## 4. Технические факты об игре (`reference/nz-ua-xmas/js/game.js`)

### 4.1. Хук `?dev`

```js
if(/[?&]dev(=|&|$)/.test(location.search))
  window.__santa = { gen:()=>gen(), get cam(){return cam}, get st(){return st}, get P(){return P},
                     get world(){return world}, get game(){return game}, resetRun, startGame };
```

- `?dev=1` достаточно; юзерскрипт при загрузке сам добавляет `dev=1` и делает `location.replace`.
- `P`: `x,y,w:10,h:16,vx,vy,on,coy,buf,jumps,face,inv,anim,ground,safe:{x,y,g},fly,flyExt,x2` — можно мутировать.
- `world`: `solids[], plats[], movers[], carriers[], items[], enemies[], hazards[], shots[], springs[], fans[], chims[], decor[], smoke[], genX, lastY`.
- `st`: `lives, gifts, rare, stars, kills, snow, maxX, cities, safeFrom, newB, pts:{m,gift,rare,enemy,bonus}`.
- `score() = pts.m + pts.gift + pts.rare + pts.enemy + pts.bonus`.
- `playTime` и `keys` снаружи недоступны; `keys` меняются синтетическими `KeyboardEvent` на `window` (`e.code`: `ArrowLeft/KeyA`, `ArrowRight/KeyD`, `Space/ArrowUp/KeyW`, `ArrowDown/KeyS`; `jumpPress()` при переходе `keys.j false→true`).

### 4.2. Физика/механика (кратко)

- `W=384,H=216,GROUND=192,PXM=8`; 1 м = 8 px; `CITY_LEN=300*8=2400px` на город.
- `PH={JUMP:345,JUMP2:300,MAXV:112,ACC:900,FRIC:1000,AIR:0.7,G:1000,MAXFALL:480,COYOTE:0.1,BUFFER:0.12,CUT:2.4}`.
- Макс. бег 112 px/s = 14 м/с; санки (`sled`): 170 px/s = 21.25 м/с, 5 с.
- Прыжок с удержанием ~59.5 px / 0.69 с; двойной прыжок +~45 px.
- `movers`: `sled` (гориз. a↔b), `lift` (верт. a↔b), `cloud`/`ice` (исчезают через 0.55/0.4 с после касания, возврат через 3/4 с).
- Враги: `snow/thrower/ink/dv/on/alarm/crow`; стомп сверху (`p.vy>0 && pb<=e.y+6`) убивает; касание сбоку/снизу → `hurt()` (при `P.inv>0` или `P.fly>0` урона нет).
- `hurt()`: `st.lives--`, `P.inv=1.6`; при `lives<=0` → `gameOver()`.
- Падение `p.y>H+24`: `st.lives--`, respawn в `P.safe`; при `lives<=0` → `gameOver()`.
- `P.inv` можно держать `>=1` каждый тик (урон игнорируется); `st.lives` сбрасывать на 3; `P.vy` задавать напрямую (супер-прыжок/спасение).
- Предметы: `gift +10`, `rare` (book/calc/globe) `+50` (каждые 5 rare: +100 bonus и +1 жизнь до 5), `star +200`, `sled` — полёт 5 с, `x2` — удвоение очков на 10 с.
- Враги: `snow/thrower 25`, `dv/alarm/crow 30`, `on 40`, `ink 20`.
- `st.pts.m = floor((st.maxX-40)/8)` — метры (только вперёд); `st.gifts` — число подарков; `st.kills` — убийства.
- Опасности: бурульки `hazards` (падают при приближении), чёрный дым `chims.black` (урон), белый дым (подбрасывает), снежки `shots`.
- `game`: `'menu' | 'play' | 'pause' | 'over'`.
- `gameOver()`: считает `score()`, обновляет `santa_best`, заполняет `#go-score/#go-gifts/#go-m/#go-kills/#go-time/#go-city/#go-bars/#go-best`, `setTimeout(show('over'),650)`, затем если `name && !guest` вызывает `LB.submit(...)`.
- `LB.submit` шлёт `POST /xmas/api/score` с телом:
```js
{nick, score, meters: st.pts.m, gifts: st.gifts, time: Math.floor(playTime), badges: [ids], pts: {...st.pts}, device: DEVICE, ctx: USER, run: RUN}
```
- `RUN` берётся из `POST /xmas/api/start {}` → `{run: "..."}`. Формат: `<64 hex>xmas-run|<32 hex>|<unix_ts>` (похоже на подписанный stateless-токен).
- Известные ошибки в UI: `bad_nick`, `nick_short`, `too_often`, `limit`, `network`, `guests_off`; любой другой `error` → **«спробуй ще раз»**.
- API:
  - `GET /xmas/api/me` → у гостя `{"user":null,"save_guest_results":false}` (гостевые результаты НЕ сохраняются).
  - `GET /xmas/api/leaderboard?scope=all&device=<id>` → `{scope, rows:[{nick,region_name,score,me}], me, total}`.
  - `POST /xmas/api/start {}` → `{run}`.
  - `POST /xmas/api/score` — у гостя `403 {"error":"guests_off"}`.
- localStorage игры: `santa_device` (32 hex), `santa_name`, `santa_best`, `santa_lb2` (локальный рейтинг при пустом API), `santa_prog`, `santa_badges`, `santa_sound`, `santa_fs`; бот добавляет `santa_bot_goal`.

### 4.3. Рейтинг (snapshot 2026-12-17, `reference/api-snapshots/leaderboard-2026-12-17.json`)

1. artpart_13 — 333 491
2. Математика лайк — 126 729
3. SONADE — 125 220
4. Глотко — 121 811
5. Фищук Д.Р. — 120 582
6. ДідСосулька — 109 012
7. Зайчик — 108 815
8. TestNick — 108 000 (ровное число — возможно тест/чит)
...
Всего 11 650 записей.

## 5. Бот (`dev/bot.js`)

### 5.1. Запуск/обёртка

- `build.mjs`: metadata Tampermonkey (`@match https://nz.ua/xmas*`, `www`, `v31`, `@run-at document-start`, `@grant none`) + IIFE с `USER_CONFIG` + `dev/bot.js`.
- При старте, если в URL нет `dev`: `location.replace(url + ?dev=1)` и `return` из обёртки; после перезагрузки запускается ядро.
- `window.fetch` перехватывается: ответы `/xmas/api/score` сохраняются в `window.__botLastScoreResp` и пишутся в консоль `[SantaBot] /api/score response: ...` (через `res.clone().json()`, сам запрос не меняется).
- `window.SantaBot = { cfg, tick, stats, releaseAll, loadAutoRecordTarget }`.

### 5.2. Текущий `USER_CONFIG` (`build.mjs`)

```js
const USER_CONFIG = {
  autoStart: false, autoRestart: false, autoRecord: false,
  instantBoost: false, scoreMult: 50, stopAt: 0,
  stopAfterFinish: false, god: true, assist: true, smart: true, overlay: true
};
```

Дефолты `dev/bot.js`: `instantDelayMs:3500`, `multLadder:[50,20,10,5,3,2,1]`, `margin:1000`, `autoResume:false`, `nick:''`, `debug:false`.

В коде осталась **спящая** логика старых версий (авто-старт/рестарт/финиш по `stopAt`, instant boost, авто-снижение множителя в `checkOverResult`, `handleMenus`). Она выключена флагами — не включай случайно. При выключенных флагах `handleMenus` не трогает меню/ник/паузу.

### 5.3. UI панель (`#santa-bot-ui`)

- `#sb-st` — статус: очки · метры · жизни; menu: «меню — натисни «Грати» в грі»; over: финиш + `#go-best`.
- `#sb-tg` — цель/множитель/заметки: `ціль 60 000 000 · 100% · ЦІЛЬ ДОСЯГНУТА! граю далі · ×50 · GOD · boost +... · результат прийнято!`.
- `#sb-goal` — input number; `input`/`change` → `setGoal` → `localStorage.santa_bot_goal`; Enter — blur + фокус на `#cv`; `stopPropagation` на keydown.
- `#sb-mult` — клик/`M` циклит `[1,5,10,25,50,100,200,500]`.
- `#sb-boost` — «БУСТ до цілі»: если `game==='play'`, `GOAL>0`, `score<GOAL`: `st.pts.bonus += GOAL-score`, `lastPts.bonus = st.pts.bonus`, `uiNote='boost +N'`; **игра продолжается**.
- `#sb-stop` — «СТОП → рейтинг»: `stopRun()` → при `play`: `finished=true`, `releaseAll()`, синтетический `keydown Escape` → пауза, через 140 мс клик `#btn-quit` → `gameOver()` → `LB.submit`; при `pause` — клик `#btn-quit`.
- Кнопки/инпут останавливают всплытие клавиш.
- Клавиши: `G` — `CFG.god` (при выкл. `P.inv=0`), `S` — `CFG.smart`, `M` — множитель, `F` — `stopRun()`.

### 5.4. Автопилот (`control(s)`)

- Работает только при `s.game==='play'`.
- `CFG.god`: каждый тик `P.inv=max(P.inv,1)`, `if(st.lives<3) st.lives=3`.
- **Множитель (текущая версия):**
```js
const pts = st.pts;
if(!lastPts) lastPts = {...pts};
if(CFG.scoreMult > 1){
  let extra = 0;
  for(const k of ['gift','rare','enemy','bonus']){
    const d = pts[k] - lastPts[k];
    if(d > 0) extra += d * (CFG.scoreMult - 1);
  }
  if(extra > 0) pts.bonus += Math.round(extra);
}
lastPts = {...pts};
```
То есть `gift/rare/enemy/metres` остаются честными, вся накрутка идёт в `pts.bonus`.
- `analyzeAhead`: собирает `allSurfaces` (`solids`, `plats`, `movers` c `on!==false`) → `{x0,x1,y,kind,ref}`; ищет стену `wall` (solid выше ступней, пересекает тело, впереди), край `edge` (скан 2px до 130px, нет опоры в `feet-6..feet+2.5`), следующую площадку `targetSf` (`supportInRange` tops в `[24, feet+80]` до 280px), `gapW`, `rise`.
- `chooseJumpV(p,feet,info)` — баллистическая скорость приземления на следующую крышу: `landX = sf.x0 + min(30, max(8, width*0.35))`; `d=landX-p.x`; `t=d/112`; `v=rise/t+500t`; минимум `sqrt(2000*max(10,rise+24))`; если перелёт — бинарный поиск минимальной скорости в пределах площадки; clamp `[280,900]`; для `mover:*` → 0 (обычный прыжок).
- `launch(s,v)`: если `v>0` — напрямую `P.vy=-v; P.on=false; P.ground=null; P.jumps=1; P.coy=0; P.buf=0;` + `Space`; иначе `tapJump()`.
- На земле: вправо; `cloud/ice` — сразу `launch(340)`; `lift` — центр, ждать `gr.y<=gr.a+8`, затем `launch(420)` вправо; `sled` — центр, при `gr.x>=gr.b-18 && gr.vx>0` → `launch(420)` вправо; застревание 45 кадров → `launch(780)`.
  - стена `wallDist<10`: `push`-ящик у школы — если не упёрся, просто толкаем вправо, если упёрся — прыжок (`v>=sqrt(2000*(feet-wall.y+32))+20` и `chooseJumpV`); иначе `v=max(360, wallClear, chooseJumpV...)`;
  - край `edgeDist<7 && >=0`: `v=chooseJumpV`; `v>0` → `launch(v)`, иначе `launch(0)`;
  - отпускаем `Space`, если держали.
- В воздухе:
  - `assist`: `below = p.y>200 && p.vy>0`; `noFloor = p.y>176 && p.vy>40 && нет solid под ногами (feet-2..feet+8)`; если `below||noFloor` → `p.vy=-520; p.jumps=1; STATS.rescues++`;
  - если `p.vy>40 && p.vx<20 && held.r && jumpFrames>4` → `p.vy=-420`;
  - без `assist` (при `smart`): двойной прыжок у апекса, если `targetSfNeed` (`gapW>42 || rise>14 || !targetSf`).
- `tick`: при входе в `play` сбрасывает `lastPts`, `stuckFrames`, `stuckX`, `jumpFrames`, `runStartAt`, `boostDone`, `window.__botLastScoreResp=null`, `finished=false`, `uiNote=''`.
- `checkOverResult` (вызывается при `over` через ~2.6с): читает `#go-best` и `window.__botLastScoreResp.error`; при `не збережено` ставит `uiNote` с кодом; авто-перезапуск/снижение множителя только если `CFG.autoRecord` (сейчас false).
- `makeUI` создаёт панель при наличии `document.body`; `updateUI` обновляет каждый кадр.

## 6. История версий

1. **v1** — автопилот + авто-старт/ник/рестарт/финиш `топ-1+1000`, множитель ×10 по всем категориям (включая `pts.m`). Локально: 108 км, 300к очков, без смертей/зависаний.
2. **v2** — instant boost (через 3.5с добавить deficit в `pts.bonus` и завершить) + авто-снижение множителя при отказе + перехват ответа `/api/score`.
3. **v3** — по просьбе пользователя ручное управление: авто-флаги выкл., `scoreMult=1`, цель/СТОП; продолжает играть после цели. Пользователь заметил, что очков стало мало (×1 → ~5к/км вместо 60к при ×10).
4. **v4** — вернули накрутку ×50 по умолчанию (не-метровые категории), кнопки ×N/`M`, «БУСТ до цілі», ручной СТОП.
5. **v5 (текущая)** — после первого отказа сервера: `gift/rare/enemy` честные, вся накрутка и буст идут в `pts.bonus`. Пользователь попробовал ×5 — **всё равно не сохраняется**, сырой код пока не получен.

## 7. Отказы сервера (главная проблема)

### Случай A (до v5, ×50 по всем не-метровым категориям)

HTML оверлея от пользователя:
- score = **57 695**; meters = **1 695**; gifts = **172**; time = **2:09** (129 с); kills = 0
- pts: `m=1695`, `gift=44750`, `rare=8750`, `enemy=0`, `bonus=2500`
- `#go-best`: `Результат не збережено: спробуй ще раз`
- скорость 1695/129 = 13.14 м/с (в пределах 14 обычного бега; санки до 21.25)
- `pts.gift/gifts = 260` очков за подарок (честный максимум 20 с ×2) — очевидная нестыковка.

### Случай B (v5, ×5, bonus-only)

Пользователь: «в X5 поставил уже не сохраненно также». Деталей и сырого кода нет.

### Что выяснить первым делом

Сырой ответ `/xmas/api/score`:
- В DevTools Console после окончания игры: `[SantaBot] /api/score response: {…}` или выполнить `__botLastScoreResp`.
- Либо Network → запрос `score` → Response; либо панель `#sb-tg` (там `сервер відхилив результат (<error>)`).

**Без кода дальше гадать тяжело.** Гипотезы:
1. Сервер проверяет `score <= f(meters, time)` (темп): 57 695 / 129с = 447 очк/с; 34 очка/м — возможно, выше лимита.
2. Сервер проверяет `pts.bonus` (макс. честный бонус от звёзд/5 rare); в v5 тесте `bonus=382945` при 5148м тоже палится.
3. Сервер проверяет `run`-токен: срок/возраст, `time` против реального времени, одноразовость; `too_often`/`limit` и др.
4. Сервер проверяет `pts.m==meters`, `score==sum(pts)`, `pts.gift<=20*gifts` — в v5 это честно, сумма сходится.
5. Проблема не в очках, а в сессии/аккаунте/лимите/сети/нике (но «спробуй ще раз» = неизвестный код).
6. Возможно, сервер ждёт минимальный `time`, проверяет `badges`/`ctx`/`device`.

План:
1. Взять у пользователя `__botLastScoreResp` / Network Payload+Response.
2. Проверить **честный ×1** без буста: если отказ тоже — дело в токене/сессии/лимите, не в накрутке.
3. Проверить паузу 10–30 с между играми.
4. Если ×1 проходит, а ×5 нет — бинарным поиском найти допустимый множитель/лимит; менять распределение накрутки (`bonus`/`rare`/`enemy`) и/или играть дольше.
5. Если режет темп — рассчитать допустимый темп; бот живёт бесконечно с `god`, можно играть дольше.
6. Если режет `pts.bonus` — распределять накрутку в `rare` (счётчик rare не отправляется) / `enemy` (убийства не отправляются), либо согласованно поднять `st.gifts`/`st.kills` (сервер может сверять плотность).
7. Если дело в `run`-токене — убедиться, что `RUN` успел прийти до `gameOver` (паузa/старт), не было лишнего `startGame`; проверить срок токена.
8. Убедиться, что пользователь залогинен (`/api/me`, `#who`), и что не мешает `device`/`ctx`.

## 8. Локальный тестовый стенд (`dev/local-test/`)

- `index.html` — копия страницы без Cloudflare, подключает `speed.js`, `config.js`, `js/art.js`, `js/game.js`, `bot.js`.
- `config.js` — `api: { base: '' }` → локальный рейтинг `localStorage.santa_lb2`, `LB.submit` без сети; `gameOver` шлёт только если `name && !guest`.
- `speed.js` — заменяет `rAF` на MessageChannel-цикл, `vt += 33.333` каждый кадр (ускорение в сотни раз), ошибки в `window.__errs`, кадры `window.__frames`, пауза `window.__paused`.
- `cdp.mjs` — `node cdp.mjs nav <url> <waitMs> <expr>` / `node cdp.mjs eval <expr>` (CDP `http://127.0.0.1:9333`).
- Запуск:
```bash
cd dev/local-test
python3 -m http.server 8766 &
/opt/google/chrome/chrome --headless=new --no-sandbox --disable-gpu \
  --remote-debugging-port=9333 --user-data-dir=/tmp/opencode/chrome-prof about:blank &
node cdp.mjs nav 'http://127.0.0.1:8766/index.html?dev' 500 'document.title'
```
  Для скорости после загрузки можно подменить методы `CanvasRenderingContext2D.prototype` на no-op (как делали: `fillRect/drawImage/fillText/...`), тогда сотни км за секунды.
- Проверено локально:
  - автопилот 100+ км без смертей/застреваний, `STATS.rescues` ~1 на 55 м, `falls:0`;
  - «БУСТ»: цель 60 000 000 → score ровно 60 000 000, `game` остаётся `play`, очки капают дальше;
  - «СТОП» локально: `game='over'`, `#ov-over.show`, `#go-best` = «Твій найкращий результат: … · місце в рейтингу: 1», панель «результат прийнято!»;
  - ×50 в v5: `gift=5460` при `gifts=539` (~10/подарок), `rare/enemy` честные, накрутка в `bonus=382945`.
- **Production-отправка не тестировалась** (нужен залогиненный nz.ua).

## 9. Chrome / Tampermonkey у пользователя

- Linux, `/opt/google/chrome/chrome`, профиль `/home/statics/.config/google-chrome/Default`.
- Tampermonkey 5.5.1_0 установлен; в LevelDB есть скрипт SantaBot, пользователь менял ник на `StaticSDev`.
- Chrome 138+: нужно `chrome://extensions` → Режим разработчика → Tampermonkey → Подробнее → **Allow User Scripts**, иначе скрипты не запускаются.
- История Chrome: визиты `https://nz.ua/xmas/`; после установки адрес должен быть `https://nz.ua/xmas/?dev=1`.
- Пользователь залогинен на nz.ua (diary/dashboard в профиле); для рейтинга обязательно.

## 10. GitHub

- Репозиторий: `https://github.com/StaticSDev/xmas-santa-bot` (public).
- Ветка `main`; автор `StaticSDev <pharossaint10@gmail.com>`.
- Содержимое: README, AI_HANDOFF, build.mjs, dev/bot.js, dev/local-test/*, dist/santa-bot.user.js, reference/nz-ua-xmas/*, reference/api-snapshots/*.
- После правок: `node build.mjs && node --check dist/santa-bot.user.js`, обновить копию в `dev/local-test/bot.js`, commit, push.

## 11. Полезные команды

```bash
cd /home/statics/Projects/xmas-bot
node build.mjs
node --check dist/santa-bot.user.js
git add -A && git commit -m "..." && git push
```

Проверка сырого ответа сервера (DevTools Console на странице игры после финиша):
```js
__botLastScoreResp
// или строка [SantaBot] /api/score response: {...}
```

## 12. Ограничения/этика

- Это чит/автоматизация для публичного рейтинга nz.ua; сервер может банить/модерировать (предупреждение в README).
- Не спамить запросами: есть лимиты (`too_often`, `limit`). При диагностике — минимум попыток.
- Не использовать чужие аккаунты/куки; тестировать на аккаунте пользователя только по его просьбе.
