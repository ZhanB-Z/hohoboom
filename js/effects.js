"use strict";
/* ---------- ЭФФЕКТЫ ---------- */
function burst(x, y, n, cols, sp, life, size, glow = false, grav = 0) {
  for (let i = 0; i < n && parts.length < 1600; i++) {
    const a = rand(0, TAU), s = rand(.2, 1) * sp;
    parts.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life: life * rand(.6, 1), max: life,
      size: size * rand(.6, 1.2), col: Array.isArray(cols) ? cols[Math.floor(Math.random() * cols.length)] : cols, glow, grav });
  }
}
function addText(x, y, s, col = '#fff', size = 18) { texts.push({ x, y, s, col, size, life: 1 }); }
function addRing(x, y, max, col, life = .5) { rings.push({ x, y, r: 0, max, col, life, t: life }); }
// soft: похвала за серии (Дабл килл, Доминируешь…) — полупрозрачная, меньше и короче, чтобы не мешала играть
const SOFT_CALLOUT = { alpha: .4, size: .75, t: 1.1 };
function callout(s, col = '#fff', size = 56, soft = false) {
  const t = soft ? SOFT_CALLOUT.t : 1.5;
  callouts.push({ s, col, size: soft ? size * SOFT_CALLOUT.size : size, t, max: t, soft });
  if (callouts.length > 3) callouts.shift();
  sfx.callout();
}
function splat(x, y, col, size) {
  for (let i = 0; i < 6; i++) {
    dctx.globalAlpha = rand(.35, .7); dctx.fillStyle = col;
    dctx.beginPath(); dctx.arc(x + rand(-size, size), y + rand(-size, size), rand(2, size * .5), 0, TAU); dctx.fill();
  }
  dctx.globalAlpha = 1;
}
// Следы на снегу. Каждый живёт PRINT_LIFE секунд: темнеет вмятина, затем её «заметает» (бледнеет и расплывается).
const PRINT_LIFE = 2.6;
const PRINTS = {   // step: через сколько пикселей пути новый след; k: форма; s: размер
  imp:        { step: 15, k: 'claw',  s: 3.6 },
  ginger:     { step: 19, k: 'boot',  s: 4.5 },
  snowman:    { step: 22, k: 'round', s: 6.5 },
  elf:        { step: 15, k: 'boot',  s: 3.8 },
  thrower:    { step: 22, k: 'round', s: 5.5 },
  krampus:    { step: 42, k: 'paw',   s: 12 },
  nutcracker: { step: 34, k: 'boot',  s: 9 },
  giant:      { step: 40, k: 'round', s: 12 },
  queen:      { step: 30, k: 'frost', s: 9 },   // иней-снежинки там, где она проплыла
};
let prints = [];
function addPrint(x, y, a, k, s) {
  if (iceAt(x, y)) return;   // на льду следов нет
  if (prints.length > 1500) prints.shift();
  prints.push({ x, y, a, k, s, t: 0 });
}
function drawPrints() {
  for (const p of prints) {
    const u = p.t / PRINT_LIFE, al = Math.pow(1 - u, 1.4);
    if (al < .02) continue;
    const sz = p.s * (1 + u * .25);   // со временем расплывается
    ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.a);
    if (p.k === 'frost') {   // иней: светлое пятно и снежинка
      ctx.fillStyle = `rgba(170,230,255,${.13 * al})`; ctx.beginPath(); ctx.arc(0, 0, sz * 1.1, 0, TAU); ctx.fill();
      ctx.strokeStyle = `rgba(200,245,255,${.5 * al})`; ctx.lineWidth = 1.3; ctx.beginPath();
      for (let i = 0; i < 6; i++) { const a = i * TAU / 6; ctx.moveTo(0, 0); ctx.lineTo(Math.cos(a) * sz, Math.sin(a) * sz); }
      ctx.stroke(); ctx.restore(); continue;
    }
    const shape = o => {
      ctx.beginPath();
      if (p.k === 'boot') ctx.ellipse(o, o, sz * 1.3, sz * .7, 0, 0, TAU);
      else if (p.k === 'round') ctx.arc(o, o, sz, 0, TAU);
      else if (p.k === 'claw') { ctx.ellipse(o, o, sz * .9, sz * .6, 0, 0, TAU); for (const dy of [-.6, 0, .6]) { ctx.moveTo(sz * 1.5 + o + sz * .25, dy * sz + o); ctx.arc(sz * 1.5 + o, dy * sz + o, sz * .25, 0, TAU); } }
      else { ctx.ellipse(o, o, sz * .9, sz * .7, 0, 0, TAU); for (const ang of [-.9, -.3, .3, .9]) { const tx = Math.cos(ang) * sz * 1.25 + o, ty = Math.sin(ang) * sz * 1.25 + o; ctx.moveTo(tx + sz * .28, ty); ctx.arc(tx, ty, sz * .28, 0, TAU); } }
    };
    ctx.fillStyle = `rgba(255,255,255,${.28 * al})`; shape(1);       // светлый край вмятины
    ctx.fillStyle = `rgba(30,50,95,${.34 * al})`; shape(0);          // сама вмятина
    ctx.restore();
  }
}
function drawSparks() {
  for (const k of sparks) {
    const a = Math.sin(time * 2 + k.ph);
    if (a < .8) continue;
    const t = (a - .8) / .2;
    ctx.globalAlpha = t * .9; ctx.fillStyle = '#fff';
    ctx.fillRect(k.x - k.s * t, k.y - .5, k.s * 2 * t, 1); ctx.fillRect(k.x - .5, k.y - k.s * t, 1, k.s * 2 * t);
  }
  ctx.globalAlpha = 1;
}
