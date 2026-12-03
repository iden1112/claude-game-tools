// ================= 기사 모델과 동작 =================
// 모델은 +Z 를 바라봐요. 오른쪽 = -X. 팔은 어깨 → 손 위치로 2관절 IK 로 맞춰요.
const KN = { shR: V3(-0.27, 1.47, 0), shL: V3(0.27, 1.47, 0), upper: 0.31, fore: 0.31 };
const ARMOR = cmat(0x9aa0a8, { shininess: 70, specular: 0x777777 });
const ARMOR_D = cmat(0x5e636b, { shininess: 50 });
const CHAIN = cmat(0x6c7078, { shininess: 20 });
const BLACK = cmat(0x111111);
const BOOT = cmat(0x3a2a1c);
const POTION = new THREE.MeshPhongMaterial({ color: 0xff3a4e, emissive: 0x551018, shininess: 90, transparent: true, opacity: 0.9 });
const unitCyl = (r1, r2, s = 7) => { const g = new THREE.CylinderGeometry(r1, r2, 1, s); g.translate(0, 0.5, 0); return g; };
const G_UP = unitCyl(0.075, 0.062), G_FO = unitCyl(0.06, 0.05);

function buildKnight(color, helm = 0) {
  const root = new THREE.Group();
  const body = new THREE.Group(); root.add(body);
  const tab = cmat(color);
  const add = (p, geo, m, x, y, z) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.castShadow = true; p.add(o); return o; };
  // 다리
  const legs = [];
  [1, -1].forEach((s) => {
    const hip = new THREE.Group(); hip.position.set(0.12 * s, 0.92, 0); body.add(hip);
    add(hip, new THREE.BoxGeometry(0.17, 0.46, 0.19), CHAIN, 0, -0.22, 0);
    add(hip, new THREE.BoxGeometry(0.15, 0.2, 0.06), ARMOR, 0, -0.18, 0.1);
    const knee = new THREE.Group(); knee.position.set(0, -0.45, 0); hip.add(knee);
    add(knee, new THREE.SphereGeometry(0.075, 8, 6), ARMOR, 0, 0, 0.04);
    add(knee, new THREE.BoxGeometry(0.15, 0.38, 0.17), ARMOR, 0, -0.2, 0);
    add(knee, new THREE.BoxGeometry(0.16, 0.1, 0.3), BOOT, 0, -0.42, 0.05);
    legs.push({ hip, knee });
  });
  // 몸통
  const torso = new THREE.Group(); torso.position.y = 0.92; body.add(torso);
  add(torso, new THREE.BoxGeometry(0.46, 0.32, 0.27), CHAIN, 0, 0.1, 0);
  add(torso, new THREE.BoxGeometry(0.5, 0.36, 0.3), ARMOR, 0, 0.36, 0);
  add(torso, new THREE.BoxGeometry(0.42, 0.62, 0.02), tab, 0, 0.22, 0.165); // 겉옷 앞
  add(torso, new THREE.BoxGeometry(0.42, 0.62, 0.02), tab, 0, 0.22, -0.165);
  add(torso, new THREE.BoxGeometry(0.5, 0.06, 0.32), BOOT, 0, 0.02, 0); // 허리띠
  add(torso, new THREE.BoxGeometry(0.08, 0.06, 0.03), WM.gold, 0, 0.02, 0.17);
  // 가슴의 문장(십자)
  add(torso, new THREE.BoxGeometry(0.05, 0.22, 0.01), cmat(0xf2e6c8), 0, 0.33, 0.178);
  add(torso, new THREE.BoxGeometry(0.17, 0.05, 0.01), cmat(0xf2e6c8), 0, 0.36, 0.178);
  // 어깨 보호대
  [1, -1].forEach((s) => { const p = add(torso, new THREE.SphereGeometry(0.13, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2), ARMOR, 0.28 * s, 0.52, 0); p.scale.set(1, 0.8, 1.1); });
  // 머리 (투구)
  const head = new THREE.Group(); head.position.set(0, 1.6, 0); body.add(head);
  if (helm === 1) { // 둥근 투구
    add(head, new THREE.SphereGeometry(0.17, 12, 8), ARMOR, 0, 0.05, 0);
    add(head, new THREE.BoxGeometry(0.2, 0.045, 0.06), BLACK, 0, 0.06, 0.145);
    add(head, new THREE.BoxGeometry(0.03, 0.16, 0.04), ARMOR_D, 0, 0.0, 0.17);
  } else {
    add(head, new THREE.CylinderGeometry(0.15, 0.15, 0.3, 12), ARMOR, 0, 0.04, 0);
    add(head, new THREE.CylinderGeometry(0.155, 0.15, 0.06, 12), ARMOR_D, 0, 0.2, 0);
    add(head, new THREE.BoxGeometry(0.22, 0.03, 0.05), BLACK, 0, 0.08, 0.135);
    add(head, new THREE.BoxGeometry(0.03, 0.14, 0.02), ARMOR_D, 0, 0.02, 0.152);
    for (let i = 0; i < 4; i++) add(head, new THREE.BoxGeometry(0.012, 0.012, 0.02), BLACK, 0.04 * (i % 2 ? 1 : -1), -0.02 - Math.floor(i / 2) * 0.04, 0.15);
  }
  const plume = add(head, new THREE.ConeGeometry(0.06, 0.32, 6), tab, 0, 0.36, -0.04); plume.rotation.x = -0.5;
  // 팔
  const arm = (shoulder) => {
    const up = add(body, G_UP, ARMOR, 0, 0, 0), fo = add(body, G_FO, ARMOR, 0, 0, 0);
    const elbow = add(body, new THREE.SphereGeometry(0.065, 8, 6), ARMOR_D, 0, 0, 0);
    const hand = add(body, new THREE.BoxGeometry(0.09, 0.1, 0.1), ARMOR_D, 0, 0, 0);
    return { sh: shoulder, up, fo, elbow, hand };
  };
  const armR = arm(KN.shR), armL = arm(KN.shL);
  const wHold = new THREE.Group(); body.add(wHold);
  const potion = new THREE.Group(); body.add(potion);
  add(potion, new THREE.SphereGeometry(0.06, 10, 8), POTION, 0, 0.05, 0);
  add(potion, new THREE.CylinderGeometry(0.02, 0.025, 0.07, 6), cmat(0xccddee, { transparent: true, opacity: 0.7 }), 0, 0.12, 0);
  add(potion, new THREE.CylinderGeometry(0.022, 0.022, 0.025, 6), WM.wood, 0, 0.165, 0);
  potion.visible = false;
  root.userData = { body, torso, head, legs, armR, armL, wHold, potion, weapon: null, wid: '', tab, walk: 0 };
  return root;
}
function setKnightWeapon(k, wid) {
  const u = k.userData; if (u.wid === wid) return;
  if (u.weapon) u.wHold.remove(u.weapon);
  u.weapon = buildWeapon(wid); u.wHold.add(u.weapon); u.wid = wid;
}

// 2관절 IK: 어깨 S 에서 손 T 까지, 팔꿈치는 pole 쪽으로
const _t = { d: V3(), p: V3(), e: V3(), q: new THREE.Quaternion(), y: V3(0, 1, 0) };
function placeSeg(m, a, b) {
  _t.d.subVectors(b, a); const L = _t.d.length(); if (L < 1e-4) return;
  m.position.copy(a); m.quaternion.setFromUnitVectors(_t.y, _t.d.multiplyScalar(1 / L)); m.scale.set(1, L, 1);
}
function solveArm(arm, target, pole) {
  const S = arm.sh, a = KN.upper, b = KN.fore;
  const d = V3().subVectors(target, S); let L = d.length();
  const maxL = a + b - 0.005; if (L > maxL) { d.multiplyScalar(maxL / L); L = maxL; }
  const T = V3().addVectors(S, d); d.normalize();
  const cosA = clamp((a * a + L * L - b * b) / (2 * a * L), -1, 1), sinA = Math.sqrt(1 - cosA * cosA);
  const p = pole.clone().sub(d.clone().multiplyScalar(pole.dot(d))).normalize();
  const E = V3().copy(S).addScaledVector(d, a * cosA).addScaledVector(p, a * sinA);
  placeSeg(arm.up, S, E); placeSeg(arm.fo, E, T);
  arm.elbow.position.copy(E); arm.hand.position.copy(T); arm.hand.quaternion.copy(arm.fo.quaternion);
}
// 무기 방향: 날 방향 b, 날 쪽(진행 방향) e
const _m4 = new THREE.Matrix4();
function weaponQuat(b, mode, out) {
  let e;
  if (mode === 'L') e = V3(-b.z, 0, b.x); else if (mode === 'R') e = V3(b.z, 0, -b.x);
  else if (mode === 'O') e = V3(0, -b.z, b.y); else if (mode === 'B') e = V3(0, 1, 0); else e = V3(0, 1, 0.001);
  e.sub(b.clone().multiplyScalar(e.dot(b))); if (e.lengthSq() < 1e-4) e.set(0, 0, 1).sub(b.clone().multiplyScalar(b.z)); e.normalize();
  const x = V3().crossVectors(b, e).normalize();
  _m4.makeBasis(x, b, e); return out.setFromRotationMatrix(_m4);
}

// ---------- 자세 (g = 오른손 위치, d = 날 방향, m = 날 쪽 계산법) ----------
const P = (g, d, m = 'U') => ({ g: V3(...g), d: V3(...d).normalize(), m });
const POSE = {
  idle: P([-0.22, 1.0, 0.32], [0.05, 0.75, 0.65], 'O'),
  idleH: P([-0.12, 0.98, 0.3], [0.1, 0.8, 0.55], 'O'),
  block: P([-0.08, 1.28, 0.42], [1, 0.3, 0.05], 'B'),
  run: P([-0.28, 0.98, 0.18], [0.0, 0.85, 0.5], 'O'),
  parry: P([0.02, 1.4, 0.48], [0.25, 0.95, 0.15], 'B'),
  stun: P([-0.34, 0.85, 0.12], [-0.2, -0.3, 0.6], 'U'),
  drink: P([-0.34, 0.92, 0.12], [-0.1, -0.5, 0.6], 'U'),
  dead: P([-0.3, 0.8, 0.1], [0, -1, 0.2], 'U'),
  // 공격: 들어올림(w) → 휘두르는 중간(m) → 끝(e)
  L: { w: P([0.36, 1.5, 0.02], [0.55, 0.65, -0.5], 'L'), m: P([0.02, 1.25, 0.58], [0, 0.12, 1], 'L'), e: P([-0.42, 1.1, 0.25], [-0.85, 0.05, 0.4], 'L') },
  R: { w: P([-0.42, 1.5, -0.02], [-0.55, 0.65, -0.5], 'R'), m: P([-0.02, 1.25, 0.58], [0, 0.12, 1], 'R'), e: P([0.38, 1.1, 0.25], [0.85, 0.05, 0.4], 'R') },
  O: { w: P([-0.12, 1.78, -0.02], [0.02, 0.45, -0.88], 'O'), m: P([-0.05, 1.55, 0.5], [0, 0.65, 0.76], 'O'), e: P([-0.05, 0.92, 0.55], [0, -0.55, 0.83], 'O') },
  S: { w: P([-0.24, 1.18, -0.22], [0.03, 0.08, 1], 'S'), m: P([-0.08, 1.26, 0.6], [0, 0.04, 1], 'S'), e: P([-0.06, 1.25, 0.7], [0, 0.02, 1], 'S') },
};
const _pa = { g: V3(), d: V3(), m: 'U' };
function mixPose(a, b, t, out = _pa) { out.g.lerpVectors(a.g, b.g, t); out.d.lerpVectors(a.d, b.d, t).normalize(); out.m = t < 0.5 ? a.m : b.m; return out; }
const ease = (t) => t * t * (3 - 2 * t);
const easeOut = (t) => 1 - (1 - t) * (1 - t);

// 매 프레임: 행동 상태로 자세를 정하고 팔·무기·다리를 맞춰요
const _gq = new THREE.Quaternion();
function animateKnight(a, dt, t) {
  const k = a.model, u = k.userData, w = W(a.wid);
  // 목표 자세
  let pose; const sw = a.swing, tt = now();
  if (!a.alive) pose = POSE.dead;
  else if (a.stunUntil > tt) pose = POSE.stun;
  else if (sw && !sw.cancel) {
    const el = tt - sw.t0, wu = w.wu, rel = RELEASE_T, M = POSE[sw.dir];
    if (el < wu) { const q = easeOut(clamp(el / (wu * 0.7), 0, 1)); pose = mixPose(a.curPose || POSE.idle, M.w, q); }
    else if (el < wu + rel) { const q = (el - wu) / rel; pose = q < 0.5 ? mixPose(M.w, M.m, ease(q * 2)) : mixPose(M.m, M.e, ease(q * 2 - 1)); }
    else { const q = clamp((el - wu - rel) / (w.rec), 0, 1); pose = mixPose(M.e, POSE.idle, ease(q)); }
  } else if (a.parryAnimUntil > tt) pose = POSE.parry;
  else if (a.drinkUntil > tt) pose = POSE.drink;
  else if (a.blocking) pose = POSE.block;
  else if (a.speedNow > 5.2) pose = POSE.run;
  else pose = twoHanded(w) ? POSE.idleH : POSE.idle;
  // 부드럽게 따라가기 (공격 중에는 바로)
  if (!a.curPose) a.curPose = { g: pose.g.clone(), d: pose.d.clone(), m: pose.m };
  const cp = a.curPose, follow = sw && !sw.cancel ? 1 : 1 - Math.exp(-dt * 16);
  cp.g.lerp(pose.g, follow); cp.d.lerp(pose.d, follow).normalize(); cp.m = pose.m;
  // 무기 위치·방향
  u.wHold.position.copy(cp.g); weaponQuat(cp.d, cp.m, u.wHold.quaternion);
  // 오른손 = 손잡이, 왼손 = 양손무기면 손잡이 아래, 아니면 자유
  solveArm(u.armR, cp.g, V3(-1, -0.7, -0.5));
  let lt;
  if (a.drinkUntil > tt && a.alive) { lt = V3(0.05, 1.55, 0.25); u.potion.visible = true; u.potion.position.copy(lt); u.potion.rotation.x = -1.6; }
  else {
    u.potion.visible = false;
    if (twoHanded(w)) lt = cp.g.clone().addScaledVector(cp.d, -0.17);
    else if (a.blocking) lt = cp.g.clone().addScaledVector(cp.d, 0.35 * Math.min(1, u.weapon.userData.len)).add(V3(0, 0.02, 0));
    else lt = V3(0.3, 1.02 + Math.sin(t * 2) * 0.01, 0.18);
  }
  solveArm(u.armL, lt, V3(1, -0.7, -0.5));
  // 다리 걷기
  const sp = a.speedNow || 0;
  u.walk += dt * (sp > 0.3 ? 2.2 + sp * 1.25 : 0);
  const amp = clamp(sp / 6, 0, 1) * 0.75;
  const air = !a.onGround;
  u.legs.forEach((L, i) => {
    const ph = u.walk + i * Math.PI;
    const target = air ? (i ? 0.5 : -0.25) : Math.sin(ph) * amp;
    L.hip.rotation.x = lerp(L.hip.rotation.x, target, 1 - Math.exp(-dt * 14));
    const kn = air ? 0.8 : Math.max(0, -Math.cos(ph)) * amp * 1.1 + (a.blocking ? 0.25 : 0.05);
    L.knee.rotation.x = lerp(L.knee.rotation.x, kn, 1 - Math.exp(-dt * 14));
  });
  // 몸 기울이기
  let lean = 0, roll = 0, drop = 0;
  if (!a.alive) { lean = 0; }
  else if (a.stunUntil > tt) { lean = -0.25 + Math.sin(t * 9) * 0.05; roll = Math.sin(t * 6) * 0.12; }
  else if (sw && !sw.cancel) { const el = tt - sw.t0; const dir = sw.dir; const q = clamp((el - w.wu) / RELEASE_T, 0, 1);
    if (el < w.wu) { lean = dir === 'O' ? -0.15 : 0; roll = dir === 'L' ? 0.12 : dir === 'R' ? -0.12 : 0; }
    else { lean = dir === 'O' || dir === 'S' ? 0.25 * Math.sin(q * Math.PI) + 0.08 : 0.08; roll = (dir === 'L' ? -0.15 : dir === 'R' ? 0.15 : 0) * Math.sin(q * Math.PI); }
  } else if (a.blocking) { lean = 0.08; drop = 0.05; }
  else lean = clamp(sp / 6, 0, 1) * 0.12;
  u.body.rotation.x = lerp(u.body.rotation.x, lean, 1 - Math.exp(-dt * 12));
  u.body.rotation.z = lerp(u.body.rotation.z, roll, 1 - Math.exp(-dt * 12));
  u.body.position.y = lerp(u.body.position.y, -drop, 1 - Math.exp(-dt * 12));
  u.head.rotation.x = clamp(-a.pitch * 0.5, -0.5, 0.5);
  // 죽음: 쓰러지기
  if (!a.alive) {
    a.deadT = (a.deadT || 0) + dt; const q = easeOut(clamp(a.deadT / 0.7, 0, 1));
    k.rotation.x = -q * Math.PI / 2 * 0.98; k.position.y = a.pos.y + q * 0.15;
  } else { k.rotation.x = 0; a.deadT = 0; }
  // 패링 표시용: 공격 준비 중일 때 무기 끝을 빨갛게
  if (a.glow) {
    const on = sw && !sw.cancel && tt - sw.t0 < w.wu;
    a.glow.visible = !!on;
    if (on) { const L = u.weapon.userData.len; a.glow.position.set(0, L * 0.82, 0); const p = (tt - sw.t0) / w.wu; a.glow.material.opacity = 0.35 + p * 0.55; a.glow.scale.setScalar(0.8 + p * 0.6 + Math.sin(t * 30) * 0.05); }
  }
}
// 무기 날 위의 점 (0..1) 의 월드 위치
function bladePoint(a, f, out = V3()) {
  const u = a.model.userData; const L = u.weapon ? u.weapon.userData.len : 1;
  out.set(0, L * f, 0); return u.wHold.localToWorld(out);
}
