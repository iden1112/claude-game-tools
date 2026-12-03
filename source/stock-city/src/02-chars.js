// ===================== 캐릭터 (긴 머리통 + 툭 튀어나온 눈의 저폴리 사람) =====================
const CHAR = (() => {
  const mats = {};
  const mat = (c) => mats[c] || (mats[c] = new THREE.MeshPhongMaterial({ color: c, flatShading: true, shininess: 6 }));
  const eyeWhite = new THREE.MeshPhongMaterial({ color: 0xfbfbf4, shininess: 60 });
  const pupilMat = new THREE.MeshBasicMaterial({ color: 0x111111 });
  const G_ = {
    sph: new THREE.SphereGeometry(1, 8, 6),
    eye: new THREE.SphereGeometry(1, 12, 10),
    cyl: new THREE.CylinderGeometry(1, 1, 1, 7),
    torso: new THREE.CylinderGeometry(0.9, 1, 1, 8),
    box: new THREE.BoxGeometry(1, 1, 1),
    head: (() => { const g = new THREE.SphereGeometry(1, 9, 8); const p = g.attributes.position; // 위가 좁고 턱이 긴 땅콩형 머리
      for (let i = 0; i < p.count; i++) { const y = p.getY(i); const k = y > 0 ? 1 - y * 0.18 : 1 - (-y) * 0.12; p.setX(i, p.getX(i) * k); p.setZ(i, p.getZ(i) * k); }
      g.computeVertexNormals(); return g; })(),
  };
  const SKINS = [0xe8b48c, 0xd9a07a, 0xc68a62, 0x9c6644, 0xf1c9a5, 0xe0a982];
  const HAIRS = [0x2a1d14, 0x5a3a22, 0xe9cf73, 0x1a1a1a, 0x8a4b2a, 0xb0b0b0];
  const SHIRTS = [0x3a5ba8, 0xc23b3b, 0x2f7d4f, 0x7c4bb0, 0xe0a030, 0xffffff, 0x333a44, 0x4bb0c8, 0xd96aa0, 0x8b5a2b];
  const PANTS = [0x2b3550, 0x3a3a3a, 0x6b5a45, 0x24324a, 0x4a4f5a, 0x7a6248];
  function part(geo, color, sx, sy, sz, x, y, z, parent, m) {
    const o = new THREE.Mesh(geo, m || mat(color)); o.scale.set(sx, sy, sz); o.position.set(x, y, z); o.castShadow = true; parent.add(o); return o;
  }
  function make(o = {}) {
    const skin = o.skin != null ? o.skin : pick(SKINS);
    const shirt = o.shirt != null ? o.shirt : pick(SHIRTS);
    const pants = o.pants != null ? o.pants : pick(PANTS);
    const hairC = o.hairColor != null ? o.hairColor : pick(HAIRS);
    const hair = o.hair || pick(['none', 'short', 'short', 'long', 'cap', 'bald', 'band', 'beanie']);
    const outfit = o.outfit || pick(['tee', 'tee', 'tank', 'apron', 'jacket', 'vest']);
    const root = new THREE.Group();
    const body = new THREE.Group(); root.add(body);
    // 다리
    const legs = [];
    for (const s of [-1, 1]) {
      const leg = new THREE.Group(); leg.position.set(s * 0.1, 0.82, 0); body.add(leg);
      part(G_.cyl, pants, 0.075, 0.74, 0.075, 0, -0.37, 0, leg);
      part(G_.box, o.shoes || 0x2a2a2a, 0.13, 0.08, 0.24, 0, -0.78, 0.04, leg);
      legs.push(leg);
    }
    // 몸통
    const torso = new THREE.Group(); torso.position.y = 0.8; body.add(torso);
    const tm = part(G_.torso, outfit === 'tank' ? shirt : shirt, 0.2, 0.62, 0.15, 0, 0.31, 0, torso);
    part(G_.cyl, pants, 0.19, 0.1, 0.145, 0, 0.02, 0, torso); // 벨트선
    if (outfit === 'apron') {
      const ac = o.outfitColor || pick([0xe8741c, 0x2f6fb0, 0x6a8f3a]);
      part(G_.box, ac, 0.32, 0.62, 0.03, 0, 0.18, 0.15, torso);
      part(G_.box, ac, 0.04, 0.3, 0.03, -0.11, 0.55, 0.13, torso); part(G_.box, ac, 0.04, 0.3, 0.03, 0.11, 0.55, 0.13, torso);
    } else if (outfit === 'vest') {
      const vc = o.outfitColor || pick([0xf0c040, 0x445566, 0x8a3a3a]);
      part(G_.box, vc, 0.14, 0.5, 0.31, -0.11, 0.33, 0, torso); part(G_.box, vc, 0.14, 0.5, 0.31, 0.11, 0.33, 0, torso);
    } else if (outfit === 'jacket') {
      const jc = o.outfitColor || pick([0x22252b, 0x5a4636, 0x2b4a3a, 0x6a2a2a]);
      tm.material = mat(jc);
      part(G_.box, shirt, 0.1, 0.5, 0.02, 0, 0.32, 0.148, torso);
    }
    // 팔
    const arms = [];
    const sleeve = outfit === 'tank' ? skin : (outfit === 'jacket' ? (tm.material.color.getHex()) : shirt);
    for (const s of [-1, 1]) {
      const arm = new THREE.Group(); arm.position.set(s * 0.25, 1.36, 0); body.add(arm);
      part(G_.cyl, sleeve, 0.058, 0.3, 0.058, 0, -0.15, 0, arm);
      part(G_.cyl, skin, 0.05, 0.34, 0.05, 0, -0.45, 0, arm);
      part(G_.sph, skin, 0.06, 0.07, 0.06, 0, -0.65, 0, arm);
      arm.rotation.z = s * 0.08;
      arms.push(arm);
    }
    // 목 + 머리
    part(G_.cyl, skin, 0.06, 0.26, 0.06, 0, 1.5, 0, body);
    const head = new THREE.Group(); head.position.y = 1.58; body.add(head);
    part(G_.head, skin, 0.155, 0.235, 0.165, 0, 0.21, 0, head);
    part(G_.sph, skin, 0.035, 0.045, 0.025, -0.155, 0.2, 0, head); part(G_.sph, skin, 0.035, 0.045, 0.025, 0.155, 0.2, 0, head);
    const nose = part(G_.sph, new THREE.Color(skin).multiplyScalar(0.92).getHex(), 0.03, 0.045, 0.04, 0, 0.18, 0.16, head);
    part(G_.box, 0x5a2a22, 0.075, 0.012, 0.01, 0, 0.09, 0.15, head);
    // 툭 튀어나온 눈
    const pupils = [];
    const big = o.eyes || rand(0.062, 0.078);
    for (const s of [-1, 1]) {
      const e = part(G_.eye, 0, big, big, big, s * 0.066, 0.27, 0.125, head, eyeWhite); e.castShadow = false;
      const pu = part(G_.eye, 0, big * 0.33, big * 0.33, big * 0.2, s * 0.066 + rand(-0.012, 0.012), 0.27 + rand(-0.012, 0.012), 0.125 + big * 0.95, head, pupilMat); pu.castShadow = false;
      pu.userData.base = pu.position.clone(); pupils.push(pu);
    }
    part(G_.box, new THREE.Color(hair === 'bald' || hair === 'none' ? skin : hairC).multiplyScalar(0.8).getHex(), 0.05, 0.012, 0.012, -0.066, 0.355, 0.14, head);
    part(G_.box, new THREE.Color(hair === 'bald' || hair === 'none' ? skin : hairC).multiplyScalar(0.8).getHex(), 0.05, 0.012, 0.012, 0.066, 0.355, 0.14, head);
    // 머리카락
    if (hair === 'short') part(G_.sph, hairC, 0.158, 0.13, 0.168, 0, 0.32, -0.01, head);
    else if (hair === 'long' || hair === 'band') {
      part(G_.sph, hairC, 0.165, 0.14, 0.175, 0, 0.32, -0.015, head);
      part(G_.box, hairC, 0.3, 0.42, 0.1, 0, 0.12, -0.09, head);
      if (hair === 'band') { const b = part(G_.cyl, 0xd03040, 0.163, 0.04, 0.172, 0, 0.36, -0.005, head); b.rotation.x = -0.15; }
    } else if (hair === 'cap') {
      const cc = o.hatColor || pick([0xc23b3b, 0x2f5fa0, 0x2f7d4f, 0x222222, 0xe0a030]);
      part(G_.sph, cc, 0.162, 0.12, 0.172, 0, 0.34, 0, head);
      part(G_.box, cc, 0.22, 0.02, 0.16, 0, 0.33, 0.17, head);
    } else if (hair === 'beanie') part(G_.sph, o.hatColor || pick([0x3a6ea5, 0x7a3a8a, 0xa03030]), 0.165, 0.16, 0.175, 0, 0.35, 0, head);
    else if (hair === 'none') part(G_.sph, new THREE.Color(skin).multiplyScalar(0.82).getHex(), 0.153, 0.1, 0.162, 0, 0.36, -0.02, head);
    if (o.beard || (Math.random() < 0.15 && o.beard !== false)) part(G_.sph, hairC, 0.11, 0.07, 0.07, 0, 0.06, 0.1, head);
    if (o.glasses) { for (const s of [-1, 1]) { const r = new THREE.Mesh(new THREE.TorusGeometry(0.045, 0.008, 4, 10), mat(0x111111)); r.position.set(s * 0.066, 0.27, 0.2); head.add(r); } }
    root.scale.setScalar(o.scale || rand(0.86, 0.96));
    root.userData.c = { legs, arms, head, body, pupils, phase: Math.random() * 6, blink: rand(1, 4), carry: 0, wave: 0, sit: 0 };
    return root;
  }
  // speed: 0 정지, 1 걷기, 2 뛰기
  function animate(ch, dt, speed, opt) {
    const c = ch.userData.c; if (!c) return;
    const amp = speed <= 0 ? 0 : speed < 1.5 ? 0.55 : 0.9;
    c.phase += dt * (speed <= 0 ? 0 : speed < 1.5 ? 7 : 11);
    const s = Math.sin(c.phase);
    c.legs[0].rotation.x = s * amp; c.legs[1].rotation.x = -s * amp;
    c.body.position.y = amp ? Math.abs(Math.cos(c.phase)) * 0.04 * amp : Math.sin(G.t * 2 + c.phase) * 0.008;
    const carry = opt && opt.carry; c.carry = lerp(c.carry, carry ? 1 : 0, Math.min(1, dt * 8));
    let wave = opt && opt.wave; c.wave = lerp(c.wave, wave ? 1 : 0, Math.min(1, dt * 6));
    const work = opt && opt.work;
    for (let i = 0; i < 2; i++) {
      const a = c.arms[i], sw = (i ? s : -s) * amp * 0.8;
      a.rotation.x = lerp(sw, -1.25, c.carry);
      if (work) a.rotation.x = -0.9 + Math.sin(G.t * 14 + i * 3) * 0.5;
      a.rotation.z = (i ? 1 : -1) * (0.08 + c.carry * 0.05);
    }
    if (c.wave > 0.01) { c.arms[1].rotation.z = lerp(c.arms[1].rotation.z, 2.6 + Math.sin(G.t * 12) * 0.35, c.wave); c.arms[1].rotation.x *= 1 - c.wave; }
    c.head.rotation.z = Math.sin(c.phase * 0.5) * 0.04 * amp;
    // 눈알이 가끔 데굴
    c.blink -= dt;
    if (c.blink < 0) { c.blink = rand(0.6, 3); for (const p of c.pupils) { p.position.x = p.userData.base.x + rand(-0.015, 0.015); p.position.y = p.userData.base.y + rand(-0.015, 0.015); } }
  }
  return { make, animate, mat };
})();
