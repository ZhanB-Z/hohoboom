"use strict";
/* ---------- ЛЁД: ветер сдувает снег, на льду все скользят (Санта и монстры) ---------- */
const ICE_LIFE = 18;   // сколько секунд лёд держится, потом его снова заносит снегом
let ice = [], streaks = [], windT = 0, windAng = 0;
function blobPts(n = 28) {   // неровная замкнутая форма пятна: случайные радиусы, сглаженные соседями
  let a = Array.from({ length: n }, () => rand(.7, 1.15));
  for (let pass = 0; pass < 2; pass++) a = a.map((v, i) => (a[(i + n - 1) % n] + v * 2 + a[(i + 1) % n]) / 4);
  return a;
}
function blobPath(c, cx, cy, r, pts, k) {
  const n = pts.length;
  c.beginPath();
  for (let i = 0; i <= n; i++) {
    const a = i / n * TAU, rr = r * k * pts[i % n], x = cx + Math.cos(a) * rr, y = cy + Math.sin(a) * rr;
    if (i) c.lineTo(x, y); else c.moveTo(x, y);
  }
  c.closePath();
}
// Пятно льда: кусок случайной текстуры (Media/ice/ice_1..6.png), ночной оттенок, блик, мягкий край по неровной форме.
const PERM_ICE = 2;   // сколько постоянных ледяных пятен (замёрзших прудов) на поле; 0 = нет
function spawnPonds() {
  const spots = [];
  for (let tries = 0; spots.length < PERM_ICE && tries < 150; tries++) {
    const x = rand(200, W - 200), y = rand(220, H - 180);
    if (Math.hypot(x - W / 2, y - H / 2) > 260 && spots.every(s => Math.hypot(s.x - x, s.y - y) > 420)) spots.push({ x, y });   // не в центре и не рядом друг с другом
  }
  spots.forEach(s => makeIcePatch(s.x, s.y, rand(150, 210), true));
}
function makeIcePatch(x, y, r, perm = false) {
  const pts = blobPts(), S = Math.ceil((r * 1.2 + 16) * 2), h = S / 2;
  const cvp = document.createElement('canvas'); cvp.width = cvp.height = S;
  const c = cvp.getContext('2d');
  const list = iceImgs.filter(t => t.ok);
  if (list.length) {
    const t = list[Math.floor(Math.random() * list.length)].img;
    const sw = Math.min(S, t.width), sh2 = Math.min(S, t.height);
    c.drawImage(t, rand(0, t.width - sw), rand(0, t.height - sh2), sw, sh2, 0, 0, S, S);
  } else { c.fillStyle = '#8fb6d8'; c.fillRect(0, 0, S, S); }
  c.globalCompositeOperation = 'multiply'; c.fillStyle = '#6a88c8'; c.fillRect(0, 0, S, S);
  const sg = c.createLinearGradient(0, 0, S, S);
  sg.addColorStop(0, 'rgba(255,255,255,.18)'); sg.addColorStop(.5, 'rgba(255,255,255,0)'); sg.addColorStop(1, 'rgba(255,255,255,.1)');
  c.globalCompositeOperation = 'lighter'; c.fillStyle = sg; c.fillRect(0, 0, S, S);
  const mk = document.createElement('canvas'); mk.width = mk.height = S;
  const mc = mk.getContext('2d'); mc.fillStyle = '#fff';
  for (const k of [1, .93, .86, .79, .72, .65]) { mc.globalAlpha = .3; blobPath(mc, h, h, r, pts, k); mc.fill(); }
  mc.globalAlpha = 1; blobPath(mc, h, h, r, pts, .58); mc.fill();
  c.globalCompositeOperation = 'destination-in'; c.drawImage(mk, 0, 0);
  ice.push({ x, y, r, pts, cv: cvp, S, t: perm ? 1 : 0, perm });   // постоянный пруд не растёт заново и не тает
}
function iceAt(x, y) {
  for (const p of ice) {
    if (p.t < .5 || (!p.perm && p.t > ICE_LIFE - 1.5)) continue;   // пока растёт или уже заносится снегом, не скользко
    const dx = x - p.x, dy = y - p.y, d = Math.hypot(dx, dy);
    if (d > p.r * 1.2) continue;
    const n = p.pts.length, u = (((Math.atan2(dy, dx) / TAU) % 1) + 1) % 1 * n, i = Math.floor(u), f = u - i;
    const rr = (p.pts[i % n] * (1 - f) + p.pts[(i + 1) % n] * f) * p.r * .8;
    if (d < rr) return true;
  }
  return false;
}
function windGust(cx, cy) {
  sfx.wind();
  windAng = rand(0, TAU); windT = 1.6; shake = Math.max(shake, 5);
  // пятна разбросаны по всему полю: каждое новое не ближе 300 пикселей к уже выбранным (первое лежит под подарком)
  const spots = [{ x: cx, y: cy }], want = 4 + Math.floor(Math.random() * 3);
  for (let tries = 0; spots.length < want && tries < 120; tries++) {
    const x = rand(120, W - 120), y = rand(150, H - 120);
    if (spots.every(s => Math.hypot(s.x - x, s.y - y) > 300)) spots.push({ x, y });
  }
  spots.forEach((s, i) => makeIcePatch(s.x, s.y, i ? rand(90, 150) : rand(110, 160)));
}
function drawIce() {
  for (const p of ice) {
    const e = 1 - Math.pow(1 - clamp(p.t / .8, 0, 1), 3);
    const fade = !p.perm && p.t > ICE_LIFE - 3 ? Math.max(0, (ICE_LIFE - p.t) / 3) : 1;
    ctx.save(); ctx.globalAlpha = fade * e; ctx.translate(p.x, p.y); ctx.scale(.55 + .45 * e, .55 + .45 * e);
    ctx.drawImage(p.cv, -p.S / 2, -p.S / 2); ctx.restore();
  }
}
function drawStreaks() {   // белые полосы, которые несёт ветер
  if (!streaks.length) return;
  ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.lineCap = 'round';
  for (const s of streaks) {
    const a = Math.min(1, s.life * 3) * .35, c = Math.cos(windAng), sn = Math.sin(windAng);
    ctx.strokeStyle = `rgba(235,247,255,${a})`; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(s.x, s.y); ctx.lineTo(s.x - c * s.len, s.y - sn * s.len); ctx.stroke();
  }
  ctx.restore();
}

// Попадание по снеговику: со стороны Санты отлетают комья снега и снежная пыль (не чаще раза в 0,05 с — лазер бьёт каждый кадр).
// У маленьких снеговиков комьев меньше и они мельче — по размеру врага.
// Заморозка: враг внутри ледяной глыбы (рисуется кодом). Глыба нарастает за .15 с, к концу трескается, потом раскалывается.
let iceSndT = 0;
function iceShatter(e) {
  e.frOn = false;
  burst(e.x, e.y, 12 + Math.round(e.r / 3), ['#ffffff', '#dff6ff', '#9fe0ff', '#bfeaff'], 240, .55, 3.5, false);
  burst(e.x, e.y, 6, ['#e8fbff', '#9fe8ff'], 140, .4, 2.5, true);
  if (time - iceSndT > .08) { iceSndT = time; tone(2400, .12, 'triangle', .025, -900); tone(3300, .08, 'sine', .018, -1200, .03); }   // звон, не чаще 12 раз в секунду
}
function iceSize(e, r) { return r * 1.12; }   // размер куба заморозки — по телу врага; руки, когти, ветки могут торчать наружу
const hs01 = (i, s) => { const v = Math.sin(i * 12.9898 + s) * 43758.5453; return v - Math.floor(v); };   // псевдослучайное 0..1, одно и то же для врага
// Объёмный ледяной шпиль: вид сверху на четырёхгранную пирамидку, лежащую остриём наружу.
// Свет сверху-слева: одна грань светлая, другая в тени, по ребру белый блик, на кончике искра, на земле тень вправо-вниз.
// Рисуется в текущей системе координат: основание в (0,0), направление a, длина L, полуширина wd.
const ICE_LIGHT = [-.6, -.8];   // откуда свет (в мире)
function iceSpire(a, L, wd, al = 1) {
  if (L < 1) return;
  const c = Math.cos(a), s = Math.sin(a), px = -s, py = c;   // вдоль и поперёк шпиля
  const tx = c * L, ty = s * L, b1x = px * wd, b1y = py * wd, b2x = -px * wd, b2y = -py * wd;
  ctx.save(); ctx.globalAlpha *= al;
  // тень: шпиль высокий, поэтому тень от кончика уходит вправо-вниз
  ctx.fillStyle = 'rgba(0,8,30,.3)'; ctx.beginPath(); ctx.moveTo(b1x, b1y); ctx.lineTo(tx + L * .18, ty + L * .26); ctx.lineTo(b2x, b2y); ctx.closePath(); ctx.fill();
  const lit = side => clamp(.5 + .5 * (side * (px * -ICE_LIGHT[0] + py * -ICE_LIGHT[1])) * -1, 0, 1);   // насколько грань повёрнута к свету
  for (const [bx, by, side] of [[b1x, b1y, 1], [b2x, b2y, -1]]) {
    const k = lit(side), g = ctx.createLinearGradient(0, 0, tx, ty);
    const d = `rgba(${40 + 120 * k},${110 + 110 * k},${190 + 60 * k},.96)`, t = `rgba(${200 + 55 * k},${240 + 15 * k},255,.98)`;
    g.addColorStop(0, d); g.addColorStop(1, t);
    ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(bx, by); ctx.lineTo(tx, ty); ctx.closePath(); ctx.fill();
  }
  ctx.strokeStyle = 'rgba(255,255,255,.85)'; ctx.lineWidth = Math.max(1, wd * .18); ctx.lineCap = 'round';   // ребро
  ctx.beginPath(); ctx.moveTo(c * L * .08, s * L * .08); ctx.lineTo(tx, ty); ctx.stroke();
  ctx.strokeStyle = 'rgba(20,60,120,.45)'; ctx.lineWidth = 1;   // тёмный контур, чтобы шпиль читался на светлом снегу
  ctx.beginPath(); ctx.moveTo(b1x, b1y); ctx.lineTo(tx, ty); ctx.lineTo(b2x, b2y); ctx.stroke();
  ctx.fillStyle = 'rgba(255,255,255,.9)'; ctx.beginPath(); ctx.arc(tx - c * 2, ty - s * 2, Math.max(1.2, wd * .22), 0, TAU); ctx.fill();   // искра на кончике
  ctx.restore();
}
function iceCore(R, k) {   // ледяной ком в центре, откуда растут шпили: шар с бликом
  const rr = R * (.16 + .08 * k), g = ctx.createRadialGradient(-rr * .35, -rr * .4, rr * .1, 0, 0, rr);
  g.addColorStop(0, 'rgba(250,255,255,.95)'); g.addColorStop(.5, 'rgba(150,215,250,.9)'); g.addColorStop(1, 'rgba(50,120,200,.85)');
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, rr, 0, TAU); ctx.fill();
}
// Заморозка: враг внутри ледяного куба. Вид сверху с небольшим наклоном: видна верхняя грань и боковые (нижняя и правая).
// Грани — прямоугольники с чуть неровными краями (у каждого врага свои), лёд полупрозрачный, враг виден внутри.
// Куб нарастает за .15 с, к концу трескается, потом раскалывается (iceShatter). Размер — по размаху врага (iceSize).
function drawFrostGround(e, r) {   // под кубом: иней на снегу
  const R = iceSize(e, r), k = clamp((e.frA || 0) / .12, 0, 1);
  const g = ctx.createRadialGradient(0, R * .15, R * .3, 0, R * .15, R * 1.4);
  g.addColorStop(0, `rgba(150,215,255,${.3 * k})`); g.addColorStop(1, 'rgba(190,235,255,0)');
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, R * .15, R * 1.4, 0, TAU); ctx.fill();
}
function cubeOutline(hw, hh, sd) {   // контур грани: 4 угла чуть сдвинуты, на каждой стороне 2 неровности
  const c = [[-hw, -hh], [hw, -hh], [hw, hh], [-hw, hh]].map(([x, y], i) => [x + (hs01(i, sd) - .5) * hw * .12, y + (hs01(i, sd + 9) - .5) * hh * .12]);
  const pts = [];
  for (let i = 0; i < 4; i++) {
    const [ax, ay] = c[i], [bx, by] = c[(i + 1) % 4], nx = -(by - ay), ny = bx - ax, nl = Math.hypot(nx, ny) || 1;
    pts.push([ax, ay]);
    for (const t of [.35, .7]) { const j = (hs01(i * 3 + t * 10, sd + 4) - .5) * Math.min(hw, hh) * .08; pts.push([ax + (bx - ax) * t + nx / nl * j, ay + (by - ay) * t + ny / nl * j]); }
  }
  return pts;
}
// Трещины во льду: из точки удара расходятся ломаные линии, по ходу ветвятся; к концу лёд мутнеет вокруг точки удара.
// Каждая линия — тёмная тень и белая трещина поверх, у начала толще, к концу тоньше. Форма своя у каждого врага (по e.v).
function iceCrackPaths(e) {
  if (e.crk && e.crk.v === e.v) return e.crk.p;
  const p = [], ox = (hs01(5, e.v) - .5) * .7, oy = (hs01(6, e.v) - .5) * .6, n = 5;
  for (let j = 0; j < n; j++) {
    let a = j / n * TAU + (hs01(j, e.v + 30) - .5) * .9, x = ox, y = oy;
    const pts = [[x, y]], segs = 5, L = .55 + hs01(j, e.v + 31) * .55;
    for (let k = 0; k < segs; k++) {
      a += (hs01(j * 7 + k, e.v + 32) - .5) * .8; x += Math.cos(a) * L / segs; y += Math.sin(a) * L / segs; pts.push([x, y]);
      if ((k === 1 || k === 3) && hs01(j * 5 + k, e.v + 33) > .45) {   // ответвление: появляется позже основной трещины
        let ba = a + (hs01(j + k, e.v + 34) > .5 ? 1 : -1) * (.6 + hs01(j, e.v + 35) * .5), bx = x, by = y; const bp = [[bx, by]];
        for (let q = 0; q < 3; q++) { ba += (hs01(j * 3 + q, e.v + 36) - .5) * .7; bx += Math.cos(ba) * L * .14; by += Math.sin(ba) * L * .14; bp.push([bx, by]); }
        p.push({ pts: bp, from: .35 + k * .1, w: .7 });
      }
    }
    p.push({ pts, from: j * .05, w: 1 });
  }
  e.crk = { v: e.v, p, ox, oy };
  return p;
}
function drawIceCracks(e, S, end) {
  const paths = iceCrackPaths(e), { ox, oy } = e.crk;
  const mg = ctx.createRadialGradient(ox * S, oy * S, 0, ox * S, oy * S, S * (.2 + end * .6));   // лёд мутнеет вокруг удара
  mg.addColorStop(0, `rgba(255,255,255,${.45 * end})`); mg.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = mg; ctx.fillRect(-S * 2, -S * 2, S * 4, S * 4);
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  for (const c of paths) {
    const k = clamp((end - c.from) / (1 - c.from) * 1.4, 0, 1);   // сколько трещины уже прошло
    if (k <= 0) continue;
    const m = (c.pts.length - 1) * k;
    for (const [col, off, wk] of [['rgba(20,60,110,.5)', .9, 1.4], [`rgba(255,255,255,${.75 + .25 * end})`, 0, 1]]) {
      ctx.strokeStyle = col;
      for (let i = 0; i < Math.ceil(m); i++) {
        const [ax, ay] = c.pts[i], [bx0, by0] = c.pts[i + 1], f = Math.min(1, m - i), bx = ax + (bx0 - ax) * f, by = ay + (by0 - ay) * f;
        ctx.lineWidth = (2.2 * (1 - i / c.pts.length) + .5) * c.w * wk * clamp(S / 30, .7, 1.4);
        ctx.beginPath(); ctx.moveTo(ax * S + off, ay * S + off); ctx.lineTo(bx * S + off, by * S + off); ctx.stroke();
      }
    }
  }
  ctx.fillStyle = 'rgba(255,255,255,.9)'; ctx.beginPath();   // звёздочка в точке удара
  for (let i = 0; i < 10; i++) { const a = i / 10 * TAU, rr = (i % 2 ? .03 : .075) * S * (.5 + end); ctx.lineTo(ox * S + Math.cos(a) * rr, oy * S + Math.sin(a) * rr); }
  ctx.closePath(); ctx.fill();
}
function drawIceCube(e, r) {
  const t = e.frA || 0, g = clamp(t / .15, 0, 1), end = e.fr < .7 ? 1 - e.fr / .7 : 0;
  const S = iceSize(e, r) * (g < 1 ? .55 + .5 * (1 - (1 - g) * (1 - g)) : 1.05 - .05 * clamp((t - .15) / .1, 0, 1));
  const hw = S * .92, hh = S * .86, dx = S * .1, dy = S * .3;   // полуширина, полувысота верхней грани; сдвиг боковых граней (толщина куба)
  const top = cubeOutline(hw, hh, e.v).map(([x, y]) => [x - dx * .5, y - dy * .5]);
  const bot = top.map(([x, y]) => [x + dx, y + dy]);
  ctx.save();
  if (!(enemySprite(e) && e.t === 'queen')) ctx.rotate(-e.a);   // куб стоит ровно по миру, а не по повороту врага
  ctx.rotate((hs01(3, e.v) - .5) * .25);   // и чуть повёрнут, у каждого по-своему
  ctx.globalAlpha *= clamp(g * 2.5, 0, 1);
  const path = pts => { ctx.beginPath(); pts.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)); ctx.closePath(); };
  // боковые грани: между краем верхней грани и тем же краем, сдвинутым вниз-вправо; нижние темнее правых
  const n = top.length;
  for (let i = 0; i < n; i++) {
    const [ax, ay] = top[i], [bx, by] = top[(i + 1) % n], ex = bx - ax, ey = by - ay;
    const face = ey * dx - ex * dy;   // грань видна, если смотрит вниз/вправо
    if (face <= 0) continue;
    const down = Math.abs(ex) > Math.abs(ey);
    ctx.fillStyle = down ? 'rgba(55,120,190,.82)' : 'rgba(90,160,220,.78)';
    path([[ax, ay], [bx, by], bot[(i + 1) % n], bot[i]]); ctx.fill();
  }
  ctx.strokeStyle = 'rgba(20,70,130,.55)'; ctx.lineWidth = 1.2; path(bot); ctx.stroke();   // нижний контур
  // верхняя грань: полупрозрачная, враг виден сквозь неё
  const tg = ctx.createLinearGradient(-hw, -hh, hw, hh);
  tg.addColorStop(0, 'rgba(225,248,255,.55)'); tg.addColorStop(.6, 'rgba(160,215,250,.42)'); tg.addColorStop(1, 'rgba(110,180,235,.5)');
  ctx.fillStyle = tg; path(top); ctx.fill();
  ctx.save(); path(top); ctx.clip();   // блики и пузырьки внутри верхней грани
  ctx.fillStyle = 'rgba(255,255,255,.28)'; ctx.beginPath(); ctx.moveTo(-hw, -hh * .2); ctx.lineTo(-hw * .2, -hh); ctx.lineTo(hw * .05, -hh); ctx.lineTo(-hw, hh * .05); ctx.closePath(); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,.18)'; ctx.beginPath(); ctx.moveTo(-hw * .1, hh); ctx.lineTo(hw, -hh * .1); ctx.lineTo(hw, hh * .1); ctx.lineTo(hw * .1, hh); ctx.closePath(); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,.5)';
  for (let i = 0; i < 5; i++) { ctx.beginPath(); ctx.arc((hs01(i, e.v + 20) - .5) * hw * 1.6, (hs01(i, e.v + 21) - .5) * hh * 1.6, 1 + hs01(i, e.v + 22) * 1.6, 0, TAU); ctx.fill(); }
  if (end > 0) drawIceCracks(e, S, end);
  ctx.restore();
  // кромка верхней грани: светлая сверху-слева, темнее снизу-справа
  ctx.lineJoin = 'round';
  for (let i = 0; i < n; i++) {
    const [ax, ay] = top[i], [bx, by] = top[(i + 1) % n], lit = (bx - ax) - (by - ay) > 0;
    ctx.strokeStyle = lit ? 'rgba(255,255,255,.95)' : 'rgba(200,235,255,.7)'; ctx.lineWidth = lit ? 2.2 : 1.4;
    ctx.beginPath(); ctx.moveTo(ax, ay); ctx.lineTo(bx, by); ctx.stroke();
  }
  ctx.restore();
}
