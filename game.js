'use strict';
const GAME_VERSION = '1.4.0';
/* ============================================================
   TUNE DOOR GAME — an original troll platformer
   Reach the door. The level will lie to you: hidden spikes,
   crumbling floors, falling ceilings and a door that runs.
   v1.4.0: 100% SVG vector rendering — infinite zoom, no pixels,
   tiny file size, fast loading. Same physics as before.
   ============================================================ */
const $ = id => document.getElementById(id);
const levelLabel = $('levelLabel'), deathLabel = $('deathLabel');
const menu = $('menu'), pauseScreen = $('pauseScreen'), mapScreen = $('mapScreen'), winScreen = $('winScreen');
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

/* ---------- tiny sound (WebAudio, no files needed) ---------- */
let audioCtx = null, soundOn = true;
function beep(freq, dur, type, vol, slide) {
  if (!soundOn) return;
  try {
    audioCtx = audioCtx || new (window.AudioContext || window.webkitAudioContext)();
    const o = audioCtx.createOscillator(), g = audioCtx.createGain();
    o.type = type || 'square'; o.frequency.value = freq;
    if (slide) o.frequency.exponentialRampToValueAtTime(slide, audioCtx.currentTime + dur);
    g.gain.value = vol || 0.05;
    g.gain.exponentialRampToValueAtTime(0.0001, audioCtx.currentTime + dur);
    o.connect(g); g.connect(audioCtx.destination);
    o.start(); o.stop(audioCtx.currentTime + dur);
  } catch (e) { /* sound is optional */ }
}
const sfx = {
  jump: () => beep(300, 0.12, 'square', 0.04, 620),
  die:  () => beep(320, 0.3, 'sawtooth', 0.06, 60),
  key:  () => { beep(880, 0.09, 'square', 0.05); setTimeout(() => beep(1320, 0.14, 'square', 0.05), 80); },
  door: () => { beep(523, 0.1, 'square', 0.05); setTimeout(() => beep(784, 0.1, 'square', 0.05), 100); setTimeout(() => beep(1046, 0.2, 'square', 0.05), 200); },
  trap: () => beep(140, 0.15, 'sawtooth', 0.05, 90),
  click:() => beep(600, 0.05, 'square', 0.03)
};

/* ---------- level data (unchanged) ---------- */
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
    fs: [{ x: 250, y: 40, tx: 210 }, { x: 830, y: 40, tx: 800 }] }
];

/* ---------- save / resume (localStorage) ---------- */
const SAVE_KEY = 'tuneDoorGameSaveV1';
let levelIdx = 0, deaths = 0, unlocked = 0, completedGame = false;
function saveGame() {
  try { localStorage.setItem(SAVE_KEY, JSON.stringify({ v: GAME_VERSION, level: levelIdx, deaths, unlocked, completedGame, soundOn })); } catch (e) {}
}
function loadSave() {
  try {
    const s = JSON.parse(localStorage.getItem(SAVE_KEY) || 'null');
    if (s) { levelIdx = s.level || 0; deaths = s.deaths || 0; unlocked = s.unlocked || 0; completedGame = !!s.completedGame; soundOn = s.soundOn !== false; }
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
const gWorld = $('gWorld'), gDoor = $('gDoor'), gKey = $('gKey'), gPlayer = $('gPlayer'), gParticles = $('gParticles');
function spikePoints(x, y, count) {
  let pts = '';
  for (let i = 0; i < count; i++) pts += (x + i * 20) + ',' + y + ' ' + (x + i * 20 + 10) + ',' + (y - 24) + ' ' + (x + i * 20 + 20) + ',' + y + ' ';
  return pts.trim();
}
let doorBody = null, doorLock = null, doorStar = null, playerG = null, eyesG = null, keyG = null;
function buildPlayer() {
  gPlayer.innerHTML = '';
  playerG = el('g', {}, gPlayer);
  el('rect', { x: 0, y: 8, width: 28, height: 30, rx: 3, fill: '#161616' }, playerG);
  el('polygon', { points: '2,10 -3,-4 10,6', fill: '#161616' }, playerG);
  el('polygon', { points: '26,10 31,-4 18,6', fill: '#161616' }, playerG);
  eyesG = el('g', {}, playerG);
  el('rect', { x: 6, y: 16, width: 5, height: 7, fill: '#fff' }, eyesG);
  el('rect', { x: 17, y: 16, width: 5, height: 7, fill: '#fff' }, eyesG);
  el('rect', { x: 7.5, y: 18, width: 2.5, height: 3, fill: '#161616' }, eyesG);
  el('rect', { x: 18.5, y: 18, width: 2.5, height: 3, fill: '#161616' }, eyesG);
}
function buildScene() {
  gWorld.innerHTML = ''; gDoor.innerHTML = ''; gKey.innerHTML = ''; gParticles.innerHTML = '';
  L.platforms.forEach(p => {
    el('rect', { x: p.x, y: p.y, width: p.w, height: p.h, fill: '#a63d14' }, gWorld);
    el('rect', { x: p.x, y: p.y, width: p.w, height: 6, fill: '#c6531d' }, gWorld);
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
  L = {
    name: d.name,
    platforms: d.p.map(a => ({ x: a[0], y: a[1], w: a[2], h: a[3] })),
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
  levelLabel.textContent = 'Level ' + (i + 1) + ' — ' + d.name;
  deathLabel.textContent = deaths;
  render();
}
function startAtLevel(i) {
  levelIdx = i; startTime = Date.now();
  hideAllOverlays();
  loadLevel(i); playing = true; paused = false; $('pauseBtn').textContent = '⏸';
  saveGame();
}
function newGame() { deaths = 0; unlocked = 0; completedGame = false; startAtLevel(0); }
function burst(x, y, color, n) {
  for (let i = 0; i < n; i++) particles.push({ x, y, vx: (Math.random() - 0.5) * 7, vy: -Math.random() * 6, life: 30, c: color });
}
function die() {
  deaths++; deathLabel.textContent = deaths; sfx.die();
  burst(player.x + 14, player.y + 19, '#161616', 22);
  loadLevel(levelIdx); saveGame();
}
function winLevel() {
  sfx.door();
  unlocked = Math.max(unlocked, levelIdx + 1);
  levelIdx++;
  if (levelIdx >= LEVELS.length) {
    playing = false; completedGame = true; unlocked = LEVELS.length - 1; levelIdx = LEVELS.length - 1;
    $('winStats').textContent = 'You finished all ' + LEVELS.length + ' levels with ' + deaths + ' deaths. The door respects you now. (A little.)';
    winScreen.classList.remove('hidden');
  } else {
    loadLevel(levelIdx);
  }
  saveGame(); refreshMenu();
}

/* ---------- pause ---------- */
function setPaused(p) {
  if (!playing) return;
  paused = p;
  $('pauseBtn').textContent = paused ? '▶' : '⏸';
  pauseScreen.classList.toggle('hidden', !paused);
  if (paused) saveGame();
}
function hideAllOverlays() { [menu, pauseScreen, mapScreen, winScreen].forEach(o => o.classList.add('hidden')); }

/* ---------- level map ---------- */
let mapReturn = 'menu';
function nodePos(i) {
  const perRow = 5, row = Math.floor(i / perRow);
  let col = i % perRow; if (row % 2 === 1) col = perRow - 1 - col;
  return { x: 10 + col * 20, y: row === 0 ? 26 : 72 };
}
function buildMap() {
  const nodes = $('mapNodes'); nodes.innerHTML = '';
  const pts = [];
  LEVELS.forEach((lv, i) => {
    const pos = nodePos(i); pts.push(pos.x + ',' + pos.y);
    const b = document.createElement('button');
    if (i > unlocked) b.className = 'map-node locked';
    else if (i === levelIdx && (playing || paused)) b.className = 'map-node current';
    else if (i < levelIdx || completedGame) b.className = 'map-node done';
    else b.className = 'map-node';
    b.innerHTML = (i > unlocked ? '🔒' : (i + 1)) + '<span class="nm">' + lv.name + '</span>';
    b.title = 'Level ' + (i + 1) + ' — ' + lv.name;
    if (i <= unlocked) b.addEventListener('click', () => { sfx.click(); startAtLevel(i); });
    nodes.appendChild(b);
    b.style.left = pos.x + '%'; b.style.top = pos.y + '%';
  });
  $('mapLine').setAttribute('points', pts.join(' '));
  $('mapNote').textContent = completedGame
    ? 'You finished the game! Replay any mission.'
    : 'Unlocked: ' + (unlocked + 1) + ' of ' + LEVELS.length + ' missions • Deaths: ' + deaths;
}
function openMap(from) { mapReturn = from; buildMap(); hideAllOverlays(); mapScreen.classList.remove('hidden'); }
function closeMap() {
  mapScreen.classList.add('hidden');
  if (mapReturn === 'pause' && playing) { pauseScreen.classList.remove('hidden'); }
  else if (mapReturn === 'win') { winScreen.classList.remove('hidden'); }
  else if (!playing) { menu.classList.remove('hidden'); refreshMenu(); }
}

/* ---------- physics / update (mechanics unchanged) ---------- */
function rectsOverlap(a, b) { return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y; }
function solids() {
  const list = L.platforms.slice();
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
  player.onGround = false;
  player.y += player.vy;
  solids().forEach(s => {
    if (rectsOverlap(player, s)) {
      if (player.vy > 0) { player.y = s.y - player.h; player.vy = 0; player.onGround = true; }
      else if (player.vy < 0) { player.y = s.y + s.h; player.vy = 0; }
    }
  });
  if (player.onGround) player.coyote = 6; else if (player.coyote > 0) player.coyote--;
  L.crumbles.forEach(c => {
    if (c.gone) return;
    const standing = player.onGround && player.y + player.h === c.y && player.x + player.w > c.x && player.x < c.x + c.w;
    if (standing && c.timer < 0) c.timer = 22;
    if (c.timer > 0) c.timer--;
    if (c.timer === 0) { c.gone = true; sfx.trap(); }
  });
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
  if (L.keyPos && !L.keyPos.taken && rectsOverlap(player, { x: L.keyPos.x, y: L.keyPos.y, w: 30, h: 30 })) { L.keyPos.taken = true; hasKey = true; sfx.key(); }
  const doorRect = { x: doorX, y: L.doorY, w: 56, h: 66 };
  if (doorShiftsLeft > 0 && Math.abs(player.x - doorX) < 110 && player.onGround) {
    doorX = L.doorShiftTo; doorShiftsLeft--; sfx.trap();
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
  playerG.setAttribute('transform', 'translate(' + player.x + ',' + player.y + ')');
  eyesG.setAttribute('transform', 'translate(' + (player.face * 3) + ',0)');
  /* particle pool */
  while (gParticles.childNodes.length < particles.length) el('rect', { width: 5, height: 5 }, gParticles);
  while (gParticles.childNodes.length > particles.length) gParticles.removeChild(gParticles.lastChild);
  particles.forEach((p, i) => { const r = gParticles.childNodes[i]; r.setAttribute('x', p.x); r.setAttribute('y', p.y); r.setAttribute('fill', p.c); });
}
/* fixed-step physics at 60 Hz, rendered by rAF — smooth on 60/90/120 Hz screens */
let lastTs = 0, acc = 0;
function frame(ts) {
  if (!lastTs) lastTs = ts;
  acc += Math.min(ts - lastTs, 100); lastTs = ts;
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
bindTouch('tLeft', 'left'); bindTouch('tRight', 'right'); bindTouch('tJump', 'jump');

/* ---------- buttons / menu ---------- */
function refreshMenu() {
  const hasSave = unlocked > 0 || levelIdx > 0 || deaths > 0 || completedGame;
  $('continueBtn').classList.toggle('hidden', !hasSave);
  if (hasSave) $('continueBtn').innerHTML = completedGame ? '▶ &nbsp;REPLAY — LEVEL MAP INSIDE' : '▶ &nbsp;CONTINUE — LEVEL ' + (levelIdx + 1);
  $('playBtn').innerHTML = hasSave ? '↻ &nbsp;NEW GAME' : '▶ &nbsp;1 PLAYER';
  $('soundBtn').textContent = soundOn ? '🔊' : '🔇';
}
$('playBtn').addEventListener('click', () => { sfx.click(); newGame(); });
$('continueBtn').addEventListener('click', () => { sfx.click(); if (completedGame) openMap('menu'); else startAtLevel(levelIdx); });
$('againBtn').addEventListener('click', () => { sfx.click(); newGame(); });
$('resumeBtn').addEventListener('click', () => { sfx.click(); setPaused(false); });
$('pauseRestartBtn').addEventListener('click', () => { sfx.click(); setPaused(false); pauseScreen.classList.add('hidden'); loadLevel(levelIdx); });
$('pauseMenuBtn').addEventListener('click', () => { sfx.click(); playing = false; paused = false; hideAllOverlays(); menu.classList.remove('hidden'); refreshMenu(); saveGame(); });
$('pauseBtn').addEventListener('click', () => { if (playing) setPaused(!paused); });
$('restartBtn').addEventListener('click', () => { if (playing && !paused) loadLevel(levelIdx); });
$('soundBtn').addEventListener('click', e => { soundOn = !soundOn; e.target.textContent = soundOn ? '🔊' : '🔇'; saveGame(); });
$('fsBtn').addEventListener('click', () => {
  const st = $('stage');
  if (document.fullscreenElement) document.exitFullscreen();
  else if (st.requestFullscreen) st.requestFullscreen().catch(() => {});
});
$('mapBtn').addEventListener('click', () => { if (playing && !paused) setPaused(true); openMap(playing ? 'pause' : 'menu'); });
$('menuMapBtn').addEventListener('click', () => { sfx.click(); openMap('menu'); });
$('pauseMapBtn').addEventListener('click', () => { sfx.click(); openMap('pause'); });
$('winMapBtn').addEventListener('click', () => { sfx.click(); openMap('win'); });
$('mapCloseBtn').addEventListener('click', () => { sfx.click(); closeMap(); });

/* ---------- boot ---------- */
['versionLabel', 'versionBadge', 'versionMenu'].forEach(id => { const elm = $(id); if (elm) elm.textContent = 'v' + GAME_VERSION; });
loadSave();
loadLevel(levelIdx);
refreshMenu();
requestAnimationFrame(frame);
