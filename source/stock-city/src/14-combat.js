// ===================== 전투 · 무기 · 수배(별) · 경찰 · 헬기 · FBI · 강도 =====================
const COMBAT = (() => {
  const C = { hp: 100, armor: 0, wanted: 0, lost: 0, dead: false, cops: [], pcars: [], helis: [], pickups: [], cool: 0, trigger: false, firedT: 0, hurtT: 9, lastSeen: null, busy: false, rob: null };
  C.W = {
    fist: { name: '주먹', em: '👊', dmg: 30, rate: 0.45, melee: true },
    pistol: { name: '권총', em: '🔫', price: 300000, ammoP: 15000, pack: 24, mag: 12, dmg: 34, rate: 0.28, spread: 0.012, range: 100 },
    smg: { name: '기관단총', em: '🔫', price: 2500000, ammoP: 30000, pack: 60, mag: 30, dmg: 20, rate: 0.085, spread: 0.035, range: 80, auto: true },
    shotgun: { name: '산탄총', em: '💥', price: 4000000, ammoP: 30000, pack: 16, mag: 6, dmg: 16, rate: 0.85, spread: 0.09, range: 35, pellets: 8 },
    rifle: { name: '돌격소총', em: '🎯', price: 9000000, ammoP: 50000, pack: 90, mag: 30, dmg: 30, rate: 0.11, spread: 0.016, range: 140, auto: true },
  };
  C.ORDER = ['fist', 'pistol', 'smg', 'shotgun', 'rifle'];
  const guns = () => (S.guns = S.guns || {});
  C.cur = () => (S.wep && (S.wep === 'fist' || guns()[S.wep]) ? S.wep : 'fist');
  // ---------- 1인칭 총 모델 ----------
  let gunG = null, muzzle = null, recoil = 0;
  let parts = {};
  function gunModel(id) {
    if (gunG) G.camera.remove(gunG); gunG = null; PLAYER.hands.visible = !PLAYER.vehicle; parts = {};
    if (id === 'fist') return;
    const g = new THREE.Group();
    const metal = new THREE.MeshPhongMaterial({ color: 0x2b2e34, shininess: 90, specular: 0x8a8f99 }), black = new THREE.MeshPhongMaterial({ color: 0x141518, shininess: 30, specular: 0x333333 });
    const wood = new THREE.MeshPhongMaterial({ color: 0x7a4a26, shininess: 40, specular: 0x553322 }), steel = new THREE.MeshPhongMaterial({ color: 0x8a9099, shininess: 120, specular: 0xffffff });
    const skin = new THREE.MeshPhongMaterial({ color: S.look && S.look.skin != null ? S.look.skin : 0xe8b48c, flatShading: true }), sleeve = new THREE.MeshPhongMaterial({ color: S.look && S.look.shirt != null ? S.look.shirt : 0x3a7bd5, flatShading: true });
    const bx = (w, h, d, m, x, y, z, p, rx) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); o.position.set(x, y, z); if (rx) o.rotation.x = rx; (p || g).add(o); return o; };
    const cy = (r, l, m, x, y, z, p, seg) => { const o = new THREE.Mesh(new THREE.CylinderGeometry(r, r, l, seg || 12), m); o.rotation.x = Math.PI / 2; o.position.set(x, y, z); (p || g).add(o); return o; };
    let L = 0.3;
    if (id === 'pistol') {
      const slide = new THREE.Group(); g.add(slide); parts.slide = slide;
      bx(0.06, 0.055, 0.3, metal, 0, 0.035, -0.12, slide); for (let i = 0; i < 6; i++) bx(0.062, 0.04, 0.006, black, 0, 0.035, 0.0 - i * 0.012, slide);
      bx(0.012, 0.02, 0.012, black, 0, 0.07, -0.26, slide); bx(0.03, 0.018, 0.012, black, 0, 0.07, 0.02, slide);
      cy(0.012, 0.03, steel, 0, 0.035, -0.28);
      bx(0.055, 0.04, 0.26, black, 0, -0.01, -0.12); // 프레임
      const grip = bx(0.055, 0.15, 0.07, black, 0, -0.09, 0.0, null, 0.25); for (let i = 0; i < 5; i++) bx(0.058, 0.006, 0.072, metal, 0, -0.04 - i * 0.025, 0.0 + i * 0.006, null, 0.25);
      const tg = new THREE.Mesh(new THREE.TorusGeometry(0.03, 0.006, 6, 12, Math.PI), black); tg.rotation.set(0, Math.PI / 2, Math.PI); tg.position.set(0, -0.03, -0.06); g.add(tg);
      parts.mag = bx(0.045, 0.02, 0.06, metal, 0, -0.17, 0.02, null, 0.25);
      L = 0.3;
    } else {
      const long = { smg: [0.34, 0.16], shotgun: [0.7, 0.3], rifle: [0.62, 0.3] }[id];
      L = long[0];
      bx(0.07, 0.09, 0.3, id === 'shotgun' ? metal : black, 0, 0.02, -0.08); // 몸통
      bx(0.05, 0.04, 0.26, metal, 0, 0.075, -0.08); // 위 레일
      for (let i = 0; i < 8; i++) bx(0.055, 0.012, 0.015, black, 0, 0.1, 0.03 - i * 0.03);
      cy(id === 'shotgun' ? 0.022 : 0.014, L, steel, 0, id === 'shotgun' ? 0.04 : 0.03, -0.2 - L / 2 + 0.1);
      if (id === 'shotgun') { cy(0.018, L * 0.8, metal, 0, 0.0, -0.18 - L * 0.4 + 0.1); parts.pump = bx(0.06, 0.06, 0.16, wood, 0, 0.0, -0.36); bx(0.05, 0.08, 0.3, wood, 0, -0.02, 0.2, null, -0.12); }
      else if (id === 'rifle') { bx(0.075, 0.075, 0.26, black, 0, 0.025, -0.36); for (let i = 0; i < 5; i++) bx(0.08, 0.012, 0.02, metal, 0, 0.065, -0.26 - i * 0.045); cy(0.024, 0.06, black, 0, 0.03, -0.2 - L + 0.08); bx(0.045, 0.07, 0.28, black, 0, -0.005, 0.22); bx(0.05, 0.11, 0.05, black, 0, -0.03, 0.34); const sc = cy(0.024, 0.18, black, 0, 0.13, -0.06); cy(0.03, 0.025, black, 0, 0.13, -0.15); cy(0.03, 0.025, black, 0, 0.13, 0.03); const lens = new THREE.Mesh(new THREE.CircleGeometry(0.022, 12), new THREE.MeshBasicMaterial({ color: 0x5ab0ff })); lens.position.set(0, 0.13, 0.044); g.add(lens); bx(0.02, 0.04, 0.03, black, 0, 0.1, -0.06); }
      else { bx(0.04, 0.04, 0.22, black, 0, 0.0, 0.18); bx(0.04, 0.1, 0.03, black, 0, -0.03, 0.29); cy(0.022, 0.1, black, 0, 0.03, -0.2 - L + 0.06); }
      bx(0.05, 0.13, 0.06, black, 0, -0.08, 0.04, null, 0.25);
      const tg = new THREE.Mesh(new THREE.TorusGeometry(0.03, 0.006, 6, 12, Math.PI), black); tg.rotation.set(0, Math.PI / 2, Math.PI); tg.position.set(0, -0.025, -0.02); g.add(tg);
      if (id !== 'shotgun') { parts.mag = bx(0.04, 0.16, 0.06, metal, 0, -0.1, -0.1, null, id === 'rifle' ? -0.25 : 0); }
      // 받치는 왼손
      const lh = new THREE.Group(); lh.position.set(-0.02, -0.06, id === 'smg' ? -0.2 : -0.36); g.add(lh);
      bx(0.07, 0.07, 0.11, skin, 0, 0, 0, lh); bx(0.08, 0.08, 0.36, sleeve, -0.05, -0.06, 0.2, lh, 0.15).rotation.y = 0.35;
    }
    // 오른손
    const rh = new THREE.Group(); rh.position.set(0, -0.1, 0.03); g.add(rh);
    bx(0.075, 0.09, 0.09, skin, 0, 0, 0, rh); bx(0.085, 0.09, 0.4, sleeve, 0.04, -0.06, 0.24, rh, 0.1);
    g.traverse((m) => { if (m.isMesh) { m.castShadow = false; m.renderOrder = 10; } });
    const sc = id === 'pistol' ? 0.95 : 0.85;
    g.scale.setScalar(sc); g.position.set(0.17, -0.17, -0.36); g.userData.base = g.position.clone(); G.camera.add(g); gunG = g; PLAYER.hands.visible = false;
    muzzle = new THREE.Object3D(); muzzle.position.set(0, 0.035, -L - 0.12); g.add(muzzle);
    parts.eject = new THREE.Object3D(); parts.eject.position.set(0.04, 0.05, -0.05); g.add(parts.eject);
    if (parts.mag) parts.magBase = parts.mag.position.clone();
  }
  C.gunAnim = (dt) => {
    if (!gunG) return;
    const b = gunG.userData.base, sp = PLAYER.speed;
    const sway = Math.sin(PLAYER.bob * 2) * 0.008 * Math.min(1, sp / 4), run = PLAYER.running() ? 1 : 0;
    gunG.position.set(b.x + sway + run * 0.05, b.y + Math.abs(Math.cos(PLAYER.bob)) * 0.01 * Math.min(1, sp / 4) - run * 0.04, b.z + recoil * 0.07);
    gunG.rotation.set(recoil * 0.22 + run * -0.4, run * 0.6, 0);
    if (parts.slide) parts.slide.position.z = recoil * 0.06;
    if (parts.pump) parts.pump.position.z = -0.36 + (C.cool > 0.3 && C.cool < 0.7 ? 0.08 : 0);
    // 장전: 총을 기울이고 탄창이 빠졌다 들어가요
    if (C.reloadT > 0) { const k = 1 - C.reloadT / 1.1, tilt = Math.sin(k * Math.PI); gunG.rotation.z = tilt * 0.6; gunG.rotation.x += tilt * 0.3; gunG.position.y -= tilt * 0.06; if (parts.mag) parts.mag.position.y = parts.magBase.y - (k < 0.5 ? k * 0.5 : (1 - k) * 0.5); }
    else if (parts.mag) parts.mag.position.copy(parts.magBase);
  };
  // 탄피
  function casing() {
    if (!parts.eject) return; const p = parts.eject.getWorldPosition(new THREE.Vector3());
    const right = new THREE.Vector3(1, 0, 0).applyQuaternion(G.camera.quaternion);
    G.fx.emit(p, { vel: { x: right.x * 2.5 + rand(-0.3, 0.3), y: rand(1.5, 2.5), z: right.z * 2.5 + rand(-0.3, 0.3) }, gravity: 12, life: 0.7, size: 0.035, color: 0xd9a43a, shape: 'square', spin: 20, floor: PLAYER.obj.position.y + 0.02, bounce: 0.3 });
  }
  C.select = (id) => {
    if (id !== 'fist' && !guns()[id]) return UI.toast('🔫', `${C.W[id].name}이(가) 없어요. 「불꽃 총포사」에서 사요`);
    S.wep = id; gunModel(PLAYER.vehicle ? 'fist' : id); C.hud(); WORLD.sfx('click');
  };
  C.cycle = (d) => { const own = C.ORDER.filter((k) => k === 'fist' || guns()[k]); let i = own.indexOf(C.cur()); i = (i + d + own.length) % own.length; C.select(own[i]); };
  C.aimingAt = (x, z, r) => {
    if (C.cur() === 'fist' || G.area !== 'city' || PLAYER.vehicle) return false;
    const pp = PLAYER.obj.position, dx = x - pp.x, dz = z - pp.z, d = Math.hypot(dx, dz); if (d > r || d < 0.5) return false;
    return (dx * Math.sin(PLAYER.yaw) + dz * Math.cos(PLAYER.yaw)) / d > 0.97;
  };
  C.gunOut = () => !!gunG;
  C.reload = () => {
    const id = C.cur(), w = C.W[id], g = guns()[id]; if (!g || id === 'fist') return;
    const need = w.mag - g.mag; if (need <= 0 || g.ammo <= 0) return;
    const n = Math.min(need, g.ammo); g.mag += n; g.ammo -= n; C.reloadT = 1.1; WORLD.sfx('reload'); C.hud();
  };
  // ---------- 공격 ----------
  const ray = new THREE.Vector3(), org = new THREE.Vector3();
  C.update = (dt) => {
    if (C.cool > 0) C.cool -= dt; if (C.reloadT > 0) C.reloadT -= dt; if (C.firedT > 0) C.firedT -= dt;
    recoil = lerp(recoil, 0, Math.min(1, dt * 12)); C.gunAnim(dt);
    const id = C.cur(), w = C.W[id];
    const canAct = G.started && !G.modalOpen && !G.phoneOpen && !C.dead && !ELEV.riding() && !PLAYER.vehicle;
    if (canAct && C.trigger && C.cool <= 0 && !(C.reloadT > 0)) { attack(id, w); if (!w.auto) C.trigger = false; }
    // 체력 회복
    C.hurtT += dt; if (C.hurtT > 8 && C.hp < 100) { C.hp = Math.min(100, C.hp + dt * 2); C.hudHp(); }
    // 돈 줍기
    const pp = PLAYER.obj.position;
    for (let i = C.pickups.length - 1; i >= 0; i--) { const k = C.pickups[i]; k.m.rotation.y += dt * 3; k.t -= dt; if (G.area === 'city' && Math.hypot(k.x - pp.x, k.z - pp.z) < 1.4) { addMoney(k.amt, '길에 떨어진 돈', '💵'); G.fx.coins(k.m.position.clone()); G.scene.remove(k.m); C.pickups.splice(i, 1); } else if (k.t <= 0) { G.scene.remove(k.m); C.pickups.splice(i, 1); } }
    police(dt); robbery(dt);
  };
  function attack(id, w) {
    C.cool = w.rate;
    if (w.melee) {
      PLAYER.punchT = 0.25; WORLD.sfx('swing');
      const pp = PLAYER.obj.position, fx = Math.sin(PLAYER.yaw), fz = Math.cos(PLAYER.yaw);
      for (const t of targets()) { const dx = t.x - pp.x, dz = t.z - pp.z, d = Math.hypot(dx, dz); if (d < 1.9 && (dx * fx + dz * fz) / (d || 1) > 0.5 && Math.abs(t.y0 - pp.y) < 2) { hitTarget(t, w.dmg, 'punch'); WORLD.sfx('punch'); break; } }
      return;
    }
    const g = guns()[id]; if (!g) return;
    if (g.mag <= 0) { if (g.ammo > 0) C.reload(); else { UI.toast('🔫', '총알이 없어요! 총포사에서 사요'); C.trigger = false; WORLD.sfx('click'); } return; }
    g.mag--; recoil = 1; PLAYER.pitch = Math.min(1.45, PLAYER.pitch + (id === 'shotgun' ? 0.05 : 0.012)); WORLD.sfx(id === 'shotgun' ? 'shotgun' : 'shot');
    G.camera.getWorldDirection(ray); org.copy(G.camera.position);
    const mp = muzzle ? muzzle.getWorldPosition(new THREE.Vector3()) : org.clone();
    G.fx.flash(mp, { color: 0xffd080, size: id === 'shotgun' ? 0.6 : 0.35, life: 0.05 }); G.fx.emit(mp, { vel: { x: 0, y: 0.4, z: 0 }, life: 0.35, size: 0.08, size2: 0.3, color: 0xcccccc, shape: 'puff', alpha: 0.5 }); casing();
    for (let k = 0; k < (w.pellets || 1); k++) {
      const d = ray.clone().add(V3(gauss() * w.spread, gauss() * w.spread, gauss() * w.spread)).normalize();
      const h = cast(org, d, w.range);
      tracer(mp, h.p);
      if (h.t) hitTarget(h.t, w.dmg * (h.head ? 2 : 1), 'gun', h.t.pt);
      else if (h.wall) { G.fx.hit(h.p, { color: 0xdddddd }); hole(h.p, d); }
    }
    C.firedT = 5;
    if (G.area === 'city') { NPCS.alert(PLAYER.obj.position.x, PLAYER.obj.position.z, 45, 'shot'); C.crime('shoot', PLAYER.obj.position.x, PLAYER.obj.position.z); }
    else if (ROB.inside()) ROB.shot();
    C.hud();
  }
  // 맞을 수 있는 것들
  function targets() {
    const out = [];
    if (G.area === 'city') {
      for (const p of NPCS.peds) if (!p.dead && p.ch.visible) out.push({ kind: 'ped', o: p, x: p.x, z: p.z, y0: p.ch.position.y, h: 1.85 * p.ch.scale.y / 0.92 });
      for (const c of C.cops) if (!c.dead) out.push({ kind: 'cop', o: c, x: c.x, z: c.z, y0: 0, h: 1.85 });
      for (const h of C.helis) if (!h.dead) out.push({ kind: 'heli', o: h, x: h.x, z: h.z, y0: h.y - 1.5, h: 3, r: 2.6 });
      for (const c of C.pcars.concat(NPCS.cars, NPCS.parked)) if (c.m.visible) out.push({ kind: 'car', o: c, x: c.m.position.x, z: c.m.position.z, y0: 0, h: 1.7, r: c.m.userData.len / 2.2 });
      const pp = PLAYER.obj.position;
      if (CITY.lamps) CITY.lamps.pts.forEach((q, i) => { if (!CITY.lamps.broken.has(i) && Math.abs(q[0] - pp.x) < 70 && Math.abs(q[1] - pp.z) < 70) out.push({ kind: 'lamp', o: i, x: q[0], z: q[1], y0: 5.6, h: 0.6, r: 0.45 }); });
      if (CITY.hydrants) for (const h of CITY.hydrants) if (Math.abs(h.x - pp.x) < 60 && Math.abs(h.z - pp.z) < 60) out.push({ kind: 'hydrant', o: h, x: h.x, z: h.z, y0: 0.1, h: 0.9, r: 0.3 });
    }
    for (const n of (TALK.roomNpcs[G.area] || [])) if (n.ch && n.ch.visible && !n.dead) out.push({ kind: 'room', o: n, x: n.ch.position.x, z: n.ch.position.z, y0: n.ch.position.y, h: 1.8 });
    return out;
  }
  function cast(o, d, range) {
    let best = null, bt = range;
    for (const t of targets()) {
      const ox = t.x - o.x, oz = t.z - o.z, dd = d.x * d.x + d.z * d.z || 1e-6;
      let s = (ox * d.x + oz * d.z) / dd; if (s <= 0 || s > bt) continue;
      const hx = o.x + d.x * s - t.x, hz = o.z + d.z * s - t.z, hy = o.y + d.y * s;
      const r = t.r || 0.42;
      let sh = s, hh = Math.hypot(hx, hz);
      if (t.kind === 'car' && hh < r) { sh = s - Math.sqrt(Math.max(0, r * r - hh * hh)) / Math.sqrt(dd); }
      const hy2 = o.y + d.y * sh;
      if (hh < r && hy2 > t.y0 && hy2 < t.y0 + t.h) { const hy = hy2; s = sh; bt = s; best = t; best.head = !['car', 'heli', 'lamp', 'hydrant'].includes(t.kind) && hy > t.y0 + t.h * 0.82; best.pt = V3(o.x + d.x * s, hy, o.z + d.z * s); }
    }
    // 벽에 막히나?
    const step = 0.5; let wall = false, p = V3(0, 0, 0);
    for (let s = 0.5; s < bt; s += step) {
      p.set(o.x + d.x * s, o.y + d.y * s, o.z + d.z * s);
      if (p.y < (INT.R[G.area] ? INT.R[G.area].y || 0 : 0) - 0.05) { bt = s; best = null; wall = true; break; }
      if (blockedAt(p)) { bt = s; best = null; wall = true; break; }
    }
    p.set(o.x + d.x * bt, o.y + d.y * bt, o.z + d.z * bt);
    return { t: best, p, wall, head: best && best.head };
  }
  function blockedAt(p) {
    for (const c of G.colliders) { if (c.area !== G.area) continue; if (p.x > c.x0 && p.x < c.x1 && p.z > c.z0 && p.z < c.z1) { const w = Math.min(c.x1 - c.x0, c.z1 - c.z0); if (G.area !== 'city' || w > 2 || p.y < 1.2) return true; } }
    return false;
  }
  C.los = (a, b) => { const d = b.clone().sub(a), L = d.length(); d.normalize(); for (let s = 1; s < L - 1; s += 1.5) { const p = a.clone().addScaledVector(d, s); if (blockedAt(p)) return false; } return true; };
  const tracers = [];
  function tracer(a, b, col) {
    const g = new THREE.BufferGeometry().setFromPoints([a, b]); const l = new THREE.Line(g, new THREE.LineBasicMaterial({ color: col || 0xffe08a, transparent: true, opacity: 0.9 }));
    G.scene.add(l); tracers.push({ l, t: 0.07 });
  }
  C.tracers = (dt) => { for (let i = tracers.length - 1; i >= 0; i--) { const t = tracers[i]; t.t -= dt; t.l.material.opacity = Math.max(0, t.t / 0.07); if (t.t <= 0) { G.scene.remove(t.l); t.l.geometry.dispose(); tracers.splice(i, 1); } } };
  function hitTarget(t, dmg, kind, pt) {
    const pp = PLAYER.obj.position;
    if (t.kind === 'ped') NPCS.hurt(t.o, dmg, pp, kind);
    else if (t.kind === 'cop') C.hurtCop(t.o, dmg);
    else if (t.kind === 'heli') { t.o.hp -= dmg; G.fx.hit(V3(t.x, t.o.y, t.z)); if (t.o.hp <= 0) heliDown(t.o); }
    else if (t.kind === 'car') carHit(t.o, dmg, pt || t.o.m.position.clone().add(V3(0, 1, 0)));
    else if (t.kind === 'lamp') { CITY.breakLamp(t.o); WORLD.sfx('glass'); }
    else if (t.kind === 'hydrant') { if (t.o.t <= 0) { t.o.t = 25; UI.toast('💦', '소화전이 터졌어요!'); } WORLD.sfx('glass'); }
    else if (t.kind === 'room') ROB.hitRoomNpc(t.o, dmg, kind);
  }
  // 차: 타이어 · 유리 · 연기 · 폭발
  function carHit(c, dmg, pt) {
    const m = c.m, inv = new THREE.Matrix4().copy(m.matrixWorld).invert(), lp = pt.clone().applyMatrix4(inv);
    G.fx.hit(pt, { color: 0xffffff });
    c.dmgParts = c.dmgParts || { tires: 0 };
    // 타이어
    if (lp.y < 0.8) for (const w of m.userData.wheels) { if (w.userData.flat) continue; const [wx, wz] = w.userData.lp; if (Math.hypot(lp.x - wx, lp.z - wz) < 0.7) { w.userData.flat = true; w.scale.set(1, 0.7, 1); w.position.y -= 0.1; c.dmgParts.tires++; m.children[0].rotation.z += (wx > 0 ? -1 : 1) * 0.04; m.children[0].rotation.x += (wz > 0 ? 1 : -1) * 0.03; if (c.sp) c.sp *= 0.55; G.fx.dust(pt); WORLD.sfx('pop'); NPCS.alert && c.panic != null && (c.panic = 4); return; } }
    // 유리
    const gl = m.userData.glass;
    if (gl && lp.y > m.userData.glassY && !c.dmgParts.glass) { c.dmgParts.glass = 1; gl.material = CITY.phong(0x9fb8c8, { transparent: true, opacity: 0.45 }); G.fx.debris(pt, { color: 0xcfe8ff }); WORLD.sfx('glass'); }
    c.hp = (c.hp == null ? 100 : c.hp) - dmg;
    if (c.hp < 40 && !c.smoke) { c.smoke = G.fx.smoke(m.position.clone().add(V3(0, 1.2, m.userData.len * 0.35)), { wind: 0.3 }); c.smokeObj = m; }
    if (c.hp <= 0) carBoom(c); else if (c.v != null) c.panic = 6;
  }
  C.carHit = carHit;
  // 벽 총알 자국
  const holes = [];
  function hole(p, d) {
    const n = Math.abs(d.x) > Math.abs(d.z) ? V3(-Math.sign(d.x), 0, 0) : V3(0, 0, -Math.sign(d.z));
    const m = new THREE.Mesh(new THREE.CircleGeometry(0.06, 8), new THREE.MeshBasicMaterial({ color: 0x1a1a1a }));
    m.position.copy(p).addScaledVector(n, 0.02).addScaledVector(d, -0.02); m.lookAt(m.position.clone().add(n)); G.scene.add(m); m.userData.area = G.area; holes.push(m);
    if (holes.length > 60) G.scene.remove(holes.shift());
  }
  C.holesVisible = () => { for (const h of holes) h.visible = h.userData.area === G.area; };
  C.detailUpdate = (dt) => {
    if (CITY.hydrants) for (const h of CITY.hydrants) if (h.t > 0) { h.t -= dt; if (G.area === 'city' && Math.random() < dt * 10) G.fx.emit(V3(h.x, 0.9, h.z), { vel: { x: rand(-1, 1), y: rand(7, 10), z: rand(-1, 1) }, gravity: 12, life: 1.4, size: 0.3, size2: 0.15, ramp: FX3D.RAMPS.water, shape: 'drop', stretch: 0.05, floor: 0, dieOnFloor: true }); }
    for (const c of NPCS.cars.concat(C.pcars)) if (c.smoke && c.smoke.stop && !c.m.parent) { c.smoke.stop(); c.smoke = null; }
  };
  function carBoom(c) {
    if (c.smoke) { c.smoke.stop(); c.smoke = null; }
    if (c === PLAYER.ownCar) { PLAYER.setVehicle(null); }
    const p = c.m.position.clone(); G.fx.explosion(p.clone().add(V3(0, 1, 0)), { size: 3, floor: 0 }); WORLD.sfx('boom');
    G.scene.remove(c.m);
    let i = NPCS.cars.indexOf(c); if (i >= 0) { NPCS.cars.splice(i, 1); setTimeout(() => NPCS.spawnCar(), 6000); }
    i = C.pcars.indexOf(c); if (i >= 0) { C.pcars.splice(i, 1); C.crime('copcar', p.x, p.z); }
    NPCS.alert(p.x, p.z, 50, 'boom');
    for (const q of NPCS.peds) if (!q.dead && Math.hypot(q.x - p.x, q.z - p.z) < 4) NPCS.hurt(q, 200, p, 'boom');
    if (Math.hypot(PLAYER.obj.position.x - p.x, PLAYER.obj.position.z - p.z) < 4) C.hurtPlayer(40);
    C.crime('shoot', p.x, p.z);
  }
  // ---------- 플레이어 체력 ----------
  C.hurtPlayer = (dmg, src) => {
    if (C.dead || G.area !== 'city' && !ROB.inside()) return;
    if (PLAYER.vehicle && PLAYER.vehicle.speed >= 20) dmg *= (PLAYER.vehicle.tune && PLAYER.vehicle.tune.armor) ? 0.25 : 0.6;
    if (C.armor > 0) { const a = Math.min(C.armor, dmg * 0.7); C.armor -= a; dmg -= a; }
    C.hp -= dmg; C.hurtT = 0; C.hudHp();
    if (src && src.x != null) { const pp = PLAYER.obj.position, ang = Math.atan2(src.x - pp.x, src.z - pp.z) - PLAYER.yaw, d = document.createElement('div'); d.className = 'dmgArc'; d.style.transform = `rotate(${-ang * 180 / Math.PI}deg)`; document.body.appendChild(d); setTimeout(() => d.remove(), 1000); }
    const v = $('hurt'); v.style.opacity = 0.7; setTimeout(() => (v.style.opacity = 0), 150);
    if (C.hp <= 0) C.wasted();
  };
  C.hudHp = () => { $('hpBar').style.width = Math.max(0, C.hp) + '%'; $('arBar').style.width = Math.max(0, C.armor) + '%'; $('hpTxt').textContent = `${Math.max(0, Math.round(C.hp))}${C.armor > 0 ? ' 🛡' + Math.round(C.armor) : ''}`; };
  C.hud = () => {
    const id = C.cur(), w = C.W[id], g = guns()[id];
    $('wep').innerHTML = `<span style="font-size:22px">${w.em}</span> <b>${w.name}</b>${g ? ` <span class="ammo">${g.mag}<small>/${g.ammo}</small></span>` : ''}<div style="font-size:10px;opacity:.7">클릭 공격 · R 장전 · 휠/Q 무기 바꾸기</div>`;
  };
  // ---------- 떨어진 돈 ----------
  C.dropCash = (x, z, amt) => {
    const m = new THREE.Group(); CITY.box(0.4, 0.15, 0.25, CITY.phong(0x2f9e44), 0, 0, 0, m, false); CITY.box(0.42, 0.05, 0.1, CITY.phong(0xf4f0e0), 0, 0.02, 0, m, false);
    m.position.set(x + rand(-0.5, 0.5), 0.4, z + rand(-0.5, 0.5)); G.scene.add(m); C.pickups.push({ m, x: m.position.x, z: m.position.z, amt, t: 120 });
  };
  // ---------- 범죄 · 수배 ----------
  function witnesses(x, z) { for (const c of C.cops) if (!c.dead && Math.hypot(c.x - x, c.z - z) < 55) return 2; for (const p of NPCS.peds) if (!p.dead && Math.hypot(p.x - x, p.z - z) < 25) return 1; return 0; }
  C.crime = (kind, x, z) => {
    const w = witnesses(x, z);
    let lv = C.wanted;
    if (kind === 'assault') { if (w) lv = Math.max(lv, 1); }
    else if (kind === 'shoot') { if (w === 2) lv = Math.max(lv, 2); else if (w) lv = Math.max(lv, 1); }
    else if (kind === 'murder' || kind === 'roadkill') { if (w) lv = Math.max(lv + (lv >= 2 ? 0.34 : 1), 2); }
    else if (kind === 'copkill') lv = Math.max(lv + 0.5, 3);
    else if (kind === 'copcar' || kind === 'heli') lv = Math.max(lv + 1, 3);
    else if (kind === 'theft') { if (w === 2) lv = Math.max(lv, 1); }
    else if (kind === 'store') lv = Math.max(lv, 2);
    else if (kind === 'bank') lv = Math.max(lv, 4);
    C.setWanted(lv);
    // 근처 순찰 경찰 출동
    if (C.wanted > 0) for (const c of C.cops) if (!c.dead && c.state === 'patrol' && Math.hypot(c.x - x, c.z - z) < 70) { c.state = 'chase'; NPCS.say(c, pick(['거기 서!', '경찰이다!', '꼼짝 마!']), '#5ab0ff'); }
  };
  C.setWanted = (lv) => {
    lv = Math.min(5, lv); const before = Math.floor(C.wanted);
    C.wanted = lv; C.lost = 0; C.lastSeen = PLAYER.obj.position.clone();
    if (Math.floor(lv) > before) { UI.toast('🚨', `<b>수배 ${'⭐'.repeat(Math.floor(lv))}</b><small>${['', '경찰이 쫓아와요', '경찰이 총을 쏴요!', '경찰차가 몰려와요!', '경찰 헬기 출동!', 'FBI가 떴어요!!'][Math.floor(lv)]}</small>`); WORLD.sfx('siren'); }
    C.starHud();
  };
  C.starHud = () => { const n = Math.floor(C.wanted); $('stars').innerHTML = n ? '★'.repeat(n) + '<span style="opacity:.25">' + '★'.repeat(5 - n) + '</span>' : ''; $('stars').classList.toggle('flash', n > 0 && C.lost > 2); };
  // ---------- 경찰 ----------
  const COPLOOK = { outfit: 'suit', outfitColor: 0x1c3d7a, hair: 'cap', hatColor: 0x1c3d7a, tie: 0x111111 };
  const FBILOOK = { outfit: 'suit', outfitColor: 0x111111, hair: 'short', hairColor: 0x111111, glasses: true, tie: 0x111111 };
  function iconTex(bg, txt) { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'); g.fillStyle = bg; g.beginPath(); g.arc(32, 32, 28, 0, 7); g.fill(); g.lineWidth = 5; g.strokeStyle = '#fff'; g.stroke(); g.fillStyle = '#fff'; g.font = '900 30px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(txt, 32, 34); const t = new THREE.CanvasTexture(c); return t; }
  const ICON = { cop: new THREE.SpriteMaterial({ map: iconTex('#1c5fd0', '★'), depthTest: false, transparent: true }), fbi: new THREE.SpriteMaterial({ map: iconTex('#111111', 'F'), depthTest: false, transparent: true }), heli: new THREE.SpriteMaterial({ map: iconTex('#d02020', 'H'), depthTest: false, transparent: true }) };
  function makeCop(x, z, fbi, state) {
    const ch = CHAR.make(Object.assign({}, fbi ? FBILOOK : COPLOOK, { scale: 0.95, belly: Math.random() < 0.3 ? 1.3 : 1 })); G.scene.add(ch);
    const gun = new THREE.Group(); CITY.box(0.06, 0.08, 0.28, CITY.phong(0x111111), 0, -0.68, 0.12, gun, false); ch.userData.c.arms[1].add(gun);
    const c = { ch, x, z, hp: fbi ? 150 : 100, fbi, state: state || 'chase', cool: rand(0.5, 1.5), k: randi(0, 99), who: TALK.make('cop' + randi(0, 9999), (fbi ? 'FBI 요원 ' : '경찰 ') + TALK.citizen(randi(0, 999)).name, 'guard', '투덜', fbi ? 'FBI' : '순경'), arrest: 0, say: 0, s: rand(0, 160), cx: 0, cz: 0 };
    const ic = new THREE.Sprite(fbi ? ICON.fbi : ICON.cop); ic.scale.setScalar(0.55); ic.position.y = 2.45; ic.renderOrder = 20; ch.add(ic); c.icon = ic;
    ch.position.set(x, 0, z); C.cops.push(c); return c;
  }
  C.hurtCop = (c, dmg) => {
    if (c.dead) return; c.hp -= dmg; c.ch.userData.c.flinch = 0.3; G.fx.hit(c.ch.position.clone().add(V3(0, 1.3, 0))); c.state = 'chase';
    if (C.wanted < 1) C.setWanted(1);
    if (c.hp <= 0) { c.dead = true; c.deadT = 120; c.fall = 0; if (c.icon) c.icon.visible = false; C.crime('copkill', c.x, c.z); NPCS.alert(c.x, c.z, 35, 'death'); if (Math.random() < 0.5) C.dropCash(c.x, c.z, 5000); }
  };
  function spawnPoint(minD, maxD) {
    const pp = PLAYER.obj.position;
    for (let k = 0; k < 30; k++) { const a = Math.random() * Math.PI * 2, d = rand(minD, maxD); const x = pp.x + Math.cos(a) * d, z = pp.z + Math.sin(a) * d; if (x > CITY.RX0 && x < CITY.RX1 && z > CITY.RZ0 && z < CITY.RZ1 && !PLAYER.blocked(x, z, 0.5, 'city')) return [x, z]; }
    return [pp.x + 60, pp.z];
  }
  function roadPoint(minD, maxD) {
    const pp = PLAYER.obj.position;
    for (let k = 0; k < 30; k++) { const axis = Math.random() < 0.5; const L = pick(axis ? CITY.roadsX : CITY.roadsZ); const s = rand(axis ? CITY.RZ0 : CITY.RX0, axis ? CITY.RZ1 : CITY.RX1); const x = axis ? L : s, z = axis ? s : L; const d = Math.hypot(x - pp.x, z - pp.z); if (d > minD && d < maxD) return [x, z, axis]; }
    return null;
  }
  function spawnPcar(fbi) {
    const r = roadPoint(90, 170); if (!r) return;
    const m = NPCS.buildCar(null, fbi ? 'fbi' : 'police'); G.scene.add(m);
    C.pcars.push({ m, x: r[0], z: r[1], yaw: 0, v: 0, hp: fbi ? 200 : 150, fbi, crew: 2, state: 'drive', axis: r[2] ? 1 : 0, dir: 1 });
  }
  function heliModel() {
    const g = new THREE.Group(), body = CITY.phong(0x1c3d7a), w = CITY.phong(0xf1f3f5);
    const cab = new THREE.Mesh(new THREE.SphereGeometry(1.6, 10, 8), body); cab.scale.set(1, 0.9, 1.5); g.add(cab);
    const glass = new THREE.Mesh(new THREE.SphereGeometry(1.2, 10, 8), CITY.phong(0x9fd0ff, { shininess: 100 })); glass.scale.set(1, 0.8, 1); glass.position.set(0, 0.3, 1.3); g.add(glass);
    CITY.box(0.4, 0.4, 5, body, 0, 0.3, -3.6, g); CITY.box(0.1, 1.2, 0.8, w, 0, 0.9, -6, g);
    for (const s of [-1, 1]) CITY.box(0.1, 0.1, 3, CITY.phong(0x222222), s * 1.1, -1.5, 0, g);
    CITY.sign('POLICE', '#1c3d7a', '#fff', 2.2, 0.5, 1.62, 0, 0, Math.PI / 2, g, 256, 64); CITY.sign('POLICE', '#1c3d7a', '#fff', 2.2, 0.5, -1.62, 0, 0, -Math.PI / 2, g, 256, 64);
    const rot = new THREE.Group(); rot.position.y = 1.6; g.add(rot); CITY.box(11, 0.06, 0.3, CITY.phong(0x222222), 0, 0, 0, rot); CITY.box(0.3, 0.06, 11, CITY.phong(0x222222), 0, 0, 0, rot);
    const tr = new THREE.Group(); tr.position.set(0.3, 0.9, -6); g.add(tr); CITY.box(0.05, 1.6, 0.15, CITY.phong(0x222222), 0, 0, 0, tr);
    const spot = new THREE.Mesh(new THREE.ConeGeometry(6, 34, 16, 1, true), new THREE.MeshBasicMaterial({ color: 0xfff6c0, transparent: true, opacity: 0.12, side: THREE.DoubleSide, depthWrite: false })); spot.position.y = -17; g.add(spot);
    const ic = new THREE.Sprite(ICON.heli); ic.scale.setScalar(3); ic.position.y = 3.5; ic.renderOrder = 20; g.add(ic);
    g.userData = { rot, tr, spot };
    return g;
  }
  function heliDown(h) {
    h.dead = true; G.fx.explosion(V3(h.x, h.y, h.z), { size: 5 }); WORLD.sfx('boom'); C.crime('heli', h.x, h.z);
    h.fall = 0; UI.toast('💥', '경찰 헬기를 격추했어요!!');
  }
  // 경찰 AI
  function police(dt) {
    const pp = PLAYER.obj.position, inCity = G.area === 'city', w = Math.floor(C.wanted);
    // 순찰 경찰 유지
    const patrol = C.cops.filter((c) => c.state === 'patrol' && !c.dead).length;
    if (inCity && patrol < 8 && Math.random() < dt) { const [x, z] = spawnPoint(70, 160); const c = makeCop(x, z, false, 'patrol'); const i = clamp(Math.round(x / CITY.P + 3), CITY.I0, CITY.I1), j = clamp(Math.round(z / CITY.P + 3), CITY.J0, CITY.J1); const b = CITY.bc(i, j); c.cx = b.x; c.cz = b.z; }
    if (inCity && w > 0) {
      const chasers = C.cops.filter((c) => c.state === 'chase' && !c.dead).length;
      const wantCops = [0, 3, 5, 7, 8, 9][w], wantCars = [0, 1, 2, 3, 3, 3][w], wantHeli = w >= 5 ? 2 : w >= 4 ? 1 : 0, wantFbi = w >= 5 ? 2 : 0;
      if (chasers < wantCops && Math.random() < dt * 0.8) { const [x, z] = spawnPoint(55, 90); makeCop(x, z, false, 'chase'); }
      if (C.pcars.filter((c) => !c.fbi).length < wantCars && Math.random() < dt * 0.5) spawnPcar(false);
      if (C.pcars.filter((c) => c.fbi).length < wantFbi && Math.random() < dt * 0.4) spawnPcar(true);
      if (C.helis.filter((h) => !h.dead).length < wantHeli && Math.random() < dt * 0.3) { const m = heliModel(); G.scene.add(m); const a = Math.random() * 6.28; C.helis.push({ m, x: pp.x + Math.cos(a) * 160, y: 70, z: pp.z + Math.sin(a) * 160, a, hp: 400, cool: 2 }); WORLD.sfx('siren'); }
    }
    // 들키는지
    let seen = false;
    for (const c of C.cops) if (!c.dead && c.state === 'chase' && Math.hypot(c.x - pp.x, c.z - pp.z) < 45) seen = true;
    for (const c of C.pcars) if (Math.hypot(c.x - pp.x, c.z - pp.z) < 50) seen = true;
    for (const h of C.helis) if (!h.dead && Math.hypot(h.x - pp.x, h.z - pp.z) < 70 && inCity) seen = true;
    if (!inCity) seen = false;
    if (C.wanted > 0) {
      if (seen) { C.lost = 0; C.lastSeen = pp.clone(); } else C.lost += dt * (inCity ? 1 : 1.5);
      if (C.lost > 12 + C.wanted * 5) { C.wanted = 0; UI.toast('😮‍💨', '<b>경찰을 따돌렸어요!</b><small>수배 해제</small>'); for (const c of C.cops) if (c.state === 'chase') c.state = 'leave'; }
      C.starHud();
    }
    // 걷는 경찰
    for (let i = C.cops.length - 1; i >= 0; i--) {
      const c = C.cops[i];
      const far = Math.hypot(c.x - pp.x, c.z - pp.z);
      c.ch.visible = inCity && far < 130;
      if (c.say > 0) c.say -= dt;
      if (c.dead) { if (c.fall < 1) NPCS.fallAnim(c, dt); c.deadT -= dt; if (c.deadT <= 0) { G.scene.remove(c.ch); C.cops.splice(i, 1); } continue; }
      if ((c.state === 'leave' && far > 60) || far > 280) { G.scene.remove(c.ch); C.cops.splice(i, 1); continue; }
      let mv = 0, shoot = false;
      if (c.state === 'chase' && inCity && !C.dead) {
        const d = far, armed = C.cur() !== 'fist' || C.firedT > 0;
        if (w <= 1 && !armed) {
          if (d > 1.4) { NPCS.moveAgent(c, pp.x, pp.z, 5.4, dt); mv = 2; c.arrest = 0; }
          else { c.ch.rotation.y = Math.atan2(pp.x - c.x, pp.z - c.z); c.arrest += dt; if (c.arrest > 0.3 && c.say <= 0) NPCS.say(c, '손 들어!', '#5ab0ff'); if (c.arrest > 1.6 && !PLAYER.vehicle) return C.busted(); }
        } else {
          const want = c.fbi ? 12 : 14;
          const eye = V3(c.x, 1.6, c.z), los = C.los(eye, pp.clone().add(V3(0, 1.4, 0)));
          if (d > want || !los) { NPCS.moveAgent(c, pp.x, pp.z, 5.6, dt); mv = 2; }
          else { c.ch.rotation.y = Math.atan2(pp.x - c.x, pp.z - c.z); shoot = true; }
          if (shoot || (d < 30 && los)) { c.cool -= dt; if (c.cool <= 0) { c.cool = c.fbi ? rand(0.35, 0.7) : rand(0.9, 1.6); copShoot(c, eye, d); } }
        }
      } else if (c.state === 'patrol' || c.state === 'leave') {
        if (!c.cx) { c.cx = c.x; c.cz = c.z; }
        c.s += dt * 1.3; const q = NPCS.ringPos(c.cx, c.cz, c.s); NPCS.moveAgent(c, q[0], q[1], 1.6, dt); mv = 1;
      }
      c.ch.position.set(c.x, CITY.groundY(c.x, c.z), c.z);
      if (c.icon) { c.icon.visible = c.state === 'chase' && w > 0 && far < 110; if (c.icon.visible) c.icon.scale.setScalar(0.45 + far * 0.012); }
      if (c.ch.visible) CHAR.animate(c.ch, dt, mv, { aim: (shoot || (c.state === 'chase' && w >= 2)) && mv < 2, cuff: c.arrest > 0.3 });
    }
    // 경찰차
    for (let i = C.pcars.length - 1; i >= 0; i--) {
      const c = C.pcars[i]; NPCS.flashBars(c.m, G.t);
      const d = Math.hypot(c.x - pp.x, c.z - pp.z);
      if ((C.wanted <= 0 && d > 80) || d > 320) { G.scene.remove(c.m); C.pcars.splice(i, 1); continue; }
      if (c.state === 'drive' && inCity && C.wanted > 0) {
        const tx = pp.x - c.x, tz = pp.z - c.z;
        if (d < 45) { // 가까우면 직접 쫓기
          const want = Math.atan2(tx, tz); let dy = want - c.yaw; while (dy > Math.PI) dy -= Math.PI * 2; while (dy < -Math.PI) dy += Math.PI * 2;
          c.yaw += clamp(dy, -dt * 2.4, dt * 2.4);
        } else { // 멀면 도로를 따라
          const onX = CITY.roadsZ.some((L) => Math.abs(c.z - L) < 3), onZ = CITY.roadsX.some((L) => Math.abs(c.x - L) < 3);
          let want = c.yaw;
          if (onX && onZ) want = Math.abs(tx) > Math.abs(tz) ? (tx > 0 ? Math.PI / 2 : -Math.PI / 2) : (tz > 0 ? 0 : Math.PI);
          else if (onX) want = tx > 0 ? Math.PI / 2 : -Math.PI / 2; else if (onZ) want = tz > 0 ? 0 : Math.PI;
          let dy = want - c.yaw; while (dy > Math.PI) dy -= Math.PI * 2; while (dy < -Math.PI) dy += Math.PI * 2; c.yaw += clamp(dy, -dt * 3, dt * 3);
        }
        const target = PLAYER.vehicle ? (c.fbi ? 30 : 28) : d < 22 ? 0 : 24;
        c.v = lerp(c.v, target, Math.min(1, dt * 1.5));
        const nx = c.x + Math.sin(c.yaw) * c.v * dt, nz = c.z + Math.cos(c.yaw) * c.v * dt;
        if (!PLAYER.blocked(nx, nz, 1.1, 'city')) { c.x = nx; c.z = nz; } else { c.v *= 0.3; c.yaw += dt * 2; }
        if (!PLAYER.vehicle && d < 22 && c.crew > 0 && c.v < 3) { for (let k = 0; k < c.crew; k++) { const cp = makeCop(c.x + (k ? 1.6 : -1.6), c.z + 1, c.fbi, 'chase'); NPCS.say(cp, c.fbi ? 'FBI다! 엎드려!' : '경찰이다! 꼼짝 마!', '#5ab0ff'); } c.crew = 0; c.state = 'parked'; WORLD.sfx('door'); }
        if (PLAYER.vehicle && d < 3.5 && Math.abs(PLAYER.speed) > 3) { PLAYER.speed *= 0.5; C.hurtPlayer(3); }
      } else c.v = lerp(c.v, 0, dt * 2);
      c.m.position.set(c.x, 0, c.z); c.m.rotation.y = c.yaw; c.m.visible = inCity;
      for (const w2 of c.m.userData.wheels) w2.rotation.x += c.v * dt * 2.5;
    }
    // 헬기
    for (let i = C.helis.length - 1; i >= 0; i--) {
      const h = C.helis[i];
      h.m.userData.rot.rotation.y += dt * 30; h.m.userData.tr.rotation.x += dt * 30;
      if (h.dead) { h.fall += dt; h.y -= h.fall * 9 * dt * 4; h.m.rotation.z += dt * 3; if (h.y < 1) { G.fx.explosion(V3(h.x, 1, h.z), { size: 6 }); WORLD.sfx('boom'); G.scene.remove(h.m); C.helis.splice(i, 1); continue; } }
      else if (C.wanted < 4 && Math.hypot(h.x - pp.x, h.z - pp.z) > 200) { G.scene.remove(h.m); C.helis.splice(i, 1); continue; }
      else {
        const leaving = C.wanted < 4;
        h.a += dt * 0.35; const tx = leaving ? h.x + 50 : pp.x + Math.cos(h.a + i * 3) * 28, tz = leaving ? h.z : pp.z + Math.sin(h.a + i * 3) * 28, ty = leaving ? 90 : 34;
        h.x = lerp(h.x, tx, Math.min(1, dt * 0.5)); h.z = lerp(h.z, tz, Math.min(1, dt * 0.5)); h.y = lerp(h.y, ty, Math.min(1, dt * 0.4));
        h.m.rotation.y = Math.atan2(pp.x - h.x, pp.z - h.z); h.m.rotation.x = 0.1;
        h.m.userData.spot.visible = WORLD.night > 0.3; h.m.userData.spot.lookAt && null;
        h.cool -= dt; if (!leaving && inCity && h.cool <= 0 && Math.hypot(h.x - pp.x, h.z - pp.z) < 80) { h.cool = rand(1.2, 2); const eye = V3(h.x, h.y - 1.5, h.z); if (C.los(eye, pp.clone().add(V3(0, 1.4, 0)))) copShoot({ x: h.x, z: h.z }, eye, 30, 0.28); }
      }
      h.m.position.set(h.x, h.y, h.z); h.m.visible = inCity;
    }
    if (inCity && (C.pcars.length || C.helis.length) && C.wanted > 0) WORLD.siren(true); else WORLD.siren(false);
  }
  function copShoot(c, eye, d, chance) {
    const pp = PLAYER.obj.position.clone().add(V3(0, 1.3, 0));
    let p = chance || clamp(0.55 - d * 0.012, 0.12, 0.5); if (PLAYER.vehicle) p *= 0.7; if (PLAYER.running()) p *= 0.75;
    const hit = Math.random() < p;
    const end = hit ? pp : pp.clone().add(V3(rand(-2, 2), rand(-1, 1.5), rand(-2, 2)));
    tracer(eye, end, 0xffb0b0); WORLD.sfx('shotFar', d);
    if (hit) C.hurtPlayer(c.fbi ? 10 : 8, c);
  }
  // ---------- 체포 · 사망 ----------
  function reset(title, sub, spot, fee) {
    C.dead = true; C.trigger = false; if (G.job) JOBS.quit(); if (G.modalOpen) UI.closeModal();
    $('bigmsg').innerHTML = `${title}<small>${sub}</small>`; $('bigmsg').classList.remove('hidden');
    setTimeout(() => {
      $('bigmsg').classList.add('hidden');
      if (PLAYER.vehicle) PLAYER.setVehicle(null);
      for (const c of C.cops) G.scene.remove(c.ch); C.cops.length = 0; for (const c of C.pcars) G.scene.remove(c.m); C.pcars.length = 0; for (const h of C.helis) G.scene.remove(h.m); C.helis.length = 0;
      C.wanted = 0; C.starHud(); C.hp = 100; C.hudHp(); C.dead = false; ROB.cancel();
      if (fee > 0) addMoney(-Math.min(fee, Math.max(0, S.cash)), title.replace(/<[^>]+>/g, ''), '🧾');
      WORLD.teleport(spot.x, spot.z + 2); WORLD.passTime(120);
    }, 3200);
  }
  C.busted = () => { if (C.dead) return; const fee = Math.max(20000, Math.round(S.cash * 0.1)); for (const k in guns()) guns()[k].ammo = Math.floor(guns()[k].ammo / 2); reset('🚔 체포!', `벌금 ${won(fee)} · 총알 절반 압수`, CITY.spot.police, fee); WORLD.sfx('siren'); };
  C.wasted = () => { if (C.dead) return; const fee = Math.max(10000, Math.round(S.cash * 0.05)); reset('💀 기절…', `병원비 ${won(fee)}`, CITY.spot.hospital, fee); };
  C.surrender = () => { if (C.wanted <= 0) return UI.toast('👮', '수배 중이 아니에요. 착하게 살아요~'); const fee = Math.floor(C.wanted) * 50000; UI.confirm(`자수할까요? 벌금 ${won(fee)}을 내면 수배가 풀려요`, () => { addMoney(-Math.min(fee, Math.max(0, S.cash)), '자수 벌금', '👮'); C.wanted = 0; C.starHud(); for (const c of C.cops) if (c.state === 'chase') c.state = 'leave'; }); };
  // ---------- 강도 (편의점 · 가게 · 은행) ----------
  function robbery(dt) { ROB.update(dt); }
  C.init = () => { C.hud(); C.hudHp(); C.starHud(); ROB.build(); };
  return C;
})();

// ===================== 강도: 가게 털기 · 은행 털기 =====================
const ROB = (() => {
  const R = { cur: null };
  let bank, vaultDoor, stacks = [], tellers = [];
  R.inside = () => G.area === 'bank' || G.area === 'store' || G.area === 'shop';
  R.build = () => {
    bank = INT.room('bank', '황금은행', 3000, 20, 16, 0xe9e4da, 0xf6f0e0, { tiles: 0xd8cca8, h: 4.5, doorColor: 0x3a2a1a, ceil: 0xfaf6ea });
    const B = (w, h, d, c, x, y, z) => INT.box(w, h, d, c, x, y, z, bank.g);
    B(14, 1.2, 1, 0x5a3a22, 0, 0.6, -1.5); B(14.2, 0.1, 1.2, 0xe8c060, 0, 1.25, -1.5); INT.col(bank, 0, -1.5, 7, 0.5);
    for (let k = -2; k <= 2; k++) { B(0.08, 1.6, 0.8, 0xbfe6ff, k * 2.8 + 1.4, 2.05, -1.5); }
    INT.col(bank, -8.5, -1.5, 1.5, 0.5); INT.col(bank, 8.5, -1.5, 1.5, 0.5);
    for (let k = 0; k < 3; k++) { const ch = CHAR.seeded(5100 + k, { outfit: 'suit', tie: 0xe8c060 }); ch.position.set(3000 - 4.2 + k * 4.2, 0, -2.6); ch.visible = false; G.scene.add(ch); const who = TALK.make('teller' + k, TALK.citizen(5100 + k).name, 'citizen', '수줍', '은행원'); tellers.push({ ch, who, hp: 100 }); TALK.addRoomNpc('bank', who, ch, 3000 - 4.2 + k * 4.2, -0.6, 1.8); }
    const guard = CHAR.seeded(5200, { outfit: 'vest', outfitColor: 0x22303f, hair: 'cap', hatColor: 0x22303f, belly: 1.4, stache: true }); guard.position.set(3000 + 8, 0, 4); guard.rotation.y = -Math.PI / 2; guard.visible = false; G.scene.add(guard); tellers.push({ ch: guard, who: TALK.make('bguard', '은행 경비', 'guard', '투덜', '경비'), hp: 100 }); TALK.addRoomNpc('bank', tellers[3].who, guard, 3008, 4, 2);
    // 금고
    B(20, 4.5, 0.3, 0x8a8f96, 0, 2.25, -5.4); B(3.2, 3.2, 0.2, 0x5a5e66, 0, 1.6, -5.2);
    vaultDoor = new THREE.Mesh(new THREE.CylinderGeometry(1.4, 1.4, 0.4, 24), CITY.phong(0xb0b4ba, { shininess: 80 })); vaultDoor.rotation.x = Math.PI / 2; vaultDoor.position.set(0, 1.6, -5.0); bank.g.add(vaultDoor);
    for (let k = 0; k < 4; k++) { const sp = INT.box(0.1, 1.6, 0.1, 0x5a5e66, 0, 1.6, -4.75, bank.g); sp.rotation.z = k * Math.PI / 4; }
    R.vaultCol = { x0: 3000 - 1.6, x1: 3000 + 1.6, z0: -5.6, z1: -4.7, area: 'bank' }; G.colliders.push(R.vaultCol);
    for (let x0 of [-10, 1.6]) G.colliders.push({ x0: 3000 + x0, x1: 3000 + x0 + 8.4, z0: -5.6, z1: -5.2, area: 'bank' });
    for (let k = 0; k < 8; k++) { const s = new THREE.Group(); s.position.set(-3 + (k % 4) * 2, 0, -7 - Math.floor(k / 4) * 0.6); bank.g.add(s); for (let j = 0; j < 4; j++) INT.box(0.6, 0.22, 0.35, 0x2f9e44, 0, 0.6 + j * 0.24, 0, s); INT.box(1.4, 0.5, 0.6, 0x8a8f96, 0, 0.25, 0, s); stacks.push(s); }
    INT.add(bank, INT.F.plant(), -9, 6.5); INT.add(bank, INT.F.plant(), 9, 6.5);
    const sg = new THREE.Mesh(new THREE.PlaneGeometry(6, 1), new THREE.MeshBasicMaterial({ map: CITY.textTex('🏦 황금은행', '#1a1407', '#ffd43b') })); sg.position.set(0, 3.7, -5.24); bank.g.add(sg);
    G.interacts.push({ area: 'bank', x: 3000 - 6, z: 3, r: 1.6, label: () => '🏧 ATM (잔액 조회)', act: () => UI.alert('🏧 ATM', `<p style="font-size:18px">잔액: <b>${won(S.cash)}</b><br>주식 평가: ${won(MARKET.portfolioValue())}</p><p class="sub">이자 같은 건 없어요. 주식이 최고예요!</p>`) });
    INT.box(0.8, 1.6, 0.5, 0x2a6aa8, -6, 0.8, 3.6, bank.g); INT.col(bank, -6, 3.6, 0.4, 0.3);
    G.interacts.push({ area: 'bank', x: 3000, z: -0.4, r: 2.2, cond: () => !R.cur, label: () => COMBAT.cur() === 'fist' ? '🏦 은행원과 이야기 (총이 있으면 털 수 있어요…)' : (S.flags.bankDay && S.day - S.flags.bankDay < 3 ? '🏦 (경비가 강화됐어요. 3일 뒤에 다시)' : '🔫 「은행 강도다! 손 들어!」 (은행 털기)'), act: () => { if (COMBAT.cur() === 'fist') return UI.toast('🏦', '어서오세요~ 황금은행입니다!'); if (S.flags.bankDay && S.day - S.flags.bankDay < 3) return; R.startBank(); } });
    G.interacts.push({ area: 'bank', x: 3000, z: -4.2, r: 2, hold: 7, cond: () => R.cur && R.cur.kind === 'bank' && !R.cur.open, label: () => '🔧 금고 문 따기 (꾹 누르고 있기)', act: () => { R.cur.open = true; vaultDoor.position.x = 2.2; vaultDoor.rotation.z = 0.6; G.colliders.splice(G.colliders.indexOf(R.vaultCol), 1); G.fx.sparkle(V3(3000, 1.6, -4.8), { count: 30 }); WORLD.sfx('boom'); UI.toast('🔓', '금고 열림! 돈뭉치를 챙겨요!'); } });
    stacks.forEach((s, k) => G.interacts.push({ area: 'bank', x: 3000 + s.position.x, z: s.position.z + 0.9, r: 1.2, hold: 1.4, cond: () => R.cur && R.cur.open && s.visible, label: () => '💰 돈뭉치 챙기기 (꾹)', act: () => { s.visible = false; const amt = randi(25, 60) * 10000; R.cur.loot += amt; addMoney(amt, '은행 금고 돈뭉치', '💰'); WORLD.sfx('pay'); } }));
  };
  R.startBank = () => {
    R.cur = { kind: 'bank', t: 0, open: false, loot: 0 }; S.flags.bankDay = S.day;
    stacks.forEach((s) => (s.visible = true)); vaultDoor.position.x = 0; vaultDoor.rotation.z = 0; if (!G.colliders.includes(R.vaultCol)) G.colliders.push(R.vaultCol);
    UI.toast('🚨', '<b>은행 강도!</b><small>금고 문을 따고 돈을 챙겨서 도망쳐요! 경보가 울렸어요</small>'); WORLD.sfx('alarm');
    COMBAT.setWanted(3);
  };
  R.startStore = (where, key, clerk) => {
    if (COMBAT.cur() === 'fist') return UI.toast('🔫', '맨손으로는 못 털어요… (총포사에서 총을 사요)');
    if (S.flags['rob_' + key] === S.day) return UI.toast('🙅', '오늘 이미 털린 가게예요. 금고가 텅 비었어요');
    S.flags['rob_' + key] = S.day;
    R.cur = { kind: 'store', t: 0, need: 6, clerk, key, total: randi(8, 25) * 10000 };
    UI.toast('🔫', `<b>「돈 내놔!」</b><small>${where} 직원이 돈을 담는 중… 가까이서 기다려요</small>`);
  };
  R.cancel = () => { R.cur = null; $('robBar').classList.add('hidden'); };
  R.shot = () => { if (R.cur && R.cur.kind === 'store') R.cur.t += 1.2; };
  R.hitRoomNpc = (n, dmg, kind) => {
    n.hp = (n.hp == null ? 100 : n.hp) - dmg; G.fx.hit(n.ch.position.clone().add(V3(0, 1.3, 0)));
    if (n.hp <= 0 && !n.dead) { n.dead = true; n.ch.rotation.set(-Math.PI / 2, 0, 0, 'YXZ'); n.ch.position.y += 0.3; n.deadDay = S.day; COMBAT.setWanted(Math.max(COMBAT.wanted, 2)); }
  };
  R.update = (dt) => {
    const c = R.cur; if (!c) return;
    const bar = $('robBar');
    if (c.kind === 'store') {
      if (!c.clerk || G.area === 'city') { UI.toast('💨', '가게를 나와서 강도가 취소됐어요'); return R.cancel(); }
      const d = Math.hypot(c.clerk.position.x - PLAYER.obj.position.x, c.clerk.position.z - PLAYER.obj.position.z);
      c.bagSize = 0.4 + Math.min(1, c.t / c.need) * 0.8;
      if (d < 5) c.t += dt;
      bar.classList.remove('hidden'); bar.innerHTML = `💰 돈 담는 중… <i style="width:${Math.min(100, c.t / c.need * 100)}%"></i>`;
      if (c.t >= c.need) { G.fx.coins(c.clerk.position.clone().add(V3(0, 1.4, 0))); addMoney(c.total, '가게 털기 (돈가방)', '💰'); R.cancel(); COMBAT.setWanted(Math.max(COMBAT.wanted, 2)); UI.toast('🚨', '경보가 울렸어요! 경찰이 와요'); }
    } else if (c.kind === 'bank') {
      tellers.forEach((t) => CHAR.animate(t.ch, dt, 0, { handsUp: !t.dead, cower: t.who.id === 'bguard' && !t.dead }));
      bar.classList.remove('hidden'); bar.innerHTML = `🏦 은행 털이 중 · 챙긴 돈 ${wonShort(c.loot)} ${c.open ? '· 다 챙겼으면 도망쳐요!' : '· 금고 문을 따요'}`;
      if (G.area === 'city') { COMBAT.setWanted(Math.max(COMBAT.wanted, c.loot > 0 ? 4 : 3)); UI.toast('🚁', c.loot > 0 ? `<b>${wonShort(c.loot)} 챙겨서 탈출!</b><small>경찰 헬기를 따돌려요!</small>` : '빈손으로 나왔어요…'); R.cancel(); }
    }
  };
  R.bankVisible = (on) => tellers.forEach((t) => (t.ch.visible = on && !t.dead));
  return R;
})();
