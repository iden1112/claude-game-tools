// ================= 캐릭터 (나 · 친구 · 봇) =================
const RELEASE_T = 0.16;   // 휘두르는 순간의 길이
const PARRY_WIN = 0.42;   // F 를 누른 뒤 이 시간 안에 맞으면 패링 성공
const STEP = 0.45, RADIUS = 0.36, HEIGHT = 1.8, GRAV = 18, JUMP_V = 6.3;
const STAM = { max: 100, run: 24, regen: 20, regenDelay: 0.9, tired: 35, dashCost: 18, dashCd: 4, dashSpeed: 14, dashTime: 0.2 };
const COLORS = [0xc0392b, 0x2e6bc0, 0x2e9a4a, 0xd4a017, 0x8e44ad, 0xd35400, 0x16a0a0, 0xe0e0e0];
const TEAM_COLORS = [0x2e6bc0, 0xc0392b];
const TEAM_NAMES = ['파랑 팀', '빨강 팀'];
const hex = (c) => '#' + c.toString(16).padStart(6, '0');

class Actor {
  constructor(o) {
    Object.assign(this, { id: o.id, owner: o.owner, name: o.name || '?', team: o.team || 0, color: o.color != null ? o.color : COLORS[0], bot: !!o.bot, wid: o.wid || 'long', helm: o.helm || 0 });
    this.pos = V3(o.x || 0, o.y || 0, o.z || 0); this.vel = V3(); this.yaw = o.yaw || 0; this.pitch = 0;
    this.onGround = true; this.hp = 100; this.alive = true; this.swing = null; this.blocking = false;
    this.stunUntil = 0; this.parryAnimUntil = 0; this.lockUntil = 0; this.drinkUntil = 0; this.flinchUntil = 0; this.healLeft = 1; this.parry = null;
    this.stamina = STAM.max; this.exhausted = false; this.runT = 0; this.dashReady = 0; this.dashUntil = 0; this.dashDir = V3();
    this.speedNow = 0; this.tp = this.pos.clone(); this.tyaw = this.yaw; this.lastPos = this.pos.clone(); this.stepT = 0;
    this.model = buildKnight(this.color, this.helm); setKnightWeapon(this.model, this.wid);
    this.model.position.copy(this.pos); scene.add(this.model);
    const gl = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 8), new THREE.MeshBasicMaterial({ color: 0xff2a1a, transparent: true, opacity: 0.6, depthWrite: false, blending: THREE.AdditiveBlending }));
    gl.visible = false; this.model.userData.wHold.add(gl); this.glow = gl;
    this.makeTag();
  }
  get isLocal() { return this.owner === G.myId; }
  get w() { return W(this.wid); }
  setWeapon(wid) { this.wid = wid; setKnightWeapon(this.model, wid); this.model.userData.wHold.add(this.glow); }
  makeTag() {
    const c = document.createElement('canvas'); c.width = 256; c.height = 64; this.tagC = c;
    const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding;
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, depthTest: true, transparent: true })); s.scale.set(1.6, 0.4, 1); s.position.y = 2.35;
    this.tag = s; this.model.add(s); this.drawTag();
  }
  drawTag() {
    const c = this.tagC, g = c.getContext('2d'); g.clearRect(0, 0, 256, 64);
    g.font = 'bold 26px sans-serif'; g.textAlign = 'center'; g.lineWidth = 5; g.strokeStyle = 'rgba(0,0,0,.8)';
    const col = G.mode === 'team' ? hex(TEAM_COLORS[this.team]) : '#fff';
    g.strokeText(this.name, 128, 28); g.fillStyle = col; g.fillText(this.name, 128, 28);
    g.fillStyle = 'rgba(0,0,0,.7)'; g.fillRect(48, 40, 160, 14);
    g.fillStyle = this.hp > 50 ? '#5fd35f' : this.hp > 25 ? '#e8c040' : '#e04a36'; g.fillRect(50, 42, 156 * clamp(this.hp / 100, 0, 1), 10);
    this.tag.material.map.needsUpdate = true; this._tagHp = this.hp;
  }
  remove() { scene.remove(this.model); }
  chest(out = V3()) { return out.set(this.pos.x, this.pos.y + 1.3, this.pos.z); }
  fwd(out = V3()) { return out.set(Math.sin(this.yaw), 0, Math.cos(this.yaw)); }
  busy(t = now()) { return !this.alive || this.stunUntil > t || this.lockUntil > t || this.drinkUntil > t || this.flinchUntil > t || (this.swing && !this.swing.cancel && t - this.swing.t0 < this.w.wu + RELEASE_T + this.w.rec * 0.85); }
  resetRound() {
    this.hp = 100; this.alive = true; this.swing = null; this.blocking = false; this.stunUntil = this.parryAnimUntil = this.lockUntil = this.drinkUntil = this.flinchUntil = 0;
    this.healLeft = 1; this.parry = null; this.stamina = STAM.max; this.exhausted = false; this.dashReady = 0; this.dashUntil = 0; this.vel.set(0, 0, 0); this.curPose = null; this.drawTag();
  }
}

// ---------- 충돌 ----------
function overlapXZ(c, x, z, r) { return x + r > c.min[0] && x - r < c.max[0] && z + r > c.min[2] && z - r < c.max[2]; }
function blockedAt(x, z, feet, r = RADIUS) {
  for (const c of colsNear(x, z, r + 0.1)) if (overlapXZ(c, x, z, r) && c.max[1] > feet + STEP && c.min[1] < feet + HEIGHT - 0.05) return true;
  return false;
}
function groundAt(x, z, feet, r = RADIUS * 0.8) {
  let g = 0;
  for (const c of colsNear(x, z, r + 0.1)) if (overlapXZ(c, x, z, r) && c.max[1] <= feet + STEP && c.max[1] > g) g = c.max[1];
  return g;
}
function ceilingAt(x, z, feet, r = RADIUS * 0.8) {
  let h = 999;
  for (const c of colsNear(x, z, r)) if (overlapXZ(c, x, z, r) && c.min[1] >= feet + 0.9 && c.min[1] < h) h = c.min[1];
  return h;
}
function pointInBox(p, pad = 0) {
  for (const c of colsNear(p.x, p.z, pad + 0.1)) if (p.x > c.min[0] - pad && p.x < c.max[0] + pad && p.y > c.min[1] - pad && p.y < c.max[1] + pad && p.z > c.min[2] - pad && p.z < c.max[2] + pad) return true;
  return false;
}
// 두 점 사이가 벽에 막혔는지
const _lp = V3();
function lineBlocked(a, b) {
  const d = a.distanceTo(b), n = Math.ceil(d / 0.25);
  for (let i = 1; i < n; i++) { _lp.lerpVectors(a, b, i / n); if (pointInBox(_lp)) return true; }
  return false;
}
// 이동 + 충돌 + 중력
function physics(a, dt) {
  const p = a.pos;
  // 수평 이동 (축마다 따로)
  const nx = p.x + a.vel.x * dt; if (!blockedAt(nx, p.z, p.y)) p.x = nx; else a.vel.x = 0;
  const nz = p.z + a.vel.z * dt; if (!blockedAt(p.x, nz, p.y)) p.z = nz; else a.vel.z = 0;
  // 수직
  const g = groundAt(p.x, p.z, p.y);
  if (a.onGround) {
    if (g > p.y) p.y = g;                         // 계단 올라가기
    else if (p.y - g < STEP && a.vel.y <= 0) p.y = g; // 계단 내려가기
    else a.onGround = false;
  }
  if (!a.onGround) {
    a.vel.y -= GRAV * dt; let ny = p.y + a.vel.y * dt;
    if (a.vel.y > 0) { const ce = ceilingAt(p.x, p.z, p.y); if (ny + HEIGHT > ce) { ny = ce - HEIGHT; a.vel.y = 0; } }
    const g2 = groundAt(p.x, p.z, Math.max(ny, p.y));
    if (ny <= g2) { ny = g2; a.vel.y = 0; a.onGround = true; if (a.isLocal && a === G.me) AU.step(p); }
    p.y = ny;
  }
  if (p.y < -10) { p.set(0, 5, 0); a.vel.set(0, 0, 0); }
}

// ---------- 이동 입력 (나와 봇 공용) ----------
// wish: 원하는 방향 (월드, 길이 0~1), run: 달리기, jump: 점프
function driveActor(a, wish, run, jump, dt) {
  const t = now(), w = a.w;
  // 스태미나
  const moving = wish.lengthSq() > 0.01;
  let canRun = run && moving && !a.exhausted && !a.blocking && !(a.swing && !a.swing.cancel) && a.drinkUntil < t && a.stunUntil < t;
  if (canRun) { a.stamina -= STAM.run * dt; a.runT = t; if (a.stamina <= 0) { a.stamina = 0; a.exhausted = true; canRun = false; if (a === G.me) popup('스태미나 바닥! 잠깐 쉬어요', '#ffb070'); } }
  else if (t - a.runT > STAM.regenDelay && t > a.dashUntil) a.stamina = Math.min(STAM.max, a.stamina + STAM.regen * (a.blocking ? 0.5 : 1) * dt);
  if (a.exhausted && a.stamina >= STAM.tired) a.exhausted = false;
  a.running = canRun;
  // 속도
  let sp = 4.0 * w.move;
  if (canRun) sp = 6.8 * w.move;
  if (a.exhausted) sp *= 0.82;
  if (a.blocking) sp *= 0.55;
  if (a.swing && !a.swing.cancel && t - a.swing.t0 < w.wu + RELEASE_T) sp *= 0.6;
  if (a.drinkUntil > t) sp *= 0.5;
  if (a.flinchUntil > t) sp *= 0.4;
  if (a.stunUntil > t || !a.alive) sp = 0;
  if (a.dashUntil > t) { a.vel.x = a.dashDir.x * STAM.dashSpeed; a.vel.z = a.dashDir.z * STAM.dashSpeed; }
  else {
    const k = a.onGround ? 1 - Math.exp(-dt * 12) : 1 - Math.exp(-dt * 2.5);
    a.vel.x = lerp(a.vel.x, wish.x * sp, k); a.vel.z = lerp(a.vel.z, wish.z * sp, k);
  }
  if (jump && a.onGround && a.stunUntil < t && a.alive) { a.vel.y = JUMP_V; a.onGround = false; }
  physics(a, dt);
  a.speedNow = Math.hypot(a.vel.x, a.vel.z);
}
// 대쉬: 4초마다, 스태미나 조금 써요
function tryDash(a, dir) {
  const t = now();
  if (!a.alive || t < a.dashReady || a.exhausted || a.stamina < STAM.dashCost || a.stunUntil > t || a.drinkUntil > t) return false;
  if (a.swing && !a.swing.cancel && t - a.swing.t0 < a.w.wu + RELEASE_T) return false;
  if (dir.lengthSq() < 0.01) a.fwd(dir);
  a.dashDir.copy(dir).setY(0).normalize(); a.dashUntil = t + STAM.dashTime; a.dashReady = t + STAM.dashCd; a.stamina -= STAM.dashCost; a.runT = t;
  emit({ t: 'dash', id: a.id });
  return true;
}

// ---------- 다른 사람 캐릭터: 받은 위치로 부드럽게 ----------
function remoteFollow(a, dt) {
  const d = a.pos.distanceTo(a.tp);
  if (d > 5) a.pos.copy(a.tp); else a.pos.lerp(a.tp, 1 - Math.exp(-dt * 14));
  a.yaw += angDiff(a.yaw, a.tyaw) * (1 - Math.exp(-dt * 16));
  a.speedNow = lerp(a.speedNow, a.lastPos.distanceTo(a.pos) / Math.max(dt, 1e-3), 0.3);
  a.onGround = a.tOnGround !== false;
}
function updateActorVisual(a, dt, t) {
  a.model.position.copy(a.pos); a.model.rotation.y = a.yaw;
  animateKnight(a, dt, t);
  if (a._tagHp !== a.hp) a.drawTag();
  a.tag.visible = a !== G.me && a.alive && SETTINGS.tags;
  // 발소리
  if (a.onGround && a.speedNow > 2) { a.stepT += dt * a.speedNow; if (a.stepT > 1.9) { a.stepT = 0; AU.step(a.pos); } }
  // 대쉬 먼지
  if (a.dashUntil > t && Math.random() < 0.5) fx.dust({ x: a.pos.x, y: a.pos.y + 0.1, z: a.pos.z }, { count: 3 });
  a.lastPos.copy(a.pos);
}
