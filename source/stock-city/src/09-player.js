// ===================== 플레이어 · 1인칭 카메라 · 조작 =====================
const PLAYER = (() => {
  const P = { obj: null, ch: null, yaw: Math.PI, pitch: 0, camYaw: 0, camPitch: 0.42, camDist: 9, speed: 0, vehicle: null, vmesh: null, carryMesh: null, fp: true, eye: 1.6, bob: 0, dance: 0 };
  const keys = {}; let holdE = false, holdT = 0, holdTarget = null, runTouch = false;
  const stick = { x: 0, y: 0, on: false };
  let hands = null;
  P.init = () => {
    P.obj = new THREE.Group(); G.scene.add(P.obj);
    P.rebuild();
    G.scene.add(G.camera);
    // 1인칭 손
    hands = new THREE.Group(); hands.scale.setScalar(0.72); G.camera.add(hands);
    for (const s of [-1, 1]) {
      const h = new THREE.Group(); h.position.set(s * 0.32, -0.36, -0.5); hands.add(h);
      CITY.box(0.11, 0.11, 0.42, CHAR.mat(0x3a7bd5), 0, 0, 0.12, h, false);
      CITY.box(0.1, 0.1, 0.16, CHAR.mat(0xe8b48c), 0, 0, -0.16, h, false);
      CITY.box(0.035, 0.035, 0.08, CHAR.mat(0xe8b48c), s * -0.05, 0.03, -0.24, h, false);
      h.userData.base = h.position.clone(); h.userData.s = s;
    }
    hands.traverse((m) => { if (m.isMesh) { m.castShadow = false; m.renderOrder = 10; } });
    P.hands = hands;
  };
  P.rebuild = () => {
    if (P.ch) P.obj.remove(P.ch);
    const L = S.look || {};
    P.ch = CHAR.make(Object.assign({ skin: 0xe8b48c, shirt: 0x3a7bd5, pants: 0x2b3550, hair: 'none', outfit: 'tee', eyes: 0.078, scale: 0.95, beard: false, stache: false, unibrow: false, glasses: false, teeth: false, oddEyes: false, cross: false, nose: 1, head: 1.1, neck: 1, belly: 1, blush: false, walkStyle: 0 }, L));
    P.obj.add(P.ch);
    if (hands) hands.children.forEach((h) => { h.children[0].material = CHAR.mat(L.shirt != null ? L.shirt : 0x3a7bd5); h.children[1].material = h.children[2].material = CHAR.mat(L.skin != null ? L.skin : 0xe8b48c); });
    P.ch.visible = !P.fp;
  };
  P.running = () => (keys.ShiftLeft || keys.ShiftRight || runTouch) && P.speed > 5;
  P.blocked = (x, z, r, area) => {
    for (const c of G.colliders) { if (c.area !== area) continue; if (x + r > c.x0 && x - r < c.x1 && z + r > c.z0 && z - r < c.z1) return true; }
    return false;
  };
  function move(dx, dz, r) {
    const p = P.obj.position;
    if (!P.blocked(p.x + dx, p.z, r, G.area)) p.x += dx; else if (P.vehicle) P.speed *= 0.5;
    if (!P.blocked(p.x, p.z + dz, r, G.area)) p.z += dz; else if (P.vehicle) P.speed *= 0.5;
  }
  // 들고 있는 것
  P.setCarry = (kind, color, fragile) => {
    P.carryKind = kind; P.carryArgs = [color, fragile];
    if (P.carryMesh) { P.carryMesh.parent.remove(P.carryMesh); P.carryMesh = null; }
    if (!kind) return;
    let m;
    if (kind === 'box' || kind === 'parcel') { m = new THREE.Group(); CITY.box(0.6, 0.45, 0.5, CITY.phong(0xc8a070), 0, 0, 0, m); if (color != null) CITY.box(0.62, 0.1, 0.52, CITY.phong(color), 0, 0.1, 0, m); if (fragile) CITY.box(0.3, 0.2, 0.02, new THREE.MeshBasicMaterial({ color: 0xff3030 }), 0, 0, 0.27, m); }
    else if (kind === 'bag') { m = new THREE.Group(); CITY.box(0.5, 0.4, 0.35, CITY.phong(0xe8590c), 0, 0, 0, m); CITY.box(0.4, 0.12, 0.02, new THREE.MeshBasicMaterial({ color: 0xffffff }), 0, 0.05, 0.18, m); }
    else if (kind === 'trash') { m = new THREE.Mesh(new THREE.DodecahedronGeometry(0.3, 0), CITY.phong(0x333333)); }
    m.traverse((o) => { if (o.isMesh) o.castShadow = false; });
    P.carryMesh = m; P.placeCarry();
  };
  P.placeCarry = () => {
    const m = P.carryMesh; if (!m) return;
    if (m.parent) m.parent.remove(m);
    if (P.fp) { m.position.set(0, -0.42, -0.75); m.rotation.set(0, Math.PI, 0); G.camera.add(m); }
    else { m.position.set(0, 1.15, 0.45); m.rotation.set(0, 0, 0); P.ch.add(m); }
  };
  // 탈것
  P.setVehicle = (id) => {
    if (P.vmesh) { P.obj.remove(P.vmesh); P.vmesh = null; }
    P.vehicle = id ? Object.assign({}, HOMES.vget(id), { tune: (S.tune = S.tune || {})[id] = S.tune[id] || {} }) : null; P.ch.position.set(0, 0, 0); P.ch.rotation.set(0, 0, 0);
    P.camPos = null;
    P.ch.visible = !!id && P.carCam;
    if (!id) { P.ch.visible = false; return; }
    let m;
    if (id === 'bike') { m = new THREE.Group(); for (const z of [-0.55, 0.55]) { const w = new THREE.Mesh(new THREE.TorusGeometry(0.33, 0.04, 6, 16), CITY.phong(0x222222)); w.position.set(0, 0.36, z); w.rotation.y = Math.PI / 2; m.add(w); } CITY.box(0.05, 0.05, 1.1, CITY.phong(0x2b8a3e), 0, 0.65, 0, m); CITY.box(0.05, 0.5, 0.05, CITY.phong(0x2b8a3e), 0, 0.55, -0.2, m); CITY.box(0.6, 0.05, 0.05, CITY.phong(0x333333), 0, 1.0, 0.5, m); CITY.box(0.2, 0.06, 0.3, CITY.phong(0x222222), 0, 0.85, -0.2, m); P.ch.position.set(0, 0.0, -0.15); }
    else if (id === 'kick') { m = new THREE.Group(); CITY.box(0.2, 0.08, 1.0, CITY.phong(0x222222), 0, 0.15, 0, m); CITY.box(0.05, 1.0, 0.05, CITY.phong(0x888888), 0, 0.65, 0.45, m); CITY.box(0.55, 0.05, 0.05, CITY.phong(0x333333), 0, 1.15, 0.45, m); for (const z of [-0.45, 0.45]) { const w = CITY.cyl(0.1, 0.1, 0.08, 10, CITY.phong(0x111111), 0, 0.1, z, m); w.rotation.z = Math.PI / 2; } P.ch.position.set(0, 0.2, -0.1); }
    else {
      const def = HOMES.vget(id); m = NPCS.buildCar(P.vehicle.tune.color != null ? P.vehicle.tune.color : def.color, def.type || id, true);
      P.ch.visible = false;
      const wheel = new THREE.Mesh(new THREE.TorusGeometry(0.17, 0.025, 6, 16), CITY.phong(0x222222)); wheel.position.set(-0.4, 0.98, 0.85); wheel.rotation.x = -0.5; m.add(wheel); m.userData.wheel = wheel;
      CITY.box(1.6, 0.25, 0.3, CITY.phong(0x2a2a2a), 0, 0.98, 0.7, m);
    }
    P.obj.add(m); P.vmesh = m;
  };
  // 길에 있는 차 타기 (뺏거나 세워둔 차)
  P.enterCar = (m, type, c) => {
    if (P.vmesh) P.obj.remove(P.vmesh);
    const T = NPCS.TYPES[type] || NPCS.TYPES.sedan;
    P.yaw = m.rotation.y; P.obj.position.set(m.position.x, 0, m.position.z);
    m.position.set(0, 0, 0); m.rotation.set(0, 0, 0); m.visible = true;
    if (m.userData.glass && !(c && c.dmgParts && c.dmgParts.glass)) m.userData.glass.material = new THREE.MeshPhongMaterial({ color: 0x9fc4e0, transparent: true, opacity: 0.2, side: THREE.DoubleSide, depthWrite: false });
    const flat = m.userData.wheels.filter((w) => w.userData.flat).length;
    P.vehicle = { id: type, name: T.name, speed: T.speed * (1 - flat * 0.18), emoji: '🚗', world: true, tune: m.userData.tune || (m.userData.tune = {}) }; P.vmesh = m; P.obj.add(m); P.ownCar = c; P.ch.visible = false; P.speed = 0; P.camPos = null;
    if (!m.userData.wheel) { const wheel = new THREE.Mesh(new THREE.TorusGeometry(0.17, 0.025, 6, 16), CITY.phong(0x222222)); wheel.position.set(-0.4, 0.98, 0.85); wheel.rotation.x = -0.5; m.add(wheel); m.userData.wheel = wheel; }
    COMBAT.select('fist');
  };
  P.carCam = true;
  P.carCam3 = () => !!(P.vehicle && P.vmesh && P.carCam);
  P.toggleCarCam = () => { if (!P.vehicle) return UI.toast('👀', '시점 전환은 차·탈것을 탔을 때만 돼요'); P.carCam = !P.carCam; P.camPos = null; P.ch.visible = P.carCam && P.vehicle.speed < 20; UI.toast('🎥', P.carCam ? '3인칭 (V: 1인칭)' : '1인칭 (V: 3인칭)'); };
  P.jump = () => { if (P.vehicle || P.jy > 0.01 || G.modalOpen || G.phoneOpen) return; P.vy = 5.4; WORLD.sfx('jump'); };
  P.toggleVehicle = () => {
    if (G.area !== 'city') return UI.toast('🚫', '실내에서는 못 타요');
    if (P.vehicle) { if (P.vehicle.world && P.vmesh) { const m = P.vmesh; P.obj.remove(m); m.position.copy(P.obj.position); m.rotation.y = P.yaw; P.vmesh = null; NPCS.park(m, P.vehicle.id); P.vehicle = null; P.ownCar = null; P.setVehicle(null); P.obj.position.x += Math.cos(P.yaw) * 1.8; P.obj.position.z -= Math.sin(P.yaw) * 1.8; } else P.setVehicle(null); COMBAT.select(COMBAT.cur()); return; }
    if (G.carry === 'parcel' || G.carry === 'box') return UI.toast('📦', '상자를 들고는 못 타요');
    const nc = NPCS.nearestCar(P.obj.position.x, P.obj.position.z, 3.6);
    if (nc) { const parked = nc.parked; NPCS.takeCar(nc); if (!parked) { COMBAT.crime('theft', P.obj.position.x, P.obj.position.z); NPCS.alert(P.obj.position.x, P.obj.position.z, 12, 'theft'); UI.toast('🚗', `${NPCS.TYPES[nc.type].name} 탈취! (F로 내리기)`); } P.enterCar(nc.m, nc.type, nc); return; }
    if (!S.vehicles.length) return UI.toast('🚲', '탈것이 없어요. 휴대폰 「차량」 앱에서 살 수 있어요');
    if (G.carry === 'parcel' || G.carry === 'box') return UI.toast('📦', '상자를 들고는 못 타요');
    const best = S.vehicle && S.vehicles.includes(S.vehicle) ? S.vehicle : S.vehicles[S.vehicles.length - 1];
    P.setVehicle(best); UI.toast(P.vehicle.emoji, `${P.vehicle.name} 탑승! (F로 내리기)`);
  };
  // ---------- 입력 ----------
  P.locked = () => document.pointerLockElement === $('c');
  P.bindInput = (canvas) => {
    addEventListener('keydown', (e) => {
      if (e.target && e.target.tagName === 'INPUT') return;
      keys[e.code] = true;
      if (e.code === 'Tab') { e.preventDefault(); UI.togglePhone(); }
      if (G.modalOpen) { if (e.code === 'Escape') UI.closeModal(); return; }
      if (e.code === 'KeyP') UI.togglePhone();
      if (e.code === 'KeyM') UI.openApp('map', true);
      if (e.code === 'KeyI') UI.openApp('bag', true);
      if (e.code === 'Escape' && G.phoneOpen) UI.togglePhone();
      if (G.phoneOpen) return;
      if (e.code === 'KeyE' && !e.repeat) { holdE = true; P.pressE(); }
      if (e.code === 'KeyF' && !e.repeat) P.toggleVehicle();
      if (e.code === 'KeyG' && !e.repeat) P.danceNow();
      if (e.code === 'KeyV' && !e.repeat) P.toggleCarCam();
      if (e.code === 'Space' && !e.repeat) { e.preventDefault(); P.jump(); }
      if (e.code === 'KeyR' && !e.repeat) COMBAT.reload();
      if (e.code === 'KeyQ' && !e.repeat) COMBAT.cycle(1);
      const n = ['Digit1', 'Digit2', 'Digit3', 'Digit4', 'Digit5'].indexOf(e.code); if (n >= 0 && !e.repeat && !PLAYER.vehicle) COMBAT.select(COMBAT.ORDER[n]);
    });
    addEventListener('keyup', (e) => { keys[e.code] = false; if (e.code === 'KeyE') holdE = false; });
    addEventListener('blur', () => { for (const k in keys) keys[k] = false; holdE = false; });
    const touch = matchMedia('(pointer:coarse)').matches;
    canvas.addEventListener('click', () => { if (!touch && P.fp && !G.modalOpen && !G.phoneOpen && G.started) { try { canvas.requestPointerLock(); } catch (e) {} } });
    addEventListener('mousemove', (e) => { if (!P.locked() || G.modalOpen || G.phoneOpen) return; P.look(e.movementX, e.movementY, 0.0022); });
    let drag = null;
    canvas.addEventListener('pointerdown', (e) => { if (e.pointerType === 'touch' && e.clientX < innerWidth * 0.4 && e.clientY > innerHeight * 0.45) return; if (P.locked()) return; drag = { id: e.pointerId, x: e.clientX, y: e.clientY }; canvas.setPointerCapture(e.pointerId); });
    canvas.addEventListener('pointermove', (e) => { if (!drag || drag.id !== e.pointerId) return; P.look(e.clientX - drag.x, e.clientY - drag.y, 0.006); drag.x = e.clientX; drag.y = e.clientY; });
    canvas.addEventListener('pointerup', () => (drag = null)); canvas.addEventListener('pointercancel', () => (drag = null));
    canvas.addEventListener('wheel', (e) => { if (!PLAYER.vehicle) COMBAT.cycle(Math.sign(e.deltaY)); }, { passive: true });
    addEventListener('mousedown', (e) => { if (e.button === 0 && P.locked() && !G.modalOpen && !G.phoneOpen) COMBAT.trigger = true; });
    addEventListener('mouseup', (e) => { if (e.button === 0) COMBAT.trigger = false; });
    const tA = $('tA'); tA.addEventListener('pointerdown', (e) => { e.preventDefault(); COMBAT.trigger = true; }); tA.addEventListener('pointerup', () => (COMBAT.trigger = false)); tA.addEventListener('pointerleave', () => (COMBAT.trigger = false));
    $('tJ').addEventListener('click', () => P.jump()); $('tV').addEventListener('click', () => P.toggleCarCam()); $('tW').addEventListener('click', () => COMBAT.cycle(1));
    // 떠다니는 조이스틱: 왼쪽 아래 아무 데나 엄지를 대면 그 자리에 생겨요
    const zone = $('stickZone'), st = $('stick'), knob = st.querySelector('i');
    let sid = null, cx = 0, cy = 0, R = 60;
    const place = (x, y) => { const w = st.offsetWidth; R = w / 2; st.style.left = (x - R) + 'px'; st.style.top = (y - R) + 'px'; st.style.bottom = 'auto'; cx = x; cy = y; };
    const home = () => { st.style.left = '18px'; st.style.top = 'auto'; st.style.bottom = '28px'; };
    zone.addEventListener('pointerdown', (e) => { if (sid !== null) return; e.preventDefault(); sid = e.pointerId; try { zone.setPointerCapture(sid); } catch (er) {} place(e.clientX, e.clientY); stick.on = true; st.classList.add('on'); upd(e); });
    zone.addEventListener('pointermove', (e) => { if (e.pointerId === sid) { e.preventDefault(); upd(e); } });
    const end = (e) => { if (e && e.pointerId !== sid) return; sid = null; stick.on = false; stick.x = stick.y = 0; knob.style.transform = ''; st.classList.remove('on'); home(); };
    zone.addEventListener('pointerup', end); zone.addEventListener('pointercancel', end); zone.addEventListener('lostpointercapture', end);
    function upd(e) {
      let x = (e.clientX - cx) / R, y = (e.clientY - cy) / R; const l = Math.hypot(x, y);
      if (l > 1) { x /= l; y /= l; }
      const k = l < 0.12 ? 0 : 1; stick.x = x * k; stick.y = y * k; knob.style.transform = `translate(${x * R * 0.6}px,${y * R * 0.6}px)`;
    }
    addEventListener('touchmove', (e) => { if (G.started && !G.phoneOpen && !G.modalOpen) e.preventDefault(); }, { passive: false });
    const tE = $('tE');
    tE.addEventListener('pointerdown', (e) => { e.preventDefault(); holdE = true; P.pressE(); }); tE.addEventListener('pointerup', () => (holdE = false)); tE.addEventListener('pointerleave', () => (holdE = false));
    $('tF').addEventListener('click', () => P.toggleVehicle());
    $('tR').addEventListener('pointerdown', () => { runTouch = !runTouch; $('tR').style.background = runTouch ? '#ffe06688' : ''; });
    $('tG').addEventListener('click', () => P.danceNow());
    if (touch) { $('touch').classList.remove('hidden'); P.camDist = 11; }
  };
  P.look = (dx, dy, k) => {
    k *= OPT.sens; if (OPT.invert) dy = -dy;
    if (P.fp) { P.yaw -= dx * k; P.pitch = clamp(P.pitch - dy * k, -1.45, 1.45); }
    else { P.camYaw -= dx * k; P.camPitch = clamp(P.camPitch + dy * k * 0.7, 0.08, 1.35); }
  };
  P.danceNow = () => { if (P.vehicle) return; P.dance = 3; UI.toast('🕺', pick(['병맛 댄스!', '흔들흔들~', '삐약삐약 춤!', '오징어 춤!'])); const n = NPCS.nearest(P.obj.position.x, P.obj.position.z, 8); if (n) { n.dance = 3; n.wait = 3; } };
  // ---------- 상호작용 (보고 있는 쪽 우선) ----------
  function candidates() {
    const p = P.obj.position, fx = Math.sin(P.fp ? P.yaw : P.yaw), fz = Math.cos(P.yaw), out = [];
    const score = (it, extra) => {
      const dx = it.x - p.x, dz = it.z - p.z, d = Math.hypot(dx, dz);
      if (d >= it.r) return null;
      const dot = d < 0.01 ? 1 : (dx * fx + dz * fz) / d;
      if (P.fp && d > 1.0 && dot < 0.45) return null;
      return d + (1 - dot) * 2 + (extra || 0);
    };
    for (const it of G.interacts) { if (it.area !== G.area || (it.cond && !it.cond())) continue; const s = score(it); if (s != null) out.push([s, it]); }
    for (const it of JOBS.interactsNow()) { if ((it.area || 'city') !== G.area) continue; const s = score(it, -0.5); if (s != null) out.push([s, it]); }
    for (const it of TALK.targets()) { const s = score(it, 0.2); if (s != null) out.push([s, it]); }
    out.sort((a, b) => a[0] - b[0]);
    return out.length ? out[0][1] : null;
  }
  let cur = null;
  P.pressE = () => { if (!cur || G.modalOpen || G.phoneOpen) return; if (cur.hold) { holdTarget = cur; holdT = 0; return; } cur.act(); WORLD.sfx('click'); };
  P.updateInteract = (dt) => {
    cur = G.modalOpen || G.phoneOpen || ELEV.riding() ? null : candidates();
    const pr = $('prompt');
    $('cross').classList.toggle('on', !!cur);
    if (!cur) { pr.classList.add('hidden'); holdTarget = null; return; }
    pr.classList.remove('hidden'); $('pTxt').textContent = cur.label(); $('pKey').textContent = matchMedia('(pointer:coarse)').matches ? 'E 버튼' : 'E';
    const hb = $('pHold');
    if (cur.hold) {
      hb.classList.remove('hidden');
      if (holdE && holdTarget === cur) { holdT += dt; if (holdT >= cur.hold) { const t = cur; holdTarget = null; holdT = 0; t.act(); } }
      else if (holdE && !holdTarget) { holdTarget = cur; holdT = 0; }
      else if (!holdE) { holdTarget = null; holdT = 0; }
      $('pHoldBar').style.width = (holdT / cur.hold * 100) + '%';
    } else hb.classList.add('hidden');
  };
  P.working = () => holdE && holdTarget && holdT > 0;
  // ---------- 매 프레임 ----------
  P.update = (dt) => {
    let ix = 0, iz = 0;
    const busy = G.modalOpen || G.phoneOpen || ELEV.riding();
    if (!busy) {
      if (keys.KeyW || keys.ArrowUp) iz -= 1; if (keys.KeyS || keys.ArrowDown) iz += 1;
      if (keys.KeyA || keys.ArrowLeft) ix -= 1; if (keys.KeyD || keys.ArrowRight) ix += 1;
      if (stick.on) { ix += stick.x; iz += stick.y; }
    }
    if (P.dance > 0) { P.dance -= dt; ix = iz = 0; }
    const len = Math.hypot(ix, iz); if (len > 1) { ix /= len; iz /= len; }
    const p = P.obj.position;
    const run = keys.ShiftLeft || keys.ShiftRight || runTouch;
    if (P.vehicle && P.vehicle.speed >= 20) {
      const fwd = -iz, steer = ix;
      const tu = P.vehicle.tune || {};
      const maxS = P.vehicle.speed * (1 + 0.12 * (tu.eng || 0)) * (run ? (tu.nitro ? 1.6 : 1.25) : 1);
      if (run && tu.nitro && fwd > 0 && Math.random() < dt * 30 && P.vmesh) G.fx.emit(P.vmesh.localToWorld(V3(0.4, 0.4, -P.vmesh.userData.len / 2 - 0.2)), { vel: { x: 0, y: 0.5, z: 0 }, life: 0.25, size: 0.2, size2: 0.05, color: 0x5ab0ff, shape: 'puff', glow: true });
      P.speed = lerp(P.speed, fwd * maxS, Math.min(1, dt * (fwd ? 1.4 * (1 + 0.3 * (tu.acc || 0)) : 2.2 * (1 + 0.3 * (tu.acc || 0)))));
      if (Math.abs(P.speed) > 0.5) P.yaw -= steer * dt * 1.9 * (1 + 0.22 * (tu.hand || 0)) * Math.sign(P.speed) * Math.min(1, Math.abs(P.speed) / 8);
      P.steer = lerp(P.steer || 0, steer, Math.min(1, dt * 8));
      if (P.vmesh) for (const w of P.vmesh.userData.wheels || []) { if (!w.userData.flat) w.rotation.x += P.speed * dt / 0.37; }
      move(Math.sin(P.yaw) * P.speed * dt, Math.cos(P.yaw) * P.speed * dt, 1.0);
      if (P.vmesh && P.vmesh.userData.wheel) P.vmesh.userData.wheel.rotation.z = -steer * 0.8;
      if (!P.fp) P.camYaw = lerp(P.camYaw, P.yaw + Math.PI, Math.min(1, dt * 2.2));
      P.obj.rotation.y = P.yaw;
    } else {
      const base = P.vehicle ? P.vehicle.speed : 4.6;
      const sp = (run ? (P.vehicle ? 1.3 : 1.75) : 1) * base;
      const target = len > 0.05 ? sp * Math.min(1, len) : 0;
      P.speed = lerp(P.speed, target, Math.min(1, dt * 10));
      if (len > 0.05) {
        if (P.fp) {
          // 1인칭: 보는 방향 기준 (W 앞, A 왼쪽)
          const fx = Math.sin(P.yaw), fz = Math.cos(P.yaw), rx = -Math.cos(P.yaw), rz = Math.sin(P.yaw);
          const mx = fx * -iz + rx * ix, mz = fz * -iz + rz * ix, ml = Math.hypot(mx, mz) || 1;
          move(mx / ml * P.speed * dt, mz / ml * P.speed * dt, P.vehicle ? 0.6 : 0.3);
        } else {
          const want = Math.atan2(ix, iz) + P.camYaw;
          let d = want - P.yaw; while (d > Math.PI) d -= Math.PI * 2; while (d < -Math.PI) d += Math.PI * 2;
          P.yaw += d * Math.min(1, dt * 12);
          move(Math.sin(want) * P.speed * dt, Math.cos(want) * P.speed * dt, P.vehicle ? 0.6 : 0.35);
        }
      }
      P.obj.rotation.y = P.yaw;
    }
    const room = INT.R[G.area];
    p.y = G.area === 'city' ? CITY.groundY(p.x, p.z) : (room && room.y) || 0;
    P.vy = (P.vy || 0) - 14 * dt; P.jy = Math.max(0, (P.jy || 0) + P.vy * dt); if (P.jy <= 0) P.vy = 0;
    if (P.punchT > 0) P.punchT -= dt;
    if (P.ownCar && P.vehicle && P.vehicle.world && Math.abs(P.speed) > 3) for (const c of NPCS.cars.concat(COMBAT.pcars)) { if (Math.hypot(c.m.position.x - p.x, c.m.position.z - p.z) < (c.m.userData.len + 3) / 2) { COMBAT.carHit(c, Math.abs(P.speed) * 1.5, c.m.position.clone().add(V3(0, 1, 0))); P.speed *= -0.3; WORLD.sfx('punch'); break; } }
    if (P.vehicle && P.vehicle.speed < 20) { CHAR.animate(P.ch, dt, 0, {}); P.ch.userData.c.legs[0].rotation.x = Math.sin(G.t * P.speed) * 0.6 * (P.vehicle.id === 'bike' ? 1 : 0); P.ch.userData.c.legs[1].rotation.x = -P.ch.userData.c.legs[0].rotation.x; for (const a of P.ch.userData.c.arms) a.rotation.x = -1.1; }
    else if (!P.vehicle) CHAR.animate(P.ch, dt, P.speed < 0.3 ? 0 : P.speed < 6 ? 1 : 2, { carry: !!G.carry, work: P.working(), dance: P.dance > 0 });
    // 손 흔들림
    P.bob += dt * P.speed * 1.9;
    const inCar = P.vehicle && P.vehicle.speed >= 20;
    hands.visible = P.fp && !P.carCam3() && (!P.vehicle || inCar) && !COMBAT.gunOut();
    if (inCar && hands.visible) {
      const st = (P.steer || 0) * 0.9;
      hands.children.forEach((h, i) => { const s = h.userData.s, a = st + (s > 0 ? 0 : Math.PI); h.position.set(Math.cos(a) * 0.2, -0.38 + Math.sin(-a) * 0.2 * (s > 0 ? -1 : 1) * 0 + Math.sin(st * s) * 0.05, -0.62); h.rotation.set(-0.6, 0, -st); });
    } else if (hands && hands.visible) {
      const work = P.working();
      hands.children.forEach((h, i) => {
        const b = h.userData.base, s = h.userData.s;
        let x = b.x, y = b.y + Math.abs(Math.sin(P.bob)) * 0.03 * Math.min(1, P.speed / 4), z = b.z, rx = 0;
        if (G.carry) { x = s * 0.27; y = -0.32; z = -0.6; rx = 0.2; }
        if (work) { z += Math.sin(G.t * 16 + i * 2) * 0.12; x += Math.cos(G.t * 16 + i * 2) * 0.05; rx = 0.4; }
        if (P.dance > 0) { y = 0.05 + Math.sin(G.t * 10 + i * Math.PI) * 0.15; x = s * (0.35 + Math.sin(G.t * 5) * 0.1); }
        if (P.punchT > 0 && i === (Math.floor(G.t * 3) % 2)) { const k = Math.sin((1 - P.punchT / 0.25) * Math.PI); z -= k * 0.45; x -= s * k * 0.12; y += k * 0.08; }
        h.position.set(x, y, z); h.rotation.x = rx;
      });
    }
    P.updateInteract(dt);
  };
  P.updateCamera = (dt) => {
    const cam = G.camera, p = P.obj.position;
    const room = INT.R[G.area];
    if (P.carCam3()) {
      const L = P.vmesh.userData.len || 4, fw = V3(Math.sin(P.yaw), 0, Math.cos(P.yaw));
      const want = p.clone().addScaledVector(fw, -(L / 2 + 5.5)).add(V3(0, 2.6 + L * 0.12, 0));
      P.camPos = P.camPos || want.clone(); P.camPos.lerp(want, Math.min(1, dt * 5));
      cam.position.copy(P.camPos); cam.lookAt(p.x + fw.x * 4, p.y + 1.2, p.z + fw.z * 4);
      const fov = OPT.fov + Math.min(12, Math.abs(P.speed) * 0.25); if (Math.abs(cam.fov - fov) > 0.1) { cam.fov = lerp(cam.fov, fov, Math.min(1, dt * 4)); cam.updateProjectionMatrix(); }
      P.camYaw = P.yaw + Math.PI;
      if (P.vmesh.userData.glass) P.vmesh.userData.glass.visible = true;
      return;
    }
    if (P.vmesh && P.vmesh.userData.glass) P.vmesh.userData.glass.visible = false;
    if (P.fp) {
      let eye = (P.vehicle ? (P.vehicle.speed >= 20 ? 1.25 : 1.85) : 1.62) + (P.jy || 0);
      const bob = P.vehicle || !OPT.bob ? 0 : Math.sin(P.bob * 2) * 0.035 * Math.min(1, P.speed / 4);
      const fov = OPT.fov + (!P.vehicle && P.speed > 6 ? 8 : 0) + (P.vehicle && Math.abs(P.speed) > 25 ? 10 : 0); if (Math.abs(cam.fov - fov) > 0.1) { cam.fov = lerp(cam.fov, fov, Math.min(1, dt * 6)); cam.updateProjectionMatrix(); }
      const off = P.vehicle && P.vehicle.speed >= 20 ? V3(-0.4, 0, 0.1).applyAxisAngle(V3(0, 1, 0), P.yaw) : V3(0, 0, 0);
      cam.position.set(p.x + off.x, p.y + eye + bob + (P.dance > 0 ? Math.sin(G.t * 10) * 0.08 : 0), p.z + off.z);
      cam.rotation.set(P.pitch, P.yaw + Math.PI, P.dance > 0 ? Math.sin(G.t * 6) * 0.08 : 0, 'YXZ');
      P.camYaw = P.yaw + Math.PI;
      return;
    }
  };
  return P;
})();
