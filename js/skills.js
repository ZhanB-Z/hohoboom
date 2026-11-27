"use strict";
/* ---------- ЭКРАН «НАВЫКИ» (Tab) ---------- */
// Все улучшения по трём веткам: что уже взято и на каком уровне. Игра в это время стоит.
const SKILL_TREE = [
  { n: 'ОРУЖИЕ',          c: '#ff8a8a', k: ['dmg', 'rate', 'multi', 'crit', 'pierce', 'bounce', 'chain'] },
  { n: 'ВЫЖИВАНИЕ',       c: '#7ff0a6', k: ['hp', 'vamp', 'speed', 'dash'] },
  { n: 'ПОДАРКИ И УДАЧА', c: '#ffe08a', k: ['gifts', 'sniff', 'luck', 'magnet', 'dur'] },
];
// Подробности по клику в «Навыках»: что даёт каждый уровень (L) и на что действует (full). Цифры те же, что в коде улучшений.
const pl = (n, a, b, c) => { const m = n % 10, h = n % 100; return n + ' ' + (m === 1 && h !== 11 ? a : m >= 2 && m <= 4 && (h < 12 || h > 14) ? b : c); };
const SKILL_INFO = {
  dmg:    { L: l => `+${25 * l}% к урону`, full: 'Усиливает всё оружие: леденцы, снежки, лазер, мины, а также Хоровод и Морозный шок.' },
  rate:   { L: l => `+${15 * l}% к скорострельности`, full: 'Всё оружие стреляет чаще: леденцы, снежки, мины ставятся быстрее, лазер жжёт сильнее.' },
  multi:  { L: l => `+${pl(l, 'пуля', 'пули', 'пуль')} в залпе`, full: 'Леденцы: больше пуль веером. Снежкомёт: больше снежков за выстрел. Лазер: +1 луч за уровень.' },
  bounce: { L: l => `отскок от края поля ${pl(l, 'раз', 'раза', 'раз')}`, full: 'Пули леденцов и Хоровода отскакивают от краёв поля и летят дальше. На снежки, лазер и мины не действует.' },
  pierce: { L: l => `пуля пробивает ${pl(l, 'врага', 'врагов', 'врагов')}`, full: 'Пуля леденцов проходит сквозь врага и летит дальше. На снежки, лазер и мины не действует.' },
  crit:   { L: l => `шанс крита ${8 * l}%`, full: 'Пуля леденцов может ударить втрое сильнее. Только для леденцов.' },
  hp:     { L: l => `+${pl(l, 'сердце', 'сердца', 'сердец')} к запасу`, full: 'Каждый уровень добавляет одно сердце к запасу и сразу лечит одно.' },
  speed:  { L: l => `+${10 * l}% к скорости`, full: 'Санта бегает быстрее.' },
  dash:   { L: l => `рывок раз в ${(1.6 * (1 - .2 * l)).toFixed(2).replace('.', ',')} с`, full: 'Рывок (Shift) восстанавливается быстрее. Стандарт — раз в 1,6 с.' },
  vamp:   { L: l => `шанс ${3 * l}%, за волну до ${l} ${l === 1 ? 'сердца' : 'сердец'}`, full: 'Каждое убийство может вылечить одно сердце. Лимит за волну не даёт лечиться бесконечно.' },
  dur:    { L: l => `+${25 * l}% ко времени`, full: 'Бонусы из подарков и подобранное оружие действуют дольше.' },
  magnet: { L: l => `притягивает с ${(140 + 60 * l) / 10} м`, full: 'Бонусы на земле сами летят к Санте с большего расстояния. Стандарт — 14 м.' },
  gifts:  { L: l => `подарок открывается с ${pl(3 - l, 'выстрела', 'выстрелов', 'выстрелов')}`, full: 'Стандарт — подарок открывается с 3 выстрелов. Ещё подарки появляются чуть чаще (+5% за уровень).' },
  sniff:  { L: l => ['', 'ловушки помечены черепом ☠', 'ловушек вдвое меньше', 'ловушка при открытии становится бонусом'][l], full: 'Каждый уровень добавляет своё: сначала видно, какие подарки — ловушки, потом их становится меньше, потом они безвредны.' },
  chain:  { L: l => `ток бьёт ещё ${pl(l, 'врага', 'врагов', 'врагов')}`, full: 'Попадание пули леденцов или Хоровода бьёт током ближайших врагов по цепочке, каждого на половину урона. На снежки, лазер и мины не действует.' },
  luck:   { L: l => `подарки на ${20 * l}% чаще, на поле до ${3 + l}`, full: 'Подарки появляются чаще, и их может лежать больше одновременно. Доля ловушек та же, что без навыка; меньше ловушек даёт «Чутьё на ловушки».' },
};
let skillSel = null;   // открытая карточка навыка в «Навыках»
let skillsFrom = 'play';   // куда вернуться после закрытия
function toggleSkills() {
  skillSel = null;
  if (state === 'skills') { state = skillsFrom; return; }
  if (state === 'play' || state === 'pause' || (state === 'upgrade' && !freePick)) { skillsFrom = state; state = 'skills'; mouseDown = false; }
}
function wrapText(t, maxW, maxLines) {   // перенос по словам под ширину
  const out = []; let line = '';
  for (const w of t.split(/\s+/)) {
    const tryL = line ? line + ' ' + w : w;
    if (ctx.measureText(tryL).width > maxW && line) { out.push(line); line = w; } else line = tryL;
  }
  if (line) out.push(line);
  if (out.length > maxLines) { out.length = maxLines; out[maxLines - 1] += '…'; }
  return out;
}
// где лежит каждая строка дерева (одна разметка для рисования и для клика)
function skillLayout() {
  const cw = Math.min(390, (W - 100) / 3), gap = 30, x0 = W / 2 - (3 * cw + 2 * gap) / 2, top = 150;
  const nh = Math.min(100, (H - top - 50) / 7 - 12), rows = [];
  SKILL_TREE.forEach((b, i) => {
    const x = x0 + i * (cw + gap);
    b.k.forEach((k, j) => rows.push({ k, b, x, y: top + 34 + j * (nh + 12), w: cw, h: nh, ix: x + 36 }));
  });
  return { cw, gap, x0, top, nh, rows };
}
function rowAt() { return skillLayout().rows.find(r => mx > r.x && mx < r.x + r.w && my > r.y && my < r.y + r.h); }   // строка под мышкой
function freeHov() {   // строка под мышкой, которую можно взять
  if (!freePick || upT < .35 || chosen) return null;
  const r = rowAt();
  return r && U(r.k) < UPS.find(q => q.k === r.k).max ? r.k : null;
}
// pick = true: свободный выбор после босса (строки кликабельны)
function drawSkills(pick = false) {
  overlay(.84);
  const taken = UPS.reduce((a, u) => a + U(u.k), 0), total = UPS.reduce((a, u) => a + u.max, 0);
  if (pick) {
    bigText(`ВОЛНА ${wave} ПРОЙДЕНА!`, 74, 46, '#ffd23f', '#ffd23f');
    ctx.font = `bold 19px ${FONT}`; ctx.fillStyle = '#ffe9a0'; ctx.textAlign = 'center';
    ctx.fillText(`Награда за ${freeBoss > 1 ? 'боссов' : 'босса'}: выбери ещё ${pl(freeLeft, 'навык', 'навыка', 'навыков')} — клик по строке`, W / 2, 110);
  } else {
    bigText('НАВЫКИ', 74, 46, '#9ae6ff', '#9ae6ff');
    ctx.font = `17px ${FONT}`; ctx.fillStyle = '#9fb6e0'; ctx.textAlign = 'center';
    ctx.fillText(`Взято уровней: ${taken} из ${total}   •   клик по навыку — подробнее   •   Tab или Esc — закрыть`, W / 2, 110);
  }
  const L = skillLayout(), hk = pick ? freeHov() : null, soft = !pick && !skillSel ? (rowAt() || {}).k : null, sk = pick && chosen ? chosen.u.k : null, ct = chosen ? upT - chosen.at : 0;
  SKILL_TREE.forEach(b => {
    const rows = L.rows.filter(r => r.b === b), r0 = rows[0], rn = rows[rows.length - 1];
    ctx.font = `bold 20px ${FONT}`; ctx.fillStyle = b.c; ctx.textAlign = 'left'; ctx.fillText(b.n, r0.x + 4, L.top + 16);
    ctx.strokeStyle = b.c; ctx.globalAlpha = .35; ctx.lineWidth = 3;   // ствол ветки через иконки
    ctx.beginPath(); ctx.moveTo(r0.ix, r0.y + r0.h / 2); ctx.lineTo(rn.ix, rn.y + rn.h / 2); ctx.stroke(); ctx.globalAlpha = 1;
  });
  for (const r of L.rows) {
    const { k, b, x, y, w: cw, h: nh, ix } = r;
    const u = UPS.find(q => q.k === k), lv = U(k), on = lv > 0, full = lv >= u.max;
    const hov = k === hk, sel = k === sk;
    ctx.save();
    if (sel) { ctx.shadowColor = '#ffd23f'; ctx.shadowBlur = 40 * Math.max(0, 1 - ct / PICK_DUR); }
    else if (hov) { ctx.shadowColor = b.c; ctx.shadowBlur = 28; }
    ctx.beginPath(); ctx.roundRect(x, y, cw, nh, 12);
    ctx.fillStyle = sel ? 'rgba(70,58,20,.97)' : hov ? 'rgba(30,46,92,.98)' : on ? 'rgba(18,30,64,.95)' : 'rgba(10,16,38,.85)'; ctx.fill();
    ctx.shadowBlur = 0;
    ctx.lineWidth = hov || sel || k === soft ? 3 : on ? 2 : 1; ctx.strokeStyle = sel ? '#ffd23f' : hov || k === soft ? '#fff' : on ? b.c : 'rgba(120,140,180,.35)'; ctx.stroke();
    if (pick && full) ctx.globalAlpha = .35;   // уже на максимуме: взять нельзя
    else if (!on && !hov && !sel) ctx.globalAlpha = .5;
    ctx.beginPath(); ctx.arc(ix, y + nh / 2, 24, 0, TAU); ctx.fillStyle = on || hov ? b.c + '44' : 'rgba(80,100,140,.25)'; ctx.fill();
    ctx.lineWidth = 2; ctx.strokeStyle = on || hov ? b.c : 'rgba(150,170,210,.5)'; ctx.stroke();
    emoji(u.i, ix, y + nh / 2 + 1, hov ? 28 : 25);
    const tx = x + 74, tw = cw - 74 - 14;
    ctx.textAlign = 'left'; ctx.font = `bold 17px ${FONT}`; ctx.fillStyle = hov ? '#ffd23f' : on ? '#fff' : '#cfd8ee'; ctx.fillText(u.n, tx, y + 24);
    ctx.textAlign = 'right'; ctx.font = `bold 14px ${FONT}`; ctx.fillStyle = full ? '#ffd23f' : hov ? '#7dff9a' : on ? b.c : '#8fa0c0';
    ctx.fillText(full ? `★ ${lv}/${u.max}` : hov ? `${lv} → ${lv + 1}` : `${lv}/${u.max}`, x + cw - 14, y + 24);
    ctx.textAlign = 'left'; ctx.font = `13px ${FONT}`; ctx.fillStyle = '#b8c8e8';
    wrapText((hov ? upDesc(u, lv, lv + 1) : upDesc(u, 0, Math.max(lv, 1))).replace(/\n/g, ' '), tw, nh > 90 ? 3 : 2).forEach((l, n) => ctx.fillText(l, tx, y + 43 + n * 15));
    for (let q = 0; q < u.max; q++) {   // уровни точками; при наведении следующий мигает зелёным
      ctx.beginPath(); ctx.arc(tx + 5 + q * 14, y + nh - 12, 4.5, 0, TAU);
      if (q < lv) { ctx.fillStyle = b.c; ctx.fill(); }
      else if ((hov || sel) && q === lv) { ctx.fillStyle = `rgba(125,255,154,${.45 + .55 * Math.abs(Math.sin(time * 4))})`; ctx.fill(); }
      else { ctx.lineWidth = 1.2; ctx.strokeStyle = 'rgba(160,180,220,.6)'; ctx.stroke(); }
    }
    ctx.restore();
  }
  if (!pick && skillSel) drawSkillCard(skillSel);
}
// карточка навыка: что делает и что даёт каждый уровень (взятые — цветом ветки, следующий — зелёным)
function drawSkillCard(k) {
  const u = UPS.find(q => q.k === k), info = SKILL_INFO[k], br = SKILL_TREE.find(b => b.k.includes(k)), lv = U(k);
  const w = Math.min(620, W - 80), x = W / 2 - w / 2;
  ctx.font = `17px ${FONT}`;
  const fl = wrapText(info.full, w - 60, 5);
  const h = 120 + fl.length * 23 + 20 + u.max * 30 + 50, y = Math.max(20, H / 2 - h / 2);
  ctx.save();
  ctx.fillStyle = 'rgba(0,0,0,.45)'; ctx.fillRect(0, 0, W, H);
  ctx.shadowColor = br.c; ctx.shadowBlur = 30;
  ctx.beginPath(); ctx.roundRect(x, y, w, h, 18); ctx.fillStyle = 'rgba(14,22,50,.98)'; ctx.fill();
  ctx.shadowBlur = 0; ctx.lineWidth = 2.5; ctx.strokeStyle = br.c; ctx.stroke();
  ctx.beginPath(); ctx.arc(x + 62, y + 62, 34, 0, TAU); ctx.fillStyle = br.c + '44'; ctx.fill(); ctx.lineWidth = 2; ctx.strokeStyle = br.c; ctx.stroke();
  emoji(u.i, x + 62, y + 64, 36);
  ctx.textAlign = 'left'; ctx.font = `bold 26px ${FONT}`; ctx.fillStyle = '#fff'; ctx.fillText(u.n, x + 112, y + 56);
  ctx.font = `bold 15px ${FONT}`; ctx.fillStyle = br.c; ctx.fillText(`${br.n}   •   уровень ${lv} из ${u.max}`, x + 112, y + 82);
  ctx.font = `17px ${FONT}`; ctx.fillStyle = '#cfe0ff';
  let ty = y + 130;
  fl.forEach(l => { ctx.fillText(l, x + 30, ty); ty += 23; });
  ty += 18;
  for (let l = 1; l <= u.max; l++, ty += 30) {
    const got = l <= lv, nxt = l === lv + 1;
    if (got || nxt) { ctx.beginPath(); ctx.roundRect(x + 22, ty - 21, w - 44, 28, 8); ctx.fillStyle = got ? br.c + '22' : 'rgba(125,255,154,.1)'; ctx.fill(); }
    ctx.font = `bold 16px ${FONT}`; ctx.fillStyle = got ? br.c : nxt ? '#7dff9a' : '#7f8db0';
    ctx.fillText((got ? '● ' : nxt ? '▶ ' : '○ ') + `Уровень ${l}`, x + 34, ty);
    ctx.font = `16px ${FONT}`; ctx.fillStyle = got ? '#fff' : nxt ? '#d8ffe0' : '#8f9cbc';
    ctx.fillText(info.L(l), x + 170, ty);
    if (nxt) { ctx.textAlign = 'right'; ctx.font = `13px ${FONT}`; ctx.fillStyle = '#7dff9a'; ctx.fillText('следующий', x + w - 34, ty); ctx.textAlign = 'left'; }
  }
  ctx.textAlign = 'center'; ctx.font = `14px ${FONT}`; ctx.fillStyle = '#8fa3cc';
  ctx.fillText('Клик или Esc — назад к навыкам', W / 2, y + h - 20);
  ctx.restore();
}
