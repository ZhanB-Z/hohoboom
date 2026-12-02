"use strict";
/* ---------- СТАРТ / ВОЛНЫ ---------- */
function reset() {
  P = { x: W / 2, y: H / 2, r: 16, a: 0, hp: 5, max: 5, cd: 0, inv: 0, step: 0, weapon: 'candy',
        dashCd: 0, dashT: 0, dvx: 0, dvy: 0, beam: null, lt: 0, bt: 0, frz: 0 };
  if (TEST_LIVES) P.hp = P.max = TEST_LIVES;
  bullets = []; enemies = []; gifts = []; orbs = []; parts = []; texts = []; rings = [];
  mines = []; eb = []; shocks = []; qspikes = []; caramels = []; blizT = 0; blizK = 0; callouts = []; flashes = []; prints = []; ice = []; streaks = []; windT = 0; dying = []; zaps = [];
  score = 0; combo = 0; comboT = 0; shake = 0; buffs = {}; kills = 0; hurtFlash = 0; nextGift = 4; overT = 0; runT = 0; maxCombo = 0; restartT = 0;
  up = {}; clearT = 0; mk = 0; mkT = 0; slowT = 0; autoSlow = 0; autoSlowCd = 0; zoom = 0; whiteFlash = 0; introE = null; introT = 0;
  if (dctx) dctx.clearRect(0, 0, W, H);
  startWave(1);
}
// ТЕКУЩИЙ ПОРЯДОК ПОЯВЛЕНИЯ МОНСТРОВ (сохранён как есть): с какой волны (from) и с каким весом (w) монстр попадает в волну.
// Боссы не здесь, а в MODES.
const SPAWN_TABLE = {
  imp:     { from: 1, w: 50 },
  ginger:  { from: 2, w: 25 },
  snowman: { from: 3, w: 12 },
  elf:     { from: 3, w: 16 },
  thrower: { from: 5, w: 10 },
};
// ТЕСТ: добавляет в первую волну снеговиков и метателей, чтобы посмотреть новую графику. Поставь false, чтобы отключить.
const TEST_WAVE1 = DEBUG ? { imp: 15, ginger: 4, snowman: 3, elf: 4, thrower: 3 } : null;   // все обычные монстры сразу, без босса (боссы только на 5-й, 10-й… волнах)
// ТЕСТ: 1-я волна — только выбранные враги, без остальных монстров: index.html?debug&first=nutcracker
// Несколько через запятую, число — через звёздочку: first=snowman*3,elf*2. Неизвестные имена пропускаются.
// Без first — обычная тестовая волна (TEST_WAVE1). Имена — ключи ENM: imp, ginger, snowman, elf, thrower, krampus, queen, nutcracker, giant.
const TEST_FIRST = DEBUG ? (new URLSearchParams(location.search).get('first') || '').split(',').flatMap(x => {
  const [t, k] = x.trim().split('*'); return ENM[t] ? Array(Math.max(1, Math.min(50, +k || 1))).fill(t) : [];
}) : [];
const TEST_LIVES = DEBUG ? 10 : 0;   // ТЕСТ: столько жизней в тестовом режиме (0 — как в игре, 5)
const KC_WIND = .7;   // длительность приседания Крампуса перед рывком, секунды (две стадии по половине)
const KC_DASH = .9, KC_DASH_SPEED = 6.5;   // рывок Крампуса: длительность (с) и во сколько раз быстрее обычного шага (≈ 420 пикселей за рывок)
function pickType(n) {
  const w = {};
  for (const k in SPAWN_TABLE) if (n >= SPAWN_TABLE[k].from) w[k] = SPAWN_TABLE[k].w;
  let tot = 0; for (const k in w) tot += w[k];
  let r = Math.random() * tot;
  for (const k in w) { r -= w[k]; if (r <= 0) return k; }
  return 'imp';
}
function startWave(n) {
  wave = n; spawnQ = [];
  const cnt = Math.round((8 + n * 5) * modeCnt(n));
  for (let i = 0; i < cnt; i++) spawnQ.push(pickType(n));
  if (n === 1 && TEST_WAVE1) for (const t in TEST_WAVE1) for (let k = 0; k < TEST_WAVE1[t]; k++) spawnQ.splice(Math.floor(rand(2, spawnQ.length + 1)), 0, t);
  if (n === 1 && TEST_FIRST.length) spawnQ = TEST_FIRST.slice();   // 1-я волна — только выбранные враги
  // боссы встают в очередь после первых ~40% монстров, следующий — через равный промежуток
  const bs = bossesAt(n);
  bs.forEach((t, k) => spawnQ.splice(Math.floor(cnt * (.4 + .5 * k / bs.length)) + k, 0, t));
  spawnT = 1.4; banner = 2.4; clearT = 0;
  surfIdx = n - 1; buildBG();   // на каждую волну своя поверхность, ёлки и раскладка декора; постоянный лёд ниже
  ice = ice.filter(p => !p.perm); spawnPonds();
  healDrops = 0; vampHeals = 0;
  if (n > 1) spawnGift(true);   // сердечко этого раунда; в 1-й волне его нет: жизни и так полные
  sfx.wave();
}
function makeEnemy(t, x, y, entered) {
  const d = ENM[t];
  const hp = d.hp * (d.hp >= 4 ? MODES[mode].hp : 1) * waveHp(wave, d.boss) * (d.boss ? 1 + .35 * Math.floor((wave - 1) / 15) : 1);
  const e = { t, x, y, r: d.r, hp, mhp: hp, sp: d.sp * (1 + Math.min(wave, SPEED_CAP_WAVE) * (d.boss ? .01 : .03)) * (d.boss ? 1 : MODES[mode].sp) * rand(.95, 1.05),
    a: 0, fl: 0, fr: 0, ph: Math.random() * 6, dash: rand(2, 4), dashT: 0, kx: 0, ky: 0, dead: false,
    v: Math.floor(Math.random() * 100), entered: !!entered, sh: rand(1, 2.2), wind: 0, sd: Math.random() < .5 ? 1 : -1, sdT: rand(2, 4),
    pat: 0, spiral: 0, spT: 0, spA: 0, st: 3, stW: 0, sm: 6, boss: !!d.boss };
  enemies.push(e);
  return e;
}
function spawnEnemy(t) {
  const m = 50, s = Math.floor(Math.random() * 4);
  let x, y;
  if (s === 0) { x = rand(0, W); y = -m; } else if (s === 1) { x = W + m; y = rand(0, H); }
  else if (s === 2) { x = rand(0, W); y = H + m; } else { x = -m; y = rand(0, H); }
  if (ENM[t].boss) {
    // босс возникает на виду, в самом дальнем от Санты углу, с кинематографичным вступлением
    const cs = [[150, 150], [W - 150, 150], [150, H - 150], [W - 150, H - 150]];
    const taken = c => enemies.some(o => o.boss && Math.hypot(o.x - c[0], o.y - c[1]) < 250) ? 1e4 : 0;   // угол, где уже стоит босс, — в последнюю очередь
    cs.sort((a, b) => Math.hypot(b[0] - P.x, b[1] - P.y) - taken(b) - Math.hypot(a[0] - P.x, a[1] - P.y) + taken(a));
    const e = makeEnemy(t, cs[0][0], cs[0][1], true);
    e.ghost = true; introE = e; introT = INTRO_T;
    sfx.bossIntro();
    return;
  }
  makeEnemy(t, x, y, false);
}
function introA() {
  if (introT <= 0) return 0;
  const p = 1 - introT / INTRO_T, a = p < .18 ? p / .18 : p > .82 ? (1 - p) / .18 : 1;
  return a * a * (3 - 2 * a);
}
function endIntro() {
  if (introE) {
    introE.ghost = false;
    addRing(introE.x, introE.y, 320, '#ff2b2b', .8); addRing(introE.x, introE.y, 180, '#fff', .5);
    burst(introE.x, introE.y, 60, ['#ff2b2b', '#6a1b9a', '#fff'], 450, .8, 5, true);
  }
  shake = 24; whiteFlash = .4; zoom = .07; sfx.bossLand();
  introE = null; introT = 0;
}
// heart = true: подарок с сердечком, по одному на раунд; в случайные подарки сердце не попадает
function spawnGift(heart = false) {
  if (heart && gifts.some(g => g.heart)) return;
  const types = Object.keys(PU);
  let tot = 0; const ws = types.map(t => { const w = t === 'heal' ? 0 : PU[t].w; tot += w; return w; });
  let r = Math.random() * tot, type = types[0];
  for (let i = 0; i < types.length; i++) { r -= ws[i]; if (r <= 0) { type = types[i]; break; } }
  if (heart) type = 'heal';
  let x, y, tries = 0;
  do { x = rand(90, W - 90); y = rand(130, H - 90); tries++; } while (Math.hypot(x - P.x, y - P.y) < 150 && tries < 20);
  const hp = Math.max(1, 3 - U('gifts'));
  gifts.push({ x, y, hp, mhp: hp, type, heart, life: heart ? 90 : 16, ph: Math.random() * 6, fl: 0, acc: 0,
    trap: !heart && Math.random() < MODES[mode].trap * (U('sniff') >= 2 ? .5 : 1),   // доля ловушек зависит от режима; Чутьё 2+: вдвое меньше
    col: GIFT_COLORS[Math.floor(Math.random() * GIFT_COLORS.length)] });
}
