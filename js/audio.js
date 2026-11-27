"use strict";
/* ---------- ЗВУК ---------- */
let AC, noiseBuf, BUS, musicOn = false;   // BUS: общая громкость звуков и музыки, её приглушает буран
function audioInit() {
  if (!AC) {
    try { AC = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { return; }
    noiseBuf = AC.createBuffer(1, AC.sampleRate, AC.sampleRate);
    const d = noiseBuf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    BUS = AC.createGain(); BUS.connect(AC.destination);
  }
  if (AC.state === 'suspended') AC.resume();
}
// Непрерывный гул ледяного лазера: два низких «пилообразных» тона с лёгкой расстройкой через фильтр,
// который пульсирует 7 раз в секунду, плюс тихий высокий звон. Включается при старте луча, плавно гаснет при отпускании.
let beamSnd = null;
function beamSound(on) {
  if (on && (!AC || muted || VOL.sfx <= 0)) on = false;
  if (on && !beamSnd) {
    const t = AC.currentTime, out = AC.createGain(), f = AC.createBiquadFilter(), lfo = AC.createOscillator(), lg = AC.createGain();
    out.gain.setValueAtTime(0, t); out.gain.linearRampToValueAtTime(.045 * VOL.sfx, t + .06);
    f.type = 'lowpass'; f.frequency.value = 1300; f.Q.value = 7;
    lfo.frequency.value = 7; lg.gain.value = 600; lfo.connect(lg); lg.connect(f.frequency);
    const oscs = [[110, 'sawtooth', 1, f], [111.6, 'sawtooth', 1, f], [1760, 'sine', .12, out]].map(([fr, ty, v, to]) => {
      const o = AC.createOscillator(), g = AC.createGain();
      o.type = ty; o.frequency.value = fr; g.gain.value = v; o.connect(g); g.connect(to); o.start(t); return o;
    });
    f.connect(out); out.connect(BUS); lfo.start(t);
    beamSnd = { out, oscs: [...oscs, lfo] };
    tone(300, .15, 'sine', .04, 900);   // «вжух» при включении
  } else if (!on && beamSnd) {
    const t = AC.currentTime, b = beamSnd; beamSnd = null;
    b.out.gain.cancelScheduledValues(t); b.out.gain.setValueAtTime(b.out.gain.value, t); b.out.gain.linearRampToValueAtTime(0, t + .1);
    b.oscs.forEach(o => o.stop(t + .12));
  }
}
// Вой бурана: зацикленный шум через полосовой фильтр, частота которого медленно «гуляет», плюс низкий гул.
// Пока мгла густая, остальные звуки, музыка и голос приглушены: слышно почти только ветер.
const BLIZ_DUCK = .85, WIND_VOL = .6;   // насколько глушим остальное при полной мгле; громкость ветра
let windSnd = null, windBuf = null;
function windSound(k) {
  if (!AC || !BUS) return;
  const t = AC.currentTime, lv = muted ? 0 : k;
  if (lv > .01 && !windSnd) {
    if (!windBuf) {   // 4 секунды шума, чтобы повтор не слышался
      windBuf = AC.createBuffer(1, AC.sampleRate * 4, AC.sampleRate);
      const d = windBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
    const s = AC.createBufferSource(); s.buffer = windBuf; s.loop = true;
    const f = AC.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 650; f.Q.value = 1.4;
    const lfo = AC.createOscillator(), lg = AC.createGain(); lfo.frequency.value = .3; lg.gain.value = 380; lfo.connect(lg); lg.connect(f.frequency);
    const low = AC.createBiquadFilter(); low.type = 'lowpass'; low.frequency.value = 300;
    const lowG = AC.createGain(); lowG.gain.value = .8;
    const g = AC.createGain(); g.gain.value = 0;
    s.connect(f); f.connect(g); s.connect(low); low.connect(lowG); lowG.connect(g); g.connect(AC.destination);
    s.start(t); lfo.start(t);
    windSnd = { s, lfo, g };
  }
  if (windSnd) {
    windSnd.g.gain.setTargetAtTime(lv * WIND_VOL * VOL.sfx, t, .15);
    if (lv <= .01 && windSnd.g.gain.value < .003) { windSnd.s.stop(); windSnd.lfo.stop(); windSnd = null; }
  }
  BUS.gain.setTargetAtTime(1 - BLIZ_DUCK * lv, t, .15);
  if (voiceCur && lv > .01) voiceCur.volume = Math.min(voiceCur.volume, VOICE_VOL * VOL.voice * (1 - BLIZ_DUCK * lv));
}
function tone(f, d, type = 'square', v = 0.04, slide = 0, delay = 0, ch = 'sfx') {
  v *= VOL[ch];
  if (!AC || muted || v <= 0) return;
  const t = AC.currentTime + delay;
  const o = AC.createOscillator(), g = AC.createGain();
  o.type = type;
  o.frequency.setValueAtTime(f, t);
  if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, f + slide), t + d);
  g.gain.setValueAtTime(v, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + d);
  o.connect(g); g.connect(BUS);
  o.start(t); o.stop(t + d);
}
function noise(d, v = 0.15, freq = 1200) {
  v *= VOL.sfx;
  if (!AC || muted || v <= 0) return;
  const t = AC.currentTime;
  const s = AC.createBufferSource(); s.buffer = noiseBuf;
  const f = AC.createBiquadFilter(); f.type = 'lowpass'; f.frequency.setValueAtTime(freq, t);
  f.frequency.exponentialRampToValueAtTime(100, t + d);
  const g = AC.createGain(); g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
  s.connect(f); f.connect(g); g.connect(BUS);
  s.start(t); s.stop(t + d);
}
const sfx = {
  shoot: () => { noise(0.05, 0.05, 1800); tone(rand(300, 340), 0.06, 'triangle', 0.025, -140); },   // мягкий «туп» вместо писка
  lob: () => tone(240, 0.18, 'triangle', 0.05, 200),
  beam: () => noise(0.06, 0.05, 6000),   // шипение при попадании лазера; сам гул — beamSound()
  hit: () => tone(rand(180, 240), 0.05, 'sawtooth', 0.02, -80),
  kill: () => { noise(0.18, 0.12, 2400); tone(rand(300, 380), 0.12, 'triangle', 0.03, -200); },
  big: () => { noise(0.5, 0.25, 1800); tone(90, 0.4, 'sawtooth', 0.06, -50); },
  boom: () => { noise(0.45, 0.28, 1500); tone(80, 0.3, 'sawtooth', 0.07, -40); },
  hurt: () => { noise(0.3, 0.25, 900); tone(160, 0.3, 'sawtooth', 0.07, -110); },
  gift: () => [660, 880, 1100].forEach((f, i) => tone(f, 0.15, 'triangle', 0.05, 0, i * 0.06)),
  trap: () => [300, 220, 160].forEach((f, i) => tone(f, 0.2, 'sawtooth', 0.05, 0, i * 0.08)),
  pick: () => [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.18, 'triangle', 0.05, 0, i * 0.07)),
  bomb: () => { noise(0.9, 0.4, 3000); tone(70, 0.7, 'sawtooth', 0.09, -40); },
  nova: () => { noise(0.7, 0.2, 5000); tone(1200, 0.6, 'sine', 0.05, -900); },
  wave: () => [392, 523, 659].forEach((f, i) => tone(f, 0.22, 'triangle', 0.05, 0, i * 0.1)),
  dash: () => tone(500, 0.15, 'sine', 0.05, 700),
  callout: () => tone(880, 0.12, 'square', 0.03, 400),
  wind: () => { noise(1.6, .18, 2500); tone(520, 1.4, 'sine', .03, -300); },
  swap: () => tone(rand(420, 480), 0.08, 'square', 0.03, 300),
  slow: () => { tone(700, 0.9, 'sine', 0.05, -550); tone(350, 0.9, 'triangle', 0.03, -250); },
  zap: () => tone(rand(1400, 1800), 0.05, 'square', 0.012, -900),
  // зловещее появление босса: гул, тритон, сердцебиение, нарастающий вой
  bossIntro: () => {
    tone(55, 2.6, 'sawtooth', 0.07, -18);
    tone(58, 2.6, 'sawtooth', 0.05, -22);
    tone(77.8, 2.4, 'square', 0.025, -10, 0.1);
    tone(120, 2.4, 'sawtooth', 0.022, 520);
    noise(2.4, 0.1, 400);
    for (let i = 0; i < 5; i++) tone(70, 0.25, 'sine', 0.13, -35, i * 0.5);
  },
  bossLand: () => { noise(1, 0.35, 900); tone(45, 0.9, 'sine', 0.2, -12); tone(90, 0.5, 'sawtooth', 0.08, -50); },
  over: () => [330, 262, 196, 131].forEach((f, i) => tone(f, 0.35, 'sawtooth', 0.05, 0, i * 0.2)),
};
// Тон с фильтром и «дрожью»: to — к какой частоте съехать, lp — срезать верха (глуше), am — дрожь громкости в герцах (рык)
function syn(f, d, { type = 'sawtooth', v = .05, to = 0, lp = 0, am = 0, delay = 0 } = {}) {
  v *= VOL.sfx;
  if (!AC || muted || v <= 0) return;
  const t = AC.currentTime + delay, o = AC.createOscillator(), g = AC.createGain();
  o.type = type; o.frequency.setValueAtTime(f, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + d);
  let node = o;
  if (lp) { const fl = AC.createBiquadFilter(); fl.type = 'lowpass'; fl.frequency.value = lp; o.connect(fl); node = fl; }
  g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(v, t + Math.min(.04, d * .2)); g.gain.exponentialRampToValueAtTime(.0001, t + d);
  if (am) {
    const l = AC.createOscillator(), lg = AC.createGain(), a = AC.createGain();
    l.frequency.value = am; lg.gain.value = .5; a.gain.value = .5; l.connect(lg); lg.connect(a.gain); node.connect(a); a.connect(g); l.start(t); l.stop(t + d);
  } else node.connect(g);
  g.connect(BUS || AC.destination); o.start(t); o.stop(t + d + .02);
}
// Шум с фильтром: type — lowpass (глухой), highpass (шипящий), bandpass (свист); частота съезжает к to
function nz(d, v, f, { type = 'lowpass', to = 100, q = 1, delay = 0 } = {}) {
  v *= VOL.sfx;
  if (!AC || muted || v <= 0) return;
  const t = AC.currentTime + delay, s = AC.createBufferSource(); s.buffer = noiseBuf;
  const fl = AC.createBiquadFilter(); fl.type = type; fl.Q.value = q; fl.frequency.setValueAtTime(f, t); fl.frequency.exponentialRampToValueAtTime(to, t + d);
  const g = AC.createGain(); g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.0001, t + d);
  s.connect(fl); fl.connect(g); g.connect(BUS || AC.destination); s.start(t); s.stop(t + d);
}
// Звуки боссов
const BS = {
  // Крампус: рычит, приседая перед рывком; ревёт на рывке; гибнет с затихающим рёвом
  krGrowl: () => { syn(80, .75, { v: .11, to: 60, lp: 600, am: 26 }); syn(120, .75, { v: .05, to: 85, lp: 900, am: 31 }); nz(.7, .06, 500, { to: 200 }); },
  krRoar: () => { syn(150, .6, { v: .12, to: 70, lp: 1200, am: 22 }); syn(225, .5, { v: .06, to: 100, lp: 1500, am: 27 }); nz(.6, .2, 2500, { type: 'bandpass', to: 400, q: .8 }); },
  krDie: () => { syn(130, 1.4, { v: .13, to: 40, lp: 900, am: 18 }); syn(195, 1.2, { v: .06, to: 55, lp: 1100, am: 23 }); nz(1, .15, 1200); },
  // Щелкунчик: деревянный «щёлк-щёлк» челюстью при броске, скрип перед ударом о землю, глухой удар, марш подкрепления
  nutClack: () => [0, .07].forEach(dl => { syn(1300, .05, { type: 'triangle', v: .06, to: 900, delay: dl }); nz(.03, .08, 5000, { type: 'highpass', to: 3000, delay: dl }); }),
  nutWind: () => { syn(140, .85, { type: 'square', v: .025, to: 200, lp: 500 }); [0, .3, .6].forEach(dl => syn(400, .06, { type: 'triangle', v: .03, to: 250, delay: dl })); },
  nutStomp: () => { syn(55, .6, { type: 'sine', v: .18, to: 30 }); nz(.5, .3, 900, { to: 80 }); syn(800, .08, { type: 'triangle', v: .04, to: 300 }); },
  caramel: () => { syn(220, .3, { type: 'sine', v: .08, to: 60 }); syn(160, .25, { type: 'sine', v: .05, to: 50, delay: .08 }); nz(.2, .08, 700); },
  march: () => [0, .12, .24, .42].forEach(dl => nz(.06, .14, 3500, { type: 'bandpass', to: 2000, q: 1.5, delay: dl })),
  nutDie: () => { for (let i = 0; i < 6; i++) syn(rand(500, 1400), .07, { type: 'triangle', v: .05, to: 200, delay: i * .06 }); nz(.6, .25, 1800); },
  // Снежная Королева: ледяной звон при касте, крик в ярости, звон осколков при появлении и гибели
  qChime: () => { for (let i = 0; i < 5; i++) syn(rand(1800, 3200), .35, { type: 'sine', v: .03, delay: i * .035 }); },
  qCast: () => { syn(600, .5, { type: 'sine', v: .04, to: 1500 }); BS.qChime(); },
  qScream: () => { syn(1100, .9, { v: .04, to: 500, lp: 2500, am: 7 }); syn(1650, .8, { type: 'sine', v: .03, to: 800 }); },
  qShatter: () => { nz(.5, .25, 6000, { type: 'highpass', to: 2000 }); BS.qChime(); },
  qDie: () => { syn(1100, 1.6, { v: .05, to: 300, lp: 2500, am: 6 }); BS.qShatter(); },
  // Снеговик-великан: тяжёлый бросок, шаги, хруст при отколе, вой перед вьюгой
  gThrow: () => { syn(100, .3, { type: 'sine', v: .12, to: 55 }); nz(.25, .15, 700); },
  gStep: () => { syn(48, .18, { type: 'sine', v: .09, to: 35 }); nz(.12, .05, 300); },
  gCrunch: () => { nz(.6, .32, 2600, { to: 150 }); for (let i = 0; i < 5; i++) nz(.04, .12, 4000, { type: 'highpass', to: 2500, delay: i * .07 + rand(0, .03) }); syn(70, .5, { type: 'sine', v: .12, to: 35 }); },
  gHowl: () => { syn(220, 1.3, { type: 'sine', v: .04, to: 420, am: 5 }); nz(1.3, .1, 1500, { type: 'bandpass', to: 600, q: 2 }); },
  gDie: () => { BS.gCrunch(); syn(60, 1.2, { type: 'sine', v: .14, to: 25 }); nz(1.2, .2, 1200, { delay: .2 }); },
};
const BOSS_DIE = { krampus: 'krDie', nutcracker: 'nutDie', queen: 'qDie', giant: 'gDie' };
// Голос диктора: Media/sounds/voice/<имя>_<номер>.mp3. После фразы в записях идёт лишний «вздох», поэтому у каждой записи указано,
// до какой секунды (end) играть; последние 0.1 с плавно затухают. Вариантов у фразы может быть несколько, выбирается случайный.
// Нет файла или он не загрузился: просто ничего не звучит (остаётся обычный звук подсказки на экране).
const VOICE = {
  double_kill: [{ src: 'Media/sounds/voice/double_kill_1.mp3', end: 1.31 }, { src: 'Media/sounds/voice/double_kill_2.mp3', end: 1.19 }],
  triple_kill: [{ src: 'Media/sounds/voice/triple_kill_1.mp3', end: 1.29 }, { src: 'Media/sounds/voice/triple_kill_2.mp3', end: 1.35 }],
  massacre:    [{ src: 'Media/sounds/voice/massacre_1.mp3', end: 1.17 }, { src: 'Media/sounds/voice/massacre_2.mp3', end: 1.13 }],
  dominating:  [{ src: 'Media/sounds/voice/dominating_5.mp3', end: 1.39 }, { src: 'Media/sounds/voice/dominating_6.mp3', end: 1.43 }],   // dominating_1…4 больше не используются
  owning:      [{ src: 'Media/sounds/voice/owning_1.mp3', end: 1.62 }, { src: 'Media/sounds/voice/owning_2.mp3', end: 1.89 }],
};
// ПРАВИЛА ГОЛОСА: когда что говорится
//  1) «Всплеск»: убийства быстрее чем за 0.55 с друг за другом. 2 убийства = Double kill, 3 = Triple kill, 5 = Massacre.
//  2) «Серия»: комбо подряд (без паузы дольше 2.4 с и без урона по Санте). 30 = Dominating, 60 = You are owning.
//  3) Звучит одна фраза за раз. Новая перебивает текущую, только если она важнее или равна; менее важная пропускается (очереди нет).
//     Важность: double 1 < triple 2 < massacre 3 < dominating 4 < owning 5. Если «всплеск» и «серия» случились вместе, говорит «серия».
const VOICE_RULES = { burst: { 2: 'double_kill', 3: 'triple_kill', 5: 'massacre' }, streak: { 30: 'dominating', 60: 'owning' } };
const VOICE_PRI = { double_kill: 1, triple_kill: 2, massacre: 3, dominating: 4, owning: 5 };
// заранее загружаем все фразы (по проигрывателю на файл), чтобы голос звучал сразу, без задержки на чтение файла
for (const k in VOICE) for (const v of VOICE[k]) { v.audio = new Audio(v.src); v.audio.preload = 'auto'; }
const VOICE_VOL = .45;   // голос диктора («Дабл килл»…): был .9, слишком громко
let voiceCur = null, voiceCurPri = 0, voiceUntil = 0, voiceTok = 0;
function voice(name, force = false) {
  const list = VOICE[name];
  if (!list || muted) return;
  const pri = VOICE_PRI[name] || 1, now = performance.now();
  if (!force && now < voiceUntil && pri < voiceCurPri) return;   // сейчас говорит более важная фраза
  const v = list[Math.floor(Math.random() * list.length)];
  if (voiceCur) { voiceCur.pause(); voiceCur = null; }
  voiceCurPri = pri; voiceUntil = now + v.end * 1000;
  const a = v.audio, tok = ++voiceTok, vol = VOICE_VOL * VOL.voice * (1 - BLIZ_DUCK * blizK);   // в буран голос тише
  if (vol <= 0) return;
  a.currentTime = 0; a.volume = vol; voiceCur = a;
  a.play().catch(() => {});
  setTimeout(() => {   // обрезаем лишнее после фразы, затухание 100 мс
    if (voiceTok !== tok) return;   // уже звучит другая фраза (или эта же запись запущена заново)
    let k = 5;
    const t = setInterval(() => { k--; if (voiceTok !== tok) { clearInterval(t); return; } a.volume = Math.max(0, vol * k / 5); if (k <= 0) { clearInterval(t); a.pause(); voiceCur = null; } }, 20);
  }, Math.max(0, (v.end - .1) * 1000));
}
// Jingle Bells, тихо, на фоне
const MEL = [[64,1],[64,1],[64,2],[64,1],[64,1],[64,2],[64,1],[67,1],[60,1.5],[62,.5],[64,4],
             [65,1],[65,1],[65,1.5],[65,.5],[65,1],[64,1],[64,1],[64,.5],[64,.5],[64,1],[62,1],[62,1],[64,1],[62,2],[67,2]];
let mi = 0;
function music() {
  const [m, b] = MEL[mi]; mi = (mi + 1) % MEL.length;
  if (state === 'play' && introT <= 0) tone(440 * Math.pow(2, (m + 12 - 69) / 12), b * 0.33, 'triangle', 0.03, 0, 0, 'music');
  setTimeout(music, b * 360);
}
