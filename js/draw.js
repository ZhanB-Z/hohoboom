"use strict";
/* ---------- ОТРИСОВКА ---------- */
// пушистая меховая кайма из мелких кружков вдоль дуги
function fur(cx, cy, rad, a0, a1, n, sz) {
  for (let i = 0; i < n; i++) {
    const a = a0 + (a1 - a0) * i / (n - 1), x = cx + Math.cos(a) * rad, y = cy + Math.sin(a) * rad;
    const g = ctx.createRadialGradient(x - 1, y - 1, 0, x, y, sz);
    g.addColorStop(0, '#fff'); g.addColorStop(1, '#cdd9f0');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, sz, 0, TAU); ctx.fill();
  }
}
// объём для круглых тел: блик в сторону света (фонарь Санты / луна), тёмный край
function shadeBlob(e, r) {
  const dx = P.x - e.x, dy = P.y - e.y, d = Math.hypot(dx, dy) || 1, w = clamp(1 - d / 320, 0, 1);
  const hx = (dx / d * w - .6 * (1 - w)) * r * .5, hy = (dy / d * w - .6 * (1 - w)) * r * .5;
  const g = ctx.createRadialGradient(hx, hy, r * .1, 0, 0, r * 1.1);
  g.addColorStop(0, 'rgba(255,255,255,.3)'); g.addColorStop(.5, 'rgba(255,255,255,0)'); g.addColorStop(1, 'rgba(0,0,25,.5)');
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, r, 0, TAU); ctx.fill();
}

function drawSanta() {
  const p = P;
  if (p.inv > 0 && p.dashT <= 0 && Math.floor(time * 20) % 2) ctx.globalAlpha = .4;
  if (p.dashT > 0) ctx.globalAlpha = .6;
  ctx.save(); ctx.translate(p.x, p.y);
  ctx.fillStyle = 'rgba(0,0,0,.3)'; ctx.beginPath(); ctx.ellipse(2, 8, santaOK ? 38 : 20, santaOK ? 26 : 14, 0, 0, TAU); ctx.fill();
  if (buffs.shield > 0) {
    const al = buffs.shield < 3 && Math.floor(time * 8) % 2 ? .3 : .7;
    ctx.strokeStyle = `rgba(191,232,255,${al})`; ctx.lineWidth = 3;
    ctx.fillStyle = `rgba(191,232,255,${al * .2})`;
    ctx.beginPath(); ctx.arc(0, 0, santaOK ? 42 : 30, 0, TAU); ctx.fill(); ctx.stroke();
  }
  if (buffs.coal > 0) { ctx.fillStyle = 'rgba(224,160,48,.45)'; ctx.strokeStyle = 'rgba(255,210,110,.7)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(0, 0, santaOK ? 36 : 26, 0, TAU); ctx.fill(); ctx.stroke(); }
  ctx.rotate(p.a);
  if (!santaOK) {
    const sw = Math.sin(p.step) * 6;
    ctx.fillStyle = '#2b1b17';
    ctx.beginPath(); ctx.ellipse(sw, -9, 7, 5, 0, 0, TAU); ctx.ellipse(-sw, 9, 7, 5, 0, 0, TAU); ctx.fill();
  }
  // оружие (со спрайтом Санты оно торчит из его кулаков, поэтому сдвинуто вперёд)
  ctx.save(); if (santaOK) ctx.translate(34, 0);
  const wc = p.weapon === 'candy' ? '#e63946' : PU[p.weapon].c;
  if (p.weapon === 'snowball') {
    ctx.fillStyle = '#9fb4cc'; ctx.fillRect(8, -8, 26, 16); ctx.fillStyle = '#e8f2ff'; ctx.fillRect(30, -10, 10, 20);
    ctx.fillStyle = '#5a6b80'; ctx.fillRect(12, -8, 3, 16); ctx.fillRect(20, -8, 3, 16);
  } else if (p.weapon === 'laser') {
    ctx.fillStyle = '#243247'; ctx.fillRect(8, -6, 30, 12);
    ctx.fillStyle = wc; ctx.shadowColor = wc; ctx.shadowBlur = 12; ctx.fillRect(14, -2.5, 24, 5); ctx.shadowBlur = 0;
    ctx.fillStyle = '#9fe9ff'; ctx.fillRect(36, -4, 5, 8);
  } else if (p.weapon === 'mine') {
    ctx.fillStyle = '#2d5a3a'; ctx.fillRect(8, -7, 24, 14); ctx.fillStyle = '#4be37a'; ctx.fillRect(10, -5, 6, 10); ctx.fillRect(20, -5, 6, 10);
    ctx.fillStyle = '#ffd23f'; ctx.beginPath(); ctx.arc(34, 0, 5, 0, TAU); ctx.fill();
  } else {
    ctx.fillStyle = '#fff'; ctx.fillRect(8, -5, 28, 10);
    ctx.fillStyle = wc;
    for (let k = 0; k < 4; k++) ctx.fillRect(10 + k * 7, -5, 3.5, 10);
    ctx.fillStyle = '#444'; ctx.fillRect(34, -6.5, 5, 13);
  }
  ctx.restore();
  if (santaOK) {
    // готовая картинка: центр вращения в середине туловища, чуть покачивается при ходьбе
    const S = SANTA_SCALE;
    ctx.save(); ctx.rotate(p.moving ? Math.sin(p.step) * .05 : 0);
    ctx.drawImage(santaImg, -SANTA_PX * S, -SANTA_PY * S, santaImg.width * S, santaImg.height * S);
    ctx.restore();
  } else {
  // тело: объёмный красный тулуп
  const bsg = ctx.createRadialGradient(-6, -8, 2, 0, 0, 24);
  bsg.addColorStop(0, '#ff5a52'); bsg.addColorStop(.55, '#d11a22'); bsg.addColorStop(1, '#6e0a12');
  ctx.fillStyle = bsg; ctx.beginPath(); ctx.ellipse(0, 0, 16, 20, 0, 0, TAU); ctx.fill();
  ctx.fillStyle = '#1b1b1f'; ctx.fillRect(-3, -19, 5, 38);
  ctx.fillStyle = 'rgba(255,255,255,.12)'; ctx.fillRect(-3, -19, 2, 38);
  const bk = ctx.createLinearGradient(-4, -4, 3, 4); bk.addColorStop(0, '#fff2a0'); bk.addColorStop(.5, '#ffd23f'); bk.addColorStop(1, '#a87c00');
  ctx.fillStyle = bk; ctx.fillRect(-4, -4, 7, 8);
  fur(0, 0, 18, -1.25, 1.25, 11, 3.6);
  // руки в рукавицах
  ctx.fillStyle = '#b3131a'; ctx.beginPath(); ctx.arc(14, -10, 6, 0, TAU); ctx.arc(20, 9, 6, 0, TAU); ctx.fill();
  ctx.fillStyle = '#f2f6ff'; ctx.beginPath(); ctx.arc(19, -9, 4.5, 0, TAU); ctx.arc(25, 8, 4.5, 0, TAU); ctx.fill();
  // голова
  const hg = ctx.createRadialGradient(1, -3, 1, 3, 0, 11); hg.addColorStop(0, '#ffe6cc'); hg.addColorStop(1, '#e8a77e');
  ctx.fillStyle = hg; ctx.beginPath(); ctx.arc(3, 0, 10, 0, TAU); ctx.fill();
  ctx.fillStyle = 'rgba(255,120,120,.5)'; ctx.beginPath(); ctx.arc(9, -6, 2.5, 0, TAU); ctx.arc(9, 6, 2.5, 0, TAU); ctx.fill();
  // борода пушистая
  ctx.fillStyle = '#fff';
  for (const [bx, by, br] of [[8, 0, 7.5], [10, -4, 5], [10, 4, 5], [6, -6, 4.5], [6, 6, 4.5], [13, 0, 4]]) { ctx.beginPath(); ctx.arc(bx, by, br, 0, TAU); ctx.fill(); }
  ctx.fillStyle = 'rgba(150,175,215,.35)'; ctx.beginPath(); ctx.arc(10, 3, 5, 0, TAU); ctx.fill();
  ctx.fillStyle = '#ff9aa2'; ctx.beginPath(); ctx.arc(15, 0, 2.4, 0, TAU); ctx.fill();
  // шапка
  const cg = ctx.createRadialGradient(-5, -4, 1, -2, 0, 12); cg.addColorStop(0, '#ff5a52'); cg.addColorStop(.6, '#c4161c'); cg.addColorStop(1, '#7a0c13');
  ctx.fillStyle = cg; ctx.beginPath(); ctx.arc(-2, 0, 10.5, 0, TAU); ctx.fill();
  fur(-2, 0, 10, -1.45, 1.45, 8, 3);
  const pb = Math.sin(time * 8) * 2;
  ctx.fillStyle = '#b3131a'; ctx.beginPath(); ctx.arc(-11, 3 + pb, 5, 0, TAU); ctx.fill();
  const pg = ctx.createRadialGradient(-17, 3 + pb, 0, -16, 5 + pb, 6); pg.addColorStop(0, '#fff'); pg.addColorStop(1, '#c9d6ee');
  ctx.fillStyle = pg; ctx.beginPath(); ctx.arc(-16, 5 + pb, 5, 0, TAU); ctx.fill();
  }
  ctx.restore(); ctx.globalAlpha = 1;
  if (p.frz > 0) {   // заморожен: ледяная глыба вокруг, тает к концу
    const k = Math.min(1, p.frz / QUEEN.freeze * 1.5);
    ctx.save(); ctx.translate(p.x, p.y); ctx.globalAlpha = k;
    ctx.fillStyle = 'rgba(150,215,255,.45)'; ctx.strokeStyle = 'rgba(230,248,255,.95)'; ctx.lineWidth = 2.5;
    ctx.beginPath();
    for (let i = 0; i < 8; i++) { const a = i / 8 * TAU + .2, R = (i % 2 ? 40 : 48); ctx.lineTo(Math.cos(a) * R, Math.sin(a) * R); }
    ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-18, -26); ctx.lineTo(-4, -8); ctx.moveTo(14, -24); ctx.lineTo(24, 2); ctx.stroke();   // блики на льду
    ctx.restore(); ctx.globalAlpha = 1;
  }
  // индикатор рывка
  if (p.dashCd > 0) {
    const full = 1.6 * (1 - .2 * U('dash'));
    ctx.fillStyle = 'rgba(0,0,0,.5)'; ctx.fillRect(p.x - 16, p.y + 26, 32, 4);
    ctx.fillStyle = '#9ae6ff'; ctx.fillRect(p.x - 16, p.y + 26, 32 * (1 - p.dashCd / full), 4);
  }
}

let dying = [];
function drawDying() {
  for (const d of dying) {
    const k = d.t / .18, sc = d.spr.s * (.55 + .45 * k);   // сжимается до 55% и гаснет
    ctx.save(); ctx.globalAlpha = k; ctx.translate(d.x, d.y); ctx.rotate(d.a); ctx.scale(1 + (1 - k) * .25, 1);
    ctx.drawImage(d.spr.img, -d.spr.px * sc, -d.spr.py * sc, d.spr.img.width * sc, d.spr.img.height * sc);
    ctx.restore();
  }
}
// Платье Королевы. Картинка делится на треугольники веером вокруг головы. Каждая точка подола чуть
// смещается: по краю бегут медленные волны, а при движении задний край тянется назад шлейфом, передний
// чуть поджимается. Голова в центре веера стоит на месте. Соседние треугольники делят общие вершины,
// поэтому щелей между ними нет. vx, vy — скорость в системе картинки (уже повёрнутой).
const DRESS_N = 24;
function drawDress(img, px, py, s, e, vx, vy) {
  const R = Math.hypot(Math.max(px, img.width - px), Math.max(py, img.height - py)) + 4;
  const vk = clamp(Math.hypot(vx, vy) / 80, 0, 1), va = Math.atan2(vy, vx), ph = e.v;
  const vert = [];
  for (let i = 0; i <= DRESS_N; i++) {
    const th = i / DRESS_N * TAU, c = Math.cos(th - va);
    // шлейф захватывает не только самый задний край, но и бока — так он шире
    const back = vk * clamp((.35 - c) / 1.35, 0, 1), front = vk * Math.max(0, c);
    const rot = Math.sin(time * 2.2 + ph - th * 3) * (.03 + .03 * vk) + Math.sin(th - va) * back * .1;
    const k = 1 + back * .26 - front * .05 + Math.sin(time * 3.1 + ph + th * 2) * .022;
    vert.push([px + Math.cos(th) * R, py + Math.sin(th) * R, Math.cos(th + rot) * R * s * k, Math.sin(th + rot) * R * s * k]);
  }
  for (let i = 0; i < DRESS_N; i++) {
    const [s1x, s1y, d1x, d1y] = vert[i], [s2x, s2y, d2x, d2y] = vert[i + 1];
    // линейное преобразование: исходный треугольник (голова, 1, 2) → новый (0, d1, d2)
    const u1x = s1x - px, u1y = s1y - py, u2x = s2x - px, u2y = s2y - py, det = u1x * u2y - u2x * u1y;
    const a = (d1x * u2y - d2x * u1y) / det, c = (d2x * u1x - d1x * u2x) / det;
    const b = (d1y * u2y - d2y * u1y) / det, d = (d2y * u1x - d1y * u2x) / det;
    ctx.save();
    // треугольник чуть шире (на полградуса и пару пикселей), чтобы на стыках не было волосяных линий
    const ex = 1.03, gx = (d1x + d2x) / 3, gy = (d1y + d2y) / 3;
    ctx.beginPath(); ctx.moveTo(-gx * .03, -gy * .03);
    ctx.lineTo(gx + (d1x - gx) * ex, gy + (d1y - gy) * ex); ctx.lineTo(gx + (d2x - gx) * ex, gy + (d2y - gy) * ex);
    ctx.closePath(); ctx.clip();
    ctx.transform(a, b, c, d, -(a * px + c * py), -(b * px + d * py));
    ctx.drawImage(img, 0, 0);
    ctx.restore();
  }
}
const SNOWY = { giant: 1, snowman: 1, thrower: 1 };   // снеговики: при попадании вместо вспышки летят комья снега (snowChips)
const HIT_FLASH = { giant: 'rgba(0,0,0,0)', snowman: 'rgba(0,0,0,0)', thrower: 'rgba(0,0,0,0)' };   // цвет вспышки при попадании (кого нет — белая)
function drawEnemy(e) {
  if (e.hid) return;   // Королева в телепорте
  const r = e.r, wob = Math.sin(e.ph), spr = enemySprite(e);
  ctx.save(); ctx.translate(e.x, e.y);
  if (e.ghost) {   // проявляется из тьмы
    const k = clamp(1 - introT / INTRO_T, 0, 1), sc = .6 + .4 * clamp(k * 1.3, 0, 1);
    ctx.globalAlpha = clamp(k * 1.4, .1, 1); ctx.scale(sc, sc);
  }
  if (e.appT > 0) { const k = e.appT / QUEEN.appear; ctx.globalAlpha = 1 - k * .8; ctx.scale(1 + k * .6, 1 + k * .6); }   // Королева проявляется из вихря
  if (e.tp === 'spin' && e.tpT < .25) { const k = e.tpT / .25; ctx.globalAlpha = k; ctx.scale(.3 + .7 * k, .3 + .7 * k); }   // и сжимается, исчезая
  {   // тень падает от фонаря Санты: чем дальше, тем длиннее
    const sx = e.x - P.x, sy = e.y - P.y, sd = Math.hypot(sx, sy) || 1, off = clamp(sd * .05, 5, 18);
    ctx.save(); ctx.translate(sx / sd * off, sy / sd * off + r * .3); ctx.rotate(Math.atan2(sy, sx));
    ctx.fillStyle = 'rgba(0,0,10,.32)'; ctx.beginPath(); ctx.ellipse(0, 0, r * (1.05 + off * .03), r * .8, 0, 0, TAU); ctx.fill();
    ctx.restore();
  }
  if (e.fr > 0) drawFrostGround(e, r);
  if (e.t === 'nutcracker' && e.stW > 0) {
    const k = 1 - e.stW / .9;
    ctx.fillStyle = `rgba(255,60,60,${.15 + k * .25})`; ctx.strokeStyle = 'rgba(255,90,90,.8)'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(0, 0, r + 20 + k * 50, 0, TAU); ctx.fill(); ctx.stroke();
  }
  if (e.t === 'queen') {
    ctx.globalCompositeOperation = 'lighter';
    const ga = .38 + .14 * Math.sin(time * 2.3 + e.v);   // свечение медленно дышит
    const g = ctx.createRadialGradient(0, 0, 5, 0, 0, r * 2.2); g.addColorStop(0, `rgba(120,220,255,${ga})`); g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, r * 2.2, 0, TAU); ctx.fill();
    ctx.globalCompositeOperation = 'source-over';
  }
  const qs = spr && e.t === 'queen';
  if (!qs) ctx.rotate(e.a);   // остальные смотрят на Санту сразу
  if (qs) {
    // Королева: не переваливается, а парит; клонится в сторону, куда плывёт
    const fa = e.fa ?? e.a, vx = (e.ivx || 0) + e.kx * .3, vy = (e.ivy || 0) + e.ky * .3;
    const side = clamp((Math.cos(fa) * vy - Math.sin(fa) * vx) / 90, -1, 1);   // >0 — плывёт вправо от взгляда
    ctx.rotate(fa + side * .12);
    const fl = 1 + .018 * Math.sin(time * 1.7 + e.v); ctx.scale(fl, fl);
    const ca = Math.cos(-(fa + side * .12)), sa = Math.sin(-(fa + side * .12)), lvx = vx * ca - vy * sa, lvy = vx * sa + vy * ca;
    const ga = ctx.globalAlpha, rk = spr.rage && spr.rage.every(p => p.ok) ? e.rgK || 0 : 0, ak = spr.aimOK ? e.aimK || 0 : 0;
    if (rk < 1) {   // обычная поза и замах перетекают друг в друга за 0,2 с
      if (ak < 1) { ctx.globalAlpha = ga * (1 - rk) * (1 - ak); drawDress(spr.img, spr.px, spr.py, spr.s, e, lvx, lvy); }
      if (ak > 0) { ctx.globalAlpha = ga * (1 - rk) * ak; drawDress(spr.aimImg, spr.aimPx, spr.aimPy, spr.aimS || spr.s, e, lvx, lvy); }
    }
    if (rk > 0) {   // ярость и вихрь: вращение, два кадра перетекают
      ctx.save(); ctx.rotate(e.tp === 'spin' ? e.spinA : time * 1.3);
      const w = .5 + .5 * Math.sin(time * 4);
      for (const [p, al] of [[spr.rage[0], 1], [spr.rage[1], w]]) {
        ctx.globalAlpha = ga * rk * al;
        ctx.drawImage(p.img, -p.px * p.s, -p.py * p.s, p.img.width * p.s, p.img.height * p.s);
      }
      ctx.restore();
    }
    ctx.globalAlpha = ga;
    if (rk > .5 && e.wind > 0) {   // в ярости перед выстрелом сжимается светлое кольцо
      ctx.strokeStyle = 'rgba(160,240,255,.9)'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(0, 0, r * 2.4 - (1 - e.wind / .7) * r, 0, TAU); ctx.stroke();
    }
  } else if (spr) {
    // готовая картинка; при беге чуть покачивается и «дышит»
    ctx.save(); ctx.rotate(wob * .07); ctx.scale(1 + Math.sin(e.ph * 2) * .03, 1 - Math.sin(e.ph * 2) * .03);
    const kp = spr.prep && e.cwind > 0 ? spr.prep[e.cwind > KC_WIND / 2 ? 0 : 1] : null;   // Крампус готовится к рывку: две стадии приседания
    const aimOn = spr.aimOK && (e.wind > 0 || e.aimHold > 0 || e.dashT > 0 || e.stW > 0);   // stW: Щелкунчик замахнулся для удара о землю   // вторая поза: прицеливание/бросок (+ чуть после) или рывок Крампуса
    // у каждой позы свой масштаб и центр, чтобы тело не меняло размер при переключении
    const pose = kp && kp.ok ? kp
      : aimOn ? { img: spr.aimImg, px: spr.aimPx, py: spr.aimPy, s: spr.aimS || spr.s, rot: spr.aimRot }
      : { img: spr.img, px: spr.px, py: spr.py, s: spr.s };
    if (e.t === 'giant') {   // великан: ледяное свечение вокруг; в замахе вьюги — вихрь снега; размер тает вместе с e.r
      const gk = e.r / ENM.giant.r; ctx.scale(gk, gk);
      const wk = e.bzW > 0 ? 1 - e.bzW / GIANT.bliz.wind : 0, R = ENM.giant.r * (1.5 + wk * .8);
      const g = ctx.createRadialGradient(0, 0, ENM.giant.r * .6, 0, 0, R); g.addColorStop(0, `rgba(170,225,255,${.35 + wk * .4})`); g.addColorStop(1, 'rgba(170,225,255,0)');
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, R, 0, TAU); ctx.fill();
      if (wk > 0) { ctx.strokeStyle = `rgba(255,255,255,${.4 + wk * .5})`; ctx.lineWidth = 4; for (let k = 0; k < 3; k++) { ctx.beginPath(); ctx.arc(0, 0, R * (.7 + k * .12), time * 6 + k * 2, time * 6 + k * 2 + 2.2); ctx.stroke(); } }
    }
    if (pose.rot) ctx.rotate(pose.rot);
    ctx.drawImage(pose.img, -pose.px * pose.s, -pose.py * pose.s, pose.img.width * pose.s, pose.img.height * pose.s);
    ctx.restore();
  } else if (e.t === 'imp') {
    ctx.fillStyle = '#3f9a3f'; ctx.beginPath(); ctx.ellipse(wob * 3, -r * .7, 5, 4, 0, 0, TAU); ctx.ellipse(-wob * 3, r * .7, 5, 4, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = ENM.imp.col; ctx.beginPath(); ctx.arc(0, 0, r, 0, TAU); ctx.fill();
    ctx.beginPath(); ctx.moveTo(-2, -r * .7); ctx.lineTo(-9, -r * 1.5); ctx.lineTo(4, -r * .9); ctx.moveTo(-2, r * .7); ctx.lineTo(-9, r * 1.5); ctx.lineTo(4, r * .9); ctx.fill();
    ctx.fillStyle = '#ff2b2b'; ctx.beginPath(); ctx.arc(r * .45, -r * .35, 2.6, 0, TAU); ctx.arc(r * .45, r * .35, 2.6, 0, TAU); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.fillRect(r * .75, -3, 3, 6);
  } else if (e.t === 'ginger') {
    ctx.fillStyle = '#9a6030'; ctx.fillRect(r * .3, -r * 1.1, r * 1.0, 5); ctx.fillRect(r * .3, r * 1.1 - 5, r * 1.0, 5);
    ctx.fillStyle = ENM.ginger.col; ctx.beginPath(); ctx.arc(-2, 0, r, 0, TAU); ctx.fill();
    ctx.beginPath(); ctx.arc(r * .55, 0, r * .62, 0, TAU); ctx.fill();
    ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; ctx.beginPath();
    for (let k = -3; k <= 3; k++) ctx.lineTo(-r * .6 + (k % 2 ? 3 : -3), k * 3.5);
    ctx.stroke();
    ctx.fillStyle = '#e63946'; ctx.beginPath(); ctx.arc(-4, -5, 2.4, 0, TAU); ctx.arc(-4, 5, 2.4, 0, TAU); ctx.fill();
    ctx.fillStyle = '#222'; ctx.beginPath(); ctx.arc(r * .85, -3.5, 1.8, 0, TAU); ctx.arc(r * .85, 3.5, 1.8, 0, TAU); ctx.fill();
  } else if (e.t === 'snowman' || e.t === 'thrower') {
    const th = e.t === 'thrower';
    ctx.strokeStyle = '#6b4a2b'; ctx.lineWidth = 3; ctx.beginPath();
    ctx.moveTo(0, -r * .8); ctx.lineTo(r * .6 + wob * 3, -r * 1.5); ctx.moveTo(0, r * .8); ctx.lineTo(r * .6 - wob * 3, r * 1.5); ctx.stroke();
    ctx.fillStyle = ENM[e.t].col; ctx.beginPath(); ctx.arc(-4, 0, r, 0, TAU); ctx.fill();
    ctx.fillStyle = '#e4eefc'; ctx.beginPath(); ctx.arc(r * .35, 0, r * .68, 0, TAU); ctx.fill();
    ctx.fillStyle = th ? '#1e5a3a' : '#16161c'; ctx.beginPath(); ctx.arc(r * .1, 0, r * .45, 0, TAU); ctx.fill();
    ctx.fillStyle = '#c4161c'; ctx.beginPath(); ctx.arc(r * .1, 0, r * .45, 0, TAU); ctx.arc(r * .1, 0, r * .28, 0, TAU, true); ctx.fill();
    ctx.fillStyle = '#ff8c1a'; ctx.beginPath(); ctx.moveTo(r * .75, -3); ctx.lineTo(r * 1.35, 0); ctx.lineTo(r * .75, 3); ctx.fill();
    ctx.fillStyle = '#ff2b2b'; ctx.beginPath(); ctx.arc(r * .6, -r * .3, 2.3, 0, TAU); ctx.arc(r * .6, r * .3, 2.3, 0, TAU); ctx.fill();
    if (th) {
      const k = e.wind > 0 ? 1 - e.wind / .5 : 0;
      ctx.fillStyle = '#fff'; ctx.strokeStyle = '#bcd'; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.arc(r * 1.2, 0, 5 + k * 7, 0, TAU); ctx.fill(); ctx.stroke();
    }
  } else if (e.t === 'elf') {
    ctx.fillStyle = '#1f6b41'; ctx.beginPath(); ctx.ellipse(wob * 3, -r * .7, 4, 3.5, 0, 0, TAU); ctx.ellipse(-wob * 3, r * .7, 4, 3.5, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = ENM.elf.col; ctx.beginPath(); ctx.arc(0, 0, r, 0, TAU); ctx.fill();
    ctx.fillStyle = '#f2c9a0'; ctx.beginPath(); ctx.arc(r * .35, 0, r * .55, 0, TAU); ctx.fill();
    ctx.beginPath(); ctx.moveTo(r * .2, -r * .5); ctx.lineTo(r * .05, -r * 1.25); ctx.lineTo(r * .6, -r * .6); ctx.moveTo(r * .2, r * .5); ctx.lineTo(r * .05, r * 1.25); ctx.lineTo(r * .6, r * .6); ctx.fill();
    ctx.fillStyle = '#d11a22'; ctx.beginPath(); ctx.moveTo(-r * .2, -r * .5); ctx.lineTo(-r * 1.5, 0); ctx.lineTo(-r * .2, r * .5); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(-r * 1.5, 0, 3, 0, TAU); ctx.fill();
    const draw = e.wind > 0 ? 6 : 0;
    ctx.strokeStyle = '#7a4a1e'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(r * .9 - draw * .3, 0, r * .95, -1.2, 1.2); ctx.stroke();
    ctx.strokeStyle = '#eee'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(r * .9 + Math.cos(1.2) * r * .95 - draw * .3, Math.sin(1.2) * r * .95); ctx.lineTo(r * .9 - draw - r * .4, 0); ctx.lineTo(r * .9 + Math.cos(1.2) * r * .95 - draw * .3, -Math.sin(1.2) * r * .95); ctx.stroke();
    ctx.fillStyle = '#ff2b2b'; ctx.beginPath(); ctx.arc(r * .55, -3, 1.8, 0, TAU); ctx.arc(r * .55, 3, 1.8, 0, TAU); ctx.fill();
  } else if (e.t === 'queen') {
    const bob = Math.sin(time * 3) * 2;
    ctx.fillStyle = 'rgba(190,240,255,.85)'; ctx.beginPath(); ctx.ellipse(-4, 0, r * 1.25, r * 1.1, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = '#6fc3e6'; ctx.beginPath(); ctx.arc(0, 0, r * .85, 0, TAU); ctx.fill();
    ctx.strokeStyle = '#e6fbff'; ctx.lineWidth = 2;
    for (let k = 0; k < 6; k++) { const a = k / 6 * TAU + time; ctx.beginPath(); ctx.moveTo(Math.cos(a) * 6, Math.sin(a) * 6); ctx.lineTo(Math.cos(a) * r * .8, Math.sin(a) * r * .8); ctx.stroke(); }
    ctx.fillStyle = '#f4dcc8'; ctx.beginPath(); ctx.arc(r * .35 + bob * .2, 0, r * .45, 0, TAU); ctx.fill();
    ctx.fillStyle = '#e8fbff'; ctx.shadowColor = '#7fe3ff'; ctx.shadowBlur = 12;
    for (let k = -3; k <= 3; k++) { const a = k * .38; ctx.beginPath(); ctx.moveTo(Math.cos(a) * r * .5 + 4, Math.sin(a) * r * .5); ctx.lineTo(Math.cos(a) * r * 1.15 + 4, Math.sin(a) * r * 1.15); ctx.lineTo(Math.cos(a + .17) * r * .5 + 4, Math.sin(a + .17) * r * .5); ctx.fill(); }
    ctx.shadowBlur = 0;
    ctx.fillStyle = '#00cfff'; ctx.beginPath(); ctx.arc(r * .62, -4, 2.4, 0, TAU); ctx.arc(r * .62, 4, 2.4, 0, TAU); ctx.fill();
    if (e.wind > 0) { ctx.strokeStyle = 'rgba(160,240,255,.9)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(0, 0, r + 8 + (1 - e.wind / .7) * 14, 0, TAU); ctx.stroke(); }
  } else if (e.t === 'giant') {
    const up = e.bzW > 0 ? 1 : 0, sw = Math.sin(e.ph * .6) * 4;
    ctx.strokeStyle = '#5a3a20'; ctx.lineWidth = 6; ctx.lineCap = 'round';   // руки-ветки; в замахе вьюги подняты в стороны
    for (const sd of [-1, 1]) {
      const ax = up ? -r * .1 : r * .55 + sw * sd, ay = sd * (up ? r * 1.9 : r * 1.55);
      ctx.beginPath(); ctx.moveTo(0, sd * r * .7); ctx.lineTo(ax, ay); ctx.lineTo(ax + r * .25, ay + sd * r * .2); ctx.moveTo(ax * .6, ay * .8); ctx.lineTo(ax * .6 + r * .3, ay * .8 - sd * r * .1); ctx.stroke();
      ctx.fillStyle = '#c4161c'; ctx.beginPath(); ctx.arc(ax, ay, 8, 0, TAU); ctx.fill();   // варежки
    }
    const sn = (x, rr, c1, c2) => { const g = ctx.createRadialGradient(x - rr * .3, -rr * .3, rr * .1, x, 0, rr); g.addColorStop(0, '#ffffff'); g.addColorStop(.7, c1); g.addColorStop(1, c2); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, 0, rr, 0, TAU); ctx.fill(); };
    sn(-r * .15, r, '#e8f1fc', '#9fb6d6');
    ctx.strokeStyle = 'rgba(120,150,190,.6)'; ctx.lineWidth = 2;   // трещины на нижнем коме, больше по мере отколов
    for (let k = 0; k < (e.spl || 0) * 2 + 1; k++) { const a = k * 2.1 + 1; ctx.beginPath(); ctx.moveTo(Math.cos(a) * r * .5 - r * .15, Math.sin(a) * r * .5); ctx.lineTo(Math.cos(a + .2) * r * .95 - r * .15, Math.sin(a + .2) * r * .95); ctx.stroke(); }
    sn(r * .3, r * .7, '#eef5ff', '#a8bfdc');
    ctx.fillStyle = '#c4161c'; ctx.beginPath(); ctx.arc(r * .3, 0, r * .55, -1.3, 1.3); ctx.arc(r * .3, 0, r * .42, 1.3, -1.3, true); ctx.fill();   // шарф
    sn(r * .62, r * .45, '#f4f8ff', '#b0c6e0');
    ctx.fillStyle = '#16161c'; ctx.beginPath(); ctx.arc(r * .55, 0, r * .36, 0, TAU); ctx.fill();   // цилиндр сверху
    ctx.strokeStyle = '#c4161c'; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(r * .55, 0, r * .3, 0, TAU); ctx.stroke();
    ctx.fillStyle = '#ff8c1a'; ctx.beginPath(); ctx.moveTo(r * .95, -5); ctx.lineTo(r * 1.45, 0); ctx.lineTo(r * .95, 5); ctx.fill();   // морковка
    ctx.fillStyle = '#ff2b2b'; ctx.shadowColor = '#ff2b2b'; ctx.shadowBlur = 8;
    ctx.beginPath(); ctx.arc(r * .88, -r * .2, 3.2, 0, TAU); ctx.arc(r * .88, r * .2, 3.2, 0, TAU); ctx.fill(); ctx.shadowBlur = 0;
  } else if (e.t === 'nutcracker') {
    ctx.fillStyle = '#7a0e14'; ctx.fillRect(r * .2, -r * 1.25, r * 1.1, 8); ctx.fillRect(r * .2, r * 1.25 - 8, r * 1.1, 8);
    ctx.fillStyle = ENM.nutcracker.col; ctx.beginPath(); ctx.ellipse(-2, 0, r * 1.05, r * 1.2, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = '#ffd23f'; ctx.beginPath(); ctx.arc(-4, -r * .95, 7, 0, TAU); ctx.arc(-4, r * .95, 7, 0, TAU); ctx.fill();
    ctx.fillRect(-8, -3, 5, 6); ctx.beginPath(); ctx.arc(-10, -8, 3, 0, TAU); ctx.arc(-10, 8, 3, 0, TAU); ctx.fill();
    ctx.fillStyle = '#f2c9a0'; ctx.beginPath(); ctx.arc(r * .45, 0, r * .55, 0, TAU); ctx.fill();
    const jaw = Math.abs(Math.sin(e.ph * .5)) * 5 + (e.stW > 0 ? 8 : 0);
    ctx.fillStyle = '#fff'; ctx.fillRect(r * .75, -jaw - 2, 9, 4); ctx.fillRect(r * .75, jaw - 2, 9, 4);
    ctx.fillStyle = '#16161c'; ctx.beginPath(); ctx.arc(r * .1, 0, r * .52, 0, TAU); ctx.fill();
    ctx.fillStyle = '#ffd23f'; ctx.beginPath(); ctx.arc(r * .1, 0, r * .52, 0, TAU); ctx.arc(r * .1, 0, r * .38, 0, TAU, true); ctx.fill();
    ctx.fillStyle = '#ff2b2b'; ctx.beginPath(); ctx.arc(r * .62, -5, 2.5, 0, TAU); ctx.arc(r * .62, 5, 2.5, 0, TAU); ctx.fill();
  } else {
    ctx.fillStyle = '#2a1530'; ctx.beginPath(); ctx.ellipse(0, 0, r * 1.05, r * 1.2, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = ENM.krampus.col; ctx.beginPath(); ctx.arc(0, 0, r, 0, TAU); ctx.fill();
    ctx.strokeStyle = '#6a3a6e'; ctx.lineWidth = 3; ctx.beginPath();
    for (let k = 0; k < 8; k++) { const a = k / 8 * TAU; ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r); ctx.lineTo(Math.cos(a) * (r + 8), Math.sin(a) * (r + 8)); }
    ctx.stroke();
    ctx.fillStyle = '#4a2a50'; ctx.beginPath(); ctx.arc(r * .5, 0, r * .6, 0, TAU); ctx.fill();
    ctx.strokeStyle = '#efe6cf'; ctx.lineWidth = 6; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(r * .4, -r * .45); ctx.quadraticCurveTo(r * 1.1, -r * 1.2, r * 1.6, -r * .6);
    ctx.moveTo(r * .4, r * .45); ctx.quadraticCurveTo(r * 1.1, r * 1.2, r * 1.6, r * .6); ctx.stroke(); ctx.lineCap = 'butt';
    ctx.fillStyle = '#ff2b2b'; ctx.shadowColor = '#ff2b2b'; ctx.shadowBlur = 10;
    ctx.beginPath(); ctx.arc(r * .75, -r * .22, 3.5, 0, TAU); ctx.arc(r * .75, r * .22, 3.5, 0, TAU); ctx.fill(); ctx.shadowBlur = 0;
    if (e.dashT > 0) { ctx.strokeStyle = 'rgba(255,60,60,.8)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(0, 0, r + 6, 0, TAU); ctx.stroke(); }
  }
  if (!spr) { ctx.rotate(-e.a); shadeBlob(e, r); ctx.rotate(e.a); }
  // вспышка от попадания: белая; у белого великана её не видно — у него вместо неё отлетают комья снега (snowChips)
  if (e.fl > 0) { ctx.fillStyle = HIT_FLASH[e.t] || 'rgba(255,255,255,.7)'; ctx.beginPath(); ctx.arc(0, 0, r + 2, 0, TAU); ctx.fill(); }
  if (e.fr > 0) drawIceCube(e, r);   // заморозка: враг в ледяном кубе
  ctx.restore();
  if (e.t === 'elf' && e.wind > 0) {
    ctx.strokeStyle = `rgba(255,70,70,${.3 + (1 - e.wind / .5) * .5})`; ctx.lineWidth = 1.5; ctx.setLineDash([6, 6]);
    ctx.beginPath(); ctx.moveTo(e.x, e.y); ctx.lineTo(e.x + Math.cos(e.a) * 700, e.y + Math.sin(e.a) * 700); ctx.stroke(); ctx.setLineDash([]);
  }
  if (e.hp < e.mhp && e.mhp > 1 && !e.boss) {
    const w = r * 2;
    ctx.fillStyle = 'rgba(0,0,0,.6)'; ctx.fillRect(e.x - w / 2, e.y - r - 12, w, 5);
    ctx.fillStyle = '#ff4d5a'; ctx.fillRect(e.x - w / 2, e.y - r - 12, w * Math.max(0, e.hp / e.mhp), 5);
  }
}

function drawGift(g) {
  if (g.life < 3 && Math.floor(time * 8) % 2) return;
  const bob = Math.sin(time * 3 + g.ph) * 3;
  ctx.save(); ctx.translate(g.x, g.y);
  const glow = ctx.createRadialGradient(0, 0, 4, 0, 0, 48);
  glow.addColorStop(0, `hsla(${(time * 120 + g.ph * 60) % 360},100%,70%,.45)`); glow.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = glow; ctx.beginPath(); ctx.arc(0, 0, 48, 0, TAU); ctx.fill();
  const marked = g.trap && U('sniff') >= 1 && U('sniff') < 3;   // Чутьё 1–2: ловушка видна — красное мерцание и череп
  if (marked) { const k = .5 + .5 * Math.sin(time * 6 + g.ph); ctx.fillStyle = `rgba(255,40,40,${.25 + .25 * k})`; ctx.beginPath(); ctx.arc(0, 0, 34 + k * 6, 0, TAU); ctx.fill(); }
  ctx.fillStyle = 'rgba(0,0,0,.3)'; ctx.beginPath(); ctx.ellipse(2, 22, 20, 8, 0, 0, TAU); ctx.fill();
  ctx.translate(0, bob); ctx.rotate(Math.sin(time * 2 + g.ph) * .08);
  if (g.fl > 0) ctx.scale(1.15, 1.15);
  ctx.fillStyle = g.fl > 0 ? '#fff' : g.col; ctx.beginPath(); ctx.roundRect(-18, -18, 36, 36, 5); ctx.fill();
  ctx.fillStyle = '#ffd23f'; ctx.fillRect(-4, -18, 8, 36); ctx.fillRect(-18, -4, 36, 8);
  ctx.beginPath(); ctx.ellipse(-7, -21, 8, 5, -.5, 0, TAU); ctx.ellipse(7, -21, 8, 5, .5, 0, TAU); ctx.fill();
  ctx.fillStyle = '#e6b800'; ctx.beginPath(); ctx.arc(0, -19, 3.5, 0, TAU); ctx.fill();
  ctx.font = `bold 13px ${FONT}`; ctx.textAlign = 'center'; ctx.fillStyle = 'rgba(255,255,255,.9)';
  ctx.fillText('?', -11, 11); ctx.fillText('?', 11, -7);
  ctx.restore();
  if (g.trap && U('sniff') >= 1 && U('sniff') < 3) { ctx.font = '22px sans-serif'; ctx.textAlign = 'center'; ctx.fillStyle = '#fff'; ctx.fillText('☠️', g.x, g.y - 40 + Math.sin(time * 4 + g.ph) * 3); }
  if (g.heart) { ctx.font = '22px sans-serif'; ctx.textAlign = 'center'; ctx.fillStyle = '#fff'; ctx.fillText('❤️', g.x, g.y - 40 + Math.sin(time * 4) * 3); }
  for (let i = 0; i < g.mhp; i++) { ctx.fillStyle = i < g.hp ? '#ffd23f' : 'rgba(255,255,255,.2)'; ctx.beginPath(); ctx.arc(g.x - (g.mhp - 1) * 5 + i * 10, g.y + 34, 3, 0, TAU); ctx.fill(); }
}

function drawOrb(o) {
  if (o.life < 3 && Math.floor(time * 10) % 2) return;
  const d = PU[o.type], bob = Math.sin(o.ph) * 3;
  ctx.save(); ctx.translate(o.x, o.y + bob);
  const g = ctx.createRadialGradient(0, 0, 4, 0, 0, 30);
  g.addColorStop(0, d.c); g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.globalAlpha = .55; ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, 30, 0, TAU); ctx.fill(); ctx.globalAlpha = 1;
  ctx.fillStyle = 'rgba(10,18,40,.85)'; ctx.strokeStyle = d.c; ctx.lineWidth = d.weapon ? 4 : 3;
  ctx.beginPath(); ctx.arc(0, 0, d.weapon ? 17 : 15, 0, TAU); ctx.fill(); ctx.stroke();
  ctx.font = '19px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = '#fff';
  ctx.fillText(d.i, 0, 1);
  ctx.restore();
}

function drawBullet(b) {
  ctx.save(); ctx.translate(b.x, b.y); ctx.rotate(b.a);
  if (b.gren) {
    ctx.fillStyle = 'rgba(0,0,0,.25)'; ctx.beginPath(); ctx.ellipse(2, 8, 8, 4, 0, 0, TAU); ctx.fill();
    ctx.rotate(-b.a);   // вращение снежка не зависит от направления полёта
    if (!drawSnowSprite(29, (b.x + b.y) * .06)) {
      ctx.fillStyle = '#fff'; ctx.strokeStyle = '#9fc4e8'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(0, -2, 9, 0, TAU); ctx.fill(); ctx.stroke();
    }
    ctx.restore(); return;
  }
  ctx.globalCompositeOperation = 'lighter';
  const g = ctx.createRadialGradient(0, 0, 1, 0, 0, 14); g.addColorStop(0, b.col); g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, 14, 0, TAU); ctx.fill();
  ctx.globalCompositeOperation = 'source-over';
  ctx.lineCap = 'round'; ctx.lineWidth = b.crit ? 7 : 5; ctx.strokeStyle = '#fff';
  ctx.beginPath(); ctx.moveTo(-8, 0); ctx.lineTo(8, 0); ctx.stroke();
  ctx.strokeStyle = b.col; ctx.setLineDash([4, 5]); ctx.beginPath(); ctx.moveTo(-8, 0); ctx.lineTo(8, 0); ctx.stroke();
  ctx.restore();
}
function drawEB(b) {
  ctx.save(); ctx.translate(b.x, b.y);
  if (b.kind === 'arrow') {
    ctx.rotate(b.a); ctx.strokeStyle = '#a0713a'; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(-14, 0); ctx.lineTo(8, 0); ctx.stroke();
    ctx.fillStyle = '#ddd'; ctx.beginPath(); ctx.moveTo(8, -4); ctx.lineTo(16, 0); ctx.lineTo(8, 4); ctx.fill();
    ctx.fillStyle = '#e63946'; ctx.beginPath(); ctx.moveTo(-14, 0); ctx.lineTo(-18, -4); ctx.lineTo(-10, 0); ctx.lineTo(-18, 4); ctx.fill();
  } else if (b.kind === 'nut') {
    // грецкий орех: крутится в полёте, красная обводка — опасно
    const r = b.r;
    ctx.fillStyle = 'rgba(0,0,0,.25)'; ctx.beginPath(); ctx.ellipse(2, 9, r * .9, r * .45, 0, 0, TAU); ctx.fill();
    ctx.rotate(time * 11 + b.r);
    ctx.strokeStyle = 'rgba(255,107,107,.85)'; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.ellipse(0, 0, r * 1.18 + 2, r + 2, 0, 0, TAU); ctx.stroke();
    const g = ctx.createRadialGradient(-r * .35, -r * .35, 1, 0, 0, r * 1.2); g.addColorStop(0, '#d9a868'); g.addColorStop(.6, '#9a6630'); g.addColorStop(1, '#5a3a1a');
    ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(0, 0, r * 1.18, r, 0, 0, TAU); ctx.fill();
    ctx.strokeStyle = '#4a2c10'; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.moveTo(-r * 1.18, 0); ctx.lineTo(r * 1.18, 0); ctx.stroke();   // шов скорлупы
    ctx.lineWidth = 1; ctx.strokeStyle = 'rgba(70,40,15,.7)';   // морщинки
    for (const sy of [-1, 1]) { ctx.beginPath(); ctx.moveTo(-r * .7, sy * r * .25); ctx.quadraticCurveTo(-r * .2, sy * r * .75, r * .3, sy * r * .3); ctx.quadraticCurveTo(r * .6, sy * r * .7, r * .8, sy * r * .2); ctx.stroke(); }
  } else if (b.kind === 'shard') {
    // ледышка: летит остриём вперёд, за ней морозный след; грани разного цвета, чтобы читался объём
    ctx.rotate(b.a); ctx.globalCompositeOperation = 'lighter';
    const tr = ctx.createLinearGradient(-34, 0, -6, 0); tr.addColorStop(0, 'rgba(140,220,255,0)'); tr.addColorStop(1, 'rgba(160,230,255,.45)');
    ctx.fillStyle = tr; ctx.beginPath(); ctx.moveTo(-6, -3.5); ctx.lineTo(-34, 0); ctx.lineTo(-6, 3.5); ctx.fill();
    const g = ctx.createRadialGradient(2, 0, 1, 2, 0, 11); g.addColorStop(0, 'rgba(140,235,255,.45)'); g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(2, 0, 11, 0, TAU); ctx.fill(); ctx.globalCompositeOperation = 'source-over';
    ctx.fillStyle = '#f2fdff'; ctx.beginPath(); ctx.moveTo(14, 0); ctx.lineTo(-2, -3.6); ctx.lineTo(-9, -1.5); ctx.lineTo(-9, 0); ctx.closePath(); ctx.fill();   // светлая грань
    ctx.fillStyle = '#7cc8f0'; ctx.beginPath(); ctx.moveTo(14, 0); ctx.lineTo(-9, 0); ctx.lineTo(-9, 1.5); ctx.lineTo(-2, 3.6); ctx.closePath(); ctx.fill();   // теневая грань
    ctx.strokeStyle = 'rgba(40,110,170,.8)'; ctx.lineWidth = .8; ctx.beginPath();
    ctx.moveTo(14, 0); ctx.lineTo(-2, -3.6); ctx.lineTo(-9, -1.5); ctx.lineTo(-9, 1.5); ctx.lineTo(-2, 3.6); ctx.closePath(); ctx.stroke();
  } else {
    ctx.fillStyle = 'rgba(0,0,0,.25)'; ctx.beginPath(); ctx.ellipse(2, 9, b.r * .8, b.r * .4, 0, 0, TAU); ctx.fill();
    if (snowOK) {
      // вражеский снежок: красноватая обводка под картинкой, чтобы он читался как опасный
      ctx.strokeStyle = 'rgba(255,107,107,.85)'; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.arc(0, 0, b.r * .88 + 3, 0, TAU); ctx.stroke();
      drawSnowSprite(b.r * 1.76, (b.x + b.y) * .05);
    } else {
      const g = ctx.createRadialGradient(-4, -4, 2, 0, 0, b.r); g.addColorStop(0, '#fff'); g.addColorStop(1, '#a8c8ea');
      ctx.fillStyle = g; ctx.strokeStyle = '#ff6b6b'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(0, 0, b.r, 0, TAU); ctx.fill(); ctx.stroke();
    }
  }
  ctx.restore();
}
function drawMine(m) {
  ctx.save(); ctx.translate(m.x, m.y);
  if (m.kind === 'cracker') {
    const k = 1 - m.fuse / 1.3;
    ctx.fillStyle = `rgba(255,120,60,${.15 + k * .25})`; ctx.strokeStyle = '#ff6b3a'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(0, 0, 110 * Math.min(1, k + .2), 0, TAU); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#e63946'; ctx.fillRect(-6, -10, 12, 20); ctx.fillStyle = '#ffd23f'; ctx.fillRect(-6, -2, 12, 4);
    ctx.restore(); return;
  }
  ctx.fillStyle = 'rgba(0,0,0,.3)'; ctx.beginPath(); ctx.ellipse(1, 6, 13, 6, 0, 0, TAU); ctx.fill();
  ctx.fillStyle = '#14532d'; ctx.beginPath(); ctx.moveTo(-12, 6); ctx.lineTo(0, -12); ctx.lineTo(12, 6); ctx.fill();
  ctx.fillStyle = '#166534'; ctx.beginPath(); ctx.moveTo(-9, -2); ctx.lineTo(0, -16); ctx.lineTo(9, -2); ctx.fill();
  const on = m.arm <= 0 && Math.floor(time * 4) % 2;
  ctx.fillStyle = on ? '#ff3b3b' : '#6b1a1a'; ctx.shadowColor = '#ff3b3b'; ctx.shadowBlur = on ? 10 : 0;
  ctx.beginPath(); ctx.arc(0, -16, 3, 0, TAU); ctx.fill(); ctx.shadowBlur = 0;
  ctx.restore();
}
function drawBeam() {
  const b = P.beam; if (!b) return;
  const L = 2200;
  ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.lineCap = 'round';
  const j = Math.sin(time * 90) * 1.5;
  for (const r of b.rays) {
    const x2 = b.x + r.c * L, y2 = b.y + r.s * L;
    [[40 + j, 'rgba(60,170,255,.12)'], [20 + j, 'rgba(90,220,255,.3)'], [6, 'rgba(255,255,255,.9)']].forEach(([w, c]) => {
      ctx.lineWidth = w; ctx.strokeStyle = c; ctx.beginPath(); ctx.moveTo(b.x, b.y); ctx.lineTo(x2, y2); ctx.stroke();
    });
  }
  ctx.restore();
}

function drawLights() {
  const inset = 12, step = 38;
  ctx.strokeStyle = 'rgba(0,0,0,.45)'; ctx.lineWidth = 2; ctx.strokeRect(inset, inset, W - inset * 2, H - inset * 2);
  let i = 0;
  const pt = (x, y) => {
    const c = LIGHTS[i % 4], br = .55 + .45 * Math.sin(time * 3 + i * .9); i++;
    ctx.globalAlpha = br * .22; ctx.fillStyle = c; ctx.beginPath(); ctx.arc(x, y, 9, 0, TAU); ctx.fill();
    ctx.globalAlpha = .5 + br * .5; ctx.beginPath(); ctx.arc(x, y, 3.2, 0, TAU); ctx.fill();
  };
  for (let x = inset; x <= W - inset; x += step) { pt(x, inset); pt(x, H - inset); }
  for (let y = inset + step; y < H - inset; y += step) { pt(inset, y); pt(W - inset, y); }
  ctx.globalAlpha = 1;
}

function drawParts() {
  ctx.globalCompositeOperation = 'lighter';
  for (const p of parts) if (p.glow) {
    ctx.globalAlpha = Math.max(0, p.life / p.max); ctx.fillStyle = p.col;
    ctx.beginPath(); ctx.arc(p.x, p.y, p.size, 0, TAU); ctx.fill();
  }
  ctx.globalCompositeOperation = 'source-over';
  for (const p of parts) if (!p.glow) {
    ctx.globalAlpha = Math.max(0, p.life / p.max);
    if (p.chunk) { ctx.fillStyle = 'rgba(70,100,150,.55)'; ctx.beginPath(); ctx.arc(p.x + 1.2, p.y + 1.6, p.size, 0, TAU); ctx.fill(); }   // ком снега: тень снизу, чтобы был объёмным
    ctx.fillStyle = p.col;
    ctx.beginPath(); ctx.arc(p.x, p.y, p.size, 0, TAU); ctx.fill();
  }
  ctx.globalAlpha = 1;
  for (const r of rings) {
    ctx.globalAlpha = Math.max(0, r.t / r.life) * .9; ctx.strokeStyle = r.col; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.arc(r.x, r.y, r.r, 0, TAU); ctx.stroke();
  }
  ctx.globalAlpha = 1;
}
function drawZaps() {   // молнии «Гирлянды» и «Морозного шока»: ломаная цвета лампочки с белой серединой
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  for (const z of zaps) {
    const dx = z.x2 - z.x1, dy = z.y2 - z.y1, L = Math.hypot(dx, dy) || 1, n = z.w ? 10 : 7, amp = z.w ? 20 : 11, zw = z.w || 8, pts = [];
    for (let i = 0; i <= n; i++) {
      const t = i / n, j = i === 0 || i === n ? 0 : Math.sin(z.seed + i * 12.9 + time * 60) * amp;
      pts.push([z.x1 + dx * t - dy / L * j, z.y1 + dy * t + dx / L * j]);
    }
    const al = Math.min(1, z.t / (z.max || .16) * 1.5); ctx.shadowColor = z.col; ctx.shadowBlur = 22;
    for (const [w, c, a] of [[zw * 2.4, z.col, .3], [zw, z.col, 1], [zw * .4, '#fff', 1]]) {   // свечение, цветная молния, белая середина
      ctx.globalAlpha = al * a; ctx.lineWidth = w; ctx.strokeStyle = c; ctx.beginPath();
      pts.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)); ctx.stroke();
    }
    ctx.globalAlpha = al; ctx.fillStyle = z.col; ctx.beginPath(); ctx.arc(z.x2, z.y2, zw * .8, 0, TAU); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(z.x2, z.y2, zw * .35, 0, TAU); ctx.fill();
  }
  ctx.globalAlpha = 1; ctx.shadowBlur = 0;
}
function drawShocks() {
  for (const s of shocks) {
    const a = 1 - s.r / s.max;
    ctx.strokeStyle = `rgba(255,170,60,${.35 + a * .6})`; ctx.lineWidth = 12;
    ctx.beginPath(); ctx.arc(s.x, s.y, s.r, 0, TAU); ctx.stroke();
    ctx.strokeStyle = `rgba(255,240,200,${a})`; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(s.x, s.y, s.r, 0, TAU); ctx.stroke();
  }
}

function bigText(t, y, size, col = '#fff', glow = null, x = W / 2) {
  ctx.textAlign = 'center'; ctx.font = `bold ${size}px ${FONT}`;
  if (glow) { ctx.shadowColor = glow; ctx.shadowBlur = 30; }
  ctx.lineWidth = size / 8; ctx.strokeStyle = 'rgba(5,10,30,.9)'; ctx.lineJoin = 'round'; ctx.strokeText(t, x, y);
  ctx.fillStyle = col; ctx.fillText(t, x, y); ctx.shadowBlur = 0;
}
function overlay(alpha = .6) { ctx.fillStyle = `rgba(5,10,30,${alpha})`; ctx.fillRect(0, 0, W, H); }

function drawCallouts() {
  callouts.forEach((c, i) => {
    const p = 1 - c.t / c.max, sc = 1 + Math.max(0, .5 - p * 3) * (c.soft ? .5 : 1.4);   // мягкие почти не «выпрыгивают»
    ctx.save(); ctx.globalAlpha = Math.min(1, c.t * 2.5) * (c.soft ? SOFT_CALLOUT.alpha : 1);
    ctx.translate(W / 2, H * .27 + (callouts.length - 1 - i) * 62); ctx.scale(sc, sc);
    bigText(c.s, 0, Math.min(c.size, W / 11), c.col, c.col, 0);
    ctx.restore();
  });
}

function drawHUD() {
  ctx.textBaseline = 'alphabetic';
  // жизни: сердечки рисуются кодом на тёмной плашке, на последней жизни пульсируют
  {
    const pw = P.max * 44 + 20;
    ctx.fillStyle = 'rgba(5,10,30,.6)'; ctx.strokeStyle = 'rgba(160,190,255,.35)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.roundRect(16, 18, pw, 58, 14); ctx.fill(); ctx.stroke();
    for (let i = 0; i < P.max; i++) {
      const full = i < P.hp, pulse = full && P.hp <= 1 ? 1 + Math.sin(time * 9) * .12 : 1;
      const s = 17 * pulse, cx = 16 + 10 + 22 + i * 44, cy = 47;
      ctx.beginPath();
      ctx.moveTo(cx, cy + s * .55);
      ctx.bezierCurveTo(cx - s * 1.1, cy - s * .1, cx - s * .6, cy - s * .9, cx, cy - s * .35);
      ctx.bezierCurveTo(cx + s * .6, cy - s * .9, cx + s * 1.1, cy - s * .1, cx, cy + s * .55);
      ctx.closePath();
      if (full) {
        const hg = ctx.createRadialGradient(cx - s * .3, cy - s * .4, 1, cx, cy, s * 1.1);
        hg.addColorStop(0, '#ff8aa0'); hg.addColorStop(.5, '#ee2f55'); hg.addColorStop(1, '#a01030');
        ctx.fillStyle = hg; ctx.shadowColor = '#ff4d6d'; ctx.shadowBlur = 12; ctx.fill(); ctx.shadowBlur = 0;
        ctx.strokeStyle = 'rgba(255,255,255,.75)'; ctx.lineWidth = 2; ctx.stroke();
      } else {
        ctx.fillStyle = 'rgba(25,30,60,.8)'; ctx.fill();
        ctx.strokeStyle = '#6a7aa8'; ctx.lineWidth = 2; ctx.stroke();
      }
    }
  }
  ctx.textAlign = 'center';
  ctx.font = `bold 40px ${FONT}`; ctx.lineWidth = 6; ctx.strokeStyle = 'rgba(5,10,30,.8)'; ctx.fillStyle = '#fff';
  const s = score.toLocaleString('ru-RU');
  ctx.strokeText(s, W / 2, 56); ctx.fillText(s, W / 2, 56);
  if (combo >= 2) {
    const m = mult();
    ctx.font = `bold ${18 + m * 2}px ${FONT}`; ctx.fillStyle = m > 1 ? '#ffd23f' : '#cfe3ff';
    ctx.strokeText(`КОМБО ${combo}  ×${m}`, W / 2, 84); ctx.fillText(`КОМБО ${combo}  ×${m}`, W / 2, 84);
    ctx.fillStyle = 'rgba(0,0,0,.5)'; ctx.fillRect(W / 2 - 70, 92, 140, 5);
    ctx.fillStyle = '#ffd23f'; ctx.fillRect(W / 2 - 70, 92, 140 * Math.max(0, comboT / 2.4), 5);
  }
  ctx.textAlign = 'right'; ctx.font = `bold 22px ${FONT}`; ctx.fillStyle = '#cfe3ff';
  const wt = `Волна ${wave} / ${MODES[mode].waves}`;
  ctx.strokeText(wt, W - 30, 44); ctx.fillText(wt, W - 30, 44);
  ctx.font = `15px ${FONT}`; ctx.fillStyle = '#8fa8d6';
  ctx.fillText(`Рекорд: ${Math.max(best, score).toLocaleString('ru-RU')}`, W - 30, 66);
  let y = H - 36;
  ctx.textAlign = 'left';
  // слоты оружия
  {
    const slots = ['candy', ...WEAPS], sw = 62, x0 = W / 2 - slots.length * sw / 2, sy = H - 78;
    slots.forEach((k, i) => {
      const own = k === 'candy' || buffs[k] > 0, sel = P.weapon === k, x = x0 + i * sw, d = k === 'candy' ? { i: '🍭', c: '#ff4d5a', d: 1 } : PU[k];
      ctx.globalAlpha = own ? 1 : .3;
      ctx.fillStyle = 'rgba(8,14,36,.75)'; ctx.strokeStyle = sel ? '#ffd23f' : 'rgba(120,150,210,.5)'; ctx.lineWidth = sel ? 3 : 1.5;
      ctx.beginPath(); ctx.roundRect(x + 3, sy, sw - 6, 54, 9); ctx.fill(); ctx.stroke();
      ctx.font = '24px sans-serif'; ctx.textAlign = 'center'; ctx.fillStyle = '#fff'; ctx.fillText(d.i, x + sw / 2, sy + 31);
      ctx.font = `bold 11px ${FONT}`; ctx.fillStyle = sel ? '#ffd23f' : '#8fa8d6'; ctx.fillText(i + 1, x + 12, sy + 14);
      if (k !== 'candy' && own) {
        ctx.fillStyle = 'rgba(0,0,0,.6)'; ctx.fillRect(x + 8, sy + 44, sw - 16, 5);
        ctx.fillStyle = d.c; ctx.fillRect(x + 8, sy + 44, (sw - 16) * Math.min(1, buffs[k] / (d.d * (1 + .25 * U('dur')))), 5);
      }
      ctx.globalAlpha = 1;
    });
  }
  ctx.textAlign = 'left';
  for (const k in buffs) if (buffs[k] > 0 && !INFO[k].weapon) {
    const d = INFO[k], full = d.d * (d.weapon || d.d ? (k === 'coal' ? 1 : 1 + .25 * U('dur')) : 1);
    ctx.font = '20px sans-serif'; ctx.fillStyle = '#fff'; ctx.fillText(d.i, 28, y + 4);
    ctx.fillStyle = 'rgba(0,0,0,.5)'; ctx.fillRect(58, y - 8, 120, 10);
    ctx.fillStyle = d.c; ctx.fillRect(58, y - 8, 120 * Math.min(1, buffs[k] / full), 10);
    ctx.font = `13px ${FONT}`; ctx.fillStyle = '#e6eeff'; ctx.fillText(d.n, 186, y + 2);
    y -= 30;
  }
  // полоса босса
  const boss = enemies.find(e => e.boss);
  if (boss) {
    const w = Math.min(520, W - 80), x = (W - w) / 2, yy = 112;
    ctx.fillStyle = 'rgba(0,0,0,.6)'; ctx.fillRect(x - 3, yy - 3, w + 6, 20);
    ctx.fillStyle = ENM[boss.t].splat; ctx.fillRect(x, yy, w * Math.max(0, boss.hp / boss.mhp), 14);
    if (boss.t === 'queen') { ctx.fillStyle = 'rgba(0,0,0,.7)'; for (const f of [QUEEN.ph2, QUEEN.ph3]) ctx.fillRect(x + w * f - 1, yy, 2, 14); }   // границы фаз
    ctx.textAlign = 'center'; ctx.font = `bold 13px ${FONT}`; ctx.fillStyle = '#fff'; ctx.fillText(ENM[boss.t].name, W / 2, yy + 12);
  }
  if (banner > 0 && state === 'play') {
    const a = Math.min(1, banner, (2.4 - banner) * 3);
    ctx.globalAlpha = Math.max(0, a);
    bigText(wave === MODES[mode].waves ? 'ФИНАЛ' : `ВОЛНА ${wave}`, H / 2 - 80 + 120, 44, bossesAt(wave).length ? '#ff6b6b' : '#fff');
    ctx.globalAlpha = 1;
  }
}

let chHover = 0, chLast = 0;
function mixCol(a, b, t) {   // смешать два цвета '#rrggbb'
  const p = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16)), A = p(a), B = p(b);
  return `rgb(${A.map((v, i) => Math.round(v + (B[i] - v) * t)).join(',')})`;
}
function drawCrosshair() {
  const now = performance.now(), dt = Math.min(.05, (now - chLast) / 1000); chLast = now;
  const over = state === 'play' && enemies.some(e => !e.dead && !e.ghost && !e.hid && Math.hypot(e.x - mx, e.y - my) < e.r + 12);
  chHover += ((over ? 1 : 0) - chHover) * Math.min(1, dt * 14);   // плавный переход примерно за 0,1–0,2 с
  const k = chHover, R = 20 - 6 * k, col = mixCol('#9bff3c', '#ff3b3b', k);
  const shape = () => {
    ctx.beginPath(); ctx.arc(0, 0, R, 0, TAU);
    for (const [cx, cy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { ctx.moveTo(cx * (R + 12), cy * (R + 12)); ctx.lineTo(cx * (R - 7), cy * (R - 7)); }
    ctx.stroke();
  };
  ctx.save(); ctx.translate(mx, my); ctx.lineCap = 'round';
  ctx.strokeStyle = 'rgba(5,10,25,.85)'; ctx.lineWidth = 6.5; shape();   // тёмная обводка: прицел виден и на снегу
  ctx.strokeStyle = col; ctx.lineWidth = 3; ctx.shadowColor = col; ctx.shadowBlur = 10 + 8 * k; shape();
  ctx.shadowBlur = 0; ctx.fillStyle = col; ctx.beginPath(); ctx.arc(0, 0, 2.5 + k, 0, TAU); ctx.fill();
  ctx.restore();
}

// название, описание и уровни точками — общая часть всех видов
function cardText(u, x, y, col = '#fff', sub = '#cfe3ff') {
  ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
  ctx.lineJoin = 'round'; ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(5,10,30,.8)';
  ctx.font = `bold 21px ${FONT}`; ctx.strokeText(u.n, x, y); ctx.fillStyle = col; ctx.fillText(u.n, x, y);
  ctx.font = `15px ${FONT}`; ctx.fillStyle = sub;
  const ls = upDesc(u, U(u.k), U(u.k) + 1).split('\n');
  ls.forEach((l, k) => { ctx.strokeText(l, x, y + 26 + k * 20); ctx.fillText(l, x, y + 26 + k * 20); });
  return y + 26 + ls.length * 20;   // где кончился текст
}
function pips(x, y, u, col) {   // уровни: закрашено — уже есть, мигает — будет после выбора
  const n = u.max, gap = 15, x0 = x - (n - 1) * gap / 2, cur = U(u.k);
  for (let k = 0; k < n; k++) {
    ctx.save(); ctx.beginPath(); ctx.arc(x0 + k * gap, y, 5, 0, TAU);
    if (k < cur) { ctx.fillStyle = col; ctx.fill(); }
    else if (k === cur) { ctx.globalAlpha *= .45 + .55 * Math.abs(Math.sin(time * 4)); ctx.fillStyle = '#7dff9a'; ctx.shadowColor = '#7dff9a'; ctx.shadowBlur = 10; ctx.fill(); }
    ctx.globalAlpha = Math.min(1, ctx.globalAlpha + .3); ctx.lineWidth = 1.5; ctx.strokeStyle = k === cur ? '#7dff9a' : col; ctx.stroke();
    ctx.restore();
  }
  ctx.font = `13px ${FONT}`; ctx.textAlign = 'center'; ctx.fillStyle = '#9fb3d9';   // подпись под точками
  ctx.fillText(cur + 1 === n ? '★ последний уровень' : `уровень ${cur} → ${cur + 1}`, x, y + 22);
}
function emoji(ic, x, y, size) { ctx.font = `${Math.round(size)}px sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = '#fff'; ctx.fillText(ic, x, y); ctx.textBaseline = 'alphabetic'; }

/* ёлочные игрушки — шары на нитках падают сверху и покачиваются, выбранный разбивается */
const BAUBLES = {   // блик, цвет, тень
  red: ['#ff8a8a', '#d62839', '#4a0710'], orange: ['#ffc58a', '#e8701a', '#4a1f05'], blue: ['#8fbaff', '#2a5bd7', '#0a1a50'],
  green: ['#7ff0a6', '#1f8a52', '#062a17'], gold: ['#ffe9a0', '#d9a21b', '#4a3005'],
};
function drawBauble(r, u, i, hov) {
  const sel = chosen && chosen.i === i, other = chosen && !sel, ct = chosen ? upT - chosen.at : 0;
  const ap = easeBack((upT - i * .12) / .6);
  const sw = Math.sin(time * 1.4 + i * 1.7) * (hov ? .015 : .04);
  const px = r.cx, py = -30, L = r.cy - py;
  const bx = px + Math.sin(sw) * L, by = py + Math.cos(sw) * L - (1 - ap) * H * .7;
  const R = r.R * (hov ? 1.08 : 1), B = BAUBLES[u.b];
  ctx.save();
  if (other) ctx.globalAlpha = Math.max(0, 1 - ct * 3);
  ctx.strokeStyle = 'rgba(255,215,120,.75)'; ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(bx, by - R - 18); ctx.stroke();
  if (!sel) {
    // колпачок с ушком
    const cg = ctx.createLinearGradient(bx - R * .22, 0, bx + R * .22, 0);
    cg.addColorStop(0, '#8a6410'); cg.addColorStop(.5, '#ffe9a0'); cg.addColorStop(1, '#8a6410');
    ctx.fillStyle = cg; ctx.fillRect(bx - R * .22, by - R - 10, R * .44, 16);
    ctx.strokeStyle = '#d9b44a'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(bx, by - R - 14, 5, 0, TAU); ctx.stroke();
    // шар
    if (hov) { ctx.shadowColor = B[1]; ctx.shadowBlur = 45; }
    const g = ctx.createRadialGradient(bx - R * .35, by - R * .4, R * .05, bx, by, R);
    g.addColorStop(0, '#ffffff'); g.addColorStop(.2, B[0]); g.addColorStop(.62, B[1]); g.addColorStop(1, B[2]);
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(bx, by, R, 0, TAU); ctx.fill(); ctx.shadowBlur = 0;
    ctx.save(); ctx.beginPath(); ctx.arc(bx, by, R, 0, TAU); ctx.clip();
    ctx.strokeStyle = 'rgba(255,215,90,.85)'; ctx.lineWidth = 3;   // золотые пояски
    for (const off of [-.5, .5]) { ctx.beginPath(); ctx.ellipse(bx, by + R * off, R, R * .2, 0, 0, Math.PI); ctx.stroke(); }
    ctx.fillStyle = '#ffe28a';
    for (let k = 1; k < 10; k++) { const t = k / 10 * Math.PI; ctx.beginPath(); ctx.arc(bx - R * Math.cos(t), by + R * .2 * Math.sin(t), 2.4, 0, TAU); ctx.fill(); }
    const hl = hov ? Math.sin(time * 3) * R * .08 : 0;
    ctx.fillStyle = 'rgba(255,255,255,.55)'; ctx.beginPath(); ctx.ellipse(bx - R * .4 + hl, by - R * .45, R * .22, R * .11, -.6, 0, TAU); ctx.fill();
    ctx.restore();
    emoji(u.i, bx, by + 3, R * .72);
  } else {   // из осколков вылетает иконка
    ctx.globalAlpha = Math.max(0, 1 - ct / PICK_DUR);
    emoji(u.i, bx, by - ct * 160, R * (.72 + ct * .8));
  }
  ctx.globalAlpha *= ease((upT - .3 - i * .12) / .4) * (sel ? Math.max(0, 1 - ct * 3) : 1);
  const ty = cardText(u, bx, by + R + 44, hov ? '#ffd23f' : '#fff');
  pips(bx, ty + 8, u, '#ffd23f');
  ctx.restore();
}
function screenSpace(fn) {   // временно рисуем в пикселях экрана: W и H на время вызова = размер окна
  const w = W, h = H;
  W = innerWidth; H = innerHeight;
  ctx.save(); ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
  fn();
  ctx.restore(); W = w; H = h;
}
function render() {
  ctx.setTransform(DPR * ZOOM_OUT, 0, 0, DPR * ZOOM_OUT, 0, 0);
  const ia = introA();
  ctx.fillStyle = '#0b1530'; ctx.fillRect(0, 0, W, H);
  ctx.save();
  if (zoom > .001 || ia > 0) {   // наезд камеры на босса во время вступления
    const sc = 1 + zoom + .45 * ia;
    let fx = W / 2, fy = H / 2;
    if (introE) {
      fx = clamp(W / 2 + (introE.x - W / 2) * ia, W / (2 * sc), W - W / (2 * sc));
      fy = clamp(H / 2 + (introE.y - H / 2) * ia, H / (2 * sc), H - H / (2 * sc));
    }
    ctx.translate(W / 2, H / 2); ctx.scale(sc, sc); ctx.translate(-fx, -fy);
  }
  if (shake > 0 && state !== 'pause') ctx.translate(rand(-shake, shake) * .5, rand(-shake, shake) * .5);
  ctx.drawImage(bg, 0, 0, W, H);
  if (propLayer) ctx.drawImage(propLayer, 0, 0, W, H);
  ctx.drawImage(dec, 0, 0);
  drawIce();
  drawSparks();
  drawPrints();
  drawStreaks();
  drawLights();
  if (P && state !== 'menu') {
    drawCaramels();
    mines.forEach(drawMine);
    orbs.forEach(drawOrb); gifts.forEach(drawGift);
    drawShocks(); drawQueenMarks();
    drawDying();
    enemies.forEach(drawEnemy);
    if (!(state === 'over' && overT > 0.05)) drawSanta();
    drawBeam();
    bullets.forEach(drawBullet);
    eb.forEach(drawEB);
    drawCaramelAir();
  }
  drawParts();
  drawLighting();
  drawZaps();
  for (const t of texts) {
    ctx.globalAlpha = Math.max(0, Math.min(1, t.life * 1.5)); ctx.textAlign = 'center'; ctx.font = `bold ${t.size}px ${FONT}`;
    ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(5,10,30,.85)'; ctx.strokeText(t.s, t.x, t.y); ctx.fillStyle = t.col; ctx.fillText(t.s, t.x, t.y);
  }
  ctx.globalAlpha = 1;
  drawBlizzard();
  ctx.restore();
  ctx.fillStyle = '#fff';
  for (const f of flakes) {   // крупные снежинки ближе к камере: размытые
    const big = f.r > 2.4;
    ctx.globalAlpha = big ? .35 : .85; ctx.beginPath(); ctx.arc(f.x, f.y, big ? f.r * 1.8 : f.r, 0, TAU); ctx.fill();
  }
  ctx.globalAlpha = 1;
  drawBloom();
  ctx.fillStyle = vig; ctx.fillRect(0, 0, W, H);
  if (hurtFlash > 0) { ctx.fillStyle = `rgba(255,30,30,${hurtFlash * .35})`; ctx.fillRect(0, 0, W, H); }
  if (whiteFlash > 0) { ctx.fillStyle = `rgba(255,255,255,${whiteFlash * .5})`; ctx.fillRect(0, 0, W, H); }
  if ((state === 'play' || state === 'pause') && enemyTimeMul() < 1) {   // замедление: голубая дымка, гаснет вместе с ним
    ctx.fillStyle = `rgba(110,170,255,${(1 - enemyTimeMul()) / (1 - SLOW_K) * (.13 + .03 * Math.sin(time * 5))})`; ctx.fillRect(0, 0, W, H);
  }

  if (state === 'play' || state === 'pause') screenSpace(() => {
    if (ia < .01) drawHUD();
    drawCallouts();
    if (DEBUG) { ctx.font = `bold 13px ${FONT}`; ctx.textAlign = 'right'; ctx.fillStyle = '#ffd23f'; ctx.fillText('DEBUG: Z X C V B — голос, I — ветер, 5–9 — бонусы, 0 — Гирлянда, Y — Крампус, T — Щелкунчик, G — Великан, K — Королева, J — ей −1/3 здоровья, N — конец волны, U — к финалу', W - 30, 88); }
  });
  drawBossIntro(ia);

  if (state === 'menu') {
    overlay(.55);
    bigText('HO-HO-BOOM!', H / 2 - 110, Math.min(110, W / 8), '#ff4d5a', '#ff4d5a');
    bigText('Спасите Новый год от армии Снежной Королевы!', H / 2 - 50, Math.min(30, W / 34), '#fff');
    ctx.font = `18px ${FONT}`; ctx.fillStyle = '#cfe3ff'; ctx.textAlign = 'center';
    const lines = ['WASD / стрелки — бегать  •  мышь — целиться  •  ЛКМ / Пробел — стрелять  •  Shift — рывок',
      'Стреляй по подаркам 🎁: бонусы, новое оружие… но иногда там ловушка!',
      'После каждой волны выбираешь улучшение. Каждые 5 волн — босс, в конце — Снежная Королева.',
      'Q / колесо мыши / 1–4 — оружие  •  Tab — навыки  •  P — пауза  •  R — заново  •  M — звук'];
    lines.forEach((l, i) => ctx.fillText(l, W / 2, H / 2 + 5 + i * 30));
    if (loadDone()) drawModeButtons();
    else { ctx.font = `bold 28px ${FONT}`; ctx.fillStyle = '#ffd23f'; ctx.fillText(`Загрузка… ${ALL_IMGS.filter(im => im.complete).length} / ${ALL_IMGS.length}`, W / 2, H / 2 + 150); }
    ctx.font = `13px ${FONT}`; ctx.fillStyle = '#6f86b3'; ctx.textAlign = 'right'; ctx.fillText(`v${VERSION}${CLASSIC ? ' · классика' : ''}`, W - 24, H - 20); ctx.textAlign = 'center';
    if (muted) { ctx.textAlign = 'left'; ctx.font = `16px ${FONT}`; ctx.fillStyle = '#ff9a9a'; ctx.fillText('🔇 звук выключен, M — включить', 24, H - 20); ctx.textAlign = 'center'; }
  }
  if (state === 'upgrade') drawUpgrade();
  if (state === 'skills') drawSkills();
  if (state === 'pause') { overlay(.5); bigText('ПАУЗА', H / 2, 80, '#fff'); ctx.font = `20px ${FONT}`; ctx.fillStyle = '#cfe3ff'; ctx.textAlign = 'center'; ctx.fillText('P — продолжить   •   R — начать заново   •   Tab — навыки', W / 2, H / 2 + 50);
    const pct = v => Math.round(v * 100) + '%';
    ctx.fillText(`1 — музыка ${pct(VOL.music)}   •   2 — эффекты ${pct(VOL.sfx)}   •   3 — голос ${pct(VOL.voice)}`, W / 2, H / 2 + 86);
    if (muted) { ctx.fillStyle = '#ff9a9a'; ctx.fillText('🔇 звук выключен, M — включить', W / 2, H / 2 + 122); } }
  if (state === 'over') {
    const a = Math.min(1, Math.max(0, (overT - .5) * 1.5));
    ctx.globalAlpha = a; overlay(.6);
    bigText('Новый год отменяется…', H / 2 - 90, Math.min(70, W / 12), '#ff4d5a', '#ff4d5a');
    bigText(`Счёт: ${score.toLocaleString('ru-RU')}`, H / 2 - 20, 52);
    ctx.font = `22px ${FONT}`; ctx.fillStyle = '#cfe3ff'; ctx.textAlign = 'center';
    ctx.fillText(`Волна ${wave}  •  Убито: ${kills}  •  Рекорд: ${best.toLocaleString('ru-RU')}${score >= best && score > 0 ? '  🏆 новый!' : ''}`, W / 2, H / 2 + 28);
    ctx.fillText(`Время: ${runTime()}  •  Лучшее комбо: ${maxCombo}`, W / 2, H / 2 + 60);
    ctx.globalAlpha = a * (.6 + .4 * Math.sin(time * 4)); ctx.font = `bold 26px ${FONT}`; ctx.fillStyle = '#ffd23f';
    ctx.fillText('Клик или Enter — ещё раз', W / 2, H / 2 + 112);
    ctx.globalAlpha = a; ctx.font = `17px ${FONT}`; ctx.fillStyle = '#8fa8d6'; ctx.fillText('Esc — выбрать режим', W / 2, H / 2 + 146); ctx.globalAlpha = 1;
  }
  if (state === 'win') {
    const a = Math.min(1, Math.max(0, (overT - .8) * 1.5));
    ctx.globalAlpha = a; overlay(.5);
    bigText('НОВЫЙ ГОД СПАСЁН!', H / 2 - 100, Math.min(76, W / 11), '#ffd23f', '#ffd23f');
    bigText(`Режим «${MODES[mode].n.toLowerCase()}» пройден`, H / 2 - 40, Math.min(30, W / 30), '#9ae6ff');
    bigText(`Счёт: ${score.toLocaleString('ru-RU')}`, H / 2 + 20, 48);
    ctx.font = `22px ${FONT}`; ctx.fillStyle = '#cfe3ff'; ctx.textAlign = 'center';
    ctx.fillText(`Убито: ${kills}  •  Рекорд: ${best.toLocaleString('ru-RU')}${score >= best && score > 0 ? '  🏆 новый!' : ''}`, W / 2, H / 2 + 64);
    ctx.fillText(`Время: ${runTime()}  •  Лучшее комбо: ${maxCombo}`, W / 2, H / 2 + 96);
    ctx.globalAlpha = a * (.6 + .4 * Math.sin(time * 4)); ctx.font = `bold 26px ${FONT}`; ctx.fillStyle = '#ffd23f';
    ctx.fillText('Enter или R — ещё раз', W / 2, H / 2 + 148);
    ctx.globalAlpha = a; ctx.font = `17px ${FONT}`; ctx.fillStyle = '#8fa8d6'; ctx.fillText('Клик или Esc — выбрать режим', W / 2, H / 2 + 182); ctx.globalAlpha = 1;
  }
  if (restartT > 0 && (state === 'play' || state === 'pause')) screenSpace(() => bigText('Ещё раз R — начать заново', H * .8, Math.min(30, W / 28), '#ffd23f'));
  drawCrosshair();
}
// ночное освещение: тёмная плёнка с «дырками» света от Санты, пуль, подарков, взрывов
// Заготовки света: градиент рисуется один раз в маленькую картинку, дальше она просто растягивается под нужный радиус.
const LIGHT_HOLE = (() => {
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const x = c.getContext('2d'), g = x.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, 'rgba(0,0,0,1)'); g.addColorStop(1, 'rgba(0,0,0,0)');
  x.fillStyle = g; x.fillRect(0, 0, 128, 128); return c;
})();
const GLOW_CACHE = new Map();
function glowStamp(col) {   // цветное пятно свечения, по одной заготовке на цвет
  let c = GLOW_CACHE.get(col);
  if (!c) {
    c = document.createElement('canvas'); c.width = c.height = 128;
    const x = c.getContext('2d'), g = x.createRadialGradient(64, 64, 0, 64, 64, 64);
    g.addColorStop(0, col); g.addColorStop(1, 'rgba(0,0,0,0)');
    x.fillStyle = g; x.fillRect(0, 0, 128, 128); GLOW_CACHE.set(col, c);
  }
  return c;
}
function drawLighting() {
  const s = .5, lw = Math.ceil(W * s), lh = Math.ceil(H * s);
  if (!lm || lm.width !== lw || lm.height !== lh) { lm = document.createElement('canvas'); lm.width = lw; lm.height = lh; lc = lm.getContext('2d'); }
  lc.globalCompositeOperation = 'source-over';
  lc.clearRect(0, 0, lw, lh);
  lc.fillStyle = `rgba(6,10,32,${state === 'menu' ? .3 : .5 + .25 * introA()})`; lc.fillRect(0, 0, lw, lh);
  lc.globalCompositeOperation = 'destination-out';
  const glows = [];
  const L = (x, y, r, a = 1, col = null, ga = .1) => {
    lc.globalAlpha = a; lc.drawImage(LIGHT_HOLE, (x - r) * s, (y - r) * s, 2 * r * s, 2 * r * s);
    if (col) glows.push([x, y, r, col, ga]);
  };
  // гирлянда по периметру
  const st = 76;
  for (let x = 12; x <= W - 12; x += st) { L(x, 12, 55, .55); L(x, H - 12, 55, .55); }
  for (let y = 12 + st; y < H - 12; y += st) { L(12, y, 55, .55); L(W - 12, y, 55, .55); }
  if (P && state !== 'menu') {
    if (!(state === 'over' && overT > .05)) {
      L(P.x, P.y, 300, .95, '#ffb866', .09);
      L(P.x + Math.cos(P.a) * 150, P.y + Math.sin(P.a) * 150, 210, .75, '#ffcf8a', .05);   // конус фонаря вперёд
    }
    for (const b of bullets) L(b.x, b.y, b.gren ? 90 : 75, .8, b.col, .12);
    for (const o of orbs) L(o.x, o.y, 120, .9, PU[o.type].c, .14);
    for (const g of gifts) L(g.x, g.y, 110, .85, g.col, .1);
    const darkSurf = curSurface().dark;
    for (const e of enemies) if (e.tp === 'gone') L(e.mx, e.my, QUEEN.markR * 1.8, .5 + .5 * (1 - e.tpT / e.mkT), '#8fe8ff', .12);   // метка Королевы видна и в темноте
    for (const c of caramels) if (c.land) L(c.x, c.y, CARAMEL.R * 1.6, .55, '#ffb84a', .1);   // лужи карамели видны в темноте
    for (const s of qspikes) L(s.x, s.y, QUEEN.pk.R * 2, s.t > 0 ? .35 + .35 * (1 - s.t / s.w) : .9, '#8fe8ff', .12);   // и пики
    for (const e of enemies) if (!e.hid) L(e.x, e.y, e.ghost ? 320 : e.boss ? 190 : darkSurf ? 90 : 62, e.boss ? .8 : darkSurf ? .7 : .45, e.ghost ? '#ff2b2b' : e.boss ? ENM[e.t].splat : null, e.ghost ? .18 : .08);
    for (const b of eb) if (b.kind !== 'arrow') L(b.x, b.y, 70, .6, b.kind === 'shard' ? '#8fe8ff' : null, .12);
    for (const m of mines) if (m.kind === 'cracker' || m.arm <= 0) L(m.x, m.y, m.kind === 'cracker' ? 130 : 55, .6, m.kind === 'cracker' ? '#ff8c3a' : '#4be37a', .1);
    for (const f of flashes) L(f.x, f.y, f.r, Math.min(1, f.t / f.max * 1.2), f.col, .22 * (f.t / f.max));
    if (P.beam) for (const r of P.beam.rays) for (let d = 40; d < 1400; d += P.beam.rays.length > 1 ? 200 : 130) L(P.beam.x + r.c * d, P.beam.y + r.s * d, 150, .85, '#5fe0ff', .07);
  }
  lc.globalAlpha = 1; lc.globalCompositeOperation = 'source-over';
  ctx.drawImage(lm, 0, 0, W, H);
  // тёплый/цветной свет поверх
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  for (const [x, y, r, col, ga] of glows) { ctx.globalAlpha = ga; ctx.drawImage(glowStamp(col), x - r, y - r, r * 2, r * 2); }
  // лёгкий туман, плывущий по полю
  for (let i = 0; i < 3; i++) {
    const fx = ((time * (9 + i * 4) + i * W / 3) % (W + 600)) - 300, fy = H * (.25 + i * .28) + Math.sin(time * .3 + i) * 30;
    const g = ctx.createRadialGradient(fx, fy, 0, fx, fy, 300);
    g.addColorStop(0, 'rgba(150,185,235,.07)'); g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.globalAlpha = 1; ctx.fillStyle = g; ctx.fillRect(fx - 300, fy - 300, 600, 600);
  }
  ctx.restore();
}
// свечение вокруг ярких мест: уменьшенная копия кадра, возведённая в квадрат (остаётся только яркое), добавляется обратно
function drawBloom() {
  const bw = Math.ceil(W / 5), bh = Math.ceil(H / 5);
  if (!bc || bc.width !== bw || bc.height !== bh) { bc = document.createElement('canvas'); bc.width = bw; bc.height = bh; bcx = bc.getContext('2d'); }
  bcx.globalCompositeOperation = 'source-over'; bcx.globalAlpha = 1;
  bcx.drawImage(cv, 0, 0, cv.width, cv.height, 0, 0, bw, bh);
  bcx.globalCompositeOperation = 'multiply'; bcx.drawImage(bc, 0, 0);
  ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = .6; ctx.drawImage(bc, 0, 0, W, H); ctx.restore();
}
