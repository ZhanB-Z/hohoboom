"use strict";
/* ---------- БОССЫ: Щелкунчик, Снеговик-великан, Снежная Королева; вьюга и карамель ---------- */
// Щелкунчик кидает грецкие орехи веером в Санту; меньше половины здоровья — больше орехов. Орехи можно сбить.
const NUTS = { cd: [2.6, 3.6], first: 2, n: 3, nRage: 5, spread: .22, speed: 290, r: 9 };
const NUT_COLS = ['#8a5a2b', '#c89a5a', '#5a3a1a', '#fff'];
function throwNuts(e) {
  const n = e.hp < e.mhp / 2 ? NUTS.nRage : NUTS.n, a0 = Math.atan2(P.y - e.y, P.x - e.x);
  const x = e.x + Math.cos(a0) * e.r, y = e.y + Math.sin(a0) * e.r;
  for (let i = 0; i < n; i++) eproj(x, y, a0 + (i - (n - 1) / 2) * NUTS.spread, NUTS.speed * rand(.92, 1.08), 'nut', NUTS.r);
  burst(x, y, 10, NUT_COLS, 160, .35, 3, true);
  BS.nutClack();   // щёлк-щёлк
}
// Снеговик-великан: кидает веер больших снежков; теряя каждую четверть здоровья, отваливается кусок — 3 снеговика,
// и сам он становится меньше. Суперудар «Вьюга»: замах wind с, потом на dur с метель — видно только круг radius вокруг Санты.
const GIANT = { shot: [2.8, 3.8], n: 3, spread: .28, speed: 270, ballR: 13, split: 3,
  bliz: { first: 7, cd: [15, 18], wind: 1.3, dur: 5.5, radius: 170, fade: .8 } };
let blizT = 0, blizK = 0;   // сколько ещё длится вьюга; насколько она сейчас густая (0..1, плавно)
let blizGiant = false;   // вьюгу наслал великан (гаснет вместе с ним) или ловушка «Буран» (длится до конца)
const TRAP_BLIZ = 5;   // ловушка «Буран»: секунды вьюги
function giantTick(e, dt) {
  // откол кусков: на 75%, 50%, 25% здоровья
  const lost = Math.floor((1 - e.hp / e.mhp) * 4);
  while ((e.spl || 0) < Math.min(lost, 3)) {
    e.spl = (e.spl || 0) + 1;
    burst(e.x, e.y, 40, ['#fff', '#dff0ff', '#bfe6ff'], 320, .7, 6, true, 200); addRing(e.x, e.y, 120, '#dff0ff', .45); shake = Math.max(shake, 10); BS.gCrunch();
    for (let i = 0; i < GIANT.split; i++) { const a = rand(0, TAU); makeEnemy('snowman', clamp(e.x + Math.cos(a) * 70, 20, W - 20), clamp(e.y + Math.sin(a) * 70, 20, H - 20), true); }
  }
  e.r = ENM.giant.r * (.65 + .35 * e.hp / e.mhp);   // тает в размерах
  if (e.bzW > 0) {   // замах вьюги: стоит, вокруг закручивается снег
    e.bzW -= dt;
    if (Math.random() < .9) { const a = rand(0, TAU), rr = rand(60, 140); burst(e.x + Math.cos(a) * rr, e.y + Math.sin(a) * rr, 1, ['#fff', '#dff0ff'], 200, .5, 4, true); }
    if (e.bzW <= 0) { blizT = GIANT.bliz.dur; blizGiant = true; sfx.wind(); noise(1.2, .2, 400); whiteFlash = Math.max(whiteFlash, .4); }
    return 0;   // скорость 0
  }
  e.bz = (e.bz ?? GIANT.bliz.first) - dt;
  if (e.bz <= 0 && blizT <= 0) { e.bz = rand(...GIANT.bliz.cd); e.bzW = GIANT.bliz.wind; callout('ВЬЮГА!', '#dff0ff', 56); sfx.wind(); BS.gHowl(); }
  e.gs = (e.gs ?? 2) - dt;
  if (e.gs <= 0) {   // веер больших снежков
    e.gs = rand(...GIANT.shot);
    const a0 = Math.atan2(P.y - e.y, P.x - e.x);
    for (let i = 0; i < GIANT.n; i++) eproj(e.x + Math.cos(a0) * e.r, e.y + Math.sin(a0) * e.r, a0 + (i - (GIANT.n - 1) / 2) * GIANT.spread, GIANT.speed, 'snow', GIANT.ballR, 1);
    BS.gThrow(); burst(e.x + Math.cos(a0) * e.r, e.y + Math.sin(a0) * e.r, 10, ['#fff', '#bfe6ff'], 160, .35, 4);
  }
  e.stp = (e.stp ?? .65) - dt;
  if (e.stp <= 0) { e.stp = .65; if (e.fr <= 0) BS.gStep(); }   // тяжёлые шаги (замороженный стоит молча)
  return 1;
}
function updateBlizzard(dt) {   // вьюга великана гаснет, если его больше нет
  if (blizT > 0 && blizGiant && !enemies.some(e => e.t === 'giant' && !e.dead)) blizT = Math.min(blizT, GIANT.bliz.fade);
  blizT = Math.max(0, blizT - dt);
  blizK += ((blizT > GIANT.bliz.fade ? 1 : blizT / GIANT.bliz.fade) - blizK) * Math.min(1, dt * 3);
}
function drawBlizzard() {   // белая мгла: видно только круг вокруг Санты, сквозь неё летит снег
  if (blizK < .01 || !P) return;
  const R = GIANT.bliz.radius;
  ctx.save(); ctx.globalAlpha = blizK;
  const g = ctx.createRadialGradient(P.x, P.y, R * .55, P.x, P.y, R * 1.25);
  g.addColorStop(0, 'rgba(200,220,245,0)'); g.addColorStop(.5, 'rgba(190,210,240,.7)'); g.addColorStop(1, 'rgba(175,195,230,.97)');
  ctx.fillStyle = g; ctx.fillRect(-60, -60, W + 120, H + 120);
  ctx.strokeStyle = 'rgba(255,255,255,.75)'; ctx.lineCap = 'round';
  for (let i = 0; i < 160; i++) {   // косые полосы снега, летят быстро
    const sx = ((i * 197.3 + time * (700 + (i % 5) * 90)) % (W + 300)) - 150, sy = ((i * 89.7 + time * (260 + (i % 7) * 30)) % (H + 200)) - 100;
    ctx.lineWidth = 1 + (i % 3); ctx.beginPath(); ctx.moveTo(sx, sy); ctx.lineTo(sx - 26, sy - 10); ctx.stroke();
  }
  ctx.restore();
}
function throwCaramel(e) {
  const x = clamp(P.x, 40, W - 40), y = clamp(P.y, 40, H - 40);
  caramels.push({ x0: e.x, y0: e.y, x, y, t: 0, land: false, life: CARAMEL.life });
  burst(e.x, e.y, 8, ['#e0a030', '#ffcf6a', '#8a4a10'], 140, .35, 4, true);
  tone(300, .25, 'sine', .05, 250);   // «шлёп» в замахе
}
function updateCaramels(dt) {
  for (const c of caramels) {
    if (!c.land) {
      c.t += dt;
      if (c.t >= CARAMEL.fly) {   // упал: растёкся
        c.land = true;
        burst(c.x, c.y, 26, ['#e0a030', '#ffcf6a', '#8a4a10', '#fff3c0'], 260, .6, 5, true, 300);
        addRing(c.x, c.y, CARAMEL.R, '#ffb84a', .4); BS.caramel();
      }
      continue;
    }
    c.life -= dt;
    if (Math.hypot(P.x - c.x, P.y - c.y) < CARAMEL.R * .9) {
      if (!(buffs.coal > 0)) addText(P.x, P.y - 40, 'ЛИПКО!', '#ffb84a', 18);
      buffs.coal = Math.max(buffs.coal || 0, CARAMEL.linger);
    }
  }
  caramels = caramels.filter(c => !c.land || c.life > 0);
}
function drawCaramels() {   // лужи и метки падения (под всеми)
  for (const c of caramels) {
    ctx.save(); ctx.translate(c.x, c.y);
    if (!c.land) {   // метка: круг сужается к моменту падения
      const k = c.t / CARAMEL.fly;
      ctx.globalAlpha = .35 + .4 * k; ctx.strokeStyle = '#ffb84a'; ctx.lineWidth = 3; ctx.setLineDash([10, 8]);
      ctx.beginPath(); ctx.arc(0, 0, CARAMEL.R * (1.4 - .4 * k), 0, TAU); ctx.stroke(); ctx.setLineDash([]);
      ctx.fillStyle = 'rgba(224,160,48,.18)'; ctx.beginPath(); ctx.arc(0, 0, CARAMEL.R * k, 0, TAU); ctx.fill();
    } else {   // лужа: неровные края, блики; в конце тает
      const a = Math.min(1, c.life / 1, (CARAMEL.life - c.life) * 6), R = CARAMEL.R;
      ctx.globalAlpha = .85 * a;
      const g = ctx.createRadialGradient(-R * .2, -R * .2, 4, 0, 0, R);
      g.addColorStop(0, '#ffd27a'); g.addColorStop(.5, '#d98a1e'); g.addColorStop(1, 'rgba(140,70,10,.85)');
      ctx.fillStyle = g; ctx.beginPath();
      for (let i = 0; i <= 16; i++) { const t = i / 16 * TAU, rr = R * (.86 + .14 * Math.sin(t * 3 + c.x) * Math.cos(t * 2 + c.y)); i ? ctx.lineTo(Math.cos(t) * rr, Math.sin(t) * rr) : ctx.moveTo(Math.cos(t) * rr, Math.sin(t) * rr); }
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = 'rgba(255,245,200,.5)';
      for (const [bx, by, br] of [[-.35, -.3, .14], [.2, -.4, .08], [.3, .25, .1]]) { ctx.beginPath(); ctx.ellipse(R * bx, R * by, R * br, R * br * .6, -.5, 0, TAU); ctx.fill(); }
    }
    ctx.restore();
  }
}
function drawCaramelAir() {   // ком в полёте по дуге
  for (const c of caramels) {
    if (c.land) continue;
    const k = c.t / CARAMEL.fly, x = c.x0 + (c.x - c.x0) * k, y = c.y0 + (c.y - c.y0) * k, h = Math.sin(k * Math.PI) * 120, sz = 13 + h * .06;
    ctx.save(); ctx.fillStyle = 'rgba(0,0,0,.25)'; ctx.beginPath(); ctx.ellipse(x, y, sz * .9, sz * .45, 0, 0, TAU); ctx.fill();
    ctx.translate(x, y - h); ctx.rotate(c.t * 8);
    const g = ctx.createRadialGradient(-sz * .3, -sz * .3, 1, 0, 0, sz); g.addColorStop(0, '#fff0b8'); g.addColorStop(.5, '#e0a030'); g.addColorStop(1, '#8a4a10');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, sz, 0, TAU); ctx.fill();
    ctx.fillStyle = '#e0a030'; ctx.beginPath(); ctx.arc(-sz * .8, sz * .4, sz * .35, 0, TAU); ctx.fill();   // капля
    ctx.restore();
  }
}
// Снежная Королева: фазы и вихревой телепорт. true — она сейчас занята телепортом (обычные ходьба и стрельба пропускаются)
function queenTick(e, dt) {
  const q = QUEEN, f = e.hp / e.mhp, ph = f > q.ph2 ? 1 : f > q.ph3 ? 2 : 3;
  if (ph > (e.qph || 1)) {   // новая фаза
    e.qph = ph;
    if (ph === 2) { e.pkCd = 1.2; callout('ЛЕДЯНЫЕ ПИКИ!', '#8fe8ff', 46); BS.qChime(); }
    else {
      e.tpCd = 1; e.pkW = 0; callout('ЯРОСТЬ КОРОЛЕВЫ!', '#8fe8ff', 52);
      shake = Math.max(shake, 14); sfx.big(); BS.qScream(); addRing(e.x, e.y, 300, '#8fe8ff', .7);
      burst(e.x, e.y, 50, ['#fff', '#bfe8ff', '#8fe8ff'], 420, .8, 5, true);
    }
  }
  if (e.appT > 0) e.appT -= dt;
  if (e.tp === 'spin') {   // крутится на месте, вокруг метель; в конце исчезает
    e.tpT -= dt; e.spinA = (e.spinA || 0) + dt * (8 + 16 * (1 - e.tpT / q.spin));
    if (Math.random() < .7) burst(e.x + rand(-40, 40), e.y + rand(-40, 40), 1, ['#fff', '#bfe8ff', '#8fe8ff'], 160, .6, 4, true);
    if (e.tpT <= 0) {
      burst(e.x, e.y, 50, ['#fff', '#bfe8ff', '#8fe8ff'], 380, .7, 4, true); addRing(e.x, e.y, 140, '#bfe8ff', .4);
      // метка там, где Санта будет через треть секунды, если не свернёт: стоять на месте опасно, уйти можно бегом или рывком
      e.mx = clamp(P.x + (P.ivx || 0) * .35, 60, W - 60); e.my = clamp(P.y + (P.ivy || 0) * .35, 60, H - 60);
      e.tp = 'gone'; e.tpT = e.mkT = q.mark;
      e.hid = true; e.x = -5000; e.y = -5000; e.px = undefined;   // далеко за полем: пули, мины и гирлянда её не находят
      tone(60, e.tpT, 'sawtooth', .05, 90); tone(900, e.tpT, 'sine', .025, 700);
    }
    return true;
  }
  if (e.tp === 'gone') { e.tpT -= dt; if (e.tpT <= 0) queenAppear(e, ph); return true; }
  if (ph === 2) {   // ледяные пики: короткий замах, потом метки там, где Санта стоит или куда бежит
    if (e.pkW > 0) {
      e.pkW -= dt;
      if (e.pkW <= 0) castSpikes(e);
    } else {
      e.pkCd = (e.pkCd ?? 2) - dt;
      if (e.pkCd <= 0 && !(e.wind > 0) && !(e.spiral > 0) && e.fr <= 0) {
        e.pkW = q.pk.cast; e.pkCd = rand(...q.pk.cd); e.sh = Math.max(e.sh, q.pk.cast + .8);   // пока колдует, не стреляет
        tone(420, q.pk.cast, 'sine', .035, 500); addRing(e.x, e.y, 60, '#bfe8ff', q.pk.cast);
      }
    }
  }
  if (ph === 3) {
    e.tpCd = (e.tpCd ?? 2) - dt;
    if (e.tpCd <= 0 && !(e.wind > 0) && !(e.spiral > 0) && e.fr <= 0) {
      e.tp = 'spin'; e.tpT = q.spin; e.spinA = 0; e.tpCd = rand(...q.cd);
      sfx.wind(); tone(300, q.spin, 'sine', .04, 900);
      return true;
    }
  }
  return false;
}
function castSpikes(e) {
  const k = QUEEN.pk, vx = P.ivx || 0, vy = P.ivy || 0, v = Math.hypot(vx, vy);
  const add = (x, y, w) => qspikes.push({ x: clamp(x, 40, W - 40), y: clamp(y, 40, H - 40), t: w, w, up: 0, hit: false, sd: rand(0, 99) });
  if (v > 60) {   // бежит: метки встают цепочкой туда, где он окажется к моменту удара каждой, если не свернёт
    for (let i = 0; i < k.n; i++) { const w = k.warn + i * k.gap; add(P.x + vx * w, P.y + vy * w, w); }
  } else {   // стоит: под ним и рядом, чтобы шаг в сторону не всегда спасал
    add(P.x, P.y, k.warn);
    const a0 = rand(0, TAU);
    for (let i = 0; i < k.near; i++) { const a = a0 + i * TAU / k.near; add(P.x + Math.cos(a) * k.R * 1.7, P.y + Math.sin(a) * k.R * 1.7, k.warn + (i + 1) * k.gap); }
  }
  e.aimHold = .35; addRing(e.x, e.y, 110, '#8fe8ff', .4); BS.qCast();
}
function updateSpikes(dt) {
  for (const s of qspikes) {
    if (s.t > 0) {
      s.t -= dt;
      if (s.t <= 0) {   // удар: пики вырываются из земли
        burst(s.x, s.y, 26, ['#fff', '#bfe8ff', '#8fe8ff'], 300, .6, 4, true); addRing(s.x, s.y, QUEEN.pk.R * 1.4, '#e6fbff', .3);
        shake = Math.max(shake, 6); tone(1500, .12, 'square', .025, -1100); tone(90, .25, 'sawtooth', .05, -40);
      }
    } else {
      s.up += dt;
      if (!s.hit && s.up < .15 && Math.hypot(P.x - s.x, P.y - s.y) < QUEEN.pk.R * .8 + P.r) { s.hit = true; hurtPlayer({ x: s.x, y: s.y }); }
    }
  }
  qspikes = qspikes.filter(s => s.up < .55);
}
function queenAppear(e, ph) {   // появляется в центре метки: кольцо осколков, кто в круге — урон и заморозка
  e.x = e.mx; e.y = e.my; e.hid = false; e.tp = null; e.appT = QUEEN.appear; e.px = undefined;
  e.ivx = e.ivy = e.kx = e.ky = 0;
  shake = Math.max(shake, 14); sfx.big(); BS.qShatter();
  addRing(e.x, e.y, QUEEN.markR * 1.7, '#bfe8ff', .55); addRing(e.x, e.y, QUEEN.markR, '#fff', .35);
  burst(e.x, e.y, 70, ['#fff', '#bfe8ff', '#8fe8ff'], 440, .8, 5, true);
  for (let i = 0; i < 12; i++) eproj(e.x, e.y, i / 12 * TAU, 220, 'shard', 7);
  if (ph === 3) { e.spiral = 26; e.spT = .3; e.spA = Math.atan2(P.y - e.y, P.x - e.x); }   // в ярости сразу ещё и спираль
  if (Math.hypot(P.x - e.x, P.y - e.y) < QUEEN.markR + P.r) freezePlayer(e);
  { const dx = e.x - P.x, dy = e.y - P.y, d = Math.hypot(dx, dy), a = d > 5 ? Math.atan2(dy, dx) : rand(0, TAU);   // отскакивает от Санты, чтобы не стоять на нём
    e.kx = Math.cos(a) * 900; e.ky = Math.sin(a) * 900; }
  e.sh = 1.4;
}
function freezePlayer(src) {   // удар льдом: урон и заморозка; щит или неуязвимость спасают от обоих
  if (P.inv > 0) return;
  const shield = buffs.shield > 0;
  hurtPlayer({ x: src.x, y: src.y });
  if (shield || state !== 'play') return;
  P.frz = QUEEN.freeze; P.ivx = P.ivy = 0; P.dashT = 0;
  addText(P.x, P.y - 34, 'ЗАМОРОЖЕН!', '#bfe8ff', 22);
}
// Ледяное пятно со шпилями: k — насколько близко удар (0…1), len — длина шпилей (1 — полная), al — прозрачность, sd — свой узор
function drawIceField(x, y, R, k, len, al, sd) {
  ctx.save(); ctx.translate(x, y); ctx.globalAlpha = al;
  // светлый иней вокруг: край пятна плавно переходит в посветлевший снег, чёткой окружности нет
  const fr = ctx.createRadialGradient(0, 0, R * .6, 0, 0, R * 1.5);
  fr.addColorStop(0, 'rgba(190,235,255,0)'); fr.addColorStop(.55, `rgba(190,235,255,${.1 + k * .14})`); fr.addColorStop(1, 'rgba(190,235,255,0)');
  ctx.fillStyle = fr; ctx.beginPath(); ctx.arc(0, 0, R * 1.5, 0, TAU); ctx.fill();
  // тёмное пятно: в центре темнее всего, к краю растворяется
  const dk = .55 + k * .4, g = ctx.createRadialGradient(0, 0, 0, 0, 0, R * 1.05);
  g.addColorStop(0, `rgba(0,2,20,${dk})`); g.addColorStop(.55, `rgba(0,4,30,${dk * .9})`); g.addColorStop(.8, `rgba(0,8,40,${dk * .5})`); g.addColorStop(1, 'rgba(0,10,45,0)');
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, R * 1.05, 0, TAU); ctx.fill();
  // ледяные шпили растут из центра в разные стороны, каждый в свой момент
  const hs = (i, s) => { const v = Math.sin(i * 12.9898 + s + sd) * 43758.5453; return v - Math.floor(v); };
  for (let i = 0; i < 11; i++) {
    const dl = hs(i, 1) * .45, kk = clamp((k - dl) / (1 - dl), 0, 1);
    if (kk <= 0) continue;
    const gr = (1 - (1 - kk) * (1 - kk)) * len;   // быстро выстреливает, потом дорастает
    const a = i / 11 * TAU + (hs(i, 2) - .5) * .5, L = R * (.55 + hs(i, 3) * .45) * gr, wd = (5 + hs(i, 4) * 6) * R / 95 * (.6 + .4 * len);
    iceSpire(a, L, wd);   // объёмный шпиль: светлая и тёмная грань, блик по ребру, тень
  }
  if (k > .05) iceCore(R * .6, k);   // ледяной ком в центре
  ctx.restore();
}
function drawQueenMarks() {
  // телепорт: тёмное пятно, где появится Королева; шпили дорастают к её появлению
  for (const e of enemies) if (e.tp === 'gone') drawIceField(e.mx, e.my, QUEEN.markR, clamp(1 - e.tpT / e.mkT, 0, 1), 1, 1, e.mx * .0137 + e.my * .0291);
  // пики: пока ждут — пятно темнеет и из него едва проклёвываются иглы; в момент удара шпили выстреливают и тают
  for (const s of qspikes) {
    if (s.t > 0) drawIceField(s.x, s.y, QUEEN.pk.R, 1 - s.t / s.w, .28, 1, s.sd);
    else { const u = s.up / .55; drawIceField(s.x, s.y, QUEEN.pk.R, 1, Math.min(1, s.up / .07) * 1.35, 1 - u * u, s.sd); }
  }
}
