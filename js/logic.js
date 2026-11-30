"use strict";
/* ---------- ИГРОВАЯ ЛОГИКА ---------- */
function mult() { return Math.min(8, 1 + Math.floor(combo / 4)); }
function addScore(pts, x, y) {
  const m = mult() * (buffs.x2 > 0 ? 2 : 1);
  const v = pts * m; score += v;
  addText(x, y - 14, '+' + v, m > 1 ? '#ffe066' : '#fff', 14 + Math.min(m, 8) * 1.5);
}
// Тело Санты для врагов: ближе этого края они не подходят, касание края ранит. P.r (16) — меньше, по нему попадают снаряды.
const bodyR = () => santaOK ? 32 : 20;
function muzzle() { const d = santaOK ? 74 : 34; return [P.x + Math.cos(P.a) * d, P.y + Math.sin(P.a) * d]; }

// Выстрел в упор: если враг стоит между Сантой и дулом, снаряд появляется прямо перед ним, а не за его спиной
function pointBlank(a, x0, y0) {
  const c = Math.cos(a), s = Math.sin(a), L = Math.hypot(x0 - P.x, y0 - P.y);
  let best = L;
  for (const e of enemies) {
    if (e.dead || e.ghost || e.hid) continue;
    const ex = e.x - P.x, ey = e.y - P.y, t = ex * c + ey * s, off = Math.abs(ex * s - ey * c);
    if (off < e.r && t > 0) { const near = t - Math.sqrt(e.r * e.r - off * off) - 4; if (near < best) best = Math.max(0, near); }
  }
  return best < L ? [P.x + c * best, P.y + s * best] : [x0, y0];
}
function fire() {
  if (P.cd > 0 || P.weapon === 'laser') return;
  const w = P.weapon, rm = rateMul(), [mxp, myp] = muzzle();
  if (w === 'mine') {
    P.cd = .35 / rm;   // было .5
    const d = Math.min(Math.hypot(mx - P.x, my - P.y), 420);
    const x = clamp(P.x + Math.cos(P.a) * d, 20, W - 20), y = clamp(P.y + Math.sin(P.a) * d, 20, H - 20);
    mines.push({ x, y, arm: .3, life: 7, kind: 'mine', fuse: 0 });   // было: arm .7, life 25 (и просто исчезала)
    const own = mines.filter(m => m.kind === 'mine');
    if (own.length > 10) { own[0].life = 0; }   // было 6; лишняя старая мина взрывается
    burst(x, y, 8, ['#fff', '#4be37a'], 90, .3, 3);
    sfx.lob(); return;
  }
  const n = (buffs.spread > 0 ? 5 : 1) + U('multi');
  const arc = n > 1 ? (buffs.spread > 0 ? .55 + .08 * U('multi') : .12 * (n - 1)) : .05;
  if (w === 'snowball') {
    P.cd = .45 / rm;   // было .65
    const dist = Math.max(120, Math.hypot(mx - P.x, my - P.y));
    for (let i = 0; i < Math.min(n, 5); i++) {
      const a = P.a + (n > 1 ? (i / (Math.min(n, 5) - 1 || 1) - .5) * Math.min(arc, .5) : 0);
      const [sx, sy] = pointBlank(a, mxp, myp);
      bullets.push({ x: sx, y: sy, vx: Math.cos(a) * 620, vy: Math.sin(a) * 620, a, gren: true,   // было 430
        dist, trav: 0,
        life: 3, hit: new Set(), col: '#fff', dead: false, dmg: 4 * dmgMul() });
    }
    sfx.lob(); shake = Math.max(shake, 3);
    burst(mxp, myp, 6, ['#fff', '#bfe6ff'], 150, .3, 3);
    return;
  }
  P.cd = .17 / rm;
  const col = buffs.pierce > 0 ? '#7fe3ff' : (buffs.ricochet > 0 || U('bounce')) ? '#ff7ad9' : '#ff4d5a';
  for (let i = 0; i < n; i++) {
    const a = P.a + (n > 1 ? (i / (n - 1) - .5) * arc : rand(-.03, .03));
    const crit = Math.random() < .08 * U('crit'), [sx, sy] = pointBlank(a, mxp, myp);
    bullets.push({ x: sx, y: sy, vx: Math.cos(a) * 760, vy: Math.sin(a) * 760, a,
      dmg: dmgMul() * (crit ? 3 : 1), crit, pierce: buffs.pierce > 0 ? 99 : U('pierce'),
      bounce: (buffs.ricochet > 0 ? 3 : 0) + U('bounce'), life: 1.4, hit: new Set(), col: crit ? '#ff9f1a' : col, dead: false });
  }
  burst(mxp, myp, 3, ['#fff3a0', '#ffb347'], 140, .15, 3, true);
  flashes.push({ x: mxp, y: myp, r: 190, t: .07, max: .07, col: '#ffcf7a' });
  P.x -= Math.cos(P.a) * .6; P.y -= Math.sin(P.a) * .6;
  shake = Math.max(shake, n > 1 ? 3 : 1);
  sfx.shoot();
}

function mineBoom(m) { m.life = 0; m.chain = 0; explode(m.x, m.y, 125, 9 * dmgMul(), false, '#4be37a'); }   // урон был 7
function explode(x, y, R, dmg, hurtP = false, col = '#ffd23f') {
  for (const m of mines) if (m.kind === 'mine' && m.life > 0 && !(m.chain > 0) && Math.hypot(m.x - x, m.y - y) < R) m.chain = .12;   // цепная реакция мин
  sfx.boom(); shake = Math.max(shake, 9);
  addRing(x, y, R, col, .45);
  flashes.push({ x, y, r: R * 2.6, t: .3, max: .3, col });
  const sg = dctx.createRadialGradient(x, y, 2, x, y, R * .8);   // подпалина на снегу
  sg.addColorStop(0, 'rgba(15,15,25,.55)'); sg.addColorStop(.7, 'rgba(30,40,70,.25)'); sg.addColorStop(1, 'rgba(30,40,70,0)');
  dctx.fillStyle = sg; dctx.beginPath(); dctx.arc(x, y, R * .8, 0, TAU); dctx.fill();
  burst(x, y, 34, [col, '#fff', '#ff9f1a'], R * 3, .6, 4, true);
  burst(x, y, 14, ['#bfe6ff', '#fff'], R * 2, .8, 3, false, 150);
  for (const e of enemies) if (!e.dead && Math.hypot(e.x - x, e.y - y) < R + e.r) {
    const d = Math.hypot(e.x - x, e.y - y) || 1;
    damageEnemy(e, dmg, (e.x - x) / d * 260, (e.y - y) / d * 260);
  }
  for (const g of gifts) if (!g.dead && Math.hypot(g.x - x, g.y - y) < R) hitGift(g);
  for (const b of eb) if (shootable(b) && Math.hypot(b.x - x, b.y - y) < R) b.dead = true;
  if (hurtP && Math.hypot(P.x - x, P.y - y) < R + P.r) hurtPlayer({ x, y });
}
function snowChips(e) {
  if (time - (e.chT || 0) < .05) return;
  e.chT = time;
  const a0 = Math.atan2(P.y - e.y, P.x - e.x) + rand(-.6, .6), hx = e.x + Math.cos(a0) * e.r * .85, hy = e.y + Math.sin(a0) * e.r * .85;
  const k = e.t === 'giant' ? 1 : .65;
  for (let i = 0; i < (e.t === 'giant' ? 8 : 5) && parts.length < 1600; i++) {
    const a = a0 + rand(-1, 1), v = rand(150, 380), life = rand(.4, .75);
    parts.push({ x: hx, y: hy, vx: Math.cos(a) * v * k, vy: Math.sin(a) * v * k, life, max: life, size: rand(3, 8) * k,
      col: ['#ffffff', '#eef5ff', '#d8e8fb'][i % 3], glow: false, grav: 0, chunk: true });
  }
  burst(hx, hy, 5, ['#ffffff', '#dff0ff'], 90, .35, 2, false);   // пыль
}
function damageEnemy(e, dmg, kx = 0, ky = 0) {
  if (e.dead || e.ghost || e.hid) return;   // hid: Королева в телепорте, её нет на поле
  e.hp -= dmg; e.fl = .1;
  if (SNOWY[e.t]) snowChips(e);
  if (!e.boss) { e.kx += kx; e.ky += ky; }
  if (e.hp <= 0) killEnemy(e); else sfx.hit();
}
function killEnemy(e) {
  e.dead = true; kills++;
  if (e.fr > 0) iceShatter(e);   // убит во льду: лёд разлетается
  const ds = enemySprite(e);
  if (ds) dying.push({ spr: ds, x: e.x, y: e.y, a: e.a, t: .18 });
  const d = ENM[e.t];
  const oldM = mult();
  combo++; comboT = 2.4; maxCombo = Math.max(maxCombo, combo);
  addScore(d.pts, e.x, e.y);
  // мульти-килл
  mk = mkT > 0 ? mk + 1 : 1; mkT = .55;
  if (MK[mk]) { callout(MK[mk][0], MK[mk][1], 48 + mk * 2, true); voice(VOICE_RULES.burst[mk]); autoSlowMo(AUTO_SLOW.burst[mk]); }
  // комбо-вехи
  if (mult() > oldM && mult() === 8) { callout('МАКСИМУМ ×8!', '#ffd23f', 52, true); whiteFlash = .5; addRing(P.x, P.y, 300, '#ffd23f', .7); }
  else if (combo === 15) callout('РАЗОГРЕВ!', '#9ae6ff', 44, true);
  else if (combo === 30) { callout('ДОМИНИРУЕШЬ!', '#ff9f1a', 50, true); voice(VOICE_RULES.streak[30]); autoSlowMo(AUTO_SLOW.streak[30]); }
  else if (combo === 60) { callout('ТЫ ВСЕХ РВЁШЬ!', '#ff2bd6', 56, true); voice(VOICE_RULES.streak[60]); autoSlowMo(AUTO_SLOW.streak[60]); }
  burst(e.x, e.y, d.boss ? 70 : 16, [d.splat, d.col, '#fff'], d.boss ? 400 : 230, .6, d.boss ? 6 : 4, false, 200);
  splat(e.x, e.y, d.splat, e.r);
  if (d.boss) {
    shake = 20; sfx.big(); if (BOSS_DIE[e.t]) BS[BOSS_DIE[e.t]](); addRing(e.x, e.y, 260, d.splat, .7);
    slowT = 1.4; zoom = .09; whiteFlash = .6;
    callout('БОСС ПОВЕРЖЕН!', '#ffd23f', 60);
    for (let i = 0; i < 3; i++) orbs.push({ x: e.x + rand(-40, 40), y: e.y + rand(-40, 40), type: randPU(), life: 14, ph: Math.random() * 6 });
    eb.forEach(b => { b.dead = true; });
  } else {
    sfx.kill();
    if (healDrops < 1 && Math.random() < .035 && P.hp < P.max) { healDrops++; orbs.push({ x: e.x, y: e.y, type: 'heal', life: 10, ph: 0 }); }   // сердце из врага: не больше 1 за волну
  }
  if (U('vamp') && vampHeals < U('vamp') && P.hp < P.max && Math.random() < .03 * U('vamp')) { vampHeals++; P.hp++;   // не больше 1 сердца за волну на уровень
    addText(P.x, P.y - 40, '+❤', '#ff6b8a', 24); }
}
function randPU() {
  const t = Object.keys(PU).filter(k => k !== 'heal');
  return t[Math.floor(Math.random() * t.length)];
}
function hurtPlayer(src) {
  if (P.inv > 0) return;
  const dx = P.x - src.x, dy = P.y - src.y, d = Math.hypot(dx, dy) || 1;
  if (src.kx !== undefined) { src.kx -= dx / d * 500; src.ky -= dy / d * 500; }
  if (buffs.shield > 0) {
    buffs.shield = 0; P.inv = 1;
    addRing(P.x, P.y, 90, '#bfe8ff', .5); burst(P.x, P.y, 25, ['#fff', '#bfe8ff'], 260, .5, 3, true);
    addText(P.x, P.y - 30, 'ЩИТ!', '#bfe8ff', 22); sfx.nova();
    return;
  }
  P.hp--; P.inv = 1.4; combo = 0; shake = 16; hurtFlash = 1;
  if (P.hp === 1) autoSlowMo(SLOW_ON.lastLife, true); else if (P.hp > 1 && P.hp <= 3) autoSlowMo(SLOW_ON.hurt3, true);
  burst(P.x, P.y, 20, ['#ff4d5a', '#fff'], 250, .5, 3, false, 100);
  sfx.hurt();
  if (P.hp <= 0) gameOver();
}
function gameOver() {
  state = 'over'; overT = 0;
  burst(P.x, P.y, 90, ['#ff4d5a', '#fff', '#ffd23f', '#e63946'], 480, 1.2, 5, true, 160);
  addRing(P.x, P.y, 260, '#ff4d5a', .8);
  shake = 22; sfx.over();
  saveBest();
}
function victory() {   // последняя волна режима пройдена
  state = 'win'; overT = 0; saveBest(); saveWin();
  callout('НОВЫЙ ГОД СПАСЁН!', '#ffd23f', 64); sfx.wave(); shake = 10;
}
function collect(type) {
  const d = PU[type];
  sfx.pick();
  addRing(P.x, P.y, 80, d.c, .5);
  burst(P.x, P.y, 20, [d.c, '#fff'], 220, .6, 3, true);
  addText(P.x, P.y - 34, d.i + ' ' + d.n, d.c, 20);
  if (d.weapon) {
    P.weapon = type; buffs[type] = d.d * (1 + .25 * U('dur'));   // подобранное оружие остаётся в слоте, старое не пропадает
    callout(d.i + ' ' + d.n.toUpperCase(), d.c, 44);
  } else if (d.d) buffs[type] = d.d * (1 + .25 * U('dur'));
  else if (type === 'heal') P.hp = Math.min(P.max, P.hp + 1);
  else if (type === 'nova') nova();
  else if (type === 'bomb') bomb();
  else if (type === 'knock') knock();
  else if (type === 'hor') horovod();
  else if (type === 'shock') frostShock();
  if (SLOW_ON[type]) autoSlowMo(SLOW_ON[type], true);
  if (type === 'slowmo') { sfx.slow(); callout('⏱️ ЗАСТЫВШЕЕ ВРЕМЯ', '#9fc8ff', 44); }
}
function setWeapon(k) {
  if (!P || state !== 'play' || P.weapon === k) return;
  if (k !== 'candy' && !(buffs[k] > 0)) return;
  P.weapon = k; P.cd = Math.max(P.cd, .12); P.beam = null;
  sfx.swap();
  const d = k === 'candy' ? { i: '🍭', n: 'Леденцовая пушка', c: '#ff4d5a' } : PU[k];
  addText(P.x, P.y - 34, d.i + ' ' + d.n, d.c, 18);
}
function cycleWeapon(dir) {
  const own = ['candy', ...WEAPS.filter(k => buffs[k] > 0)];
  if (own.length < 2) return;
  setWeapon(own[(own.indexOf(P.weapon) + dir + own.length) % own.length]);
}
function nova() {
  sfx.nova(); addRing(P.x, P.y, Math.max(W, H), '#8fd8ff', .8); shake = 8; whiteFlash = .25;
  burst(P.x, P.y, 80, ['#fff', '#8fd8ff', '#bfe8ff'], 600, .8, 3, true);
  enemies.forEach(e => { e.fr = 4; damageEnemy(e, 2); });
  eb.forEach(b => { b.dead = true; });
}
function bomb() {
  sfx.bomb(); shake = 24; whiteFlash = .4;
  const cols = ['#ff4d4d', '#ffd23f', '#4be37a', '#4db8ff', '#ff7ad9', '#fff'];
  for (let i = 0; i < 7; i++) {
    const x = rand(80, W - 80), y = rand(80, H - 80);
    setTimeout(() => { if (state === 'play' || state === 'over') { burst(x, y, 60, cols[i % cols.length], 380, 1, 4, true, 120); addRing(x, y, 140, cols[i % cols.length], .6); } }, i * 90);
  }
  addRing(P.x, P.y, 360, '#ffd23f', .7);
  enemies.forEach(e => { if (Math.hypot(e.x - P.x, e.y - P.y) < 380) damageEnemy(e, 12); });
  eb.forEach(b => { b.dead = true; });
}
function knock() {   // «Снежный вихрь»: волна от Санты отбрасывает всех вокруг, снаряды врагов исчезают
  sfx.wind(); shake = Math.max(shake, 10);
  const R = 650;   // радиус вихря (было 460)
  addRing(P.x, P.y, R, '#e8f6ff', .7); addRing(P.x, P.y, R * .6, '#bfe8ff', .5); addRing(P.x, P.y, R * .3, '#fff', .35);
  burst(P.x, P.y, 110, ['#fff', '#e8f6ff', '#bfe8ff'], 900, .8, 4);
  for (const e of enemies) {
    if (e.dead || e.ghost || e.hid) continue;
    const dx = e.x - P.x, dy = e.y - P.y, d = Math.hypot(dx, dy) || 1;
    if (d > R) continue;
    const f = (e.boss ? 550 : 2200) * (1 - .55 * d / R);   // ближних сильнее, но и дальних заметно; боссов слабее (было 1400/350 и почти ноль у края)
    e.kx += dx / d * f; e.ky += dy / d * f; e.ivx = 0; e.ivy = 0;
    damageEnemy(e, 1);
  }
  eb.forEach(b => { b.dead = true; });
}
function horovod() {   // «Хоровод»: два кольца по 24 пули во все стороны, второе со сдвигом на полшага
  const ring = off => {
    if (state !== 'play' || !P) return;
    for (let i = 0; i < 24; i++) {
      const a = (i + off) / 24 * TAU;
      bullets.push({ x: P.x + Math.cos(a) * 30, y: P.y + Math.sin(a) * 30, vx: Math.cos(a) * 700, vy: Math.sin(a) * 700, a,
        dmg: 2 * dmgMul(), crit: false, pierce: 1 + U('pierce'), bounce: U('bounce'), life: 1.2, hit: new Set(), col: LIGHTS[i % LIGHTS.length], dead: false });
    }
    addRing(P.x, P.y, 160, '#ffd23f', .35); flashes.push({ x: P.x, y: P.y, r: 260, t: .15, max: .15, col: '#ffd23f' });
    sfx.boom();
  };
  ring(0); setTimeout(() => ring(.5), 160);
}
function frostShock() {   // «Морозный шок»: ледяная молния от Санты прыгает зигзагом по ближайшим врагам, бьёт и замораживает
  sfx.nova(); whiteFlash = Math.max(whiteFlash, .15); shake = Math.max(shake, 6);
  const done = new Set(); let prev = P;
  for (let k = 0; k < 26; k++) {   // было 16 врагов
    let nx = null, nd = k ? 340 : 520;   // первый прыжок от Санты дальний, дальше от врага к врагу (было 420 и 260)
    for (const e of enemies) {
      if (e.dead || e.ghost || e.hid || done.has(e)) continue;
      const d = Math.hypot(e.x - prev.x, e.y - prev.y);
      if (d < nd) { nd = d; nx = e; }
    }
    if (!nx) break;
    const a = prev, b = nx;
    done.add(nx); prev = nx;
    setTimeout(() => {   // прыжки идут друг за другом, видно, как молния бежит
      if (state !== 'play') return;
      zaps.push({ x1: a.x, y1: a.y, x2: b.x, y2: b.y, col: '#9fe8ff', t: .4, max: .4, w: 15, seed: Math.random() * 99 });
      flashes.push({ x: b.x, y: b.y, r: 170, t: .25, max: .25, col: '#9fe8ff' });
      burst(b.x, b.y, 16, ['#fff', '#9fe8ff', '#bfe8ff'], 220, .4, 3, true);
      if (!b.dead) { b.fr = Math.max(b.fr || 0, .8); damageEnemy(b, 6 * dmgMul()); }
      sfx.zap();
    }, k * 45);
  }
  if (!done.size) addText(P.x, P.y - 40, 'некого бить…', '#9fe8ff', 18);
}
function chainZap(from, dmg) {   // «Гирлянда»: разряд перескакивает на ближайшего врага, по одному прыжку за уровень
  const done = new Set([from]); let cur = from;
  for (let k = 0; k < U('chain'); k++) {
    let nx = null, nd = 170;
    for (const e of enemies) {
      if (e.dead || e.ghost || e.hid || done.has(e)) continue;
      const d = Math.hypot(e.x - cur.x, e.y - cur.y);
      if (d < nd) { nd = d; nx = e; }
    }
    if (!nx) break;
    const col = LIGHTS[k % LIGHTS.length];   // каждый прыжок своего цвета, как лампочки гирлянды
    zaps.push({ x1: cur.x, y1: cur.y, x2: nx.x, y2: nx.y, col, t: .28, max: .28, seed: Math.random() * 99 });   // было .16 с
    flashes.push({ x: nx.x, y: nx.y, r: 130, t: .18, max: .18, col });
    burst(nx.x, nx.y, 5, [col, '#fff'], 160, .3, 2.5, true);
    done.add(nx); cur = nx;
    damageEnemy(nx, dmg);
  }
  if (done.size > 1) sfx.zap();
}
function hitGift(g) {
  if (g.dead) return;
  g.hp--; g.fl = .12; sfx.hit();
  burst(g.x, g.y, 5, [g.col, '#ffd23f'], 180, .4, 3, true);
  if (g.hp <= 0) openGift(g);
}
function openGift(g) {
  g.dead = true;
  if (g.trap && U('sniff') >= 3) addText(g.x, g.y - 30, 'ЛОВУШКА ОБЕЗВРЕЖЕНА!', '#7dff9a', 16);   // Чутьё 3: вместо ловушки — обычный бонус
  else if (g.trap) { trapEffect(g); return; }
  sfx.gift();
  flashes.push({ x: g.x, y: g.y, r: 200, t: .3, max: .3, col: '#ffd23f' });
  burst(g.x, g.y, 40, [g.col, '#ffd23f', '#fff', '#4be37a', '#4db8ff'], 330, .9, 4, true, 250);
  addRing(g.x, g.y, 90, '#ffd23f', .4);
  orbs.push({ x: g.x, y: g.y, type: g.type, life: 12, ph: Math.random() * 6 });
}
function trapEffect(g) {
  sfx.trap();
  burst(g.x, g.y, 40, ['#222', '#ff4d5a', '#555'], 300, .8, 4, false, 100);
  addRing(g.x, g.y, 90, '#ff4d5a', .4);
  const tw = MODES[mode].tw || TRAP_W;   // на Вечной мерзлоте ветер со льдом выпадает чаще
  let k = 0, rr = Math.random() * tw.reduce((a, b) => a + b, 0);
  while (k < tw.length - 1 && (rr -= tw[k]) > 0) k++;
  if (k === 0) {
    callout('ЛОВУШКА: ОРДА!', '#ff6b6b', 50);
    for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; makeEnemy('imp', g.x + Math.cos(a) * 50, g.y + Math.sin(a) * 50, true); }
  } else if (k === 1) {
    callout('ЛОВУШКА: КАРАМЕЛЬ!', '#e0a030', 50);
    buffs.coal = 5;
  } else if (k === 2) {
    callout('ЛОВУШКА: ХЛОПУШКА!', '#ffa94d', 46);
    mines.push({ x: g.x, y: g.y, kind: 'cracker', fuse: 1.3, arm: 0, life: 5 });
  } else if (k === 3) {
    callout('ЛОВУШКА: ВЕТЕР! ЛЁД!', '#9ae6ff', 48);
    windGust(g.x, g.y);
  } else {   // та же вьюга, что у Снеговика-великана: видно только круг вокруг Санты
    callout('ЛОВУШКА: БУРАН!', '#4d8dff', 50);
    blizT = Math.max(blizT, TRAP_BLIZ); blizGiant = false;
    sfx.wind(); noise(1.2, .2, 400); whiteFlash = Math.max(whiteFlash, .4);
  }
}
