"use strict";
/* ---------- ЦИКЛ ---------- */
let last = performance.now();
function frame(ts) {
  const raw = Math.min(.05, (ts - last) / 1000 || 0); last = ts;
  if (state !== 'pause' && state !== 'skills') time += raw;   // на паузе и в «Навыках» мир замирает
  let dt = raw;
  if (state === 'play') runT += raw;
  if (restartT > 0) restartT -= raw;
  if (introT > 0 && state === 'play') {   // вступление босса: замедление времени
    introT -= raw; dt *= .15;
    shake = Math.max(shake, 4 * introA());
    if (introT <= 0) endIntro();
  } else if (slowT > 0) { slowT -= raw; dt *= .3; }
  if (state === 'play') update(dt);
  else if (state === 'over' || state === 'win') { overT += raw; updateFx(dt); for (const e of enemies) e.fl -= dt; if (state === 'win') winFx(raw); }
  else if (state === 'menu') updateFx(dt);
  else if (state === 'upgrade') { upT += raw; updateFx(raw); upgradeTick(raw); }
  if (state !== 'play') beamSound(false);
  windSound(state === 'play' ? blizK : 0);   // вой бурана; на паузе и вне игры тихо   // пауза, выбор улучшения, конец игры: гул лазера выключить
  if (bgDirty && W && loadDone()) { bgDirty = false; buildBG(); }   // картинки догрузились: фон собирается один раз
  render();
  requestAnimationFrame(frame);
}

function winFx(dt) {   // салют на экране победы
  if (Math.random() < dt * 3) {
    const x = rand(80, W - 80), y = rand(80, H * .6), c = ['#ff4d4d', '#ffd23f', '#4be37a', '#4db8ff', '#ff7ad9', '#fff'][Math.floor(rand(0, 6))];
    burst(x, y, 50, [c, '#fff'], 320, 1.2, 4, true, 120); addRing(x, y, 110, c, .5); tone(rand(600, 1200), .25, 'triangle', .02, -300);
  }
}

/* ---------- ВВОД ---------- */
function startGame() {
  audioInit();
  if (!musicOn && AC) { musicOn = true; music(); }
  reset(); state = 'play';
}
addEventListener('resize', resize);
addEventListener('mousemove', e => { mx = e.clientX / ZOOM_OUT; my = e.clientY / ZOOM_OUT; });
addEventListener('mousedown', e => {
  if (e.button !== 0) return;
  mx = e.clientX / ZOOM_OUT; my = e.clientY / ZOOM_OUT;
  audioInit();
  if (state === 'menu' && !loadDone()) return;
  if (state === 'skills') { if (skillSel) skillSel = null; else { const r = rowAt(); if (r) skillSel = r.k; } return; }
  if (state === 'menu') { const r = modeRects().find(r => mx > r.x && mx < r.x + r.w && my > r.y && my < r.y + r.h); if (r) pickMode(r.k); return; }
  if (state === 'over' && overT > .8) { startGame(); return; }
  if (state === 'win' && overT > 1.5) { state = 'menu'; return; }
  if (state === 'upgrade' && freePick) { const k = freeHov(); if (k) pickFree(k); return; }
  if (state === 'upgrade') {
    cardRects().forEach((r, i) => { if (mx > r.x && mx < r.x + r.w && my > r.y && my < r.y + r.h) pickCard(i); });
    return;
  }
  mouseDown = true;
});
addEventListener('mouseup', () => { mouseDown = false; });
addEventListener('contextmenu', e => e.preventDefault());
addEventListener('wheel', e => {
  const now = performance.now();
  if (state === 'play' && now - lastWheel > 140) { lastWheel = now; cycleWeapon(e.deltaY > 0 ? 1 : -1); }
}, { passive: true });
addEventListener('blur', () => { mouseDown = false; for (const k in keys) keys[k] = false; if (state === 'play') state = 'pause'; });
addEventListener('keydown', e => {
  if (e.code === 'Space' || e.code === 'Tab' || e.code.startsWith('Arrow')) e.preventDefault();
  keys[e.code] = true;
  audioInit();
  if (e.code === 'KeyM' && !e.repeat) toggleMute();
  if (e.code === 'Tab' && !e.repeat) { toggleSkills(); return; }
  if (e.code === 'Escape' && state === 'skills') { if (skillSel) skillSel = null; else toggleSkills(); return; }
  if (e.code === 'KeyP' || e.code === 'Escape') { if (state === 'play') state = 'pause'; else if (state === 'pause') state = 'play'; }
  if (e.code === 'Escape' && ((state === 'over' && overT > .8) || (state === 'win' && overT > 1.5))) { state = 'menu'; return; }
  if (state === 'menu' && loadDone()) { const k = { Digit1: 'easy', Digit2: 'standard', Digit3: 'hardcore', Digit4: 'ultra' }[e.code]; if (k) pickMode(k); }
  if ((e.code === 'Enter' || e.code === 'KeyR') && !e.repeat && state === 'win' && overT > 1.5) { startGame(); return; }   // тот же режим ещё раз
  if (e.code === 'Enter' && ((state === 'menu' && loadDone()) || (state === 'over' && overT > .8))) startGame();
  if (e.code === 'KeyR' && !e.repeat) {   // быстрый рестарт; в бою и на паузе — двойным нажатием, чтобы не потерять забег случайно
    if (state === 'over' && overT > .8) startGame();
    else if (state === 'play' || state === 'pause') { if (restartT > 0) startGame(); else restartT = RESTART_WAIT; }
  }
  if (state === 'pause') { if (e.code === 'Digit1') cycleVol('music'); if (e.code === 'Digit2') cycleVol('sfx'); if (e.code === 'Digit3') cycleVol('voice'); }
  if (state === 'play') {
    // тест голоса: Z, X, C, V, B проигрывают фразы по очереди (double, triple, massacre, dominating, owning)
    if (DEBUG) { const tv = { KeyZ: 'double_kill', KeyX: 'triple_kill', KeyC: 'massacre', KeyV: 'dominating', KeyB: 'owning' }[e.code]; if (tv) voice(tv, true); }
    if (DEBUG) { const tb = { Digit5: 'nova', Digit6: 'shock', Digit7: 'knock', Digit8: 'hor', Digit9: 'slowmo' }[e.code]; if (tb) orbs.push({ x: P.x + 70, y: P.y, type: tb, life: 12, ph: 0 }); }
    if (DEBUG && e.code === 'Digit0') { up.chain = Math.min(5, U('chain') + 1); addText(P.x, P.y - 40, '💡 Гирлянда ' + up.chain, '#ffd23f', 20); }
    if (DEBUG && e.code === 'KeyK' && state === 'play') spawnEnemy('queen');   // тест: Снежная Королева
    if (DEBUG && e.code === 'KeyG' && state === 'play') spawnEnemy('giant');   // тест: Снеговик-великан
    if (DEBUG && e.code === 'KeyY' && state === 'play') spawnEnemy('krampus');   // тест: Крампус
    if (DEBUG && e.code === 'KeyT' && state === 'play') spawnEnemy('nutcracker');   // тест: Щелкунчик
    if (DEBUG && e.code === 'KeyJ') { const q = enemies.find(e => e.t === 'queen' && !e.hid); if (q) damageEnemy(q, q.mhp / 3 + 1); }   // тест: снять ей треть здоровья (следующая фаза)
    if (DEBUG && e.code === 'KeyN') { spawnQ = []; introT = 0; for (const o of enemies) o.dead = true; }   // тест: закончить волну
    if (DEBUG && e.code === 'KeyU') { wave = MODES[mode].waves - 1; spawnQ = []; introT = 0; for (const o of enemies) o.dead = true; }   // тест: сразу к последней волне
    if (DEBUG && e.code === 'KeyI') windGust(clamp(P.x + rand(-150, 150), 120, W - 120), clamp(P.y + rand(-150, 150), 150, H - 120));
    if (e.code === 'KeyQ') cycleWeapon(1);
    if (e.code === 'Digit1') setWeapon('candy');
    if (e.code === 'Digit2') setWeapon('snowball');
    if (e.code === 'Digit3') setWeapon('laser');
    if (e.code === 'Digit4') setWeapon('mine');
  }
  if (state === 'upgrade' && !freePick) { const i = ['Digit1', 'Digit2', 'Digit3', 'Digit4'].indexOf(e.code); if (i >= 0) pickCard(i); }
});
addEventListener('keyup', e => { keys[e.code] = false; });

flakes = [];
for (let i = 0; i < 160; i++) flakes.push({ x: Math.random() * 1600, y: Math.random() * 1000, r: rand(1, 3.4), vy: rand(25, 80), ph: Math.random() * 6 });
resize();
mx = W / 2 + 120; my = H / 2;
reset(); state = 'menu';
requestAnimationFrame(frame);
