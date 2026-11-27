"use strict";
/* ---------- ОБНОВЛЕНИЕ ---------- */
function updateFx(dt) {
  for (const f of flakes) {
    f.y += f.vy * dt; f.x += Math.sin(time * .8 + f.ph) * 18 * dt + 10 * dt;
    if (f.y > H + 5) { f.y = -5; f.x = rand(0, W); }
    if (f.x > W + 5) f.x = -5;
  }
  for (const p of parts) { p.x += p.vx * dt; p.y += p.vy * dt; p.vy += p.grav * dt; p.vx *= 1 - 1.8 * dt; p.vy *= 1 - 1.8 * dt; p.life -= dt; }
  parts = parts.filter(p => p.life > 0);
  for (const t of texts) { t.y -= 34 * dt; t.life -= dt * 1.1; }
  texts = texts.filter(t => t.life > 0);
  for (const r of rings) { r.t -= dt; r.r = r.max * (1 - r.t / r.life); }
  rings = rings.filter(r => r.t > 0);
  for (const c of callouts) c.t -= dt;
  for (const z of zaps) z.t -= dt;
  zaps = zaps.filter(z => z.t > 0);
  callouts = callouts.filter(c => c.t > 0);
  for (const f of flashes) f.t -= dt;
  flashes = flashes.filter(f => f.t > 0);
  for (const d of dying) d.t -= dt;
  dying = dying.filter(d => d.t > 0);
  for (const p of prints) p.t += dt;
  prints = prints.filter(p => p.t < PRINT_LIFE);
  for (const p of ice) {
    p.t += dt;
    if (p.t < .8) burst(p.x + rand(-p.r, p.r) * .7, p.y + rand(-p.r, p.r) * .7, 1, ['#ffffff', '#dfefff'], 260, .7, 3.5);   // сдутый снег
  }
  ice = ice.filter(p => p.perm || p.t < ICE_LIFE);
  if (windT > 0) {
    windT -= dt;
    for (let k = 0; k < Math.ceil(70 * dt); k++) streaks.push({ x: rand(-200, W), y: rand(-100, H + 100), len: rand(80, 220), life: rand(.35, .6), sp: rand(1200, 1800) });
  }
  for (const s of streaks) { s.x += Math.cos(windAng) * s.sp * dt; s.y += Math.sin(windAng) * s.sp * dt; s.life -= dt; }
  streaks = streaks.filter(s => s.life > 0);
  decT += dt;   // следы и пятна медленно заметает снегом
  if (decT > .3) { decT = 0; dctx.globalCompositeOperation = 'destination-out'; dctx.fillStyle = 'rgba(0,0,0,.035)'; dctx.fillRect(0, 0, W, H); dctx.globalCompositeOperation = 'source-over'; }
  shake = Math.max(0, shake - 40 * dt);
  zoom = Math.max(0, zoom - .12 * dt);
  hurtFlash = Math.max(0, hurtFlash - dt * 2);
  whiteFlash = Math.max(0, whiteFlash - dt * 1.5);
}

const shootable = b => b.kind === 'snow' || b.kind === 'nut';   // снаряды, которые сбиваются пулями, взрывами и лазером
function eproj(x, y, a, sp, kind, r, hp = 0) {
  eb.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, a, kind, r, hp, life: 7, dead: false });
}
function handPos(e) {   // точка вылета снаряда: hand в картинке позы атаки, повёрнутая вместе с врагом; без картинки — центр врага
  const spr = enemySprite(e);
  if (!spr || !spr.hand) return [e.x, e.y];
  const sc = spr.aimS || spr.s, ox = (spr.hand[0] - spr.aimPx) * sc, oy = (spr.hand[1] - spr.aimPy) * sc;
  const ca = Math.cos(e.a), sa = Math.sin(e.a);
  return [e.x + ca * ox - sa * oy, e.y + sa * ox + ca * oy];
}
function enemyFire(e) {
  const a = Math.atan2(P.y - e.y, P.x - e.x);
  if (e.t === 'elf') { const [hx, hy] = handPos(e); eproj(hx, hy, Math.atan2(P.y - hy, P.x - hx), 400, 'arrow', 5); e.sh = rand(2, 3.2); e.aimHold = .2; tone(500, .08, 'triangle', .03, -200); }
  else if (e.t === 'thrower') {
    // снежок вылетает из поднятой руки: в картинке броска она сзади и сбоку от центра (hand — центр снежка в картинке)
    const [hx, hy] = handPos(e);
    eproj(hx, hy, Math.atan2(P.y - hy, P.x - hx), 190, 'snow', 13, 1);
    e.sh = rand(3, 4); e.aimHold = .25; sfx.lob();
  }
  else if (e.t === 'queen') {
    const p = e.pat++ % 3;
    if (p === 0) for (let i = 0; i < 16; i++) eproj(e.x, e.y, i / 16 * TAU + e.ph, 170, 'shard', 7);
    else if (p === 1) for (let i = -2; i <= 2; i++) eproj(e.x, e.y, a + i * .16, 300, 'shard', 7);
    else { e.spiral = 26; e.spT = 0; e.spA = a; }
    addRing(e.x, e.y, 70, '#8fe8ff', .4); BS.qCast();
    e.sh = 2.3;
  }
}
// Один кадр игры. Для монстров время может идти медленнее (бонус «Застывшее время», замедление), для Санты и пуль — нет.
function update(dt) {
  updatePlayer(dt);
  for (const k in buffs) if (buffs[k] > 0) buffs[k] -= dt;
  if (autoSlow > 0) autoSlow -= dt; if (autoSlowCd > 0) autoSlowCd -= dt;
  if (comboT > 0) { comboT -= dt; if (comboT <= 0) combo = 0; }
  if (mkT > 0) mkT -= dt;
  if (updateWave(dt)) return;   // волна пройдена: открыт экран улучшений
  updateBullets(dt);
  crowdCheck();   // может включить замедление, поэтому до расчёта времени монстров
  const edt = dt * enemyTimeMul();
  updateSpikes(edt); updateCaramels(edt); updateBlizzard(dt);
  updateEnemies(edt);
  updateEnemyShots(edt);
  updateMines(dt);
  updatePickups(dt);
  updateFx(dt);
}
// Санта: движение, рывок, следы, стрельба
function updatePlayer(dt) {
  if (P.weapon !== 'candy' && !(buffs[P.weapon] > 0)) P.weapon = 'candy';
  // движение игрока
  const ix = (keys.KeyD || keys.ArrowRight ? 1 : 0) - (keys.KeyA || keys.ArrowLeft ? 1 : 0);
  const iy = (keys.KeyS || keys.ArrowDown ? 1 : 0) - (keys.KeyW || keys.ArrowUp ? 1 : 0);
  const il = Math.hypot(ix, iy);
  P.moving = il > 0;
  P.a =Math.atan2(my - P.y, mx - P.x);
  P.dashCd -= dt;
  if ((keys.ShiftLeft || keys.ShiftRight) && P.dashCd <= 0 && P.dashT <= 0 && P.frz <= 0) {
    P.dashT = .18; P.inv = Math.max(P.inv, .38); P.dashCd = 1.6 * (1 - .2 * U('dash'));
    P.dvx = il ? ix / il : Math.cos(P.a); P.dvy = il ? iy / il : Math.sin(P.a);
    sfx.dash(); addRing(P.x, P.y, 50, '#fff', .3);
  }
  if (P.dashT > 0) {
    P.dashT -= dt; P.x += P.dvx * 800 * dt; P.y += P.dvy * 800 * dt;
    burst(P.x, P.y, 2, ['#fff', '#9ae6ff'], 50, .4, 5, true);
  } else {
    const spd = 235 * (buffs.speed > 0 ? 1.5 : 1) * (1 + .1 * U('speed')) * (buffs.coal > 0 ? .55 : 1) * (P.frz > 0 ? 0 : 1);   // заморожен: стоит, но стреляет
    // скорость плавно подтягивается к желаемой: на снегу почти мгновенно, на льду медленно (скольжение и занос)
    const onIce = iceAt(P.x, P.y), rt = Math.min(1, (onIce ? 1.4 : 16) * dt);
    P.ivx = (P.ivx || 0) + ((il ? ix / il * spd : 0) - (P.ivx || 0)) * rt;
    P.ivy = (P.ivy || 0) + ((il ? iy / il * spd : 0) - (P.ivy || 0)) * rt;
    P.x += P.ivx * dt; P.y += P.ivy * dt;
    const sp2 = Math.hypot(P.ivx, P.ivy);
    if (il) P.step += dt * 12;
    if (sp2 > 20) {
      P.fd = (P.fd || 0) + sp2 * dt;
      if (P.fd > 26) {   // следы на снегу, через 2–3 секунды заносятся (на льду следов нет)
        P.fd = 0; P.fs = -(P.fs || 1);
        const ma = Math.atan2(P.ivy, P.ivx);
        addPrint(P.x - Math.sin(ma) * 8 * P.fs, P.y + Math.cos(ma) * 8 * P.fs, ma, 'boot', 6);
      }
    }
    if (il && !onIce && Math.random() < .5) burst(P.x, P.y + 10, 1, 'rgba(255,255,255,.7)', 30, .4, 2.5);
    if (onIce && sp2 > 120 && Math.random() < .4) burst(P.x, P.y, 1, ['#dff6ff', '#ffffff'], 40, .3, 2, true);   // ледяные искры
  }
  P.x = clamp(P.x, 22, W - 22); P.y = clamp(P.y, 22, H - 22);
  P.cd -= dt; P.inv -= dt; if (P.frz > 0) P.frz -= dt;
  const trig = mouseDown || keys.Space;
  P.beam = null;
  if (trig) {
    if (P.weapon === 'laser') laserTick(dt); else fire();
  }
  beamSound(!!P.beam);   // гул лазера, пока луч включён
}
// появление монстров по очереди, конец волны, новые подарки; true — волна пройдена
function updateWave(dt) {
  if (spawnQ.length) {
    spawnT -= dt;
    if (spawnT <= 0 && introT <= 0) { spawnEnemy(spawnQ.shift()); spawnT = Math.max(.22, 1.05 - wave * .06) * rand(.6, 1.2); }
  } else if (!enemies.length) {
    if (clearT === 0) callout('ВОЛНА ПРОЙДЕНА!', '#9ae6ff', 52);
    clearT += dt;
    if (clearT > 1.3) { clearT = 0; if (wave >= MODES[mode].waves) victory(); else openUpgrade(); return true; }
  } else clearT = 0;
  nextGift -= dt;
  if (nextGift <= 0) { if (gifts.length < 3 + U('luck')) spawnGift(); nextGift = rand(6, 10) * (1 - .05 * U('gifts')) / (1 + .2 * U('luck')); }   // клевер: подарки чаще, доля ловушек та же
  banner -= dt;
  return false;
}
// пули Санты: полёт, рикошет, попадания по монстрам, снежкам и подаркам
function updateBullets(dt) {
  for (const b of bullets) {
    b.x += b.vx * dt; b.y += b.vy * dt; b.life -= dt;
    if (b.gren) {
      b.trav += Math.hypot(b.vx, b.vy) * dt;
      if (Math.random() < .7) burst(b.x, b.y, 1, '#dff0ff', 25, .3, 3);
      let boom = b.trav >= b.dist || b.life <= 0;
      if (!boom) for (const e of enemies) if (!e.dead && Math.hypot(e.x - b.x, e.y - b.y) < e.r + 8) { boom = true; break; }
      if (!boom) for (const g of gifts) if (!g.dead && Math.hypot(g.x - b.x, g.y - b.y) < 26) { boom = true; break; }
      if (boom || b.x < -20 || b.x > W + 20 || b.y < -20 || b.y > H + 20) { b.dead = true; explode(clamp(b.x, 0, W), clamp(b.y, 0, H), 95, b.dmg, false, '#bfe6ff'); }
      continue;
    }
    if (Math.random() < .6) burst(b.x, b.y, 1, b.col, 20, .25, 2.5, true);
    if (b.bounce > 0) {
      if (b.x < 0 || b.x > W) { b.vx *= -1; b.x = clamp(b.x, 0, W); b.bounce--; b.a = Math.atan2(b.vy, b.vx); }
      if (b.y < 0 || b.y > H) { b.vy *= -1; b.y = clamp(b.y, 0, H); b.bounce--; b.a = Math.atan2(b.vy, b.vx); }
    } else if (b.x < -20 || b.x > W + 20 || b.y < -20 || b.y > H + 20) b.dead = true;
    if (b.life <= 0) b.dead = true;
    if (b.dead) continue;
    for (const e of enemies) {
      if (e.dead || b.hit.has(e)) continue;
      if (Math.hypot(e.x - b.x, e.y - b.y) < e.r + 4) {
        b.hit.add(e);
        burst(b.x, b.y, 4, [ENM[e.t].splat, '#fff'], 160, .3, 2.5);
        if (b.crit) addText(e.x, e.y - e.r - 6, 'КРИТ!', '#ff9f1a', 16);
        damageEnemy(e, b.dmg, b.vx * .1, b.vy * .1);
        if (U('chain')) chainZap(e, b.dmg * .5);
        if (b.pierce > 0) b.pierce--; else { b.dead = true; break; }
      }
    }
    if (b.dead) continue;
    for (const s of eb) if (shootable(s) && !s.dead && Math.hypot(s.x - b.x, s.y - b.y) < s.r + 4) {
      s.dead = true; b.dead = true; burst(s.x, s.y, 14, s.kind === 'nut' ? NUT_COLS : ['#fff', '#bfe6ff'], 200, .5, 3, s.kind === 'nut'); addScore(5, s.x, s.y);
      if (s.kind === 'nut') tone(1200, .05, 'square', .03, -700);   // орех раскололся
      break;
    }
    if (b.dead) continue;
    for (const g of gifts) {
      if (g.dead) continue;
      if (Math.hypot(g.x - b.x, g.y - b.y) < 24) {
        b.dead = b.pierce <= 0; if (!b.dead) b.pierce--;
        hitGift(g);
        if (b.dead) break;
      }
    }
  }
  bullets = bullets.filter(b => !b.dead);
}
function crowdCheck() {
  if (autoSlowCd <= 0) {   // толпа вплотную к Санте
    let near = 0;
    for (const e of enemies) if (!e.dead && !e.ghost && !e.hid && Math.hypot(e.x - P.x, e.y - P.y) < CROWD_R) near++;
    if (near >= CROWD_N) autoSlowMo(CROWD_SLOW);
  }
}
// монстры: каждый по очереди, потом расталкиваем тех, кто налез друг на друга
function updateEnemies(dt) {
  for (const e of enemies) updateEnemy(e, dt);
  for (let i = 0; i < enemies.length; i++) for (let j = i + 1; j < enemies.length; j++) {
    const a = enemies[i], b = enemies[j], dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy), m = a.r + b.r - 4;
    if (d < m && d > .01) { const o = (m - d) / 2 / d; a.x -= dx * o; a.y -= dy * o; b.x += dx * o; b.y += dy * o; }
  }
  const br = bodyR();
  for (const e of enemies) {   // ближе края тела Санты не заходят: остаются снаружи, видно, кто напирает
    if (e.dead || e.hid || e.ghost) continue;
    const dx = e.x - P.x, dy = e.y - P.y, d = Math.hypot(dx, dy), m = e.r + br;
    if (d < m && d > .01) { e.x = P.x + dx / d * m; e.y = P.y + dy / d * m; }
  }
  enemies = enemies.filter(e => !e.dead);
}
function updateEnemy(e, dt) {
  const d0 = ENM[e.t];
  const dx = P.x - e.x, dy = P.y - e.y, d = Math.hypot(dx, dy) || 1;
  if (!(e.fr > 0)) e.a = Math.atan2(dy, dx);   // замороженный не поворачивается внутри льда
  e.fl -= dt;
  if (e.aimHold > 0) e.aimHold -= dt;
  if (e.t === 'queen') {
    // взгляд догоняет Санту плавно, без рывков; позы и ярость перетекают друг в друга
    const fa = e.fa ?? e.a; e.fa = fa + Math.atan2(Math.sin(e.a - fa), Math.cos(e.a - fa)) * Math.min(1, 3 * dt);
    const step = (k, to, rate) => k + clamp(to - k, -rate * dt, rate * dt);
    e.aimK = step(e.aimK || 0, e.wind > 0 || e.aimHold > 0 || e.pkW > 0 ? 1 : 0, 5);
    e.rgK = step(e.rgK || 0, e.tp === 'spin' || e.qph === 3 ? 1 : 0, 4);
    // снежная пыль с подола, когда она плывёт
    const vs = Math.hypot(e.ivx || 0, e.ivy || 0);
    if (!e.hid && vs > 20) for (let i = 0, n = vs / 45 + Math.random(); i < n - 1; i++) {
      const sx = -e.ivy / vs, sy = e.ivx / vs, w = rand(-1, 1) * e.r * 1.3, bk = e.r * rand(1, 1.8);
      burst(e.x - e.ivx / vs * bk + sx * w, e.y - e.ivy / vs * bk + sy * w, 1, ['#e8f8ff', '#a8e4ff', '#ffffff', '#cfefff'], 18, 1.5, 3.4, true);
    }
  }
  if (e.ghost) {   // босс ещё «проявляется»: дым, искры, кольца
    if (Math.random() < .8) burst(e.x + rand(-40, 40), e.y + rand(-10, 40), 1, ['#6a1b9a', '#ff2b2b', '#222'], 90, .9, 5, true, -120);
    if (Math.random() < .04) addRing(e.x, e.y, 130, '#ff2b2b', .6);
    return;
  }
  if (e.t === 'queen' && queenTick(e, dt)) return;   // телепорт: вихрь, исчезновение, метка
  if (!e.entered && e.x > 25 && e.x < W - 25 && e.y > 25 && e.y < H - 25) e.entered = true;
  if (e.fr > 0) {
    if (!e.frOn) { e.frOn = true; e.frA = 0; e.crS = -1; }   // только что заморозили: лёд нарастает
    e.frA += dt; e.fr -= dt;
    const cs = e.fr < .7 ? Math.floor((1 - e.fr / .7) * 3) : -1;   // трещины растут ступенями: на каждой — крошки льда и треск
    if (cs > (e.crS ?? -1)) { e.crS = cs; if (cs >= 0) { burst(e.x, e.y - e.r * .2, 4, ['#ffffff', '#dff6ff'], 110, .35, 2, false); if (time - iceSndT > .06) { iceSndT = time; noise(.05, .08, 5000); } } }
    if (e.fr <= 0) iceShatter(e);   // оттаял: лёд раскалывается
  }
  else {
    let sp = e.sp, mvx = dx / d, mvy = dy / d;
    if (d0.pref && e.entered) {
      e.sdT -= dt; if (e.sdT <= 0) { e.sd *= -1; e.sdT = rand(2, 4); }
      if (e.t === 'queen') {
        // Королева: отступ, подход и обход сбоку смешиваются плавно, сторону обхода меняет по дуге
        e.sdS = (e.sdS ?? e.sd) + (e.sd - (e.sdS ?? e.sd)) * Math.min(1, 1.2 * dt);
        const rad = clamp((d - d0.pref) / 90, -1, 1), tan = (1 - Math.abs(rad) * .6) * e.sdS * .6, ux = mvx, uy = mvy;
        mvx = ux * rad - uy * tan; mvy = uy * rad + ux * tan;
      } else if (d < d0.pref - 60) { mvx = -mvx; mvy = -mvy; sp *= .8; }
      else if (d <= d0.pref + 40) { const t = mvx; mvx = -mvy * e.sd; mvy = t * e.sd; sp *= .5; }
      e.sh -= dt;
      if (e.pkW > 0) sp *= .25;   // Королева колдует пики: почти стоит
      if (e.wind > 0) { e.wind -= dt; sp *= .3; if (e.wind <= 0) enemyFire(e); }
      else if (e.sh <= 0) e.wind = e.t === 'queen' ? .7 : .5;
      if (e.spiral > 0) { e.spT -= dt; if (e.spT <= 0) { e.spT = .07; eproj(e.x, e.y, e.spA, 210, 'shard', 7); e.spA += .55; e.spiral--; } }
    }
    if (e.t === 'krampus') {
      if (e.cwind > 0) {   // приседание перед рывком: почти стоит на месте, игрок успевает среагировать
        e.cwind -= dt; sp *= .15;
        if (e.cwind <= 0) {   // рывок: направление фиксируется в момент старта, поэтому от него можно увернуться
          e.dashT = KC_DASH; e.dash = rand(2.5, 4.5); e.ddx = dx / d; e.ddy = dy / d;
          shake = Math.max(shake, 10); BS.krRoar(); addRing(e.x, e.y, 90, '#b44cff', .35);
        }
      } else {
        e.dash -= dt;
        if (e.dashT > 0) {
          e.dashT -= dt; sp *= KC_DASH_SPEED; mvx = e.ddx; mvy = e.ddy; e.a = Math.atan2(e.ddy, e.ddx);
          burst(e.x, e.y, 2, ['#b44cff', '#ff2b2b', '#fff'], 90, .5, 5, true);
        }
        else if (e.dash <= 0) { e.cwind = KC_WIND; BS.krGrowl(); }
      }
    }
    if (e.t === 'giant' && e.entered) sp *= giantTick(e, dt);
    if (e.t === 'nutcracker' && e.entered) {
      e.st -= dt; e.sm -= dt;
      if (e.stW > 0) {
        e.stW -= dt; sp = 0;
        if (e.stW <= 0) { shocks.push({ x: e.x, y: e.y, r: e.r, max: 380, hit: false }); shake = 14; BS.nutStomp(); }
      } else if (e.st <= 0) { e.stW = .9; e.st = rand(4, 5.5); BS.nutWind(); }
      e.nt = (e.nt ?? NUTS.first) - dt;
      if (e.nt <= 0 && !(e.stW > 0)) {   // во время удара о землю не кидает
        e.nt = rand(...NUTS.cd); e.nk = (e.nk || 0) + 1;
        if (e.nk % CARAMEL.every === 0) throwCaramel(e); else throwNuts(e);
      }
      if (e.sm <= 0) {
        e.sm = 9; callout('ПОДКРЕПЛЕНИЕ!', '#ffa94d', 40); BS.march();
        for (let i = 0; i < 3; i++) { const a = rand(0, TAU); makeEnemy('ginger', clamp(e.x + Math.cos(a) * 60, 20, W - 20), clamp(e.y + Math.sin(a) * 60, 20, H - 20), true); }
      }
    }
    // на льду монстры тоже скользят: скорость подтягивается к желаемой медленно
    // Королева не ходит, а плывёт: разгоняется и тормозит медленно
    const eRt = Math.min(1, (e.t === 'queen' ? 2.2 : iceAt(e.x, e.y) ? 1.2 : 18) * dt);
    e.ivx = (e.ivx || 0) + (mvx * sp - (e.ivx || 0)) * eRt; e.ivy = (e.ivy || 0) + (mvy * sp - (e.ivy || 0)) * eRt;
    e.x += e.ivx * dt; e.y += e.ivy * dt; e.ph += dt * sp / 12;
    if ((d0.pref || e.t === 'krampus') && e.entered) { e.x = clamp(e.x, 30, W - 30); e.y = clamp(e.y, 30, H - 30); }
  }
  e.x += e.kx * dt; e.y += e.ky * dt;
  const f = Math.pow(.02, dt); e.kx *= f; e.ky *= f;
  const pr = PRINTS[e.t];   // следы: каждый тип оставляет свой отпечаток через заданное расстояние
  if (pr && e.px !== undefined) {
    const mdx = e.x - e.px, mdy = e.y - e.py;
    e.fd = (e.fd || 0) + Math.hypot(mdx, mdy);
    if (e.fd > pr.step) {
      e.fd = 0; e.fs = -(e.fs || 1);
      const ma = Math.atan2(mdy, mdx);
      addPrint(e.x - Math.sin(ma) * e.r * .35 * e.fs, e.y + Math.cos(ma) * e.r * .35 * e.fs, ma, pr.k, pr.s);
    }
  }
  e.px = e.x; e.py = e.y;
  if (!e.dead && !(e.appT > 0) && d < e.r + bodyR() + 2) hurtPlayer(e);   // коснулся края тела Санты   // Королева в момент появления не ранит касанием (удар уже был)
}
// снаряды монстров и ударные волны Щелкунчика
function updateEnemyShots(dt) {
  for (const b of eb) {
    b.x += b.vx * dt; b.y += b.vy * dt; b.life -= dt;
    if (b.life <= 0 || b.x < -40 || b.x > W + 40 || b.y < -40 || b.y > H + 40) b.dead = true;
    if (!b.dead && P.inv <= 0 && Math.hypot(P.x - b.x, P.y - b.y) < b.r + P.r - 4) {
      b.dead = true;
      burst(b.x, b.y, 10, b.kind === 'shard' ? ['#8fe8ff', '#fff'] : b.kind === 'nut' ? NUT_COLS : ['#fff', '#bfe6ff'], 200, .4, 3, true);
      hurtPlayer(b);
    }
  }
  eb = eb.filter(b => !b.dead);
  for (const s of shocks) {
    s.r += 380 * dt;
    if (!s.hit && P.inv <= 0 && Math.abs(Math.hypot(P.x - s.x, P.y - s.y) - s.r) < 16) { s.hit = true; hurtPlayer(s); }
  }
  shocks = shocks.filter(s => s.r < s.max);
}
// мины и хлопушки
function updateMines(dt) {
  for (const m of mines) {
    m.life -= dt;
    if (m.kind === 'cracker') { m.fuse -= dt; if (m.fuse <= 0) { m.life = 0; explode(m.x, m.y, 110, 4, true, '#ffa94d'); } continue; }
    if (m.chain > 0) { m.chain -= dt; if (m.chain <= 0) mineBoom(m); continue; }   // задело взрывом соседней мины
    if (m.arm > 0) { m.arm -= dt; continue; }
    if (m.life <= 0) { mineBoom(m); continue; }   // время вышло: взрывается сама, а не пропадает зря
    for (const e of enemies) if (!e.dead && Math.hypot(e.x - m.x, e.y - m.y) < e.r + 70) { mineBoom(m); break; }   // было +38
  }
  mines = mines.filter(m => m.life > 0 || m.chain > 0);
}
// подарки и бонусы на земле
function updatePickups(dt) {
  for (const g of gifts) { g.life -= dt; g.fl -= dt; if (g.life <= 0) g.dead = true; }
  gifts = gifts.filter(g => !g.dead);
  const mr = 140 + 60 * U('magnet');
  for (const o of orbs) {
    o.life -= dt; o.ph += dt * 4;
    const d = Math.hypot(P.x - o.x, P.y - o.y);
    if (d < mr) { o.x += (P.x - o.x) / d * 260 * dt; o.y += (P.y - o.y) / d * 260 * dt; }
    if (d < P.r + 16) { o.dead = true; collect(o.type); }
  }
  orbs = orbs.filter(o => !o.dead && o.life > 0);
}

function laserTick(dt) {
  // лучей: 1 + уровень «Двойного залпа» (до 4), веером
  const [bx, by] = muzzle(), n = 1 + U('multi'), SPREAD = .13, rays = [];
  for (let k = 0; k < n; k++) { const a = P.a + (k - (n - 1) / 2) * SPREAD; rays.push({ c: Math.cos(a), s: Math.sin(a) }); }
  P.beam = { x: bx, y: by, rays };
  P.lt -= dt; P.bt -= dt;
  const rm = rateMul();
  if (P.lt > 0) return;
  P.lt = .06;
  const dmg = .6 * dmgMul() * rm;   // урон каждого луча (раньше луч был один, с уроном ×(1 + 0,5 за уровень залпа))
  const onRay = (x, y, r) => rays.some(({ c, s }) => { const ex = x - bx, ey = y - by; return ex * c + ey * s > 0 && Math.abs(ex * s - ey * c) < r; });
  let hit = false;
  const bd = Math.hypot(bx - P.x, by - P.y);   // от Санты до дула
  for (const e of enemies) {
    if (e.dead) continue;
    for (const { c, s } of rays) {   // вблизи лучи перекрываются, и враг получает от каждого
      const ex = e.x - bx, ey = e.y - by;
      if (ex * c + ey * s > -bd && Math.abs(ex * s - ey * c) < e.r + 18) {   // было +6: луч был слишком узким; -bd: враг вплотную, между Сантой и дулом, тоже горит
        burst(e.x, e.y, 1, ['#5fe0ff', '#fff'], 120, .25, 2.5, true);
        damageEnemy(e, dmg); hit = true;
        if (e.dead) break;
      }
    }
  }
  if (hit && Math.random() < .5) sfx.beam();   // шипение, когда луч кого-то жжёт
  for (const b of eb) if (shootable(b) && !b.dead && onRay(b.x, b.y, b.r + 6)) { b.dead = true; burst(b.x, b.y, 12, b.kind === 'nut' ? NUT_COLS : ['#fff', '#5fe0ff'], 200, .4, 3); }
  if (P.bt <= 0) {
    P.bt = .3;
    for (const g of gifts) if (!g.dead && onRay(g.x, g.y, 26)) hitGift(g);
  }
}
