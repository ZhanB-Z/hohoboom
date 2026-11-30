"use strict";
/* ---------- СОСТОЯНИЕ ---------- */
let state = 'menu';            // menu | play | pause | upgrade | over
let P, bullets, enemies, gifts, orbs, parts, texts, rings, flakes, mines, eb, shocks, callouts, cards = [];
let score, wave, combo, comboT, shake, time = 0, spawnQ, spawnT, banner, nextGift, buffs, kills, hurtFlash, overT = 0;
let introE = null, introT = 0, lastWheel = 0;
let up = {}, upT = 0, clearT = 0, mk = 0, mkT = 0, slowT = 0, zoom = 0, whiteFlash = 0;
let zaps = [];   // молнии «Гирлянды» и «Морозного шока»
// Замедление за серии убийств: враги и их снаряды идут медленнее, Санта нет. Длительность в секундах; пауза между автозамедлениями AUTO_SLOW_CD.
const AUTO_SLOW = { burst: { 5: 1.5, 8: 2 }, streak: { 30: 2, 60: 2.5 } };   // массакр, апокалипсис / доминируешь, ты всех рвёшь
// замедление без паузы: зрелищные бонусы (чтобы успеть рассмотреть) и опасные моменты
const SLOW_ON = { shock: 2, bomb: 1.2, knock: 1, hurt3: 1.5, lastLife: 2 };   // бонусы; ранили при 3 сердцах и меньше; осталась последняя жизнь
const CROWD_N = 8, CROWD_R = 160, CROWD_SLOW = 1.5;   // толпа вплотную: столько врагов в таком радиусе от Санты (с паузой AUTO_SLOW_CD)
const AUTO_SLOW_CD = 8, SLOW_K = .35;   // SLOW_K: во сколько раз медленнее (0.35 ≈ втрое)
let autoSlow = 0, autoSlowCd = 0;
function autoSlowMo(d, force = false) {   // force: включить даже если пауза между замедлениями не прошла
  if (!d || (!force && autoSlow <= 0 && autoSlowCd > 0)) return;   // уже идёт — продлеваем; не идёт и пауза не прошла — нет
  if (autoSlow <= 0) sfx.slow();
  autoSlow = Math.max(autoSlow, d); autoSlowCd = AUTO_SLOW_CD;
}
// скорость времени для врагов: SLOW_K, а в конце (ramp секунд) плавно возвращается к 1, как в Crimsonland
const slowRamp = (t, ramp) => t <= 0 ? 1 : t >= ramp ? SLOW_K : SLOW_K + (1 - SLOW_K) * (1 - t / ramp);
const enemyTimeMul = () => Math.min(slowRamp(buffs.slowmo || 0, 1), slowRamp(autoSlow, .5));
let healDrops = 0, vampHeals = 0;   // сколько сердец уже дали убийства в этой волне (лимит, иначе на поздних волнах лечение бесконечное)
let best = 0;   // рекорд текущего режима; у каждого режима свой
function loadBest() { best = 0; try { best = +localStorage.getItem('hohoboom_best_' + mode) || 0; } catch (e) {} }
function saveBest() { if (score > best) { best = score; try { localStorage.setItem('hohoboom_best_' + mode, best); } catch (e) {} } }
loadBest();
let mx = 400, my = 300, mouseDown = false;
const keys = {};
let muted = false;   // звук выключен клавишей M; запоминается в браузере
try { muted = localStorage.getItem('hohoboom_muted') === '1'; } catch (e) {}
function toggleMute() { muted = !muted; try { localStorage.setItem('hohoboom_muted', muted ? '1' : '0'); } catch (e) {} }
// Итоги забега: время (только сама игра, без пауз и выбора навыков, без замедлений) и лучшее комбо
let runT = 0, maxCombo = 0;
const runTime = () => `${Math.floor(runT / 60)}:${String(Math.floor(runT % 60)).padStart(2, '0')}`;
// R в бою и на паузе: забег сбрасывается только вторым нажатием, пока идёт restartT (с)
const RESTART_WAIT = 2;
let restartT = 0;
// Пройденные режимы: галочка на карточке. В тестовом режиме — только до перезагрузки, чтобы N и U не засчитывались.
const wins = new Set();
for (const k of MODE_KEYS) try { if (localStorage.getItem('hohoboom_win_' + k)) wins.add(k); } catch (e) {}
function saveWin() { wins.add(mode); if (!DEBUG) try { localStorage.setItem('hohoboom_win_' + mode, 1); } catch (e) {} }
const U = k => up[k] || 0;
const dmgMul = () => 1 + .25 * U('dmg');
const rateMul = () => (buffs.rapid > 0 ? 2.4 : 1) * (1 + .15 * U('rate'));
