"use strict";
/* ---------- УЛУЧШЕНИЯ ---------- */
// Экран выбора улучшения: ёлочные игрушки на нитках, выбранная разбивается
const PICK_DUR = .6;   // сколько секунд идёт анимация выбора
let chosen = null, uiParts = [];   // chosen: { i (номер шара, -1 при свободном выборе), u (улучшение), at }
let freePick = false, freeLeft = 0, freeBoss = 0;   // после волны с боссом: вместо 4 шаров навыки из дерева; сколько ещё выбрать; сколько было боссов
const bossPicks = nb => nb === 1 ? 2 : nb;   // один босс — 2 навыка, несколько — по навыку за каждого
const ease = t => 1 - Math.pow(1 - clamp(t, 0, 1), 3);
const easeBack = t => { t = clamp(t, 0, 1); return 1 + 2.7 * Math.pow(t - 1, 3) + 1.7 * Math.pow(t - 1, 2); };

function openUpgrade() {
  const pool = UPS.filter(u => U(u.k) < u.max);
  shuffle(pool);
  cards = pool.slice(0, 4);   // четыре улучшения на выбор
  if (!cards.length) {   // всё прокачано до максимума: вместо навыка сердце и сразу следующая волна
    if (P.hp < P.max) { P.hp++; addText(P.x, P.y - 40, '+❤', '#ff6b8a', 24); }
    startWave(wave + 1); spawnGift(); P.inv = Math.max(P.inv, 1.2); eb = []; shocks = []; return;
  }
  freeBoss = bossesAt(wave).length; freePick = freeBoss > 0; freeLeft = bossPicks(freeBoss);   // награда за боссов: свободный выбор
  state = 'upgrade'; upT = 0; chosen = null; uiParts = [];
  sfx.wave();
}
// где лежит каждая карточка: центр (cx, cy), размер R и прямоугольник для клика (x, y, w, h)
function cardRects() {
  const n = cards.length, sp = Math.min(290, (W - 60) / 4), R = Math.min(78, sp * .3);
  return cards.map((c, i) => { const cx = W / 2 + (i - (n - 1) / 2) * sp, cy = H / 2 - 20; return { cx, cy, R, x: cx - sp / 2 + 8, y: cy - R - 30, w: sp - 16, h: R * 2 + 200 }; });
}
function hovIdx() {
  if (upT < .35 || chosen) return -1;
  return cardRects().findIndex(r => mx > r.x && mx < r.x + r.w && my > r.y && my < r.y + r.h);
}
function uiBurst(x, y, n, cols, sp, life, size, shard = false, g = 0) {
  for (let i = 0; i < n; i++) {
    const a = rand(0, TAU), v = rand(.3, 1) * sp;
    uiParts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - (shard ? 150 : 0), g, life: life * rand(.6, 1), max: life,
      size: size * rand(.6, 1.3), col: cols[i % cols.length], rot: rand(0, TAU), vr: rand(-12, 12), shard });
  }
}
// клик по карточке: сначала анимация выбора, улучшение даётся по её окончании (applyUp)
function pickCard(i) {
  if (chosen || !cards[i] || upT < .35) return;
  chosen = { i, u: cards[i], at: upT };
  const r = cardRects()[i];
  // шар разбивается
  const B = BAUBLES[cards[i].b];
  uiBurst(r.cx, r.cy, 34, [B[0], B[1], '#ffd23f', '#ffffff'], 480, 1, 10, true, 900);
  uiBurst(r.cx, r.cy, 24, ['#fff', '#fff3a0'], 300, .7, 2.5);
  noise(.3, .18, 7000); tone(2300, .3, 'sine', .04, -700); tone(3100, .2, 'triangle', .02, -900, .04);
}
// свободный выбор: клик по строке в дереве навыков
function pickFree(k) {
  const u = UPS.find(q => q.k === k);
  if (chosen || upT < .35 || !u || U(k) >= u.max) return;
  chosen = { i: -1, u, at: upT };
  const r = skillLayout().rows.find(r => r.k === k);
  uiBurst(r.ix, r.y + r.h / 2, 30, [r.b.c, '#ffd23f', '#ffffff'], 380, .9, 6, true, 600);
  uiBurst(r.ix, r.y + r.h / 2, 20, ['#fff', '#fff3a0'], 260, .6, 2.5);
  tone(1500, .25, 'sine', .04, 600); tone(2200, .3, 'triangle', .025, 400, .06);
}
function applyUp(u) {
  chosen = null; uiParts = [];
  up[u.k] = U(u.k) + 1;
  if (u.k === 'hp') { P.max++; P.hp = Math.min(P.max, P.hp + 1); }
  sfx.pick();
  burst(P.x, P.y, 40, ['#ffd23f', '#fff', u.k === 'hp' ? '#ff6b8a' : '#7fe3ff'], 320, .8, 4, true);
  addRing(P.x, P.y, 140, '#ffd23f', .6);
  addText(P.x, P.y - 40, u.i + ' ' + u.n, '#ffd23f', 22);
  if (freePick && --freeLeft > 0 && UPS.some(q => U(q.k) < q.max)) { upT = .2; return; }   // награда за боссов: выбрать ещё
  state = 'play';
  startWave(wave + 1); spawnGift();
  P.inv = Math.max(P.inv, 1.2); eb = []; shocks = [];
}
function upgradeTick(dt) {
  for (const p of uiParts) { p.x += p.vx * dt; p.y += p.vy * dt; p.vy += p.g * dt; p.vx *= 1 - 1.2 * dt; p.rot += p.vr * dt; p.life -= dt; }
  uiParts = uiParts.filter(p => p.life > 0);
  if (chosen && upT - chosen.at >= PICK_DUR) applyUp(chosen.u);
}
function drawUpgrade() {
  if (freePick) drawSkills(true);
  else {
    overlay(.72);
    const L = cardRects(), hi = hovIdx();
    cards.forEach((u, i) => drawBauble(L[i], u, i, i === hi));
  }
  for (const p of uiParts) {   // осколки и искры
    ctx.save(); ctx.globalAlpha = clamp(p.life / p.max, 0, 1); ctx.translate(p.x, p.y); ctx.rotate(p.rot); ctx.fillStyle = p.col;
    ctx.beginPath();
    if (p.shard) { ctx.moveTo(-p.size, -p.size * .4); ctx.lineTo(p.size, 0); ctx.lineTo(-p.size * .3, p.size * .6); ctx.closePath(); }
    else ctx.arc(0, 0, p.size, 0, TAU);
    ctx.fill(); ctx.restore();
  }
  if (freePick) return;
  bigText(`ВОЛНА ${wave} ПРОЙДЕНА!`, H / 2 - 230, Math.min(54, W / 14), '#9ae6ff', '#9ae6ff');
  ctx.font = `20px ${FONT}`; ctx.fillStyle = '#cfe3ff'; ctx.textAlign = 'center';
  ctx.fillText('Выбери улучшение (клик или клавиши 1 / 2 / 3 / 4)   •   Tab — все навыки', W / 2, H / 2 - 190);
}
