// ===================== 플레이어 · 카메라 · 조작 =====================
const PLAYER = (() => {
  const P = { obj: null, ch: null, yaw: 0, camYaw: 0, camPitch: 0.42, camDist: 9, speed: 0, vehicle: null, vmesh: null, carryMesh: null };
  const keys = {}; let holdE = false, holdT = 0, holdTarget = null, runTouch = false;
  const stick = { x: 0, y: 0, on: false };
  P.init = () => {
    P.obj = new THREE.Group(); G.scene.add(P.obj);
    P.ch = CHAR.make({ skin: 0xe8b48c, shirt: 0x3a7bd5, pants: 0x2b3550, hair: 'none', outfit: 'tee', eyes: 0.078, scale: 0.95, beard: false });
    P.obj.add(P.ch);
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
    if (P.carryMesh) { P.carryMesh.parent.remove(P.carryMesh); P.carryMesh = null; }
    if (!kind) return;
    let m;
    if (kind === 'box' || kind === 'parcel') { m = new THREE.Group(); CITY.box(0.6, 0.45, 0.5, CITY.phong(0xc8a070), 0, 0, 0, m); if (color != null) CITY.box(0.62, 0.1, 0.52, CITY.phong(color), 0, 0.1, 0, m); if (fragile) CITY.box(0.3, 0.2, 0.02, new THREE.MeshBasicMaterial({ color: 0xff3030 }), 0, 0, 0.27, m); }
    else if (kind === 'bag') { m = new THREE.Group(); CITY.box(0.5, 0.4, 0.35, CITY.phong(0xe8590c), 0, 0, 0, m); CITY.box(0.4, 0.12, 0.02, new THREE.MeshBasicMaterial({ color: 0xffffff }), 0, 0.05, 0.18, m); }
    else if (kind === 'trash') { m = new THREE.Mesh(new THREE.DodecahedronGeometry(0.3, 0), CITY.phong(0x333333)); }
    m.position.set(0, 1.15, 0.45); P.ch.add(m); P.carryMesh = m;
  };
  // 탈것
  P.setVehicle = (id) => {
    if (P.vmesh) { P.obj.remove(P.vmesh); P.vmesh = null; }
    P.vehicle = id ? HOMES.vget(id) : null; P.ch.visible = true; P.ch.position.set(0, 0, 0); P.ch.rotation.set(0, 0, 0);
    if (!id) return;
    let m;
    if (id === 'bike') { m = new THREE.Group(); for (const z of [-0.55, 0.55]) { const w = new THREE.Mesh(new THREE.TorusGeometry(0.33, 0.04, 6, 16), CITY.phong(0x222222)); w.position.set(0, 0.36, z); w.rotation.y = Math.PI / 2; m.add(w); } CITY.box(0.05, 0.05, 1.1, CITY.phong(0x2b8a3e), 0, 0.65, 0, m); CITY.box(0.05, 0.5, 0.05, CITY.phong(0x2b8a3e), 0, 0.55, -0.2, m); CITY.box(0.5, 0.05, 0.05, CITY.phong(0x333333), 0, 1.0, 0.5, m); CITY.box(0.2, 0.06, 0.3, CITY.phong(0x222222), 0, 0.85, -0.2, m); P.ch.position.set(0, 0.0, -0.15); }
    else if (id === 'kick') { m = new THREE.Group(); CITY.box(0.2, 0.08, 1.0, CITY.phong(0x222222), 0, 0.15, 0, m); CITY.box(0.05, 1.0, 0.05, CITY.phong(0x888888), 0, 0.65, 0.45, m); CITY.box(0.5, 0.05, 0.05, CITY.phong(0x333333), 0, 1.15, 0.45, m); for (const z of [-0.45, 0.45]) { const w = CITY.cyl(0.1, 0.1, 0.08, 10, CITY.phong(0x111111), 0, 0.1, z, m); w.rotation.z = Math.PI / 2; } P.ch.position.set(0, 0.2, -0.1); }
    else { m = NPCS.buildCar({ car: 0x9ad0f5, suv: 0x5a6a4a, sports: 0xe03131 }[id], id === 'car' ? 'car' : id); P.ch.visible = id !== 'car' && id !== 'suv' && id !== 'sports' ? true : false; }
    P.obj.add(m); P.vmesh = m;
  };
  P.toggleVehicle = () => {
    if (G.area !== 'city') return UI.toast('🚫', '실내에서는 못 타요');
    if (P.vehicle) { P.setVehicle(null); return; }
    if (!S.vehicles.length) return UI.toast('🚲', '탈것이 없어요. 휴대폰 「차량」 앱에서 살 수 있어요');
    if (G.carry === 'parcel' || G.carry === 'box') return UI.toast('📦', '상자를 들고는 못 타요');
    const best = S.vehicle && S.vehicles.includes(S.vehicle) ? S.vehicle : S.vehicles[S.vehicles.length - 1];
    P.setVehicle(best); UI.toast(P.vehicle.emoji, `${P.vehicle.name} 탑승! (F로 내리기)`);
  };
  // ---------- 입력 ----------
  P.bindInput = (canvas) => {
    addEventListener('keydown', (e) => {
      if (e.target && e.target.tagName === 'INPUT') return;
      keys[e.code] = true;
      if (e.code === 'Tab') { e.preventDefault(); UI.togglePhone(); }
      if (G.modalOpen) { if (e.code === 'Escape') UI.closeModal(); return; }
      if (e.code === 'KeyP') UI.togglePhone();
      if (e.code === 'KeyM') UI.openApp('map', true);
      if (e.code === 'Escape' && G.phoneOpen) UI.togglePhone();
      if (G.phoneOpen) return;
      if (e.code === 'KeyE' && !e.repeat) { holdE = true; P.pressE(); }
      if (e.code === 'KeyF' && !e.repeat) P.toggleVehicle();
    });
    addEventListener('keyup', (e) => { keys[e.code] = false; if (e.code === 'KeyE') holdE = false; });
    addEventListener('blur', () => { for (const k in keys) keys[k] = false; holdE = false; });
    let drag = null;
    canvas.addEventListener('pointerdown', (e) => { if (e.pointerType === 'touch' && e.clientX < innerWidth * 0.4 && e.clientY > innerHeight * 0.45) return; drag = { id: e.pointerId, x: e.clientX, y: e.clientY }; canvas.setPointerCapture(e.pointerId); });
    canvas.addEventListener('pointermove', (e) => { if (!drag || drag.id !== e.pointerId) return; P.camYaw -= (e.clientX - drag.x) * 0.006; P.camPitch = clamp(P.camPitch + (e.clientY - drag.y) * 0.004, 0.08, 1.35); drag.x = e.clientX; drag.y = e.clientY; });
    canvas.addEventListener('pointerup', () => (drag = null)); canvas.addEventListener('pointercancel', () => (drag = null));
    canvas.addEventListener('wheel', (e) => { P.camDist = clamp(P.camDist + Math.sign(e.deltaY) * 1.2, 4, 26); }, { passive: true });
    // 터치
    const st = $('stick'), knob = st.querySelector('i');
    let sid = null;
    st.addEventListener('pointerdown', (e) => { sid = e.pointerId; st.setPointerCapture(sid); stick.on = true; upd(e); });
    st.addEventListener('pointermove', (e) => { if (e.pointerId === sid) upd(e); });
    const end = () => { sid = null; stick.on = false; stick.x = stick.y = 0; knob.style.transform = ''; };
    st.addEventListener('pointerup', end); st.addEventListener('pointercancel', end);
    function upd(e) { const r = st.getBoundingClientRect(); let x = (e.clientX - r.left - r.width / 2) / (r.width / 2), y = (e.clientY - r.top - r.height / 2) / (r.height / 2); const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; } stick.x = x; stick.y = y; knob.style.transform = `translate(${x * 40}px,${y * 40}px)`; }
    const tE = $('tE');
    tE.addEventListener('pointerdown', (e) => { e.preventDefault(); holdE = true; P.pressE(); }); tE.addEventListener('pointerup', () => (holdE = false)); tE.addEventListener('pointerleave', () => (holdE = false));
    $('tF').addEventListener('click', () => P.toggleVehicle());
    $('tR').addEventListener('pointerdown', () => { runTouch = !runTouch; $('tR').style.background = runTouch ? '#ffe06688' : ''; });
    if (matchMedia('(pointer:coarse)').matches) { $('touch').classList.remove('hidden'); P.camDist = 11; }
  };
  // ---------- 상호작용 ----------
  function candidates() {
    const p = P.obj.position, out = [];
    for (const it of G.interacts) { if (it.area !== G.area || (it.cond && !it.cond())) continue; const d = Math.hypot(it.x - p.x, it.z - p.z); if (d < it.r) out.push([d, it]); }
    for (const it of JOBS.interactsNow()) { if ((it.area || 'city') !== G.area) continue; const d = Math.hypot(it.x - p.x, it.z - p.z); if (d < it.r) out.push([d - 0.5, it]); }
    if (G.area === 'city' && !P.vehicle) { const n = NPCS.nearest(p.x, p.z, 1.8); if (n && n.talk <= 0) out.push([9, { npc: n, label: () => '시민과 대화하기', act: () => NPCS.talk(n) }]); }
    out.sort((a, b) => a[0] - b[0]);
    return out.length ? out[0][1] : null;
  }
  let cur = null;
  P.pressE = () => { if (!cur || G.modalOpen || G.phoneOpen) return; if (cur.hold) { holdTarget = cur; holdT = 0; return; } cur.act(); WORLD.sfx('click'); };
  P.updateInteract = (dt) => {
    cur = G.modalOpen || G.phoneOpen ? null : candidates();
    const pr = $('prompt');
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
    if (!G.modalOpen && !G.phoneOpen) {
      if (keys.KeyW || keys.ArrowUp) iz -= 1; if (keys.KeyS || keys.ArrowDown) iz += 1;
      if (keys.KeyA || keys.ArrowLeft) ix -= 1; if (keys.KeyD || keys.ArrowRight) ix += 1;
      if (stick.on) { ix += stick.x; iz += stick.y; }
    }
    const len = Math.hypot(ix, iz); if (len > 1) { ix /= len; iz /= len; }
    const p = P.obj.position;
    const run = keys.ShiftLeft || keys.ShiftRight || runTouch;
    if (P.vehicle && P.vehicle.speed >= 20) {
      // 자동차: W 가속 · A/D 핸들
      const fwd = -iz, steer = ix;
      const maxS = P.vehicle.speed * (run ? 1.25 : 1);
      P.speed = lerp(P.speed, fwd * maxS, Math.min(1, dt * (fwd ? 1.4 : 2.2)));
      if (Math.abs(P.speed) > 0.5) P.yaw -= steer * dt * 1.9 * Math.sign(P.speed) * Math.min(1, Math.abs(P.speed) / 8);
      move(Math.sin(P.yaw) * P.speed * dt, Math.cos(P.yaw) * P.speed * dt, 1.0);
      P.camYaw = lerp(P.camYaw, P.yaw + Math.PI, Math.min(1, dt * 2.2));
      P.obj.rotation.y = P.yaw;
    } else {
      const base = P.vehicle ? P.vehicle.speed : 4.6;
      const sp = (run ? (P.vehicle ? 1.3 : 1.75) : 1) * base;
      const target = len > 0.05 ? sp * Math.min(1, len) : 0;
      P.speed = lerp(P.speed, target, Math.min(1, dt * 10));
      if (len > 0.05) {
        const ang = Math.atan2(ix, iz) + P.camYaw;
        const want = ang;
        let d = want - P.yaw; while (d > Math.PI) d -= Math.PI * 2; while (d < -Math.PI) d += Math.PI * 2;
        P.yaw += d * Math.min(1, dt * 12);
        move(Math.sin(want) * P.speed * dt, Math.cos(want) * P.speed * dt, P.vehicle ? 0.6 : 0.35);
      }
      P.obj.rotation.y = P.yaw;
    }
    p.y = G.area === 'city' ? CITY.groundY(p.x, p.z) : 0;
    if (P.vehicle && P.vehicle.speed < 20) { CHAR.animate(P.ch, dt, 0, {}); P.ch.userData.c.legs[0].rotation.x = Math.sin(G.t * P.speed) * 0.6 * (P.vehicle.id === 'bike' ? 1 : 0); P.ch.userData.c.legs[1].rotation.x = -P.ch.userData.c.legs[0].rotation.x; for (const a of P.ch.userData.c.arms) a.rotation.x = -1.1; if (P.vmesh) P.vmesh.rotation.z = 0; }
    else if (!P.vehicle) CHAR.animate(P.ch, dt, P.speed < 0.3 ? 0 : P.speed < 6 ? 1 : 2, { carry: !!G.carry, work: P.working() });
    P.updateInteract(dt);
  };
  P.updateCamera = (dt) => {
    const cam = G.camera, p = P.obj.position;
    const inside = G.area !== 'city';
    const dist = inside ? Math.min(P.camDist, 7.5) : P.vehicle && P.vehicle.speed >= 20 ? Math.max(P.camDist, 11) : P.camDist;
    const pitch = inside ? Math.max(P.camPitch, 0.75) : P.camPitch;
    const tx = p.x, ty = p.y + 1.6, tz = p.z;
    const want = V3(tx + Math.sin(P.camYaw) * Math.cos(pitch) * dist, ty + Math.sin(pitch) * dist, tz + Math.cos(P.camYaw) * Math.cos(pitch) * dist);
    if (!inside) { // 건물 뒤로 카메라가 들어가지 않게
      for (let k = 1; k <= 10; k++) { const t = k / 10; const x = lerp(tx, want.x, t), z = lerp(tz, want.z, t), y = lerp(ty, want.y, t); for (const c of G.colliders) if (c.area === 'city' && x > c.x0 && x < c.x1 && z > c.z0 && z < c.z1 && y < 60 && (c.x1 - c.x0) > 3) { want.set(lerp(tx, want.x, t - 0.12), Math.max(y, ty), lerp(tz, want.z, t - 0.12)); k = 99; break; } }
    }
    cam.position.lerp(want, Math.min(1, dt * 10));
    cam.lookAt(tx, ty, tz);
    if (inside) { const r = INT.R[G.area]; if (r) for (const w of r.walls) { const cx = cam.position.x - r.ox, cz = cam.position.z; w.m.visible = !((w.nx && cx * w.nx > Math.abs(w.x)) || (w.nz && cz * w.nz > Math.abs(w.z))); } }
  };
  return P;
})();
