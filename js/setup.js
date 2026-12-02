"use strict";
// TODO: озвучка короткими фразами («Хо-хо-хо!» при бонусе) — нужны сэмплы
// TODO: мобильное управление, скины Санты, онлайн-рекорды
// TODO: анимация замедления времени (бонус «Застывшее время» и замедление за серии убийств): сейчас только голубая дымка и звук
// TODO: два языка, русский и английский: делаем при разделении кода на модули
// TODO: арсенал: выбор оружия перед стартом, большая часть закрыта и открывается за достижения; у всего оружия равный урон в секунду
// TODO: оружие: обсудить новое оружие вроде ракетницы (rocket launcher)
// TODO: ловушка «Порыв ветра»: сдувает Санту в случайную сторону (влево, вправо, вверх, вниз, по диагонали)
// TODO: снежкомёт отстаёт от леденцов при прокачке: на него не действуют крит, Насквозь, Упругие конфеты и Гирлянда (вариант: крит на взрыв снежка)
// TODO: «Полярная ночь»: бесконечный режим с боссами каждые 5 волн. Был сделан и отложен, код лежит в archive/polar_night_endless_for_0.44.0.patch (не в git)
const VERSION = '0.45.0';   // версия игры: 0.<номер сборки>.<исправление>; история в CHANGELOG.md
const cv = document.getElementById('c'), ctx = cv.getContext('2d');
const TAU = Math.PI * 2;
const rand = (a, b) => a + Math.random() * (b - a);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
// Тестовый режим: открыть файл с ?debug в конце адреса (index_v35.html?debug). Тогда в 1-й волне лишние монстры и работают клавиши Z X C V B I, K (Снежная Королева), J (снять ей треть здоровья).
const DEBUG = new URLSearchParams(location.search).has('debug');
// Классика: открыть с ?classic — картинки персонажей не грузятся, все рисуются кодом, как в первых версиях. Остальное (фон, лёд, снежки) как обычно.
const CLASSIC = new URLSearchParams(location.search).has('classic');
// Все картинки игры создаются через new Image(): запоминаем их, чтобы показать экран загрузки и собрать фон один раз, когда всё загрузилось.
const ALL_IMGS = [];
// Картинки лежат в двух видах: .webp (в несколько раз легче — грузится он) и исходный .png (запасной: если .webp нет, берётся .png).
// ?png в адресе — грузить только .png, чтобы сравнить качество.
const ONLY_PNG = new URLSearchParams(location.search).has('png');
{
  const NativeImage = window.Image, srcProp = Object.getOwnPropertyDescriptor(HTMLImageElement.prototype, 'src');
  window.Image = function (...a) {
    const im = new NativeImage(...a); ALL_IMGS.push(im);
    Object.defineProperty(im, 'src', { get: () => srcProp.get.call(im), set: v => {
      if (!ONLY_PNG && /\.png$/.test(v)) {
        const png = v; v = v.replace(/\.png$/, '.webp');
        im.addEventListener('error', () => { if (srcProp.get.call(im).endsWith('.webp')) srcProp.set.call(im, png); }, { once: true });
      }
      srcProp.set.call(im, v);
    } });
    return im;
  };
}
const LOAD_START = performance.now();
const loadDone = () => ALL_IMGS.every(im => im.complete) || performance.now() - LOAD_START > 8000;   // дольше 8 секунд не ждём
let bgDirty = false;   // картинка догрузилась: фон пересобрать (один раз, в ближайшем кадре)
// Громкость по каналам: музыка, эффекты, голос. Меняется в паузе клавишами 1/2/3 по кругу 100% → 60% → 30% → 0%, запоминается в браузере.
const VOL = { music: 1, sfx: 1, voice: 1 };
try { Object.assign(VOL, JSON.parse(localStorage.getItem('hohoboom_vol') || '{}')); } catch (e) {}
const VOL_STEPS = [1, .6, .3, 0];
function cycleVol(ch) {
  VOL[ch] = VOL_STEPS[(VOL_STEPS.indexOf(VOL[ch]) + 1) % VOL_STEPS.length];
  try { localStorage.setItem('hohoboom_vol', JSON.stringify(VOL)); } catch (e) {}
}
function shuffle(a) { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
// Санта-спрайт из Media/characters/santa.png; пока не загрузился (или файла нет), рисуется кодом, как раньше
const ZOOM_OUT = .8;   // 1 = как раньше; меньше = камера дальше, поле просторнее
const SANTA_SCALE = .11, SANTA_PX = 383, SANTA_PY = 312;   // масштаб и точка вращения (середина туловища) в пикселях картинки
// Спрайты врагов: несколько вариантов на тип, выбирается случайно. s — масштаб, px/py — центр головы в картинке.
// Нет файла или он не загрузился: враг рисуется кодом, как раньше.
const ESPR = {
  imp: [
    { src: 'Media/characters/goblin_1.png', px: 344, py: 375, s: .07 },
    { src: 'Media/characters/goblin_2.png', px: 323, py: 377, s: .07 },
  ],
  ginger: [
    { src: 'Media/characters/ginger_1.png', px: 306, py: 296, s: .08 },
    { src: 'Media/characters/ginger_2.png', px: 334, py: 308, s: .08 },
  ],
  snowman: [
    { src: 'Media/characters/snowman_1.png', px: 249, py: 237, s: .095 },
    { src: 'Media/characters/snowman_2.png', px: 229, py: 254, s: .095 },
  ],
  // Крампус (босс): идёт и рывок; тело в позе рывка уже, поэтому aimS чуть крупнее
  // перед рывком две стадии приседания (prep): сначала полусогнутый, потом клубок; затем рывок (aim)
  krampus: [
    { src: 'Media/characters/krampus_walk.png', px: 367, py: 312, s: .18, aim: 'Media/characters/krampus_charge.png', aimPx: 409, aimPy: 253, aimS: .2,
      prep: [
        { src: 'Media/characters/krampus_prep1.png', px: 259, py: 272, s: .185 },
        { src: 'Media/characters/krampus_prep2.png', px: 280, py: 264, s: .19 },
      ] },
  ],
  // Снежная Королева (босс): движение, замах (aim) и два кадра ярости (rage): ими она крутится перед телепортом и в 3-й фазе
  queen: [
    { src: 'Media/characters/queen_walk.png', px: 449, py: 235, s: .3, aim: 'Media/characters/queen_cast.png', aimPx: 323, aimPy: 225, aimS: .3,
      rage: [
        { src: 'Media/characters/queen_rage1.png', px: 392, py: 257, s: .3 },
        { src: 'Media/characters/queen_rage2.png', px: 388, py: 263, s: .3 },
      ] },
  ],
  // Щелкунчик (босс): идёт с саблей вперёд; при ударе о землю (stomp) — руки в стороны. На картинке удара он смотрит
  // вниз-вправо, aimRot поворачивает её так, чтобы лицо смотрело вперёд
  nutcracker: [
    { src: 'Media/characters/nutcracker_walk.png', px: 340, py: 170, s: .18, aim: 'Media/characters/nutcracker_stomp.png', aimPx: 410, aimPy: 362, aimS: .195, aimRot: -1.05 },
  ],
  // Снеговик-великан: картинка обычного снеговика, увеличенная; размер дальше меняется вместе с e.r (тает при отколах)
  giant: [
    { src: 'Media/characters/snowman_1.png', px: 249, py: 237, s: .2 },
  ],
  // метатель: идёт со снежком в когтях, при броске заносит снежок над головой (поза крупнее на 16%, поэтому aimS)
  thrower: [
    { src: 'Media/characters/thrower_walk.png', px: 256, py: 254, s: .088, aim: 'Media/characters/thrower_throw.png', aimPx: 330, aimPy: 434, aimS: .102, hand: [111, 88] },
  ],
  // у эльфа две позы: обычная (src) и прицеливание (aim); центр вращения в обеих в туловище, чтобы он не «прыгал»
  elf: [
    { src: 'Media/characters/elf_1_walk.png', px: 482, py: 355, s: .065, aim: 'Media/characters/elf_1_aim.png', aimPx: 471, aimPy: 416, hand: [771, 345] },
  ],
};
for (const t in ESPR) for (const v of ESPR[t]) {
  v.img = new Image(); v.ok = false; v.img.onload = () => { v.ok = true; }; if (!CLASSIC) v.img.src = v.src;
  if (v.aim) { v.aimImg = new Image(); v.aimOK = false; v.aimImg.onload = () => { v.aimOK = true; }; if (!CLASSIC) v.aimImg.src = v.aim; }
  for (const p of [...(v.prep || []), ...(v.rage || [])]) { p.img = new Image(); p.ok = false; p.img.onload = () => { p.ok = true; }; if (!CLASSIC) p.img.src = p.src; }
}
function enemySprite(e) {
  const list = ESPR[e.t];
  if (!list) return null;
  const v = list[e.v % list.length];
  return v.ok ? v : null;
}
// Фон: снег Media/ground/snow.png (плиткой) и ёлки Media/trees/tree_1.png, tree_2.png. Нет файлов: фон рисуется кодом, как раньше.
// Поверхности поля: картинка на всё поле (без плитки), на каждую волну по кругу следующая. tint: ночной оттенок под яркость картинки
// (тёмную землю высветляем сильнее, чем белый снег, чтобы поля выглядели одинаково светлыми).
const SURFACES = [
  { src: 'Media/ground/ground_frozen_grass.png', tint: '#7a96d8' },    // снег с замёрзшей травой (первая волна и меню)
  { src: 'Media/ground/ground_dunes_bright.png', tint: '#4a6498' },    // волны от ветра, светлая
  { src: 'Media/ground/ground_forest.png', tint: '#b8caff', dark: true },          // лесная земля с редким снегом
  { src: 'Media/ground/ground_dunes_grey.png', tint: '#4a6498' },      // волны от ветра, серо-голубая
  { src: 'Media/ground/ground_powder.png', tint: '#4a6498' },          // мягкий рыхлый снег
];
let surfIdx = 0;
const curSurface = () => SURFACES[surfIdx % SURFACES.length];
for (const s of SURFACES) { s.img = new Image(); s.ok = false; s.img.onload = () => { s.ok = true; if (s === curSurface()) bgDirty = true; }; s.img.src = s.src; }
const groundImg = new Image();
let groundOK = false;
groundImg.onload = () => { groundOK = true; bgDirty = true; };
groundImg.src = 'Media/ground/snow.png';
const treeImgs = ['Media/trees/tree_1.png', 'Media/trees/tree_2.png'].map(src => {
  const t = { img: new Image(), ok: false };
  t.img.onload = () => { t.ok = true; bgDirty = true; };
  t.img.src = src;
  return t;
});
// Лёд: Media/ice/ice_1.png … ice_6.png, для каждого пятна берётся кусок случайной текстуры. Нет файлов: пятно рисуется простым голубым цветом.
const iceImgs = [1, 2, 3, 4, 5, 6].map(n => {
  const t = { img: new Image(), ok: false };
  // когда картинка льда догрузилась, постоянные пруды перерисовываются уже с текстурой
  t.img.onload = () => { t.ok = true; if (W && ice.some(p => p.perm)) { ice = ice.filter(p => !p.perm); spawnPonds(); } };
  t.img.src = `Media/ice/ice_${n}.png`;
  return t;
});
// Снежок (для снарядов метателя и снежкомёта Санты): Media/effects/snowball.png, рисуется нужного диаметра. Нет файла — рисуется кодом, как раньше.
const snowImg = new Image();
let snowOK = false;
snowImg.onload = () => { snowOK = true; };
snowImg.src = 'Media/effects/snowball.png';
function drawSnowSprite(d, spin) {
  if (!snowOK) return false;
  const w = d, h = d * snowImg.height / snowImg.width;
  ctx.save(); ctx.rotate(spin); ctx.drawImage(snowImg, -w / 2, -h / 2, w, h); ctx.restore();
  return true;
}
const santaImg = new Image();
let santaOK = false;
santaImg.onload = () => { santaOK = true; };
if (!CLASSIC) santaImg.src = 'Media/characters/santa.png';
const FONT ='"Trebuchet MS", "Segoe UI", system-ui, sans-serif';

let W, H, DPR, bg, dec, dctx, vig, lm, lc, bc, bcx, sparks = [];
let flashes = [], decT = 0;
