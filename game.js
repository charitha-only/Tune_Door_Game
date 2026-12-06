'use strict';
const GAME_VERSION = '1.2.1';
/* ============================================================
   TUNE DOOR GAME — an original troll platformer
   Reach the door. The level will lie to you: hidden spikes,
   crumbling floors, falling ceilings and a door that runs.
   ============================================================ */
const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const W = 960, H = 540;
const levelLabel = document.getElementById('levelLabel');
const deathLabel = document.getElementById('deathLabel');
const menu = document.getElementById('menu');
const winScreen = document.getElementById('winScreen');
const winStats = document.getElementById('winStats');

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

/* ---------- level data ----------
   p: platforms [x,y,w,h]        s: visible spikes [x,y] (on ground below point)
   hs: hidden spikes {x,y,w,tx}  appear when player.x passes tx
   cr: crumble platforms [x,y,w,h] fall shortly after you stand on them
   mv: moving platforms {x,y,w,h,axis,range,speed}
   fs: falling spike-block {x,y,tx} drops when player.x passes tx
   doorShift: door jumps to shiftX the first N times you get close
   key: a key must be collected before the door opens               */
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
    s: [], hs: [], cr: [[300, 490, 90, 22], [430, 490, 90, 22]], mv: [], fs: [],
    note: 'Those middle blocks look… soft.' },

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

/* ---------- game state ---------- */
let levelIdx = 0, deaths = 0, playing = false, startTime = 0;
let L = null; // live level state
const player = { x: 0, y: 0, w: 28, h: 38, vx: 0, vy: 0, onGround: false, face: 1, coyote: 0 };
const keys = {};
let hasKey = false, doorX = 0, doorShiftsLeft = 0, particles = [];

function loadLevel(i) {
  const d = LEVELS[i];
  L = {
    name: d.name,
    platforms: d.p.map(a => ({ x: a[0], y: a[1], w: a[2], h: a[3] })),
    spikes: d.s.map(a => ({ x: a[0], y: a[1] })), // normalized {x,y}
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
  levelLabel.textContent = 'Level ' + (i + 1) + ' — ' + d.name;
}

function die() {
  deaths++; deathLabel.textContent = deaths; sfx.die();
  for (let i = 0; i < 22; i++) particles.push({ x: player.x + 14, y: player.y + 19, vx: (Math.random() - 0.5) * 7, vy: -Math.random() * 6, life: 30, c: '#161616' });
  loadLevel(levelIdx);
}

function winLevel() {
  sfx.door();
  levelIdx++;
  if (levelIdx >= LEVELS.length) {
    playing = false;
    const secs = Math.round((Date.now() - startTime) / 1000);
    winStats.textContent = 'You finished all ' + LEVELS.length + ' levels with ' + deaths + ' deaths in ' + secs + ' seconds. The door respects you now. (A little.)';
    winScreen.classList.remove('hidden');
  } else {
    loadLevel(levelIdx);
  }
}

/* ---------- physics helpers ---------- */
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
  if (!playing) return;
  /* movers */
  L.movers.forEach(m => {
    m.t += 0.02 * m.speed;
    const off = Math.sin(m.t) * m.range;
    const nx = m.axis === 'x' ? m.x + 0 : m.x, ny = m.y;
    const targetX = m.axis === 'x' ? (m.baseX ?? (m.baseX = m.x)) + off : m.x;
    const targetY = m.axis === 'y' ? (m.baseY ?? (m.baseY = m.y)) + off : m.y;
    m.dx = targetX - m.x; m.dy = targetY - m.y; m.x = targetX; m.y = targetY;
    void nx; void ny;
  });

  /* input */
  const left = keys.ArrowLeft || keys.KeyA || touch.left;
  const right = keys.ArrowRight || keys.KeyD || touch.right;
  player.vx = 0;
  if (left) { player.vx = -3.4; player.face = -1; }
  if (right) { player.vx = 3.4; player.face = 1; }
  player.vy += 0.62; if (player.vy > 15) player.vy = 15;

  /* horizontal move + collide */
  player.x += player.vx;
  solids().forEach(s => {
    if (rectsOverlap(player, s)) {
      if (player.vx > 0) player.x = s.x - player.w; else if (player.vx < 0) player.x = s.x + s.w;
    }
  });
  /* ride moving platforms */
  L.movers.forEach(m => {
    if (player.onGround && Math.abs(player.x + player.w / 2 - (m.x + m.w / 2)) < m.w / 2 + 10 && Math.abs((player.y + player.h) - m.y) < 8) {
      player.x += m.dx; player.y += m.dy;
    }
  });

  /* vertical move + collide */
  const wasGround = player.onGround;
  player.onGround = false;
  player.y += player.vy;
  solids().forEach(s => {
    if (rectsOverlap(player, s)) {
      if (player.vy > 0) { player.y = s.y - player.h; player.vy = 0; player.onGround = true; }
      else if (player.vy < 0) { player.y = s.y + s.h; player.vy = 0; }
    }
  });
  if (player.onGround) player.coyote = 6; else if (player.coyote > 0) player.coyote--;
  void wasGround;

  /* crumble timers */
  L.crumbles.forEach(c => {
    if (c.gone) return;
    const standing = player.onGround && player.y + player.h === c.y && player.x + player.w > c.x && player.x < c.x + c.w;
    if (standing && c.timer < 0) c.timer = 22;
    if (c.timer > 0) c.timer--;
    if (c.timer === 0) { c.gone = true; sfx.trap(); }
  });

  /* traps: hidden spikes */
  L.hidden.forEach(hs => {
    if (!hs.on && player.x > hs.tx) { hs.on = true; sfx.trap(); }
    if (hs.on && rectsOverlap(player, { x: hs.x + 4, y: hs.y - 20, w: hs.w - 8, h: 20 })) die();
  });
  /* visible spikes */
  L.spikes.forEach(s => { if (rectsOverlap(player, spikeHitbox(s.x, s.y))) die(); });

  /* fallers */
  L.fallers.forEach(f => {
    if (!f.dropped && player.x > f.tx) { f.dropped = true; sfx.trap(); }
    if (f.dropped && !f.landed) {
      f.vy += 0.7; f.y += f.vy;
      if (rectsOverlap(player, { x: f.x + 4, y: f.y + 30, w: 36, h: 16 })) die();
      if (f.y >= 490 - 44) { f.y = 490 - 44; f.landed = true; }
    }
  });

  /* key */
  if (L.keyPos && !L.keyPos.taken && rectsOverlap(player, { x: L.keyPos.x, y: L.keyPos.y, w: 30, h: 30 })) {
    L.keyPos.taken = true; hasKey = true; sfx.key();
  }

  /* door: runs away! */
  const doorRect = { x: doorX, y: L.doorY, w: 56, h: 66 };
  if (doorShiftsLeft > 0 && Math.abs(player.x - doorX) < 110 && player.onGround) {
    doorX = L.doorShiftTo; doorShiftsLeft--; sfx.trap();
    for (let i = 0; i < 12; i++) particles.push({ x: doorX + 28, y: L.doorY + 30, vx: (Math.random() - 0.5) * 5, vy: -Math.random() * 4, life: 20, c: '#7a1f1f' });
  }
  if (rectsOverlap(player, doorRect)) {
    if (hasKey) winLevel(); else if (!L.keyPos) winLevel();
  }

  /* fell off the world */
  if (player.y > H + 60) die();

  /* particles */
  particles = particles.filter(p => p.life > 0);
  particles.forEach(p => { p.x += p.vx; p.y += p.vy; p.vy += 0.3; p.life--; });

  if (player.x < 0) player.x = 0;
  if (player.x > W - player.w) player.x = W - player.w;
}

function tryJump() {
  if (!playing) return;
  if (player.onGround || player.coyote > 0) { player.vy = -12.4; player.onGround = false; player.coyote = 0; sfx.jump(); }
}

/* ---------- drawing ---------- */
function drawSpikes(x, y, count) {
  ctx.fillStyle = '#d8d8d8'; ctx.strokeStyle = '#8a8a8a'; ctx.lineWidth = 1.5;
  for (let i = 0; i < count; i++) {
    ctx.beginPath();
    ctx.moveTo(x + i * 20, y); ctx.lineTo(x + i * 20 + 10, y - 24); ctx.lineTo(x + i * 20 + 20, y);
    ctx.closePath(); ctx.fill(); ctx.stroke();
  }
}
function draw() {
  /* sky / ground backdrop */
  const grad = ctx.createLinearGradient(0, 0, 0, H);
  grad.addColorStop(0, '#ffd23f'); grad.addColorStop(1, '#f78d33');
  ctx.fillStyle = grad; ctx.fillRect(0, 0, W, H);
  /* distant devil hills */
  ctx.fillStyle = 'rgba(180,60,20,.35)';
  ctx.beginPath(); ctx.moveTo(0, 490);
  for (let x = 0; x <= W; x += 60) ctx.lineTo(x, 490 - 26 - Math.abs(Math.sin(x * 0.013)) * 46);
  ctx.lineTo(W, 490); ctx.closePath(); ctx.fill();

  if (!L) { requestAnimationFrame(draw); return; }

  /* platforms */
  ctx.fillStyle = '#a63d14';
  L.platforms.forEach(p => { ctx.fillRect(p.x, p.y, p.w, p.h); ctx.fillStyle = '#c6531d'; ctx.fillRect(p.x, p.y, p.w, 6); ctx.fillStyle = '#a63d14'; });
  /* crumbles (cracked look) */
  L.crumbles.forEach(c => {
    if (c.gone) return;
    ctx.fillStyle = c.timer >= 0 && c.timer < 12 ? '#8a5a2b' : '#b07a3f';
    ctx.fillRect(c.x, c.y, c.w, c.h);
    ctx.strokeStyle = 'rgba(0,0,0,.45)'; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.moveTo(c.x + 8, c.y + 3); ctx.lineTo(c.x + c.w / 2, c.y + c.h - 4); ctx.lineTo(c.x + c.w - 10, c.y + 4); ctx.stroke();
  });
  /* movers */
  L.movers.forEach(m => { ctx.fillStyle = '#5b2c8a'; ctx.fillRect(m.x, m.y, m.w, m.h); ctx.fillStyle = '#8e5bd6'; ctx.fillRect(m.x, m.y, m.w, 5); });

  /* spikes */
  L.spikes.forEach(s => drawSpikes(s.x, s.y, 2));
  L.hidden.forEach(hs => { if (hs.on) drawSpikes(hs.x, hs.y, Math.floor(hs.w / 20)); });

  /* fallers (spike blocks hanging) */
  L.fallers.forEach(f => {
    ctx.fillStyle = '#6e6e6e'; ctx.fillRect(f.x, f.y, 44, 34);
    drawSpikes(f.x + 2, f.y + 58, 2);
    if (!f.dropped) { ctx.strokeStyle = 'rgba(0,0,0,.3)'; ctx.beginPath(); ctx.moveTo(f.x + 22, 0); ctx.lineTo(f.x + 22, f.y); ctx.stroke(); }
  });

  /* key */
  if (L.keyPos && !L.keyPos.taken) {
    const bob = Math.sin(Date.now() / 300) * 4;
    ctx.font = '30px serif'; ctx.fillText('🔑', L.keyPos.x, L.keyPos.y + 26 + bob);
  }

  /* door */
  const locked = L.keyPos && !hasKey;
  ctx.fillStyle = '#2b1200'; ctx.fillRect(doorX - 5, L.doorY - 6, 66, 72);
  ctx.fillStyle = locked ? '#4a4a4a' : '#7a1f1f'; ctx.fillRect(doorX, L.doorY, 56, 66);
  ctx.fillStyle = '#ffd23f'; ctx.beginPath(); ctx.arc(doorX + 44, L.doorY + 34, 5, 0, 7); ctx.fill();
  ctx.font = '17px serif'; ctx.fillText(locked ? '🔒' : '✨', doorX + 17, L.doorY + 26);

  /* player — little black devil-dude */
  const px = player.x, py = player.y;
  ctx.fillStyle = '#161616';
  ctx.fillRect(px, py + 8, player.w, player.h - 8);               // body
  ctx.beginPath(); ctx.moveTo(px + 2, py + 10); ctx.lineTo(px - 3, py - 4); ctx.lineTo(px + 10, py + 6); ctx.closePath(); ctx.fill(); // horn L
  ctx.beginPath(); ctx.moveTo(px + player.w - 2, py + 10); ctx.lineTo(px + player.w + 3, py - 4); ctx.lineTo(px + player.w - 10, py + 6); ctx.closePath(); ctx.fill(); // horn R
  ctx.fillStyle = '#fff';
  const look = player.face * 3;
  ctx.fillRect(px + 6 + look, py + 16, 5, 7); ctx.fillRect(px + 17 + look, py + 16, 5, 7);
  ctx.fillStyle = '#161616';
  ctx.fillRect(px + 7.5 + look, py + 18, 2.5, 3); ctx.fillRect(px + 18.5 + look, py + 18, 2.5, 3);

  /* particles */
  particles.forEach(p => { ctx.fillStyle = p.c; ctx.fillRect(p.x, p.y, 5, 5); });

  requestAnimationFrame(draw);
}
function loop() { update(); setTimeout(loop, 1000 / 60); }

/* ---------- input ---------- */
const touch = { left: false, right: false };
window.addEventListener('keydown', e => {
  if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'Space'].includes(e.code)) e.preventDefault();
  keys[e.code] = true;
  if (e.code === 'ArrowUp' || e.code === 'KeyW' || e.code === 'Space') tryJump();
  if (e.code === 'KeyR' && playing) loadLevel(levelIdx);
});
window.addEventListener('keyup', e => { keys[e.code] = false; });
function bindTouch(id, prop) {
  const el = document.getElementById(id);
  const on = e => { e.preventDefault(); if (prop === 'jump') tryJump(); else touch[prop] = true; };
  const off = e => { e.preventDefault(); if (prop !== 'jump') touch[prop] = false; };
  el.addEventListener('touchstart', on, { passive: false }); el.addEventListener('touchend', off, { passive: false });
  el.addEventListener('mousedown', on); el.addEventListener('mouseup', off);
}
bindTouch('tLeft', 'left'); bindTouch('tRight', 'right'); bindTouch('tJump', 'jump');

document.getElementById('playBtn').addEventListener('click', () => {
  sfx.click(); menu.classList.add('hidden'); winScreen.classList.add('hidden');
  levelIdx = 0; deaths = 0; deathLabel.textContent = '0'; startTime = Date.now();
  loadLevel(0); playing = true;
});
document.getElementById('againBtn').addEventListener('click', () => {
  sfx.click(); winScreen.classList.add('hidden');
  levelIdx = 0; deaths = 0; deathLabel.textContent = '0'; startTime = Date.now();
  loadLevel(0); playing = true;
});
document.getElementById('restartBtn').addEventListener('click', () => { if (playing) loadLevel(levelIdx); });
document.getElementById('soundBtn').addEventListener('click', e => { soundOn = !soundOn; e.target.textContent = soundOn ? '🔊' : '🔇'; });

['versionLabel', 'versionBadge', 'versionMenu'].forEach(id => {
  const el = document.getElementById(id);
  if (el) el.textContent = 'v' + GAME_VERSION;
});
loadLevel(0);
draw(); loop();
