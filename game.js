'use strict';
const GAME_VERSION = '1.9.0';
/* ============================================================
   TUNE DOOR GAME — an original troll platformer
   Reach the door. The level will lie to you: hidden spikes,
   crumbling floors, falling ceilings and a door that runs.
   v1.4.0: 100% SVG vector rendering — infinite zoom, no pixels,
   tiny file size, fast loading. Same physics as before.
   v1.5.0: 2 selectable pixel characters + 12 level hats in a Hats
   Store. Skins only — physics, hitbox and gameplay are unchanged.
   v1.6.0: in-game player uses the approved side-view Movement V2
   sprites (idle / 4-frame run cycle / jump / fall). Menu and store
   cards still show the front-view characters. Skins only, again.
   v1.7.0: CHAPTER 2 opens — Missions 11–13 and a new trap: spike
   blocks (Dirt / Metal / Wood / Stone, the user's V1 designs) that
   pop spikes out of their top holes if you stand on them too long.
   The game is organized in chapters of 10 missions each.
   v1.8.0: Chapter 2 Missions 14–16 — longer trap chains, narrower
   safe plates, trap + mover + falling-block combinations. Same
   mechanics, harder timing (chapters/levels keep escalating).
   v1.9.0: chapters GROW (+1 mission each: Ch.1 = 10, Ch.2 = 11,
   Ch.3 = 12 …), Chapter 2 completed with Missions 17–21, the level
   map SLIDES chapter-to-chapter, a real-phone landscape layout
   (HUD top / game middle / black touch bar bottom), and richer
   layered WebAudio sound.
   ============================================================ */
const $ = id => document.getElementById(id);
const levelLabel = $('levelLabel'), deathLabel = $('deathLabel');
const menu = $('menu'), pauseScreen = $('pauseScreen'), mapScreen = $('mapScreen'), winScreen = $('winScreen'), storeScreen = $('storeScreen');
const W = 960, H = 540;
const SVGNS = 'http://www.w3.org/2000/svg';
function el(tag, attrs, parent) {
  const n = document.createElementNS(SVGNS, tag);
  for (const k in attrs) n.setAttribute(k, attrs[k]);
  if (parent) parent.appendChild(n);
  return n;
}
/* decorative hills (same silhouette the canvas version drew) */
(function hills() {
  let d = 'M0,490 ';
  for (let x = 0; x <= W; x += 60) d += 'L' + x + ',' + (490 - 26 - Math.abs(Math.sin(x * 0.013)) * 46).toFixed(1) + ' ';
  d += 'L960,490 Z';
  $('hills').setAttribute('d', d);
})();

/* ---------- sound (WebAudio, no files needed) ---------- */
/* v1.9.0: richer layered SFX — every sound is built from oscillators +
   filtered noise through a master gain and a compressor (nothing clips
   or turns harsh), with a short feedback-delay "room" mixed quietly
   underneath for depth. No music track: effects only. The mute toggle
   (soundOn) gates everything and persists in the save. */
let audioCtx = null, soundOn = true, masterGain = null, echoSend = null, noiseBuf = null;
function ensureAudio() {
  if (!soundOn) return null;
  try {
    if (!audioCtx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      audioCtx = new AC();
      const comp = audioCtx.createDynamicsCompressor();
      comp.threshold.value = -18; comp.knee.value = 24; comp.ratio.value = 8;
      comp.attack.value = 0.003; comp.release.value = 0.18;
      masterGain = audioCtx.createGain(); masterGain.gain.value = 0.85;
      masterGain.connect(comp); comp.connect(audioCtx.destination);
      /* quiet echo room: delay -> feedback -> lowpass -> master */
      const delay = audioCtx.createDelay(0.5); delay.delayTime.value = 0.09;
      const fb = audioCtx.createGain(); fb.gain.value = 0.25;
      const damp = audioCtx.createBiquadFilter(); damp.type = 'lowpass'; damp.frequency.value = 2200;
      const wet = audioCtx.createGain(); wet.gain.value = 0.12;
      echoSend = audioCtx.createGain(); echoSend.gain.value = 1;
      echoSend.connect(delay); delay.connect(damp); damp.connect(fb); fb.connect(delay);
      damp.connect(wet); wet.connect(masterGain);
      noiseBuf = audioCtx.createBuffer(1, audioCtx.sampleRate, audioCtx.sampleRate);
      const data = noiseBuf.getChannelData(0);
      for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    }
    if (audioCtx.state === 'suspended' && audioCtx.resume) audioCtx.resume();
    return audioCtx;
  } catch (e) { return null; }
}
function tone(freq, dur, type, vol, slide, delaySec) {
  const ctx = ensureAudio(); if (!ctx) return;
  try {
    const t0 = ctx.currentTime + (delaySec || 0);
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type || 'sine'; o.frequency.setValueAtTime(freq, t0);
    if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(20, slide), t0 + dur);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(vol || 0.05, t0 + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    o.connect(g); g.connect(masterGain); g.connect(echoSend);
    o.start(t0); o.stop(t0 + dur + 0.05);
  } catch (e) { /* sound is optional */ }
}
function noiseHit(dur, vol, filterType, freq, delaySec) {
  const ctx = ensureAudio(); if (!ctx || !noiseBuf) return;
  try {
    const t0 = ctx.currentTime + (delaySec || 0);
    const src = ctx.createBufferSource(); src.buffer = noiseBuf; src.loop = true;
    const f = ctx.createBiquadFilter(); f.type = filterType || 'lowpass'; f.frequency.value = freq || 800;
    const g = ctx.createGain();
    g.gain.setValueAtTime(vol || 0.05, t0);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    src.connect(f); f.connect(g); g.connect(masterGain); g.connect(echoSend);
    src.start(t0); src.stop(t0 + dur + 0.05);
  } catch (e) { /* sound is optional */ }
}
const sfx = {
  jump:  () => { tone(280, 0.16, 'sine', 0.09, 640); tone(560, 0.1, 'triangle', 0.03, 980); noiseHit(0.08, 0.012, 'highpass', 1800); },
  land:  () => { tone(120, 0.1, 'sine', 0.07, 55); noiseHit(0.07, 0.025, 'lowpass', 500); },
  die:   () => { tone(340, 0.35, 'sawtooth', 0.07, 55); tone(170, 0.35, 'square', 0.04, 40); noiseHit(0.22, 0.05, 'bandpass', 900); },
  key:   () => { tone(880, 0.12, 'triangle', 0.08); tone(1318, 0.18, 'triangle', 0.08, null, 0.08); tone(1760, 0.22, 'sine', 0.04, null, 0.16); },
  unlock:() => { noiseHit(0.05, 0.05, 'highpass', 2500, 0.28); tone(392, 0.1, 'square', 0.04, null, 0.32); tone(587, 0.16, 'triangle', 0.07, null, 0.4); },
  door:  () => { [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.2, 'triangle', 0.08, null, i * 0.09)); noiseHit(0.3, 0.015, 'highpass', 4000, 0.1); },
  win:   () => { [523, 659, 784, 1046, 784, 1046, 1318].forEach((f, i) => tone(f, 0.32, 'triangle', 0.09, null, i * 0.13)); tone(262, 0.9, 'sine', 0.05, null, 0.1); noiseHit(0.6, 0.02, 'highpass', 5000, 0.2); },
  warn:  () => { tone(1500, 0.045, 'square', 0.025); tone(1500, 0.045, 'square', 0.025, null, 0.09); noiseHit(0.04, 0.02, 'highpass', 3000); },
  trap:  () => { noiseHit(0.14, 0.09, 'bandpass', 1600); tone(150, 0.18, 'sawtooth', 0.06, 70); tone(2200, 0.08, 'square', 0.02, 900); },
  crumble:() => { noiseHit(0.25, 0.06, 'lowpass', 700); tone(90, 0.2, 'sine', 0.05, 45, 0.03); },
  shift: () => { noiseHit(0.22, 0.04, 'bandpass', 600); tone(200, 0.22, 'sawtooth', 0.035, 420); },
  click: () => { tone(660, 0.06, 'triangle', 0.05); noiseHit(0.03, 0.015, 'highpass', 3000); },
  equip: () => { tone(740, 0.09, 'triangle', 0.07); tone(1108, 0.16, 'triangle', 0.07, null, 0.07); }
};

/* ---------- chapters (v1.9.0: sizes INCREASE by 1) ---------- */
/* Chapter N has 9 + N missions: Ch.1 = 10 (Missions 1–10),
   Ch.2 = 11 (11–21), Ch.3 = 12 (22–33), Ch.4 = 13 (34–46), …
   This replaces the old ceil(mission / 10) rule everywhere. */
function chapterSize(chap) { return 9 + chap; }
function chapterStart(chap) { /* first mission number (1-based) of a chapter */
  let start = 1;
  for (let c = 1; c < chap; c++) start += chapterSize(c);
  return start;
}
function chapterRange(chap) {
  const start = chapterStart(chap);
  return { start, end: start + chapterSize(chap) - 1 };
}
function chapterOfMission(mission) { /* mission is 1-based */
  let chap = 1, start = 1;
  while (mission >= start + chapterSize(chap)) { start += chapterSize(chap); chap++; }
  return chap;
}
function chaptersWithLevels() { return chapterOfMission(LEVELS.length); }

/* ---------- level data ---------- */
const LEVELS = [
  { name: 'Just a Door… Right?',
    spawn: [60, 440], door: [830, 424],
    p: [[0, 490, 960, 50], [300, 380, 130, 20], [560, 300, 130, 20]],
    s: [], hs: [], cr: [], mv: [], fs: [] },
  { name: 'The Floor Is Lying',
    spawn: [60, 440], door: [830, 424],
    p: [[0, 490, 960, 50], [350, 380, 120, 20]],
    s: [[470, 490]], hs: [{ x: 180, y: 490, w: 60, tx: 150 }], cr: [], mv: [], fs: [] },
  { name: 'Mind the Gap',
    spawn: [60, 440], door: [840, 424],
    p: [[0, 490, 260, 50], [640, 490, 320, 50]],
    s: [], hs: [], cr: [[300, 490, 90, 22], [430, 490, 90, 22]], mv: [], fs: [] },
  { name: 'Ceiling Surprise',
    spawn: [60, 440], door: [830, 424],
    p: [[0, 490, 960, 50], [420, 360, 130, 20]],
    s: [[620, 490]], hs: [], cr: [], mv: [],
    fs: [{ x: 300, y: 60, tx: 260 }, { x: 700, y: 60, tx: 660 }] },
  { name: 'The Door Runs Away',
    spawn: [60, 440], door: [700, 424], doorShift: { toX: 850, times: 1 },
    p: [[0, 490, 960, 50]],
    s: [[380, 490]], hs: [{ x: 520, y: 490, w: 60, tx: 480 }], cr: [], mv: [], fs: [] },
  { name: 'Key? What Key?',
    spawn: [60, 200], door: [840, 424], key: [490, 205],
    p: [[0, 260, 200, 20], [0, 490, 960, 50], [400, 250, 220, 20], [680, 350, 120, 20],
        [40, 400, 100, 20], [150, 330, 90, 20], [250, 340, 110, 20]],
    s: [[240, 490], [300, 490]], hs: [], cr: [], mv: [], fs: [] },
  { name: 'Taxi Platform',
    spawn: [60, 440], door: [850, 200],
    p: [[0, 490, 220, 50], [760, 260, 200, 20], [760, 490, 200, 50]],
    s: [], hs: [], cr: [],
    mv: [{ x: 300, y: 430, w: 110, h: 18, axis: 'x', range: 300, speed: 1.6 },
         { x: 800, y: 400, w: 110, h: 18, axis: 'y', range: 120, speed: 1.8 }],
    fs: [] },
  { name: 'Everything Falls',
    spawn: [60, 440], door: [840, 424],
    p: [[0, 490, 200, 50], [780, 490, 180, 50]],
    s: [], hs: [{ x: 830, y: 490, w: 55, tx: 790 }], cr: [[240, 470, 95, 20], [375, 430, 95, 20], [510, 470, 95, 20], [645, 430, 95, 20]],
    mv: [], fs: [{ x: 480, y: 40, tx: 440 }] },
  { name: 'Double Bluff',
    spawn: [60, 440], door: [620, 424], doorShift: { toX: 860, times: 1 },
    p: [[0, 490, 960, 50], [250, 370, 120, 20], [520, 290, 120, 20]],
    s: [[420, 490]], hs: [{ x: 120, y: 490, w: 55, tx: 95 }, { x: 700, y: 490, w: 55, tx: 640 }],
    cr: [], mv: [], fs: [{ x: 580, y: 50, tx: 540 }] },
  { name: 'The Final Lie',
    spawn: [50, 440], door: [700, 424], doorShift: { toX: 880, times: 2 }, key: [480, 250],
    p: [[0, 490, 960, 50], [200, 380, 110, 20], [400, 295, 200, 20], [680, 360, 110, 20]],
    s: [[330, 490], [620, 490]],
    hs: [{ x: 90, y: 490, w: 50, tx: 70 }, { x: 760, y: 490, w: 50, tx: 720 }],
    cr: [], mv: [{ x: 60, y: 300, w: 100, h: 18, axis: 'y', range: 90, speed: 2 }],
    fs: [{ x: 250, y: 40, tx: 210 }, { x: 830, y: 40, tx: 800 }] },
  /* ---------- CHAPTER 2 (Missions 11–21, 11 missions; 11–13 v1.7.0, 14–16 v1.8.0, 17–21 v1.9.0) ----------
     New trap: spike blocks (`tr`) — floor blocks with holes on top.
     Stand on one ~0.35 s and it warns (spike tips peek), then the
     spikes POP out for ~0.85 s. Keep moving. `p` entries may carry a
     5th element: a block style ('dirt'|'metal'|'wood'|'stone') for
     SAFE look-alike blocks — same design, but NO holes and no spikes. */
  { name: 'Watch Your Step',
    spawn: [50, 440], door: [870, 424],
    p: [[0, 490, 240, 50], [330, 490, 30, 50], [470, 490, 30, 50], [620, 490, 340, 50], [395, 375, 110, 20]],
    s: [], hs: [], cr: [], mv: [], fs: [],
    tr: [{ x: 240, y: 490, w: 90, mat: 'dirt' }, { x: 360, y: 490, w: 110, mat: 'dirt' }, { x: 500, y: 490, w: 120, mat: 'dirt' }] },
  { name: 'Iron Floor',
    spawn: [50, 440], door: [880, 424], key: [615, 345],
    p: [[0, 490, 200, 50], [325, 490, 15, 50, 'metal'], [465, 490, 15, 50, 'metal'], [605, 490, 15, 50, 'metal'], [745, 490, 15, 50, 'metal'],
        [760, 490, 200, 50], [330, 380, 120, 20], [570, 380, 120, 20]],
    s: [], hs: [], cr: [], mv: [],
    fs: [{ x: 480, y: 60, tx: 440 }],
    tr: [{ x: 200, y: 490, w: 125, mat: 'metal' }, { x: 340, y: 490, w: 125, mat: 'metal' }, { x: 480, y: 490, w: 125, mat: 'metal' }, { x: 620, y: 490, w: 125, mat: 'metal' }] },
  { name: 'The Spiked Crown',
    spawn: [50, 440], door: [880, 424], key: [425, 338],
    p: [[0, 490, 180, 50], [300, 490, 120, 50, 'wood'], [540, 490, 120, 50, 'stone'], [780, 490, 180, 50], [380, 375, 120, 20]],
    s: [], hs: [{ x: 800, y: 490, w: 50, tx: 765 }], cr: [],
    mv: [{ x: 665, y: 395, w: 110, h: 18, axis: 'x', range: 100, speed: 1.8 }],
    fs: [],
    tr: [{ x: 180, y: 490, w: 120, mat: 'wood' }, { x: 420, y: 490, w: 120, mat: 'stone' }, { x: 660, y: 490, w: 120, mat: 'wood' }] },
  /* Mission 14: long Dirt+Metal trap chains, only 20 px safe plates
     between them, the key sitting over a trap floor — grab it on the
     move — and the door approach crosses one last trap. No resting. */
  { name: 'No Rest',
    spawn: [40, 440], door: [880, 424], key: [515, 450],
    p: [[0, 490, 150, 50], [280, 490, 20, 50], [440, 490, 20, 50], [600, 490, 20, 50], [760, 490, 200, 50]],
    s: [], hs: [], cr: [], mv: [], fs: [],
    tr: [{ x: 150, y: 490, w: 130, mat: 'dirt' }, { x: 300, y: 490, w: 140, mat: 'metal' },
         { x: 460, y: 490, w: 140, mat: 'dirt' }, { x: 620, y: 490, w: 140, mat: 'metal' }] },
  /* Mission 15: trap floors + a SAFE hole-less look-alike, the key on a
     platform you reach by jumping off the safe block, a moving platform
     over a long Metal trap floor, and a falling block on the way out. */
  { name: 'Crown Bridge',
    spawn: [50, 440], door: [880, 424], key: [490, 338],
    p: [[0, 490, 170, 50], [300, 490, 90, 50, 'wood'], [700, 490, 260, 50], [455, 375, 100, 20]],
    s: [], hs: [], cr: [],
    mv: [{ x: 545, y: 395, w: 110, h: 18, axis: 'x', range: 85, speed: 1.8 }],
    fs: [{ x: 800, y: 60, tx: 755 }],
    tr: [{ x: 170, y: 490, w: 130, mat: 'wood' }, { x: 390, y: 490, w: 130, mat: 'stone' },
         { x: 520, y: 490, w: 180, mat: 'metal' }] },
  /* Mission 16: the hardest yet — Wood/Stone/Metal chains with only
     15 px plates, the last two traps back-to-back with no plate at
     all, the key over the Metal trap, and a hidden-spikes ambush in
     front of the door. Warnings still work: keep moving, jump the end. */
  { name: 'Iron Crown',
    spawn: [40, 440], door: [890, 424], key: [475, 338],
    p: [[0, 490, 135, 50], [260, 490, 15, 50], [410, 490, 15, 50], [560, 490, 15, 50],
        [830, 490, 130, 50], [440, 375, 100, 20]],
    s: [], hs: [{ x: 845, y: 490, w: 45, tx: 810 }], cr: [], mv: [], fs: [],
    tr: [{ x: 135, y: 490, w: 125, mat: 'wood' }, { x: 275, y: 490, w: 135, mat: 'stone' },
         { x: 425, y: 490, w: 135, mat: 'metal' }, { x: 575, y: 490, w: 125, mat: 'wood' },
         { x: 700, y: 490, w: 130, mat: 'stone' }] },
  /* ---------- v1.9.0: Missions 17–21 complete Chapter 2 (11 missions).
     Same traps, longer chains and tighter combinations each mission;
     Mission 21 is the Chapter 2 exam. All jumps physics-checked. ---------- */
  /* Mission 17: five trap chains with 15 px plates, the key on a
     platform over the middle Stone trap, a falling block late. */
  { name: 'The Long Floor',
    spawn: [40, 440], door: [890, 424], key: [475, 338],
    p: [[0, 490, 120, 50], [240, 490, 15, 50], [385, 490, 15, 50], [530, 490, 15, 50],
        [675, 490, 15, 50], [820, 490, 140, 50], [430, 375, 110, 20]],
    s: [], hs: [], cr: [], mv: [],
    fs: [{ x: 760, y: 60, tx: 715 }],
    tr: [{ x: 120, y: 490, w: 120, mat: 'dirt' }, { x: 255, y: 490, w: 130, mat: 'metal' },
         { x: 400, y: 490, w: 130, mat: 'stone' }, { x: 545, y: 490, w: 130, mat: 'wood' },
         { x: 690, y: 490, w: 130, mat: 'metal' }] },
  /* Mission 18: SAFE look-alikes are the only rest spots — read the
     holes. Key above the safe Wood block; ambush before the door. */
  { name: 'Safe Is a Lie',
    spawn: [50, 440], door: [880, 424], key: [530, 338],
    p: [[0, 490, 170, 50], [290, 490, 90, 50, 'stone'], [500, 490, 80, 50, 'wood'],
        [720, 490, 240, 50], [485, 375, 100, 20], [640, 360, 100, 20]],
    s: [], hs: [{ x: 765, y: 490, w: 45, tx: 730 }], cr: [], mv: [], fs: [],
    tr: [{ x: 170, y: 490, w: 120, mat: 'wood' }, { x: 380, y: 490, w: 120, mat: 'stone' },
         { x: 580, y: 490, w: 140, mat: 'metal' }] },
  /* Mission 19: a mover ride over a trap sea to a high key platform,
     crumbling rest steps, two falling blocks. */
  { name: 'Bridge of Teeth',
    spawn: [50, 440], door: [880, 424], key: [485, 263],
    p: [[0, 490, 160, 50], [760, 490, 200, 50], [450, 300, 100, 20]],
    s: [], hs: [], cr: [[300, 470, 80, 20], [600, 470, 80, 20]],
    mv: [{ x: 440, y: 395, w: 110, h: 18, axis: 'x', range: 120, speed: 1.9 }],
    fs: [{ x: 250, y: 60, tx: 210 }, { x: 700, y: 60, tx: 660 }],
    tr: [{ x: 160, y: 490, w: 150, mat: 'metal' }, { x: 310, y: 490, w: 150, mat: 'stone' },
         { x: 460, y: 490, w: 150, mat: 'wood' }, { x: 610, y: 490, w: 150, mat: 'metal' }] },
  /* Mission 20: the door runs away again — over trap floors. Key over
     a trap, safe look-alike rest, hidden spikes guard the new spot. */
  { name: 'The Door Is Guarded',
    spawn: [40, 440], door: [700, 424], doorShift: { toX: 875, times: 1 }, key: [370, 450],
    p: [[0, 490, 140, 50], [520, 490, 90, 50, 'stone'], [740, 490, 220, 50], [300, 375, 110, 20]],
    s: [], hs: [{ x: 795, y: 490, w: 45, tx: 760 }], cr: [], mv: [],
    fs: [{ x: 620, y: 60, tx: 575 }],
    tr: [{ x: 140, y: 490, w: 130, mat: 'dirt' }, { x: 270, y: 490, w: 130, mat: 'wood' },
         { x: 400, y: 490, w: 120, mat: 'metal' }, { x: 610, y: 490, w: 130, mat: 'stone' }] },
  /* Mission 21 — CHAPTER 2 EXAM: six traps, 15 px plates, one safe
     look-alike, key over the Stone trap, a mover over the final trap
     floor, hidden spikes before the door. Hardest yet, still fair. */
  { name: 'Crown of Spikes',
    spawn: [40, 440], door: [890, 424], key: [465, 338],
    p: [[0, 490, 110, 50], [230, 490, 15, 50], [365, 490, 15, 50], [500, 490, 15, 50],
        [640, 490, 60, 50, 'stone'], [820, 490, 140, 50], [420, 375, 110, 20]],
    s: [], hs: [{ x: 845, y: 490, w: 40, tx: 800 }], cr: [],
    mv: [{ x: 695, y: 395, w: 105, h: 18, axis: 'x', range: 60, speed: 2.0 }],
    fs: [{ x: 300, y: 60, tx: 260 }],
    tr: [{ x: 110, y: 490, w: 120, mat: 'dirt' }, { x: 245, y: 490, w: 120, mat: 'metal' },
         { x: 380, y: 490, w: 120, mat: 'stone' }, { x: 515, y: 490, w: 125, mat: 'wood' },
         { x: 700, y: 490, w: 120, mat: 'metal' }] }
];

/* ---------- characters & hats (v1.5.0) ----------
/* Single-colour black PIXEL silhouettes, drawn as SVG rects (no image files,
   sharp at any zoom — same rule as the v1.4.0 SVG rebuild). Rects are
   [x, y, width] pixel runs taken from the approved design assets in
   ~/workspace/character-design/pixel/. Identity is by SHAPE only. */
const CHARACTERS = [
  { name: 'Shorty', w: 18, totalH: 22, defHatH: 6, bodyH: 16, defHat: [[6,0,6],[4,1,10],[2,2,14],[1,3,16],[0,4,18],[3,5,12]], body: [[5,0,8],[5,1,8],[5,2,8],[1,3,16],[1,4,16],[1,5,16],[1,6,16],[1,7,16],[5,8,2],[13,8,2],[5,9,2],[13,9,2],[5,10,2],[13,10,2],[4,11,4],[13,11,2],[3,12,4],[13,12,2],[2,13,4],[13,13,4],[2,14,4],[1,15,6]] },
  { name: 'Tall', w: 18, totalH: 24, defHatH: 2, bodyH: 22, defHat: [[0,0,18],[0,1,18]], body: [[6,0,6],[6,1,6],[6,2,6],[4,3,10],[4,4,10],[4,5,10],[4,6,10],[4,7,10],[4,8,10],[5,9,2],[11,9,2],[5,10,2],[11,10,2],[5,11,2],[11,11,2],[5,12,2],[11,12,2],[5,13,2],[11,13,2],[5,14,2],[11,14,2],[5,15,2],[11,15,2],[5,16,2],[11,16,2],[5,17,2],[11,17,2],[5,18,2],[11,18,2],[5,19,2],[11,19,2],[4,20,3],[11,20,3],[3,21,4],[11,21,4]] }
];
/* Hat N (1-10) unlocks when mission N is completed; Hat 11 when all
   missions are completed (21 since v1.9.0 / Chapter 2 done); Hat 12 when the
   game is completed with under 30 total deaths (best completion).
   Hat 5 = the user's reward hat. */
const HATS = [
  { name: 'Flat Cap', w: 22, h: 5, rects: [[7,0,8],[5,1,12],[4,2,14],[2,3,18],[0,4,22]] },
  { name: 'Beanie', w: 22, h: 6, rects: [[9,0,4],[6,1,10],[5,2,12],[4,3,14],[3,4,16],[2,5,18]] },
  { name: 'Cowboy', w: 22, h: 8, rects: [[7,0,8],[6,1,10],[6,2,10],[5,3,12],[3,4,16],[1,5,20],[0,6,22],[0,7,2],[20,7,2]] },
  { name: 'Bowler', w: 22, h: 6, rects: [[7,0,8],[6,1,10],[6,2,10],[6,3,10],[4,4,14],[1,5,20]] },
  { name: 'Pirate', w: 22, h: 5, rects: [[0,0,4],[18,0,4],[0,1,5],[17,1,5],[1,2,20],[2,3,18],[2,4,18]] },
  { name: 'Wizard', w: 22, h: 9, rects: [[10,0,2],[9,1,4],[9,2,4],[8,3,5],[8,4,4],[7,5,6],[7,6,6],[5,7,10],[3,8,16]] },
  { name: 'Viking', w: 22, h: 6, rects: [[6,0,10],[5,1,12],[0,2,2],[5,2,12],[20,2,2],[0,3,3],[5,3,12],[19,3,3],[1,4,20],[4,5,14]] },
  { name: 'Knight', w: 22, h: 8, rects: [[9,0,4],[8,1,6],[7,2,8],[6,3,10],[6,4,10],[6,5,10],[5,6,12],[5,7,12]] },
  { name: 'Samurai', w: 22, h: 6, rects: [[2,0,3],[17,0,3],[3,1,3],[16,1,3],[4,2,3],[15,2,3],[5,3,12],[4,4,14],[3,5,16]] },
  { name: 'Crown', w: 22, h: 6, rects: [[1,0,2],[8,0,2],[15,0,2],[1,1,2],[8,1,2],[15,1,2],[1,2,3],[8,2,2],[14,2,3],[1,3,18],[2,4,16],[2,5,16]] },
  { name: 'Dragon Crown', w: 22, h: 6, rects: [[0,0,2],[5,0,2],[10,0,2],[15,0,2],[20,0,2],[0,1,2],[5,1,2],[10,1,2],[15,1,2],[20,1,2],[1,2,2],[5,2,2],[10,2,2],[15,2,2],[19,2,2],[1,3,20],[2,4,18],[2,5,18]] },
  { name: 'Legendary Halo Crown', w: 22, h: 10, rects: [[4,0,16],[2,1,20],[2,2,2],[20,2,2],[4,3,16],[1,5,2],[7,5,2],[13,5,2],[19,5,2],[1,6,2],[7,6,2],[13,6,2],[19,6,2],[1,7,21],[2,8,20],[2,9,20]] }
];

/* ---------- side-view movement sprites (v1.6.0) ----------
/* Approved Movement V2 assets (~/workspace/character-design/pixel/movement-v2-side/):
   side profile facing RIGHT, 22px-wide grids (Shorty 21 tall, Tall 28 tall).
   Per pose only the BODY runs are stored (rows at/below the built-in hat);
   the hat is a separate layer — the sprite's own side-view built-in hat
   (defHat, from the idle pose) by default, or the equipped store hat (also
   a 22-wide grid) sitting on the head. Facing left uses the render flip.
   FIXED HEIGHT (user rule): buildPlayer normalizes EVERY character + hat
   combination to exactly the hitbox height — skins never change height. */
const SIDE = [
  { name: 'Shorty', w: 22, h: 21, hatH: 4, defHat: [[5,0,11],[3,1,15],[2,2,17],[4,3,13]], poses: {
      idle: [[7,4,8],[7,5,8],[7,6,8],[6,7,10],[6,8,10],[6,9,10],[6,10,10],[6,11,11],[6,12,11],[6,13,10],[10,14,2],[14,14,2],[10,15,3],[10,16,4],[10,17,4],[10,18,4],[10,19,4],[10,20,4]],
      run1: [[7,4,8],[7,5,8],[7,6,8],[6,7,10],[6,8,10],[5,9,11],[6,10,10],[6,11,10],[6,12,10],[6,13,10],[9,14,5],[8,15,2],[13,15,3],[7,16,2],[15,16,2],[4,17,4],[16,17,3],[3,18,2],[18,18,2],[19,19,2]],
      run2: [[7,4,8],[7,5,8],[7,6,8],[6,7,10],[6,8,10],[6,9,10],[6,10,10],[6,11,10],[6,12,10],[6,13,10],[10,14,3],[10,15,3],[9,16,2],[12,16,2],[9,17,2],[12,17,2],[8,18,2],[12,18,2],[8,19,2],[11,19,2]],
      run3: [[7,4,8],[7,5,8],[7,6,8],[6,7,10],[6,8,10],[6,9,11],[6,10,12],[6,11,10],[17,11,3],[6,12,10],[19,12,2],[6,13,10],[8,14,2],[11,14,2],[5,15,4],[12,15,3],[4,16,2],[14,16,2],[2,17,3],[15,17,2],[16,18,2],[17,19,2],[18,20,2]],
      run4: [[7,4,8],[7,5,8],[7,6,8],[6,7,10],[6,8,10],[6,9,10],[6,10,10],[6,11,10],[6,12,10],[6,13,10],[10,14,2],[14,14,2],[10,15,3],[10,16,3],[8,17,3],[12,17,2],[7,18,2],[13,18,2]],
      jump: [[7,4,8],[17,4,2],[7,5,8],[16,5,2],[7,6,10],[6,7,10],[6,8,10],[6,9,10],[6,10,10],[6,11,10],[6,12,10],[6,13,10],[10,14,3],[9,15,2],[12,15,3],[9,16,2],[14,16,3],[10,17,2],[16,17,3],[11,18,2]],
      fall: [[7,4,8],[16,4,2],[7,5,10],[7,6,9],[6,7,10],[6,8,10],[6,9,10],[6,10,10],[6,11,10],[6,12,10],[6,13,10],[10,14,2],[9,15,4],[8,16,2],[12,16,2],[8,17,2],[12,17,2],[7,18,2],[13,18,2],[6,19,2],[13,19,2],[5,20,2],[14,20,2]]
    } },
  { name: 'Tall', w: 22, h: 28, hatH: 2, defHat: [[2,0,18],[2,1,18]], poses: {
      idle: [[8,2,6],[8,3,6],[8,4,6],[7,5,8],[7,6,8],[7,7,8],[7,8,8],[7,9,9],[7,10,9],[7,11,8],[10,12,2],[13,12,2],[10,13,2],[10,14,3],[10,15,3],[10,16,3],[10,17,4],[10,18,4],[10,19,4],[10,20,4],[10,21,4],[10,22,4],[10,23,4],[10,24,4],[10,25,4],[10,26,4]],
      run1: [[8,2,6],[8,3,6],[8,4,6],[7,5,8],[7,6,8],[4,7,2],[7,7,8],[5,8,10],[7,9,8],[7,10,8],[7,11,8],[9,12,4],[9,13,2],[12,13,2],[8,14,2],[13,14,2],[7,15,2],[13,15,2],[7,16,2],[14,16,2],[6,17,2],[15,17,2],[5,18,2],[16,18,2],[4,19,2],[17,19,2],[3,20,2],[17,20,2],[2,21,2],[18,21,2],[19,22,2],[19,23,2],[20,24,2]],
      run2: [[8,2,6],[8,3,6],[8,4,6],[7,5,8],[7,6,8],[7,7,8],[7,8,8],[7,9,8],[7,10,8],[7,11,8],[10,12,2],[9,13,3],[10,14,3],[10,15,3],[9,16,4],[9,17,2],[12,17,2],[9,18,2],[12,18,2],[9,19,2],[12,19,2],[9,20,2],[12,20,2],[9,21,2],[12,21,2],[8,22,2],[11,22,2],[8,23,2],[11,23,2],[8,24,2],[11,24,2]],
      run3: [[8,2,6],[8,3,6],[8,4,6],[7,5,8],[7,6,8],[7,7,9],[7,8,11],[7,9,8],[17,9,2],[7,10,8],[18,10,3],[7,11,8],[9,12,4],[8,13,2],[11,13,2],[7,14,2],[12,14,2],[6,15,2],[13,15,2],[5,16,2],[14,16,2],[4,17,2],[14,17,2],[3,18,2],[15,18,2],[2,19,2],[16,19,2],[1,20,2],[16,20,2],[17,21,2],[17,22,2],[18,23,2],[18,24,2],[19,25,2]],
      run4: [[8,2,6],[8,3,6],[8,4,6],[7,5,8],[7,6,8],[7,7,8],[7,8,8],[7,9,8],[7,10,8],[7,11,8],[10,12,2],[13,12,2],[10,13,3],[10,14,3],[9,15,4],[9,16,2],[12,16,2],[9,17,2],[12,17,2],[8,18,2],[12,18,2],[8,19,2],[13,19,2],[7,20,2],[14,20,2],[6,21,2],[14,21,2]],
      jump: [[8,2,6],[16,2,2],[8,3,6],[15,3,2],[8,4,8],[7,5,8],[7,6,8],[7,7,8],[7,8,8],[7,9,8],[7,10,8],[7,11,8],[10,12,3],[10,13,4],[9,14,2],[13,14,2],[9,15,2],[14,15,2],[9,16,2],[15,16,2],[10,17,2],[16,17,3],[10,18,2],[18,18,2],[11,19,2]],
      fall: [[8,2,6],[15,2,2],[8,3,8],[8,4,8],[7,5,8],[7,6,8],[7,7,8],[7,8,8],[7,9,8],[7,10,8],[7,11,8],[10,12,2],[9,13,3],[9,14,4],[8,15,2],[11,15,2],[8,16,2],[11,16,2],[8,17,2],[12,17,2],[7,18,2],[12,18,2],[7,19,2],[12,19,2],[6,20,2],[12,20,2],[6,21,2],[13,21,2],[6,22,2],[14,22,2],[5,23,2],[14,23,2],[4,24,2],[14,24,2],[4,25,2],[15,25,2]]
    } },
];
const RUN_CYCLE = ['run1', 'run2', 'run3', 'run4'];
const RUN_BOB = [0, -1.6, -0.6, -1.6]; /* visual-only px bob per run frame */

/* ---------- save / resume (localStorage) ---------- */
const SAVE_KEY = 'tuneDoorGameSaveV1';
let levelIdx = 0, deaths = 0, unlocked = 0, completedGame = false;
let selChar = 0, equippedHat = 0, bestWinDeaths = null, beatGameOnce = false;
function saveGame() {
  try { localStorage.setItem(SAVE_KEY, JSON.stringify({ v: GAME_VERSION, level: levelIdx, deaths, unlocked, completedGame, soundOn, char: selChar, hat: equippedHat, bestWinDeaths, beatGameOnce })); } catch (e) {}
}
function loadSave() {
  try {
    const s = JSON.parse(localStorage.getItem(SAVE_KEY) || 'null');
    if (s) { levelIdx = s.level || 0; deaths = s.deaths || 0; unlocked = s.unlocked || 0; completedGame = !!s.completedGame; soundOn = s.soundOn !== false;
      selChar = (s.char === 1) ? 1 : 0;
      equippedHat = (Number.isInteger(s.hat) && s.hat >= 0 && s.hat <= HATS.length) ? s.hat : 0;
      bestWinDeaths = (typeof s.bestWinDeaths === 'number') ? s.bestWinDeaths : null;
      /* Anyone who ever finished the game (any version) keeps Hat 11/12 —
         hats are never revoked. */
      beatGameOnce = !!s.beatGameOnce || !!s.completedGame;
      /* Growth migration (10→13→16→21 missions across versions): a save
         that had "completed" a shorter version of the game re-opens as
         in-progress at the first new mission, keeping deaths, characters,
         hats (never revoked) and best finish. */
      if (completedGame && unlocked < LEVELS.length - 1) {
        completedGame = false;
        levelIdx = Math.max(levelIdx, unlocked + 1);
        unlocked = Math.max(unlocked, Math.min(levelIdx, LEVELS.length - 1));
      } }
  } catch (e) {}
}
window.addEventListener('beforeunload', saveGame);
document.addEventListener('visibilitychange', () => { if (document.hidden) { saveGame(); if (playing && !paused) setPaused(true); } });

/* ---------- game state ---------- */
let playing = false, paused = false, startTime = 0, L = null;
const player = { x: 0, y: 0, w: 28, h: 38, vx: 0, vy: 0, onGround: false, face: 1, coyote: 0 };
const keys = {};
let hasKey = false, doorX = 0, doorShiftsLeft = 0, particles = [];

/* ---------- SVG scene building ---------- */
const gWorld = $('gWorld'), gDoor = $('gDoor'), gKey = $('gKey'), gPlayer = $('gPlayer'), gParticles = $('gParticles'), gBg = $('gBg');
function spikePoints(x, y, count) {
  let pts = '';
  for (let i = 0; i < count; i++) pts += (x + i * 20) + ',' + y + ' ' + (x + i * 20 + 10) + ',' + (y - 24) + ' ' + (x + i * 20 + 20) + ',' + y + ' ';
  return pts.trim();
}
let doorBody = null, doorLock = null, doorStar = null, playerG = null, eyesG = null, keyG = null;

/* ---------- chapter themes (v1.7.0) ----------
/* Chapter 1 (Missions 1–10): the original day look. Chapter 2 (11–21):
   underground cave — indigo→plum sky, stalactites, cave pillars,
   glowing purple crystals, darker plum-brown platforms (same orange
   top edge). Only the backdrop + platform colours change; geometry,
   physics, the player, key, door, spikes and trap blocks do not. */
let currentTheme = 'day', platBody = '#a63d14', platTop = '#c6531d';
function applyTheme(chap) {
  const cave = chap >= 2;
  currentTheme = cave ? 'cave' : 'day';
  $('skyStop1').setAttribute('stop-color', cave ? '#180b30' : '#ffd23f');
  $('skyStop2').setAttribute('stop-color', cave ? '#54264a' : '#f78d33');
  $('hills').setAttribute('display', cave ? 'none' : '');
  platBody = cave ? '#3d2130' : '#a63d14';
  platTop = cave ? '#e8722a' : '#c6531d';
  gBg.innerHTML = '';
  if (!cave) return;
  let seed = 7;
  const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  for (let x = -12; x < W + 20; x += 34 + rnd() * 30) {
    const wdt = 14 + rnd() * 16, len = 40 + rnd() * 85;
    el('polygon', { points: x + ',0 ' + (x + wdt) + ',0 ' + (x + wdt / 2) + ',' + len, fill: '#0d0518' }, gBg);
  }
  [70, 300, 545, 790].forEach(px => {
    el('rect', { x: px, y: 60, width: 74, height: 430, fill: 'rgba(13,5,24,.5)' }, gBg);
    el('circle', { cx: px + 37, cy: 62, r: 44, fill: 'rgba(13,5,24,.5)' }, gBg);
  });
  [[120, 1], [205, 0.75], [455, 0.9], [700, 1], [838, 0.75], [905, 0.9]].forEach(([cx, s]) => {
    el('circle', { cx, cy: 482, r: 17 * s, fill: '#7b2ff7', opacity: 0.16 }, gBg);
    el('polygon', { points: (cx - 8 * s) + ',490 ' + cx + ',' + (490 - 19 * s) + ' ' + (cx + 8 * s) + ',490', fill: '#9d5cff' }, gBg);
    el('polygon', { points: (cx - 3.5 * s) + ',490 ' + cx + ',' + (490 - 12 * s) + ' ' + (cx + 3.5 * s) + ',490', fill: '#e2c6ff' }, gBg);
  });
}

/* ---------- spike-block designs (v1.7.0, user's V1 set) ----------
/* Colours sampled from the approved assets in
   ~/workspace/character-design/spike-blocks/. The same drawer renders
   trap blocks (with holes + a spike layer) and SAFE look-alike blocks
   (holes = false — the subtle tell). */
const BLOCK_MATS = {
  dirt:  { body: '#924a20', top: '#f79632', line: '#783716', detail: '#6e3214', hole: '#28140a' },
  metal: { body: '#6e7682', top: '#96a0af', line: '#505864', detail: '#3c424e', hole: '#1e2026', panel: '#58606e' },
  wood:  { body: '#b27c3e', top: '#cd9b55', line: '#8c5c28', detail: '#5a3c19', hole: '#503214' },
  stone: { body: '#808087', top: '#a5a5ac', line: '#5f5f66', detail: '#5f5f66', hole: '#2d2d32' }
};
const SPIKE_H = 26;
function spikeXs(x, w) { const xs = []; for (let cx = x + 22; cx < x + w - 10; cx += 45) xs.push(cx); return xs; }
function drawBlockDesign(parent, x, y, w, h, mat, holes, seed) {
  const m = BLOCK_MATS[mat] || BLOCK_MATS.dirt;
  const g = el('g', {}, parent);
  el('rect', { x, y, width: w, height: h, fill: m.body }, g);
  const topH = Math.max(5, Math.round(h * 0.22));
  el('rect', { x, y, width: w, height: topH, fill: m.top }, g);
  let s = (seed * 131 + 17) % 997;
  const rnd = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
  if (mat === 'dirt') {
    el('rect', { x, y: y + topH, width: w, height: 3, fill: m.line }, g);
    for (let i = 0; i < 5; i++) el('rect', { x: x + 6 + rnd() * (w - 16), y: y + topH + 5 + rnd() * (h - topH - 10), width: 7, height: 3, fill: m.detail }, g);
  } else if (mat === 'metal') {
    el('rect', { x, y: y + h - 5, width: w, height: 5, fill: m.line }, g);
    if (w >= 60) el('rect', { x: x + w / 2 - 2, y: y + topH + 4, width: 4, height: h - topH - 12, fill: m.panel }, g);
    [[x + 6, y + topH + 5], [x + w - 11, y + topH + 5], [x + 6, y + h - 13], [x + w - 11, y + h - 13]].forEach(([rx, ry]) => el('rect', { x: rx, y: ry, width: 5, height: 5, fill: m.detail }, g));
  } else if (mat === 'wood') {
    [h / 3, 2 * h / 3].forEach(off => el('rect', { x, y: y + off, width: w, height: 3, fill: m.line }, g));
    [[x + 7, y + topH + 4], [x + w - 10, y + topH + 4], [x + 7, y + h - 9], [x + w - 10, y + h - 9]].forEach(([nx, ny]) => el('rect', { x: nx, y: ny, width: 3, height: 3, fill: m.detail }, g));
  } else if (mat === 'stone') {
    el('rect', { x, y: y + h * 0.55, width: w, height: 3, fill: m.line }, g);
    el('rect', { x: x + w / 3, y: y + topH, width: 3, height: h * 0.55 - topH, fill: m.line }, g);
    el('rect', { x: x + 2 * w / 3, y: y + h * 0.55 + 3, width: 3, height: h - h * 0.55 - 3, fill: m.line }, g);
  }
  if (holes) spikeXs(x, w).forEach(cx => el('rect', { x: cx - 5, y: y + 1, width: 10, height: 3, fill: m.hole }, g));
  return g;
}
function spikePolys(parent, cx) {
  const pts = half => half.map(([dx, dy]) => (cx + dx) + ',' + dy).join(' ');
  el('polygon', { points: pts([[-7, 0], [-5, -6], [-4, -12], [-2, -19], [0, -SPIKE_H], [0, 0]]), fill: '#f8f8f4' }, parent);
  el('polygon', { points: pts([[7, 0], [5, -6], [4, -12], [2, -19], [0, -SPIKE_H], [0, 0]]), fill: '#bebeb9' }, parent);
}
function drawRuns(parent, rects, unit, x0, y0) {
  rects.forEach(r => el('rect', { x: x0 + r[0] * unit, y: y0 + r[1] * unit, width: r[2] * unit, height: unit, fill: '#161616' }, parent));
}
let builtPose = null, runFrame = 0, bobY = 0, playerSpriteH = 0;
function poseFor() {
  if (!playing) return 'idle';
  if (!player.onGround) return player.vy < 0 ? 'jump' : 'fall';
  if (player.vx !== 0) return RUN_CYCLE[runFrame];
  return 'idle';
}
function buildPlayer(pose) {
  const side = SIDE[selChar];
  pose = pose || builtPose || 'idle';
  builtPose = pose;
  gPlayer.innerHTML = '';
  playerG = el('g', {}, gPlayer);
  const hat = equippedHat > 0 ? HATS[equippedHat - 1] : null;
  /* FIXED HEIGHT (user rule): the hat layer lives INSIDE the same total
     height as the built-in hat — total grid rows = hat rows + body rows,
     and the pixel unit is chosen so the total is ALWAYS exactly the
     hitbox height (player.h), for every character and every hat. The
     sprite is bottom-aligned to the hitbox; only its width varies. */
  const hatRows = hat ? hat.h : side.hatH;
  const totalRows = hatRows + (side.h - side.hatH);
  const unit = player.h / totalRows;
  playerSpriteH = totalRows * unit;
  const x0 = (player.w - side.w * unit) / 2;
  const bodyOff = (hatRows - side.hatH) * unit;
  if (hat) drawRuns(playerG, hat.rects, unit, x0 + (side.w - hat.w) * unit / 2, 0);
  else drawRuns(playerG, side.defHat, unit, x0, bodyOff);
  drawRuns(playerG, side.poses[pose] || side.poses.idle, unit, x0, bodyOff);
  eyesG = null;
}
function buildScene() {
  gWorld.innerHTML = ''; gDoor.innerHTML = ''; gKey.innerHTML = ''; gParticles.innerHTML = '';
  L.platforms.forEach((p, i) => {
    if (p.style) { drawBlockDesign(gWorld, p.x, p.y, p.w, p.h, p.style, false, i + 3); return; }
    el('rect', { x: p.x, y: p.y, width: p.w, height: p.h, fill: platBody }, gWorld);
    el('rect', { x: p.x, y: p.y, width: p.w, height: 6, fill: platTop }, gWorld);
  });
  L.traps.forEach((t, i) => {
    drawBlockDesign(gWorld, t.x, t.y, t.w, t.h, t.mat, true, i + 11);
    t.spikesG = el('g', {}, gWorld);
    spikeXs(t.x, t.w).forEach(cx => spikePolys(t.spikesG, cx));
    t.spikesG.setAttribute('transform', 'translate(0,' + t.y + ') scale(1,0)');
  });
  L.crumbles.forEach(c => {
    c.g = el('g', {}, gWorld);
    c.rect = el('rect', { x: c.x, y: c.y, width: c.w, height: c.h, fill: '#b07a3f' }, c.g);
    el('polyline', { points: (c.x + 8) + ',' + (c.y + 3) + ' ' + (c.x + c.w / 2) + ',' + (c.y + c.h - 4) + ' ' + (c.x + c.w - 10) + ',' + (c.y + 4), fill: 'none', stroke: 'rgba(0,0,0,.45)', 'stroke-width': 1.5 }, c.g);
  });
  L.movers.forEach(m => {
    m.g = el('g', {}, gWorld);
    el('rect', { x: 0, y: 0, width: m.w, height: m.h, fill: '#5b2c8a' }, m.g);
    el('rect', { x: 0, y: 0, width: m.w, height: 5, fill: '#8e5bd6' }, m.g);
  });
  L.spikes.forEach(s => el('polygon', { points: spikePoints(s.x, s.y, 2), fill: '#d8d8d8', stroke: '#8a8a8a', 'stroke-width': 1.5, 'stroke-linejoin': 'round' }, gWorld));
  L.hidden.forEach(hs => {
    hs.polygon = el('polygon', { points: spikePoints(hs.x, hs.y, Math.floor(hs.w / 20)), fill: '#d8d8d8', stroke: '#8a8a8a', 'stroke-width': 1.5, 'stroke-linejoin': 'round', display: 'none' }, gWorld);
  });
  L.fallers.forEach(f => {
    f.g = el('g', {}, gWorld);
    f.chain = el('line', { x1: 22, y1: -600, x2: 22, y2: 0, stroke: 'rgba(0,0,0,.3)', 'stroke-width': 2 }, f.g);
    el('rect', { x: 0, y: 0, width: 44, height: 34, fill: '#6e6e6e' }, f.g);
    el('polygon', { points: spikePoints(2, 58, 2), fill: '#d8d8d8', stroke: '#8a8a8a', 'stroke-width': 1.5, 'stroke-linejoin': 'round' }, f.g);
  });
  /* door */
  const dg = el('g', {}, gDoor);
  el('rect', { x: -5, y: -6, width: 66, height: 72, fill: '#2b1200' }, dg);
  doorBody = el('rect', { x: 0, y: 0, width: 56, height: 66, fill: '#4a4a4a' }, dg);
  el('circle', { cx: 44, cy: 34, r: 5, fill: '#ffd23f' }, dg);
  doorLock = el('g', {}, dg);
  el('path', { d: 'M21,24 v-5 a7,7 0 0 1 14,0 v5', fill: 'none', stroke: '#ffd23f', 'stroke-width': 3 }, doorLock);
  el('rect', { x: 17, y: 24, width: 22, height: 17, rx: 3, fill: '#ffd23f' }, doorLock);
  el('circle', { cx: 28, cy: 31, r: 3, fill: '#2b1200' }, doorLock);
  doorStar = el('polygon', { points: '28,12 31.5,22 42,22 33.5,28.5 36.5,39 28,32.5 19.5,39 22.5,28.5 14,22 24.5,22', fill: '#ffd23f', display: 'none' }, dg);
  gDoorEl = dg;
  /* key (pure vector — no emoji, stays sharp) */
  if (L.keyPos) {
    keyG = el('g', {}, gKey);
    el('circle', { cx: 10, cy: 10, r: 7.5, fill: 'none', stroke: '#ffcf3f', 'stroke-width': 4.5 }, keyG);
    el('line', { x1: 16, y1: 16, x2: 30, y2: 30, stroke: '#ffcf3f', 'stroke-width': 4.5, 'stroke-linecap': 'round' }, keyG);
    el('line', { x1: 24, y1: 24, x2: 30, y2: 19, stroke: '#ffcf3f', 'stroke-width': 4, 'stroke-linecap': 'round' }, keyG);
    el('line', { x1: 28, y1: 28, x2: 34, y2: 23, stroke: '#ffcf3f', 'stroke-width': 4, 'stroke-linecap': 'round' }, keyG);
  } else keyG = null;
  buildPlayer();
}
let gDoorEl = null;

/* ---------- level flow ---------- */
function loadLevel(i) {
  const d = LEVELS[i];
  applyTheme(chapterOfMission(i + 1));
  L = {
    name: d.name,
    platforms: d.p.map(a => ({ x: a[0], y: a[1], w: a[2], h: a[3], style: a[4] || null })),
    traps: (d.tr || []).map(o => ({ x: o.x, y: o.y, w: o.w, h: 40, mat: o.mat, state: 'idle', timer: 0, stand: 0, frac: 0 })),
    spikes: d.s.map(a => ({ x: a[0], y: a[1] })),
    hidden: d.hs.map(o => ({ ...o, on: false })),
    crumbles: d.cr.map(a => ({ x: a[0], y: a[1], w: a[2], h: a[3], timer: -1, gone: false, vy: 0 })),
    movers: d.mv.map(o => ({ ...o, t: Math.random() * Math.PI * 2, dx: 0, dy: 0 })),
    fallers: d.fs.map(o => ({ ...o, vy: 0, dropped: false, landed: false })),
    keyPos: d.key ? { x: d.key[0], y: d.key[1], taken: false } : null,
    doorY: d.door[1]
  };
  doorX = d.door[0];
  doorShiftsLeft = d.doorShift ? d.doorShift.times : 0;
  L.doorShiftTo = d.doorShift ? d.doorShift.toX : null;
  hasKey = !L.keyPos;
  player.x = d.spawn[0]; player.y = d.spawn[1]; player.vx = 0; player.vy = 0;
  particles = [];
  buildScene();
  levelLabel.textContent = 'Chapter ' + chapterOfMission(i + 1) + ' · Mission ' + (i + 1) + ' — ' + d.name;
  deathLabel.textContent = deaths;
  render();
}
function startAtLevel(i) {
  levelIdx = i; startTime = Date.now();
  hideAllOverlays();
  loadLevel(i); playing = true; paused = false; $('pauseBtn').textContent = '⏸';
  saveGame();
}
function newGame() { deaths = 0; unlocked = 0; completedGame = false; equippedHat = 0; startAtLevel(0); }
function burst(x, y, color, n) {
  for (let i = 0; i < n; i++) particles.push({ x, y, vx: (Math.random() - 0.5) * 7, vy: -Math.random() * 6, life: 30, c: color });
}
function die() {
  deaths++; deathLabel.textContent = deaths; sfx.die();
  burst(player.x + 14, player.y + 19, '#161616', 22);
  loadLevel(levelIdx); saveGame();
}
function hatUnlocked(n) {
  if (n >= 1 && n <= 10) return unlocked >= n;
  if (n === 11) return beatGameOnce || completedGame;
  if (n === 12) return bestWinDeaths !== null && bestWinDeaths < 30;
  return false;
}
let toastTimer = null;
function showToast(msg, delay) {
  const t = $('toast');
  setTimeout(() => {
    t.textContent = msg; t.classList.remove('hidden');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => t.classList.add('hidden'), 3400);
  }, delay || 0);
}
function winLevel() {
  if (levelIdx >= LEVELS.length - 1) sfx.win(); else sfx.door();
  const doneIdx = levelIdx;
  const msgs = [];
  /* mission N (1-10) completion unlocks Hat N */
  const hatN = doneIdx + 1;
  if (hatN <= 10 && !hatUnlocked(hatN)) {
    if (hatN === 5 && deaths < 30) msgs.push('🏴\u200d☠️ Reward! You earned the Level 5 Pirate Hat! (First 5 missions finished with under 30 total deaths)');
    else msgs.push('🎩 New hat unlocked: Level ' + hatN + ' ' + HATS[hatN - 1].name + ' Hat! Check the Hats Store.');
  }
  unlocked = Math.max(unlocked, levelIdx + 1);
  levelIdx++;
  if (levelIdx >= LEVELS.length) {
    const had11 = hatUnlocked(11), had12 = hatUnlocked(12);
    playing = false; completedGame = true; beatGameOnce = true; unlocked = LEVELS.length - 1; levelIdx = LEVELS.length - 1;
    if (bestWinDeaths === null || deaths < bestWinDeaths) bestWinDeaths = deaths;
    if (!had11) msgs.push('🎩 New hat unlocked: Level 11 Dragon Crown Hat! (All ' + LEVELS.length + ' missions completed)');
    if (!had12 && bestWinDeaths !== null && bestWinDeaths < 30) msgs.push('🎩 New hat unlocked: Level 12 Legendary Halo Crown Hat! (Game completed with under 30 total deaths)');
    const doneChap = chapterOfMission(LEVELS.length);
    $('winStats').textContent = 'You finished all ' + LEVELS.length + ' levels with ' + deaths + ' deaths. The door respects you now. (A little.) Chapter ' + doneChap + ' complete! Chapter ' + (doneChap + 1) + ' (' + chapterSize(doneChap + 1) + ' missions) is coming in a future update…';
    winScreen.classList.remove('hidden');
  } else {
    loadLevel(levelIdx);
  }
  saveGame(); refreshMenu();
  msgs.forEach((m, i) => showToast(m, 350 + i * 3600));
}

/* ---------- pause ---------- */
function setPaused(p) {
  if (!playing) return;
  paused = p;
  $('pauseBtn').textContent = paused ? '▶' : '⏸';
  pauseScreen.classList.toggle('hidden', !paused);
  if (paused) saveGame();
}
function hideAllOverlays() { [menu, pauseScreen, mapScreen, winScreen, storeScreen].forEach(o => o.classList.add('hidden')); }

/* ---------- character select + hats store ---------- */
function pixelsSVG(chIdx, hatN, unitPx) {
  const ch = CHARACTERS[chIdx];
  const hat = hatN > 0 ? HATS[hatN - 1] : null;
  const hatUnit = unitPx * ch.w / 22;
  const hatH = hat ? hat.h * hatUnit : ch.defHatH * unitPx;
  const wPx = ch.w * unitPx, hPx = ch.bodyH * unitPx + hatH;
  let out = '<svg viewBox="0 0 ' + wPx + ' ' + hPx + '" width="' + wPx + '" height="' + hPx + '" shape-rendering="crispEdges" aria-hidden="true">';
  const runs = (rects, u, x0, y0) => rects.forEach(r => { out += '<rect x="' + (x0 + r[0] * u) + '" y="' + (y0 + r[1] * u) + '" width="' + (r[2] * u) + '" height="' + u + '" fill="#161616"/>'; });
  if (hat) runs(hat.rects, hatUnit, (wPx - hat.w * hatUnit) / 2, 0);
  else runs(ch.defHat, unitPx, 0, 0);
  runs(ch.body, unitPx, 0, hatH);
  return out + '</svg>';
}
function charCardsHTML() {
  return CHARACTERS.map((c, i) =>
    '<button class="char-card' + (i === selChar ? ' selected' : '') + '" data-char="' + i + '">' +
    pixelsSVG(i, equippedHat, 3) + '<span>' + c.name + (i === selChar ? ' ✓' : '') + '</span></button>').join('');
}
function refreshCharCards() {
  [$('charCards'), $('storeCharCards')].forEach(box => {
    if (!box) return;
    box.innerHTML = charCardsHTML();
    box.querySelectorAll('.char-card').forEach(b => b.addEventListener('click', () => {
      selChar = parseInt(b.getAttribute('data-char'), 10) || 0;
      sfx.equip(); saveGame(); buildPlayer(); render(); refreshCharCards(); if (!$('storeScreen').classList.contains('hidden')) buildStore();
    }));
  });
}
function hatHint(n) {
  if (n <= 10) return 'Complete mission ' + n;
  if (n === 11) return 'Complete all ' + LEVELS.length + ' missions';
  return 'Finish the game with under 30 total deaths';
}
let storeReturn = 'menu';
function buildStore() {
  $('storeNote').textContent = 'Hats unlock as you finish missions. Unlocked: ' +
    HATS.filter((h, i) => hatUnlocked(i + 1)).length + ' of 12 • Deaths: ' + deaths +
    (bestWinDeaths !== null ? ' • Best finish: ' + bestWinDeaths + ' deaths' : '');
  refreshCharCards();
  const grid = $('hatGrid'); grid.innerHTML = '';
  const def = document.createElement('button');
  def.className = 'hat-card' + (equippedHat === 0 ? ' equipped' : '');
  def.innerHTML = pixelsSVG(selChar, 0, 3) + '<span class="hl">Default Hat</span><span class="hs">' + (equippedHat === 0 ? '✓ Equipped' : 'Tap to equip') + '</span>';
  def.addEventListener('click', () => { equippedHat = 0; sfx.equip(); saveGame(); buildPlayer(); render(); buildStore(); refreshCharCards(); });
  grid.appendChild(def);
  HATS.forEach((h, i) => {
    const n = i + 1, un = hatUnlocked(n);
    const card = document.createElement('button');
    card.className = 'hat-card' + (!un ? ' locked' : '') + (equippedHat === n ? ' equipped' : '');
    card.innerHTML = pixelsSVG(selChar, n, 3) +
      '<span class="hl">Level ' + n + ' — ' + h.name + '</span>' +
      '<span class="hs">' + (equippedHat === n ? '✓ Equipped' : un ? 'Tap to equip' : '🔒 ' + hatHint(n)) + '</span>';
    if (un) card.addEventListener('click', () => { equippedHat = n; sfx.equip(); saveGame(); buildPlayer(); render(); buildStore(); refreshCharCards(); });
    grid.appendChild(card);
  });
}
function openStore(from) { storeReturn = from; buildStore(); hideAllOverlays(); storeScreen.classList.remove('hidden'); }
function closeStore() {
  storeScreen.classList.add('hidden');
  if (storeReturn === 'pause' && playing) pauseScreen.classList.remove('hidden');
  else if (storeReturn === 'win') winScreen.classList.remove('hidden');
  else if (!playing) { menu.classList.remove('hidden'); refreshMenu(); }
}

/* ---------- level map (v1.9.0: SLIDES chapter to chapter) ---------- */
/* One chapter page at a time inside a clipped viewport; the track
   slides sideways between chapters (prev/next arrows, touch swipe,
   mouse drag, page dots). Opens on the chapter of the player's
   current/unlocked mission. Locked missions show as locked nodes. */
let mapReturn = 'menu', mapPage = 0;
function nodePosInChapter(idxInChap, chapCount) {
  const perRow = 5, row = Math.floor(idxInChap / perRow);
  let col = idxInChap % perRow; if (row % 2 === 1) col = perRow - 1 - col;
  const rows = Math.ceil(chapCount / perRow);
  const y = rows <= 2 ? [28, 72][row] : [16, 50, 84][Math.min(row, 2)];
  return { x: 10 + col * 20, y };
}
function setMapPage(page) {
  const pages = chaptersWithLevels();
  mapPage = Math.max(0, Math.min(pages - 1, page));
  const track = $('mapTrack');
  if (track) track.style.transform = 'translateX(' + (-mapPage * 100) + '%)';
  const title = $('mapChapterTitle');
  if (title) {
    const r = chapterRange(mapPage + 1);
    title.textContent = 'CHAPTER ' + (mapPage + 1) + ' · Missions ' + r.start + '–' + r.end;
  }
  const prev = $('mapPrevBtn'), next = $('mapNextBtn');
  if (prev) prev.disabled = mapPage <= 0;
  if (next) next.disabled = mapPage >= pages - 1;
  const dots = $('mapDots');
  if (dots) Array.prototype.forEach.call(dots.children, (dot, i) => {
    dot.className = 'map-dot' + (i === mapPage ? ' active' : '');
  });
}
function buildMap() {
  const track = $('mapTrack'); track.innerHTML = '';
  const pages = chaptersWithLevels();
  for (let chap = 1; chap <= pages; chap++) {
    const r = chapterRange(chap);
    const page = document.createElement('div');
    page.className = 'map-page';
    page.setAttribute('data-chapter', chap);
    const hd = document.createElement('div');
    hd.className = 'map-chapter'; hd.textContent = 'CHAPTER ' + chap;
    page.appendChild(hd);
    const svg = document.createElementNS(SVGNS, 'svg');
    svg.setAttribute('class', 'map-svg');
    svg.setAttribute('viewBox', '0 0 100 100');
    svg.setAttribute('preserveAspectRatio', 'none');
    const line = document.createElementNS(SVGNS, 'polyline');
    line.setAttribute('fill', 'none'); line.setAttribute('stroke', '#7a1f1f');
    line.setAttribute('stroke-width', '1.6'); line.setAttribute('stroke-dasharray', '4 3');
    line.setAttribute('opacity', '0.65');
    svg.appendChild(line); page.appendChild(svg);
    const pts = [];
    const last = Math.min(r.end, LEVELS.length);
    for (let mission = r.start; mission <= last; mission++) {
      const i = mission - 1, lv = LEVELS[i];
      const pos = nodePosInChapter(mission - r.start, last - r.start + 1);
      pts.push(pos.x + ',' + pos.y);
      const b = document.createElement('button');
      if (i > unlocked) b.className = 'map-node locked';
      else if (i === levelIdx && (playing || paused)) b.className = 'map-node current';
      else if (i < levelIdx || completedGame) b.className = 'map-node done';
      else b.className = 'map-node';
      b.innerHTML = (i > unlocked ? '🔒' : (i + 1)) + '<span class="nm">' + lv.name + '</span>';
      b.title = 'Level ' + (i + 1) + ' — ' + lv.name;
      if (i <= unlocked) b.addEventListener('click', () => { sfx.click(); startAtLevel(i); });
      b.style.left = pos.x + '%'; b.style.top = pos.y + '%';
      page.appendChild(b);
    }
    line.setAttribute('points', pts.join(' '));
    track.appendChild(page);
  }
  const dots = $('mapDots'); dots.innerHTML = '';
  for (let chap = 1; chap <= pages; chap++) {
    const dot = document.createElement('button');
    dot.className = 'map-dot'; dot.title = 'Chapter ' + chap;
    dot.setAttribute('aria-label', 'Go to Chapter ' + chap);
    dot.addEventListener('click', () => { sfx.click(); setMapPage(chap - 1); });
    dots.appendChild(dot);
  }
  $('mapNote').textContent = completedGame
    ? 'You finished the game! Replay any mission. Swipe or use the arrows to slide between chapters.'
    : 'Unlocked: ' + (unlocked + 1) + ' of ' + LEVELS.length + ' missions • Deaths: ' + deaths + ' • Swipe or use the arrows to slide between chapters.';
  setMapPage(mapPage);
}
function openMap(from) {
  mapReturn = from;
  const focusMission = Math.min(Math.max(playing || paused ? levelIdx : unlocked, 0), LEVELS.length - 1) + 1;
  mapPage = chapterOfMission(focusMission) - 1;
  buildMap(); hideAllOverlays(); mapScreen.classList.remove('hidden');
}
function closeMap() {
  mapScreen.classList.add('hidden');
  if (mapReturn === 'pause' && playing) { pauseScreen.classList.remove('hidden'); }
  else if (mapReturn === 'win') { winScreen.classList.remove('hidden'); }
  else if (!playing) { menu.classList.remove('hidden'); refreshMenu(); }
}
/* slide controls: arrows + swipe/drag on the viewport */
$('mapPrevBtn').addEventListener('click', () => { sfx.click(); setMapPage(mapPage - 1); });
$('mapNextBtn').addEventListener('click', () => { sfx.click(); setMapPage(mapPage + 1); });
(function mapSwipe() {
  const vp = $('mapViewport');
  let startX = null;
  vp.addEventListener('pointerdown', e => { startX = e.clientX; });
  vp.addEventListener('pointerup', e => {
    if (startX === null) return;
    const dx = e.clientX - startX; startX = null;
    if (dx <= -40) setMapPage(mapPage + 1);
    else if (dx >= 40) setMapPage(mapPage - 1);
  });
  vp.addEventListener('pointercancel', () => { startX = null; });
})();

/* ---------- physics / update (mechanics unchanged) ---------- */
function rectsOverlap(a, b) { return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y; }
function solids() {
  const list = L.platforms.slice();
  L.traps.forEach(t => list.push(t));
  L.crumbles.forEach(c => { if (!c.gone) list.push(c); });
  L.movers.forEach(m => list.push(m));
  L.fallers.forEach(f => { if (f.landed) list.push({ x: f.x, y: f.y, w: 44, h: 44 }); });
  return list;
}
function spikeHitbox(sx, sy) { return { x: sx + 5, y: sy - 20, w: 30, h: 20 }; }
function update() {
  if (!playing || paused) return;
  L.movers.forEach(m => {
    m.t += 0.02 * m.speed;
    const off = Math.sin(m.t) * m.range;
    const targetX = m.axis === 'x' ? (m.baseX ?? (m.baseX = m.x)) + off : m.x;
    const targetY = m.axis === 'y' ? (m.baseY ?? (m.baseY = m.y)) + off : m.y;
    m.dx = targetX - m.x; m.dy = targetY - m.y; m.x = targetX; m.y = targetY;
  });
  const left = keys.ArrowLeft || keys.KeyA || touch.left;
  const right = keys.ArrowRight || keys.KeyD || touch.right;
  player.vx = 0;
  if (left) { player.vx = -3.4; player.face = -1; }
  if (right) { player.vx = 3.4; player.face = 1; }
  player.vy += 0.62; if (player.vy > 15) player.vy = 15;
  player.x += player.vx;
  solids().forEach(s => { if (rectsOverlap(player, s)) { if (player.vx > 0) player.x = s.x - player.w; else if (player.vx < 0) player.x = s.x + s.w; } });
  L.movers.forEach(m => {
    if (player.onGround && Math.abs(player.x + player.w / 2 - (m.x + m.w / 2)) < m.w / 2 + 10 && Math.abs((player.y + player.h) - m.y) < 8) { player.x += m.dx; player.y += m.dy; }
  });
  const wasAir = !player.onGround, fallSpeed = player.vy;
  player.onGround = false;
  player.y += player.vy;
  solids().forEach(s => {
    if (rectsOverlap(player, s)) {
      if (player.vy > 0) { player.y = s.y - player.h; player.vy = 0; player.onGround = true; }
      else if (player.vy < 0) { player.y = s.y + s.h; player.vy = 0; }
    }
  });
  if (player.onGround && wasAir && fallSpeed > 7) sfx.land();
  if (player.onGround) player.coyote = 6; else if (player.coyote > 0) player.coyote--;
  L.crumbles.forEach(c => {
    if (c.gone) return;
    const standing = player.onGround && player.y + player.h === c.y && player.x + player.w > c.x && player.x < c.x + c.w;
    if (standing && c.timer < 0) c.timer = 22;
    if (c.timer > 0) c.timer--;
    if (c.timer === 0) { c.gone = true; sfx.crumble(); }
  });
  /* spike blocks (v1.7.0): stand ~0.35 s → WARNING ~0.3 s (tips peek,
     block shakes; leaving cancels — fair) → POPPED ~0.85 s (deadly) →
     retract + 0.5 s cooldown. Solid in every state; spikes only kill
     once they are mostly out (frac >= 0.6). */
  L.traps.forEach(t => {
    const standing = player.onGround && player.y + player.h === t.y && player.x + player.w > t.x && player.x < t.x + t.w;
    if (t.state === 'idle') {
      t.frac = Math.max(0, t.frac - 0.125);
      if (standing) { t.stand++; if (t.stand >= 21) { t.state = 'warn'; t.timer = 18; sfx.warn(); } }
      else t.stand = 0;
    } else if (t.state === 'warn') {
      t.frac = Math.min(0.15, t.frac + 0.05);
      if (!standing) { t.state = 'idle'; t.stand = 0; }
      else { t.timer--; if (t.timer <= 0) { t.state = 'pop'; t.timer = 51; sfx.trap(); } }
    } else if (t.state === 'pop') {
      t.frac = Math.min(1, t.frac + 1 / 6);
      t.timer--; if (t.timer <= 0) { t.state = 'cool'; t.timer = 30; }
    } else { /* cool */
      t.frac = Math.max(0, t.frac - 0.125);
      t.timer--; if (t.timer <= 0) { t.state = 'idle'; t.stand = 0; }
    }
  });
  for (const t of L.traps) {
    if (t.frac >= 0.6 && rectsOverlap(player, { x: t.x + 4, y: t.y - SPIKE_H, w: t.w - 8, h: SPIKE_H })) { die(); return; }
  }
  L.hidden.forEach(hs => {
    if (!hs.on && player.x > hs.tx) { hs.on = true; sfx.trap(); }
    if (hs.on && rectsOverlap(player, { x: hs.x + 4, y: hs.y - 20, w: hs.w - 8, h: 20 })) die();
  });
  L.spikes.forEach(s => { if (rectsOverlap(player, spikeHitbox(s.x, s.y))) die(); });
  L.fallers.forEach(f => {
    if (!f.dropped && player.x > f.tx) { f.dropped = true; sfx.trap(); }
    if (f.dropped && !f.landed) {
      f.vy += 0.7; f.y += f.vy;
      if (rectsOverlap(player, { x: f.x + 4, y: f.y + 30, w: 36, h: 16 })) die();
      if (f.y >= 490 - 44) { f.y = 490 - 44; f.landed = true; }
    }
  });
  if (L.keyPos && !L.keyPos.taken && rectsOverlap(player, { x: L.keyPos.x, y: L.keyPos.y, w: 30, h: 30 })) { L.keyPos.taken = true; hasKey = true; sfx.key(); sfx.unlock(); }
  const doorRect = { x: doorX, y: L.doorY, w: 56, h: 66 };
  if (doorShiftsLeft > 0 && Math.abs(player.x - doorX) < 110 && player.onGround) {
    doorX = L.doorShiftTo; doorShiftsLeft--; sfx.shift();
    burst(doorX + 28, L.doorY + 30, '#7a1f1f', 12);
  }
  if (rectsOverlap(player, doorRect) && hasKey) winLevel();
  if (player.y > H + 60) die();
  particles = particles.filter(p => p.life > 0);
  particles.forEach(p => { p.x += p.vx; p.y += p.vy; p.vy += 0.3; p.life--; });
  if (player.x < 0) player.x = 0;
  if (player.x > W - player.w) player.x = W - player.w;
}
function tryJump() {
  if (!playing || paused) return;
  if (player.onGround || player.coyote > 0) { player.vy = -12.4; player.onGround = false; player.coyote = 0; sfx.jump(); }
}

/* ---------- SVG render (transforms + visibility only — GPU-cheap, vector-crisp) ---------- */
function render() {
  if (!L) return;
  L.movers.forEach(m => m.g.setAttribute('transform', 'translate(' + m.x + ',' + m.y + ')'));
  L.crumbles.forEach(c => {
    c.g.setAttribute('display', c.gone ? 'none' : '');
    if (!c.gone && c.rect) c.rect.setAttribute('fill', c.timer >= 0 && c.timer < 12 ? '#8a5a2b' : '#b07a3f');
  });
  L.hidden.forEach(hs => hs.polygon.setAttribute('display', hs.on ? '' : 'none'));
  L.traps.forEach(t => {
    const shake = t.state === 'warn' ? (t.timer % 4 < 2 ? 0.8 : -0.8) : 0;
    t.spikesG.setAttribute('transform', 'translate(' + shake + ',' + t.y + ') scale(1,' + t.frac.toFixed(3) + ')');
  });
  L.fallers.forEach(f => {
    f.g.setAttribute('transform', 'translate(' + f.x + ',' + f.y + ')');
    f.chain.setAttribute('display', f.dropped ? 'none' : '');
  });
  gDoorEl.setAttribute('transform', 'translate(' + doorX + ',' + L.doorY + ')');
  const locked = L.keyPos && !hasKey;
  doorBody.setAttribute('fill', locked ? '#4a4a4a' : '#7a1f1f');
  doorLock.setAttribute('display', locked ? '' : 'none');
  doorStar.setAttribute('display', locked ? 'none' : '');
  if (keyG) {
    if (L.keyPos.taken) keyG.setAttribute('display', 'none');
    else { keyG.setAttribute('display', ''); keyG.setAttribute('transform', 'translate(' + L.keyPos.x + ',' + (L.keyPos.y + Math.sin(Date.now() / 300) * 4) + ')'); }
  }
  const wantPose = poseFor();
  if (wantPose !== builtPose) buildPlayer(wantPose);
  bobY = (player.onGround && player.vx !== 0) ? RUN_BOB[runFrame] : 0;
  playerG.setAttribute('transform', 'translate(' + player.x + ',' + (player.y + bobY) + ') scale(' + player.face + ',1) translate(' + (player.face < 0 ? -player.w : 0) + ',0)');
  /* particle pool */
  while (gParticles.childNodes.length < particles.length) el('rect', { width: 5, height: 5 }, gParticles);
  while (gParticles.childNodes.length > particles.length) gParticles.removeChild(gParticles.lastChild);
  particles.forEach((p, i) => { const r = gParticles.childNodes[i]; r.setAttribute('x', p.x); r.setAttribute('y', p.y); r.setAttribute('fill', p.c); });
}
/* fixed-step physics at 60 Hz, rendered by rAF — smooth on 60/90/120 Hz screens */
let lastTs = 0, acc = 0;
let runClock = 0;
function frame(ts) {
  if (!lastTs) lastTs = ts;
  const dtMs = Math.min(ts - lastTs, 100);
  acc += dtMs; lastTs = ts;
  if (playing && !paused && player.onGround && player.vx !== 0) {
    runClock += dtMs;
    if (runClock >= 110) { runClock = 0; runFrame = (runFrame + 1) % RUN_CYCLE.length; }
  } else runClock = 0;
  while (acc >= 1000 / 60) { update(); acc -= 1000 / 60; }
  render();
  requestAnimationFrame(frame);
}

/* ---------- input ---------- */
const touch = { left: false, right: false };
window.addEventListener('keydown', e => {
  if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'Space'].includes(e.code)) e.preventDefault();
  keys[e.code] = true;
  if (e.code === 'ArrowUp' || e.code === 'KeyW' || e.code === 'Space') tryJump();
  if (e.code === 'KeyR' && playing && !paused) loadLevel(levelIdx);
  if ((e.code === 'KeyP' || e.code === 'Escape') && playing) setPaused(!paused);
});
window.addEventListener('keyup', e => { keys[e.code] = false; });
function bindTouch(id, prop) {
  const elm = $(id);
  const on = e => { e.preventDefault(); if (prop === 'jump') tryJump(); else touch[prop] = true; };
  const off = e => { e.preventDefault(); if (prop !== 'jump') touch[prop] = false; };
  elm.addEventListener('touchstart', on, { passive: false }); elm.addEventListener('touchend', off, { passive: false });
  elm.addEventListener('touchcancel', off, { passive: false });
  elm.addEventListener('mousedown', on); elm.addEventListener('mouseup', off); elm.addEventListener('mouseleave', off);
}
/* Touch fallback (v1.6.0): some mobile browsers don't match
   (pointer:coarse) reliably — if the device has touch at all, force the
   touch controls on via a class (CSS: html.has-touch #touch). */
if (('ontouchstart' in window) || (navigator.maxTouchPoints > 0)) document.documentElement.classList.add('has-touch');
bindTouch('tLeft', 'left'); bindTouch('tRight', 'right'); bindTouch('tJump', 'jump');

/* ---------- buttons / menu ---------- */
function refreshMenu() {
  const hasSave = unlocked > 0 || levelIdx > 0 || deaths > 0 || completedGame;
  $('continueBtn').classList.toggle('hidden', !hasSave);
  if (hasSave) $('continueBtn').innerHTML = completedGame ? '▶ &nbsp;REPLAY — LEVEL MAP INSIDE' : '▶ &nbsp;CONTINUE — LEVEL ' + (levelIdx + 1);
  $('playBtn').innerHTML = hasSave ? '↻ &nbsp;NEW GAME' : '▶ &nbsp;1 PLAYER';
  $('soundBtn').textContent = soundOn ? '🔊' : '🔇';
  refreshCharCards();
}
$('playBtn').addEventListener('click', () => { sfx.click(); newGame(); });
$('continueBtn').addEventListener('click', () => { sfx.click(); if (completedGame) openMap('menu'); else startAtLevel(levelIdx); });
$('againBtn').addEventListener('click', () => { sfx.click(); newGame(); });
$('resumeBtn').addEventListener('click', () => { sfx.click(); setPaused(false); });
$('pauseRestartBtn').addEventListener('click', () => { sfx.click(); setPaused(false); pauseScreen.classList.add('hidden'); loadLevel(levelIdx); });
$('pauseMenuBtn').addEventListener('click', () => { sfx.click(); playing = false; paused = false; hideAllOverlays(); menu.classList.remove('hidden'); refreshMenu(); saveGame(); });
$('pauseBtn').addEventListener('click', () => { if (playing) setPaused(!paused); });
$('restartBtn').addEventListener('click', () => { if (playing && !paused) loadLevel(levelIdx); });
$('soundBtn').addEventListener('click', e => { soundOn = !soundOn; e.target.textContent = soundOn ? '🔊' : '🔇'; saveGame(); if (soundOn) sfx.click(); });
$('fsBtn').addEventListener('click', () => {
  /* Fullscreen the WHOLE page (v1.6.0 fix): #stage alone left the HUD
     buttons and touch controls outside, so they vanished in fullscreen. */
  if (document.fullscreenElement) document.exitFullscreen();
  else if (document.documentElement.requestFullscreen) document.documentElement.requestFullscreen().catch(() => {});
});
$('mapBtn').addEventListener('click', () => { if (playing && !paused) setPaused(true); openMap(playing ? 'pause' : 'menu'); });
$('menuMapBtn').addEventListener('click', () => { sfx.click(); openMap('menu'); });
$('pauseMapBtn').addEventListener('click', () => { sfx.click(); openMap('pause'); });
$('winMapBtn').addEventListener('click', () => { sfx.click(); openMap('win'); });
$('mapCloseBtn').addEventListener('click', () => { sfx.click(); closeMap(); });
$('menuStoreBtn').addEventListener('click', () => { sfx.click(); openStore('menu'); });
$('winStoreBtn').addEventListener('click', () => { sfx.click(); openStore('win'); });
$('storeCloseBtn').addEventListener('click', () => { sfx.click(); closeStore(); });

/* ---------- boot ---------- */
['versionLabel', 'versionBadge', 'versionMenu'].forEach(id => { const elm = $(id); if (elm) elm.textContent = 'v' + GAME_VERSION; });
loadSave();
loadLevel(levelIdx);
refreshMenu();
requestAnimationFrame(frame);
