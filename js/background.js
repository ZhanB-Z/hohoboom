"use strict";
/* ---------- ФОН ---------- */
function resize() {
  DPR = Math.min(window.devicePixelRatio || 1, 2);
  // игровое поле в ZOOM_OUT раз больше экрана: всё рисуется мельче, пространство кажется просторнее
  const VW = innerWidth, VH = innerHeight;
  W = Math.ceil(VW / ZOOM_OUT); H = Math.ceil(VH / ZOOM_OUT);
  cv.width = Math.round(VW * DPR); cv.height = Math.round(VH * DPR);
  cv.style.width = VW + 'px'; cv.style.height = VH + 'px';
  ctx.setTransform(DPR * ZOOM_OUT, 0, 0, DPR * ZOOM_OUT, 0, 0);
  buildBG();
  if (P) { P.x = Math.min(P.x, W - 20); P.y = Math.min(P.y, H - 20); }
}
function tree(c, x, y, s) {
  c.fillStyle = 'rgba(0,0,0,.25)'; c.beginPath(); c.ellipse(x + s * .15, y + s * .1, s * .5, s * .22, 0, 0, TAU); c.fill();
  for (let k = 0; k < 4; k++) {
    const w = s * (.55 - k * .1), yy = y - k * s * .22;
    const lg = c.createLinearGradient(x - w, 0, x + w, 0);
    lg.addColorStop(0, '#2a8a4f'); lg.addColorStop(.45, k % 2 ? '#1b6b3a' : '#1f7a43'); lg.addColorStop(1, '#0a3320');
    c.fillStyle = lg;
    c.beginPath(); c.moveTo(x - w, yy); c.lineTo(x, yy - s * .5); c.lineTo(x + w, yy); c.closePath(); c.fill();
    c.fillStyle = 'rgba(255,255,255,.85)';
    c.beginPath(); c.moveTo(x - w * .55, yy - s * .2); c.lineTo(x, yy - s * .5); c.lineTo(x + w * .55, yy - s * .2);
    c.quadraticCurveTo(x, yy - s * .12, x - w * .55, yy - s * .2); c.fill();
    // шарики и огоньки
    for (let n = 0; n < 2; n++) {
      c.fillStyle = LIGHTS[Math.floor(Math.random() * 4)];
      c.beginPath(); c.arc(x + rand(-w * .6, w * .6), yy - rand(2, s * .12), 2.2, 0, TAU); c.fill();
    }
  }
}
// Ландшафт кодом: большие сугробы со светом сверху-слева и тенью справа-снизу, плюс пятна разного оттенка,
// чтобы ровная текстура снега не выглядела катком.
function drawRelief(b) {
  for (let i = 0; i < Math.round(W * H / 40000); i++) {
    const rx = rand(160, 420), ry = rx * rand(.22, .42);
    b.save(); b.translate(rand(0, W), rand(0, H)); b.rotate(rand(-.5, .5)); b.scale(1, ry / rx);
    const sh = b.createRadialGradient(rx * .25, rx * .3, 0, rx * .25, rx * .3, rx * 1.05);
    sh.addColorStop(0, 'rgba(8,18,50,.34)'); sh.addColorStop(1, 'rgba(8,18,50,0)');
    b.fillStyle = sh; b.beginPath(); b.arc(rx * .25, rx * .3, rx * 1.05, 0, TAU); b.fill();
    const hl = b.createRadialGradient(-rx * .25, -rx * .35, 0, -rx * .25, -rx * .35, rx * .9);
    hl.addColorStop(0, 'rgba(255,255,255,.32)'); hl.addColorStop(1, 'rgba(255,255,255,0)');
    b.fillStyle = hl; b.beginPath(); b.arc(-rx * .25, -rx * .35, rx * .9, 0, TAU); b.fill();
    b.restore();
  }
  for (let i = 0; i < Math.round(W * H / 60000); i++) {   // широкие пятна оттенка: светлее, темнее, чуть теплее
    const r = rand(200, 480), x = rand(0, W), y = rand(0, H), col = ['255,255,255', '30,45,95', '120,100,130'][i % 3];
    const g = b.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, `rgba(${col},.14)`); g.addColorStop(1, `rgba(${col},0)`);
    b.fillStyle = g; b.beginPath(); b.arc(x, y, r, 0, TAU); b.fill();
  }
}
// Декор: Media/props/prop_01.png … prop_20.png (камни, кусты, пни, брёвна, сугробы, трава), случайно по полю; на геймплей не влияет. Нет файлов: ничего не рисуется.
// Размер на экране (ширина в пикселях, от-до) для каждой из 20 картинок: 1-2 кучи камней, 3-4 валуны, 5-6 кусты с ягодами,
// 7-8 еловые кусты, 9-10 пни, 11-14 брёвна, 15-16 сугробы, 17-20 пучки замёрзшей травы
const PROP_SIZES = [[60, 100], [60, 100], [55, 95], [55, 95], [55, 90], [55, 90], [60, 100], [60, 100], [50, 80], [50, 80],
  [110, 170], [110, 170], [110, 170], [110, 170], [70, 130], [70, 130], [40, 70], [40, 70], [40, 70], [40, 70]];
const propImgs = PROP_SIZES.map((sz, i) => {
  const t = { img: new Image(), ok: false, sz };
  t.img.onload = () => { t.ok = true; bgDirty = true; };
  t.img.src = `Media/props/prop_${String(i + 1).padStart(2, '0')}.png`;
  return t;
});
const PROPS_MIN = 6, PROPS_MAX = 12;   // сколько предметов декора на поле; раскладка меняется в начале каждой волны
let propLayer;
function buildProps() {   // декор в отдельном слое, чтобы перебрасывать его без пересборки фона и ёлок
  propLayer = document.createElement('canvas');
  propLayer.width = Math.round(W * ZOOM_OUT * DPR); propLayer.height = Math.round(H * ZOOM_OUT * DPR);
  const b = propLayer.getContext('2d'); b.scale(DPR * ZOOM_OUT, DPR * ZOOM_OUT);
  placeProps(b);
}
function placeProps(b) {
  const list = propImgs.filter(t => t.ok);
  if (!list.length) return;
  const n = PROPS_MIN + Math.floor(Math.random() * (PROPS_MAX - PROPS_MIN + 1));
  for (let i = 0; i < n; i++) {
    const t = list[Math.floor(Math.random() * list.length)];
    let x, y, tries = 0;
    do { x = rand(90, W - 90); y = rand(110, H - 90); tries++; } while (Math.hypot(x - W / 2, y - H / 2) < 170 && tries < 10);   // центр (старт Санты) оставляем чистым
    const d = rand(t.sz[0], t.sz[1]), h = d * t.img.height / t.img.width;
    const sg = b.createRadialGradient(x + 6, y + 8, 0, x + 6, y + 8, d * .55);
    sg.addColorStop(0, 'rgba(0,0,15,.4)'); sg.addColorStop(1, 'rgba(0,0,15,0)');
    b.fillStyle = sg; b.beginPath(); b.arc(x + 6, y + 8, d * .55, 0, TAU); b.fill();
    b.save(); b.translate(x, y); b.rotate(rand(0, TAU)); b.drawImage(t.img, -d / 2, -h / 2, d, h); b.restore();
  }
}
// Ёлка-картинка сверху, случайно повёрнута; тень под ней. Если картинки нет, buildBG рисует ёлку кодом.
let treeLayout = null;
function drawTreeSprite(c, x, y, s, pick, rot) {
  const list = treeImgs.filter(t => t.ok);
  if (!list.length) return false;
  const t = list[Math.floor(pick * list.length)], d = s * 1.9, h = d * t.img.height / t.img.width;
  const sg = c.createRadialGradient(x + 8, y + 10, 0, x + 8, y + 10, d * .55);
  sg.addColorStop(0, 'rgba(0,0,15,.45)'); sg.addColorStop(1, 'rgba(0,0,15,0)');
  c.fillStyle = sg; c.beginPath(); c.arc(x + 8, y + 10, d * .55, 0, TAU); c.fill();
  c.save(); c.translate(x, y); c.rotate(rot); c.drawImage(t.img, -d / 2, -h / 2, d, h); c.restore();
  return true;
}
function buildBG() {
  bg = document.createElement('canvas'); bg.width = Math.round(W * ZOOM_OUT * DPR); bg.height = Math.round(H * ZOOM_OUT * DPR);
  const b = bg.getContext('2d'); b.scale(DPR * ZOOM_OUT, DPR * ZOOM_OUT);
  const cs = curSurface();
  if (cs.ok) {
    // готовая картинка поверхности на всё поле (без плитки и швов), с подгонкой по размеру и ночным оттенком под неё
    const iw = cs.img.width, ih = cs.img.height, sc = Math.max(W / iw, H / ih);
    b.drawImage(cs.img, (W - iw * sc) / 2, (H - ih * sc) / 2, iw * sc, ih * sc);
    b.globalCompositeOperation = 'multiply';
    b.fillStyle = cs.tint; b.fillRect(0, 0, W, H);
    const gv = b.createRadialGradient(W / 2, H / 2, 50, W / 2, H / 2, Math.max(W, H) * .75);
    gv.addColorStop(0, '#ffffff'); gv.addColorStop(1, '#4f5f88');
    b.fillStyle = gv; b.fillRect(0, 0, W, H);
    b.globalCompositeOperation = 'source-over';
  } else if (groundOK) {
    // текстура снега: плитка с зеркальным повторением (скрывает швы), затем ночной оттенок и затемнение к краям
    const tw = groundImg.width, th = groundImg.height;
    for (let j = 0; j * th < H; j++) for (let i = 0; i * tw < W; i++) {
      b.save(); b.translate(i * tw + (i % 2 ? tw : 0), j * th + (j % 2 ? th : 0)); b.scale(i % 2 ? -1 : 1, j % 2 ? -1 : 1);
      b.drawImage(groundImg, 0, 0); b.restore();
    }
    b.globalCompositeOperation = 'multiply';
    b.fillStyle = '#4a6498'; b.fillRect(0, 0, W, H);
    const gv = b.createRadialGradient(W / 2, H / 2, 50, W / 2, H / 2, Math.max(W, H) * .75);
    gv.addColorStop(0, '#ffffff'); gv.addColorStop(1, '#4f5f88');
    b.fillStyle = gv; b.fillRect(0, 0, W, H);
    b.globalCompositeOperation = 'source-over';
    drawRelief(b);
  } else {
  const g = b.createRadialGradient(W / 2, H / 2, 50, W / 2, H / 2, Math.max(W, H) * .75);
  g.addColorStop(0, '#2c4a7c'); g.addColorStop(1, '#0b1530');
  b.fillStyle = g; b.fillRect(0, 0, W, H);
  // сугробы: мягкий свет сверху-слева и тень снизу-справа
  for (let i = 0; i < 90; i++) {
    const rx = rand(50, 190), ry = rx * rand(.25, .5);
    b.save(); b.translate(rand(0, W), rand(0, H)); b.rotate(rand(-.3, .3)); b.scale(1, ry / rx);
    b.fillStyle = 'rgba(4,12,36,.10)'; b.beginPath(); b.arc(rx * .08, rx * .18, rx, 0, TAU); b.fill();
    const gg = b.createRadialGradient(-rx * .22, -rx * .28, 0, 0, 0, rx);
    gg.addColorStop(0, 'rgba(255,255,255,.16)'); gg.addColorStop(.65, 'rgba(200,225,255,.05)'); gg.addColorStop(1, 'rgba(200,225,255,0)');
    b.fillStyle = gg; b.beginPath(); b.arc(0, 0, rx, 0, TAU); b.fill();
    b.restore();
  }
  }
  sparks = [];
  for (let i = 0; i < 90; i++) sparks.push({ x: rand(0, W), y: rand(0, H), ph: rand(0, 6.3), s: rand(1.5, 3) });
  if (!groundOK) for (let i = 0; i < 240; i++) {
    b.fillStyle = `rgba(255,255,255,${rand(.1, .35)})`;
    b.beginPath(); b.arc(rand(0, W), rand(0, H), rand(.6, 1.8), 0, TAU); b.fill();
  }
  buildProps();
  if (!treeLayout || treeLayout.W !== W || treeLayout.H !== H) {   // ёлки по краям: раскладка одна на всю игру (меняется только при смене размера окна)
    const ts = [];
    for (let x = 20; x < W; x += rand(50, 90)) { ts.push([x, rand(10, 40), rand(40, 70)]); ts.push([x + 20, H - rand(0, 20), rand(40, 70)]); }
    for (let y = 60; y < H - 40; y += rand(60, 100)) { ts.push([rand(8, 30), y, rand(40, 65)]); ts.push([W - rand(8, 30), y, rand(40, 65)]); }
    treeLayout = { W, H, ts: ts.sort((a, c) => a[1] - c[1]).map(t => ({ x: t[0], y: t[1], s: t[2], pick: Math.random(), rot: rand(0, TAU) })) };
  }
  treeLayout.ts.forEach(t => { if (!drawTreeSprite(b, t.x, t.y + 10, t.s, t.pick, t.rot)) tree(b, t.x, t.y + 40, t.s); });

  dec = document.createElement('canvas'); dec.width = W; dec.height = H; dctx = dec.getContext('2d');
  vig = ctx.createRadialGradient(W / 2, H / 2, Math.min(W, H) * .35, W / 2, H / 2, Math.max(W, H) * .75);
  vig.addColorStop(0, 'rgba(0,0,0,0)'); vig.addColorStop(1, 'rgba(3,6,18,.65)');
}
