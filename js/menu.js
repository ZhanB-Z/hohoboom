"use strict";
/* ---------- МЕНЮ: выбор режима, заставка босса ---------- */
function drawBossIntro(a) {
  if (a <= 0 || !introE) return;
  ctx.fillStyle = `rgba(70,0,12,${.32 * a})`; ctx.fillRect(0, 0, W, H);
  const bh = H * .11 * a;
  ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, bh); ctx.fillRect(0, H - bh, W, bh);
  const p = 1 - introT / INTRO_T, ta = clamp((p - .2) / .15, 0, 1) * clamp((.9 - p) / .1, 0, 1);
  if (ta <= 0) return;
  ctx.globalAlpha = ta;
  const sc = 1 + (1 - ta) * .15;
  ctx.save(); ctx.translate(W / 2, H * .76); ctx.scale(sc, sc);
  bigText(ENM[introE.t].name, 0, Math.min(84, W / 9), '#ff4d5a', '#ff0000', 0);
  ctx.font = `italic 22px ${FONT}`; ctx.fillStyle = '#e8c4c4'; ctx.textAlign = 'center';
  ctx.fillText(BOSS_SUB[introE.t], 0, 42);
  ctx.restore(); ctx.globalAlpha = 1;
}

// кнопки режимов в меню: клик или клавиши 1–4
function modeRects() {
  const n = MODE_KEYS.length, gap = 22, w = Math.min(260, (W - 80 - (n - 1) * gap) / n), h = 192, x0 = W / 2 - (n * w + (n - 1) * gap) / 2, y = H / 2 + 128;
  return MODE_KEYS.map((k, i) => ({ k, x: x0 + i * (w + gap), y, w, h }));
}
function drawModeButtons() {
  const hov = modeRects().find(r => mx > r.x && mx < r.x + r.w && my > r.y && my < r.y + r.h);
  for (const [i, r] of modeRects().entries()) {
    const m = MODES[r.k], on = hov ? hov.k === r.k : r.k === mode;   // по ключу: modeRects() каждый раз создаёт новые объекты
    ctx.save();
    ctx.fillStyle = on ? 'rgba(255,210,63,.18)' : 'rgba(10,20,50,.6)'; ctx.strokeStyle = on ? '#ffd23f' : 'rgba(150,180,230,.5)'; ctx.lineWidth = on ? 3 : 1.5;
    if (on) { ctx.shadowColor = '#ffd23f'; ctx.shadowBlur = 18; }
    ctx.beginPath(); ctx.roundRect(r.x, r.y, r.w, r.h, 12); ctx.fill(); ctx.shadowBlur = 0; ctx.stroke();
    const cx = r.x + r.w / 2;
    const fit = (txt, size, bold, y, col) => {   // строка ужимается по ширине карточки
      ctx.font = `${bold ? 'bold ' : ''}${size}px ${FONT}`;
      const k = Math.min(1, (r.w - 18) / ctx.measureText(txt).width);
      ctx.font = `${bold ? 'bold ' : ''}${size * k}px ${FONT}`; ctx.fillStyle = col; ctx.fillText(txt, cx, y);
    };
    ctx.textAlign = 'center';
    fit(`${i + 1}  ${m.n}`, 22, true, r.y + 32, on ? '#ffd23f' : '#fff');
    fit(`−${-m.t}°`, 30, true, r.y + 68, m.col);   // температура: чем холоднее, тем сложнее
    const dl = MODE_D[descI][r.k].split('\n'), dsz = 16, dst = 'italic ';   // описание: две-три строки одного размера, по центру между температурой и финалом
    ctx.font = `${dst}${dsz}px ${FONT}`;
    const dk = Math.min(1, (r.w - 22) / Math.max(...dl.map(l => ctx.measureText(l).width)));
    ctx.font = `${dst}${dsz * dk}px ${FONT}`; ctx.fillStyle = '#ff7b7b';
    dl.forEach((l, j) => ctx.fillText(l, cx, r.y + 104 + (j - (dl.length - 1) / 2) * 18));
    fit(m.tr, 13, false, r.y + 142, '#ffd27a');
    fit(m.fin, 13, false, r.y + 158, '#ffd27a');
    let rec = 0; try { rec = +localStorage.getItem('hohoboom_best_' + r.k) || 0; } catch (e) {}
    fit(`${m.waves} волн${rec ? '  •  рекорд ' + rec.toLocaleString('ru-RU') : ''}`, 14, false, r.y + 180, '#9fb6e0');
    if (wins.has(r.k)) {   // режим пройден: зелёная галочка в углу карточки
      const bx = r.x + r.w, by = r.y;
      ctx.beginPath(); ctx.arc(bx, by, 15, 0, TAU); ctx.fillStyle = '#1f9d4d'; ctx.fill(); ctx.lineWidth = 2; ctx.strokeStyle = '#fff'; ctx.stroke();
      ctx.beginPath(); ctx.moveTo(bx - 7, by); ctx.lineTo(bx - 2, by + 6); ctx.lineTo(bx + 7, by - 5); ctx.lineWidth = 3.5; ctx.lineCap = ctx.lineJoin = 'round'; ctx.stroke();
    }
    ctx.restore();
  }
  ctx.globalAlpha = .6 + .4 * Math.sin(time * 4); ctx.font = `bold 20px ${FONT}`; ctx.fillStyle = '#ffd23f'; ctx.textAlign = 'center';
  ctx.fillText('Выбери режим: клик или 1–4  •  Enter — последний', W / 2, H / 2 + 352); ctx.globalAlpha = 1;
}
function pickMode(k) {
  mode = k; try { localStorage.setItem('hohoboom_mode', k); } catch (e) {}
  loadBest(); startGame();
}
