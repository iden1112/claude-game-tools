// ================= 기본: 화면·입력·소리·텍스처 =================
const $ = (id) => document.getElementById(id);
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const lerp = (a, b, t) => a + (b - a) * t;
const rand = (a, b) => a + Math.random() * (b - a);
const now = () => performance.now() / 1000;
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const V3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const angDiff = (a, b) => { let d = b - a; while (d > Math.PI) d -= Math.PI * 2; while (d < -Math.PI) d += Math.PI * 2; return d; };

const DEFAULT_KEYS = { fwd: 'KeyW', back: 'KeyS', left: 'KeyA', right: 'KeyD', run: 'ShiftLeft', jump: 'Space', parry: 'KeyF', heal: 'KeyQ', dash: 'KeyE', weapon: 'KeyB', board: 'Tab' };
const DEFAULT_SETTINGS = {
  sens: 1, invertY: false, swapMouse: false, blockToggle: false, runToggle: false,
  camDist: 3.2, camSide: 1, fov: 72, shake: true,
  quality: 2, viewDist: 1, bright: 1, showFps: false,
  dmgNum: true, keyHelp: true, incoming: true, tags: true, cross: '#ffffff', crossSize: 1,
  vol: 0.7, sfx: 1,
};
const SETTINGS = Object.assign({ nick: '' }, DEFAULT_SETTINGS, { keys: Object.assign({}, DEFAULT_KEYS) });
try { const s = JSON.parse(localStorage.getItem('iron_set') || '{}'); Object.assign(SETTINGS, s, { keys: Object.assign({}, DEFAULT_KEYS, s.keys || {}) }); } catch (e) {}
const KB = (act) => SETTINGS.keys[act];
function saveSettings() { try { localStorage.setItem('iron_set', JSON.stringify(SETTINGS)); } catch (e) {} }

// ---------- 렌더러 ----------
const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(1.75, window.devicePixelRatio || 1));
renderer.setSize(innerWidth, innerHeight);
renderer.outputEncoding = THREE.sRGBEncoding;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
$('game').appendChild(renderer.domElement);
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(72, innerWidth / innerHeight, 0.08, 400);
addEventListener('resize', () => { renderer.setSize(innerWidth, innerHeight); camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); });

const hemi = new THREE.HemisphereLight(0xdfe8ff, 0x5a4a32, 0.75); scene.add(hemi);
const sun = new THREE.DirectionalLight(0xfff0d6, 1.05);
sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
const SC = sun.shadow.camera; SC.left = -32; SC.right = 32; SC.top = 32; SC.bottom = -32; SC.near = 1; SC.far = 140;
sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.02;
scene.add(sun); scene.add(sun.target);
function placeSun(p) { sun.position.set(p.x + 30, p.y + 55, p.z + 22); sun.target.position.set(p.x, p.y, p.z); }

let FX = null;
try { FX = new FX3D(scene, { look: 'toon', unit: 1, quality: 0.8 }); } catch (e) { FX = null; }
const fx = {
  hit: (p, o) => { try { FX && FX.hit(p, o); } catch (e) {} },
  text: (p, s, o) => { try { FX && FX.text(p, s, o); } catch (e) {} },
  sparkle: (p, o) => { try { FX && FX.sparkle(p, o); } catch (e) {} },
  dust: (p, o) => { try { FX && FX.dust(p, o); } catch (e) {} },
  poof: (p, o) => { try { FX && FX.poof(p, o); } catch (e) {} },
  ring: (p, o) => { try { FX && FX.ring(p, o); } catch (e) {} },
  emit: (p, o) => { try { FX && FX.emit(p, o); } catch (e) {} },
  flash: (p, o) => { try { FX && FX.flash(p, o); } catch (e) {} },
};
// 쇠끼리 부딪히는 불꽃
function sparks(p, n = 14, color = 0xffd27a) {
  for (let i = 0; i < n; i++) {
    const a = Math.random() * Math.PI * 2, u = rand(-0.3, 1);
    fx.emit(p, { vel: { x: Math.cos(a) * rand(2, 6), y: u * 5 + 1, z: Math.sin(a) * rand(2, 6) }, gravity: 12, drag: 1.5, life: rand(0.25, 0.5), size: 0.07, size2: 0.02, color, shape: 'spark', stretch: 2.5, glow: true });
  }
}
function blood(p, n = 10) {
  for (let i = 0; i < n; i++) {
    const a = Math.random() * Math.PI * 2;
    fx.emit(p, { vel: { x: Math.cos(a) * rand(0.8, 2.2), y: rand(0.5, 2.5), z: Math.sin(a) * rand(0.8, 2.2) }, gravity: 12, drag: 1.5, life: rand(0.25, 0.45), size: 0.06, size2: 0.02, color: 0xa01418, shape: 'circle' });
  }
}

// ---------- 입력 ----------
const KEYS = {};
const MOUSE = { l: false, r: false, dx: 0, dy: 0, hist: [] };
let pointerLocked = false;
addEventListener('keydown', (e) => {
  if (window.keyCapture) { e.preventDefault(); keyCapture(e.code); return; }
  if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'SELECT')) return;
  KEYS[e.code] = true;
  if (e.code === 'Tab' || (pointerLocked && Object.values(SETTINGS.keys).includes(e.code))) e.preventDefault();
  if (window.onKeyDown) onKeyDown(e.code, e);
});
addEventListener('keyup', (e) => { KEYS[e.code] = false; });
addEventListener('blur', () => { for (const k in KEYS) KEYS[k] = false; MOUSE.l = MOUSE.r = false; });
renderer.domElement.addEventListener('mousedown', (e) => {
  if (!pointerLocked) { if (window.wantLock && wantLock()) lockPointer(); return; }
  const atk = SETTINGS.swapMouse ? 2 : 0, blk = SETTINGS.swapMouse ? 0 : 2;
  if (e.button === atk) { MOUSE.l = true; window.onAttackPress && onAttackPress(); }
  if (e.button === blk) { MOUSE.r = true; MOUSE.blockOn = !MOUSE.blockOn; }
});
addEventListener('mouseup', (e) => { const atk = SETTINGS.swapMouse ? 2 : 0, blk = SETTINGS.swapMouse ? 0 : 2; if (e.button === atk) MOUSE.l = false; if (e.button === blk) MOUSE.r = false; });
addEventListener('contextmenu', (e) => e.preventDefault());
addEventListener('mousemove', (e) => {
  if (!pointerLocked) return;
  const dx = clamp(e.movementX || 0, -200, 200), dy = clamp(e.movementY || 0, -200, 200);
  MOUSE.dx += dx; MOUSE.dy += dy; MOUSE.hist.push([now(), dx, dy]);
});
function lockPointer() { try { const p = renderer.domElement.requestPointerLock(); if (p && p.catch) p.catch(() => {}); } catch (e) {} }
document.addEventListener('pointerlockchange', () => {
  pointerLocked = document.pointerLockElement === renderer.domElement;
  if (!pointerLocked) { MOUSE.l = MOUSE.r = false; window.onUnlock && onUnlock(); }
});
// 최근 마우스 움직임으로 공격 방향 고르기: 위 = 내려찍기(O), 아래 = 찌르기(S), 왼쪽으로 = 오른쪽에서 베기(R), 오른쪽으로 = 왼쪽에서 베기(L)
function mouseDir() {
  const t = now(); MOUSE.hist = MOUSE.hist.filter((h) => t - h[0] < 0.28);
  let x = 0, y = 0; for (const h of MOUSE.hist) { x += h[1]; y += h[2]; }
  if (Math.abs(x) < 10 && Math.abs(y) < 10) return null;
  if (Math.abs(y) > Math.abs(x) * 1.1) return y < 0 ? 'O' : 'S';
  return x > 0 ? 'L' : 'R';
}

// ---------- 소리 (합성) ----------
const AU = {
  ctx: null, master: null,
  init() {
    if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume(); return; }
    try { this.ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { return; }
    this.master = this.ctx.createGain(); this.master.gain.value = SETTINGS.vol * SETTINGS.sfx; this.master.connect(this.ctx.destination);
    const len = this.ctx.sampleRate; this.noise = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const d = this.noise.getChannelData(0); for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
  },
  setVol(v) { if (this.master) this.master.gain.value = v; },
  gainAt(pos) {
    if (!pos || !camera) return 1;
    const d = camera.position.distanceTo(pos); return clamp(1.4 / (1 + d * 0.12), 0.05, 1);
  },
  noiseBurst(dur, f0, f1, vol, type = 'bandpass', q = 1.2, pos) {
    if (!this.ctx) return; const c = this.ctx, t = c.currentTime;
    const s = c.createBufferSource(); s.buffer = this.noise; s.playbackRate.value = rand(0.8, 1.2);
    const f = c.createBiquadFilter(); f.type = type; f.Q.value = q; f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(Math.max(40, f1), t + dur);
    const g = c.createGain(); const v = vol * this.gainAt(pos); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v, t + dur * 0.25); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(f); f.connect(g); g.connect(this.master); s.start(t, Math.random() * 0.5); s.stop(t + dur + 0.05);
  },
  tone(freq, dur, vol, type = 'sine', pos, slide = 1) {
    if (!this.ctx) return; const c = this.ctx, t = c.currentTime;
    const o = c.createOscillator(); o.type = type; o.frequency.setValueAtTime(freq, t); if (slide !== 1) o.frequency.exponentialRampToValueAtTime(freq * slide, t + dur);
    const g = c.createGain(); const v = vol * this.gainAt(pos); g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(this.master); o.start(t); o.stop(t + dur + 0.05);
  },
  swing(pos, heavy) { this.noiseBurst(heavy ? 0.42 : 0.24, heavy ? 500 : 900, heavy ? 1600 : 3200, 0.35, 'bandpass', 1.5, pos); },
  clang(pos, big) {
    const base = big ? 520 : 760;
    [1, 2.76, 5.4, 8.93].forEach((m, i) => this.tone(base * m * rand(0.98, 1.02), (big ? 1.1 : 0.55) / (i * 0.5 + 1), (big ? 0.22 : 0.16) / (i + 1), 'sine', pos));
    this.noiseBurst(0.08, 5000, 2500, 0.25, 'highpass', 0.7, pos);
  },
  thud(pos, heavy) { this.tone(heavy ? 90 : 130, 0.22, 0.5, 'sine', pos, 0.5); this.noiseBurst(0.15, 1200, 300, 0.4, 'lowpass', 0.8, pos); },
  parry(pos) { this.clang(pos, true); this.tone(1400, 0.6, 0.12, 'triangle', pos, 1.5); },
  gulp() { for (let i = 0; i < 3; i++) setTimeout(() => this.tone(260 + i * 40, 0.12, 0.25, 'sine', null, 0.6), i * 260); },
  horn() { this.tone(196, 0.9, 0.18, 'sawtooth', null, 1.0); setTimeout(() => this.tone(262, 1.1, 0.18, 'sawtooth', null, 1.0), 300); },
  tick() { this.tone(880, 0.08, 0.15, 'square'); },
  step(pos) { this.noiseBurst(0.06, 600, 200, 0.08, 'lowpass', 0.7, pos); },
};

// ---------- 텍스처 (캔버스로 그리기) ----------
const TEX = {};
function makeTex(name, size, draw) {
  const c = document.createElement('canvas'); c.width = c.height = size;
  const g = c.getContext('2d'); draw(g, size);
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.encoding = THREE.sRGBEncoding;
  t.anisotropy = 4; TEX[name] = t; return t;
}
function speckle(g, s, n, cols, sz = 2) { for (let i = 0; i < n; i++) { g.fillStyle = cols[(Math.random() * cols.length) | 0]; g.fillRect(Math.random() * s, Math.random() * s, sz, sz); } }
function buildTextures() {
  makeTex('stone', 256, (g, s) => { // 성벽 돌
    g.fillStyle = '#7c776e'; g.fillRect(0, 0, s, s);
    const rows = 8, h = s / rows;
    for (let r = 0; r < rows; r++) {
      const off = (r % 2) * 24; let x = -off;
      while (x < s) {
        const w = 40 + Math.random() * 30; const v = 100 + Math.random() * 40 | 0;
        g.fillStyle = `rgb(${v + 6},${v + 2},${v - 6})`; g.fillRect(x + 2, r * h + 2, w - 4, h - 4);
        g.fillStyle = 'rgba(255,255,255,.07)'; g.fillRect(x + 2, r * h + 2, w - 4, 3);
        x += w;
      }
    }
    speckle(g, s, 1800, ['rgba(0,0,0,.12)', 'rgba(255,255,255,.06)']);
  });
  makeTex('cobble', 256, (g, s) => { // 바닥 돌길
    g.fillStyle = '#5d574e'; g.fillRect(0, 0, s, s);
    for (let i = 0; i < 90; i++) {
      const x = Math.random() * s, y = Math.random() * s, r = 9 + Math.random() * 10, v = 95 + Math.random() * 45 | 0;
      g.fillStyle = `rgb(${v},${v - 4},${v - 12})`; g.beginPath(); g.ellipse(x, y, r, r * 0.8, Math.random() * 3, 0, 7); g.fill();
      g.fillStyle = 'rgba(255,255,255,.08)'; g.beginPath(); g.ellipse(x - 2, y - 2, r * 0.6, r * 0.4, 0, 0, 7); g.fill();
    }
    speckle(g, s, 1500, ['rgba(0,0,0,.15)']);
  });
  makeTex('wood', 256, (g, s) => {
    for (let i = 0; i < 8; i++) {
      const v = 110 + Math.random() * 30 | 0; g.fillStyle = `rgb(${v},${v * 0.68 | 0},${v * 0.42 | 0})`; g.fillRect(0, i * 32, s, 32);
      g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(0, i * 32, s, 2);
      for (let k = 0; k < 14; k++) { g.fillStyle = 'rgba(60,30,10,.18)'; g.fillRect(0, i * 32 + Math.random() * 30, s, 1); }
    }
    speckle(g, s, 600, ['rgba(0,0,0,.15)']);
  });
  makeTex('plaster', 256, (g, s) => {
    g.fillStyle = '#d8ccb0'; g.fillRect(0, 0, s, s); speckle(g, s, 3000, ['rgba(120,100,70,.08)', 'rgba(255,255,255,.1)'], 3);
    g.fillStyle = '#5a3a20'; g.fillRect(0, 0, s, 14); g.fillRect(0, s - 14, s, 14); g.fillRect(0, 0, 14, s); g.fillRect(s - 14, 0, 14, s);
    g.save(); g.translate(s / 2, s / 2); g.rotate(Math.PI / 4); g.fillRect(-6, -s * 0.7, 12, s * 1.4); g.restore();
  });
  makeTex('grass', 256, (g, s) => {
    g.fillStyle = '#5b7a34'; g.fillRect(0, 0, s, s);
    speckle(g, s, 5000, ['#4d6a2b', '#6b8b3e', '#7a9946', '#465f26'], 2);
  });
  makeTex('dirt', 256, (g, s) => { g.fillStyle = '#7a6244'; g.fillRect(0, 0, s, s); speckle(g, s, 5000, ['#6a5238', '#8a7252', '#5a4630'], 3); });
  makeTex('sand', 256, (g, s) => { g.fillStyle = '#c8ad7a'; g.fillRect(0, 0, s, s); speckle(g, s, 5000, ['#b89c68', '#d6bd8a', '#a98e5c'], 2); });
  makeTex('roof', 256, (g, s) => {
    g.fillStyle = '#7a3324'; g.fillRect(0, 0, s, s);
    for (let r = 0; r < 8; r++) for (let c = 0; c < 9; c++) {
      const x = c * 32 - (r % 2) * 16, y = r * 32, v = Math.random() * 30 | 0;
      g.fillStyle = `rgb(${130 + v},${55 + v / 2},${38})`; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 30, y); g.lineTo(x + 30, y + 22); g.quadraticCurveTo(x + 15, y + 34, x, y + 22); g.fill();
    }
  });
  makeTex('dark', 64, (g, s) => { g.fillStyle = '#2a2218'; g.fillRect(0, 0, s, s); });
}
buildTextures();
const MATS = {};
function mat(name, color = 0xffffff) {
  const k = name + color; if (MATS[k]) return MATS[k];
  return (MATS[k] = new THREE.MeshLambertMaterial({ map: TEX[name] || null, color }));
}
const _cm = {};
function cmat(color, opt) { // 단색 재질
  const k = color + JSON.stringify(opt || {}); if (_cm[k]) return _cm[k];
  return (_cm[k] = new THREE.MeshPhongMaterial(Object.assign({ color, flatShading: true, shininess: 30 }, opt || {})));
}
// 상자 UV 를 실제 크기에 맞춰 늘려서 텍스처가 늘어나지 않게
function tiledBox(w, h, d, tile = 2) {
  const geo = new THREE.BoxGeometry(w, h, d); const uv = geo.attributes.uv;
  const dims = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]];
  for (let f = 0; f < 6; f++) for (let k = 0; k < 4; k++) { const i = f * 4 + k; uv.setXY(i, uv.getX(i) * dims[f][0] / tile, uv.getY(i) * dims[f][1] / tile); }
  return geo;
}
