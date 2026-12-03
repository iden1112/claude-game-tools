// ===================== 캐릭터 (병맛 저폴리 사람: 긴 머리통 · 데굴데굴 눈알 · 콧수염 · 일자눈썹) =====================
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
    head: (() => { const g = new THREE.SphereGeometry(1, 9, 8); const p = g.attributes.position;
      for (let i = 0; i < p.count; i++) { const y = p.getY(i); const k = y > 0 ? 1 - y * 0.18 : 1 - (-y) * 0.12; p.setX(i, p.getX(i) * k); p.setZ(i, p.getZ(i) * k); }
      g.computeVertexNormals(); return g; })(),
  };
  const SKINS = [0xe8b48c, 0xd9a07a, 0xc68a62, 0x9c6644, 0xf1c9a5, 0xe0a982, 0xb8d88a];
  const HAIRS = [0x2a1d14, 0x5a3a22, 0xe9cf73, 0x1a1a1a, 0x8a4b2a, 0xb0b0b0, 0xe05a9a, 0x3a8ad8];
  const SHIRTS = [0x3a5ba8, 0xc23b3b, 0x2f7d4f, 0x7c4bb0, 0xe0a030, 0xffffff, 0x333a44, 0x4bb0c8, 0xd96aa0, 0x8b5a2b, 0xff7a1a, 0x9be05a];
  const PANTS = [0x2b3550, 0x3a3a3a, 0x6b5a45, 0x24324a, 0x4a4f5a, 0x7a6248, 0xd04040];
  const C = { SKINS, HAIRS, SHIRTS, PANTS, HAIR_KINDS: ['none', 'short', 'long', 'cap', 'bald', 'band', 'beanie', 'mohawk', 'afro', 'bowl'], OUTFITS: ['tee', 'tank', 'apron', 'jacket', 'vest', 'suit'] };
  function part(geo, color, sx, sy, sz, x, y, z, parent, m) {
    const o = new THREE.Mesh(geo, m || mat(color)); o.scale.set(sx, sy, sz); o.position.set(x, y, z); o.castShadow = true; parent.add(o); return o;
  }
  const dark = (c, k) => new THREE.Color(c).multiplyScalar(k).getHex();
  function make(o = {}) {
    const R = Math.random;
    const skin = o.skin != null ? o.skin : pick(SKINS);
    const shirt = o.shirt != null ? o.shirt : pick(SHIRTS);
    const pants = o.pants != null ? o.pants : pick(PANTS);
    const hairC = o.hairColor != null ? o.hairColor : pick(HAIRS);
    const hair = o.hair || pick(['none', 'short', 'short', 'long', 'cap', 'bald', 'band', 'beanie', 'mohawk', 'afro', 'bowl']);
    const outfit = o.outfit || pick(['tee', 'tee', 'tank', 'apron', 'jacket', 'vest']);
    const headS = o.head != null ? o.head : (R() < 0.3 ? rand(1.15, 1.4) : rand(0.92, 1.1));   // 머리 크기 (병맛)
    const neck = o.neck != null ? o.neck : (R() < 0.2 ? rand(1.4, 2) : 1);                   // 목 길이
    const belly = o.belly != null ? o.belly : (R() < 0.25 ? rand(1.2, 1.55) : 1);            // 배
    const root = new THREE.Group();
    const body = new THREE.Group(); root.add(body);
    const legs = [];
    for (const s of [-1, 1]) {
      const leg = new THREE.Group(); leg.position.set(s * 0.1, 0.82, 0); body.add(leg);
      part(G_.cyl, pants, 0.075, 0.74, 0.075, 0, -0.37, 0, leg);
      part(G_.box, o.shoes || pick([0x2a2a2a, 0xffffff, 0xd03030, 0x6a4a2a]), 0.13, 0.08, 0.26, 0, -0.78, 0.05, leg);
      legs.push(leg);
    }
    const torso = new THREE.Group(); torso.position.y = 0.8; body.add(torso);
    const tm = part(G_.torso, outfit === 'suit' ? (o.outfitColor || 0x24262c) : shirt, 0.2 * (belly > 1 ? belly * 0.9 : 1), 0.62, 0.15 * belly, 0, 0.31, 0.02 * (belly - 1), torso);
    part(G_.cyl, pants, 0.19 * (belly > 1 ? belly * 0.88 : 1), 0.1, 0.145 * belly, 0, 0.02, 0, torso);
    if (outfit === 'apron') {
      const ac = o.outfitColor || pick([0xe8741c, 0x2f6fb0, 0x6a8f3a]);
      part(G_.box, ac, 0.32, 0.62, 0.03, 0, 0.18, 0.15 * belly + 0.005, torso);
      part(G_.box, ac, 0.04, 0.3, 0.03, -0.11, 0.55, 0.13, torso); part(G_.box, ac, 0.04, 0.3, 0.03, 0.11, 0.55, 0.13, torso);
    } else if (outfit === 'vest') {
      const vc = o.outfitColor || pick([0xf0c040, 0x445566, 0x8a3a3a]);
      part(G_.box, vc, 0.14, 0.5, 0.31 * belly, -0.11, 0.33, 0, torso); part(G_.box, vc, 0.14, 0.5, 0.31 * belly, 0.11, 0.33, 0, torso);
    } else if (outfit === 'jacket') {
      tm.material = mat(o.outfitColor || pick([0x22252b, 0x5a4636, 0x2b4a3a, 0x6a2a2a]));
      part(G_.box, shirt, 0.1, 0.5, 0.02, 0, 0.32, 0.148 * belly, torso);
    } else if (outfit === 'suit') {
      part(G_.box, 0xffffff, 0.1, 0.5, 0.02, 0, 0.32, 0.149 * belly, torso);
      part(G_.box, o.tie || pick([0xd03030, 0x3050d0, 0xe0b030]), 0.04, 0.4, 0.02, 0, 0.3, 0.152 * belly, torso);
    }
    const arms = [];
    const sleeve = outfit === 'tank' ? skin : tm.material.color.getHex();
    for (const s of [-1, 1]) {
      const arm = new THREE.Group(); arm.position.set(s * (0.25 + (belly - 1) * 0.08), 1.36, 0); body.add(arm);
      part(G_.cyl, sleeve, 0.058, 0.3, 0.058, 0, -0.15, 0, arm);
      part(G_.cyl, skin, 0.05, 0.34, 0.05, 0, -0.45, 0, arm);
      part(G_.sph, skin, 0.065, 0.075, 0.065, 0, -0.65, 0, arm);
      arm.rotation.z = s * 0.08; arms.push(arm);
    }
    const nl = 0.26 * neck;
    part(G_.cyl, skin, 0.06, nl, 0.06, 0, 1.37 + nl / 2, 0, body);
    const head = new THREE.Group(); head.position.y = 1.45 + nl; head.scale.setScalar(headS); body.add(head);
    part(G_.head, skin, 0.155, 0.235, 0.165, 0, 0.21, 0, head);
    const earS = o.ears || (R() < 0.2 ? 1.8 : 1);
    part(G_.sph, skin, 0.035 * earS, 0.045 * earS, 0.025, -0.155 - 0.01 * earS, 0.2, 0, head); part(G_.sph, skin, 0.035 * earS, 0.045 * earS, 0.025, 0.155 + 0.01 * earS, 0.2, 0, head);
    const noseS = o.nose != null ? o.nose : (R() < 0.3 ? rand(1.6, 2.4) : 1);
    part(G_.sph, dark(skin, 0.9), 0.03 * noseS, 0.045 * noseS, 0.04 * noseS, 0, 0.18, 0.16 + 0.02 * (noseS - 1), head);
    // 입 (가끔 뻐드렁니)
    const mouthW = o.mouth || rand(0.05, 0.1);
    const mouth = part(G_.box, 0x5a2a22, mouthW, 0.014, 0.01, 0, 0.09, 0.15, head);
    if (o.teeth || (o.teeth == null && R() < 0.2)) { part(G_.box, 0xffffff, 0.022, 0.03, 0.01, -0.012, 0.075, 0.152, head); part(G_.box, 0xffffff, 0.022, 0.03, 0.01, 0.012, 0.075, 0.152, head); }
    // 툭 튀어나온 눈 (가끔 짝짝이 · 사시)
    const pupils = [];
    const big = o.eyes || rand(0.064, 0.082);
    const cross = o.cross != null ? o.cross : R() < 0.15;
    for (const s of [-1, 1]) {
      const es = (o.oddEyes || (o.oddEyes == null && R() < 0.2)) && s > 0 ? 1.3 : 1;
      const e = part(G_.eye, 0, big * es, big * es, big * es, s * 0.068, 0.27, 0.125, head, eyeWhite); e.castShadow = false;
      const pu = part(G_.eye, 0, big * 0.34, big * 0.34, big * 0.2, s * 0.068 + (cross ? -s * 0.025 : rand(-0.01, 0.01)), 0.27 + rand(-0.01, 0.01), 0.125 + big * es * 0.95, head, pupilMat); pu.castShadow = false;
      pu.userData.base = pu.position.clone(); pupils.push(pu);
    }
    const browC = dark(hair === 'bald' || hair === 'none' ? skin : hairC, 0.6);
    if (o.unibrow || (o.unibrow == null && R() < 0.2)) part(G_.box, browC, 0.2, 0.022, 0.015, 0, 0.36, 0.14, head);
    else { const b1 = part(G_.box, browC, 0.06, 0.014, 0.012, -0.068, 0.36, 0.14, head), b2 = part(G_.box, browC, 0.06, 0.014, 0.012, 0.068, 0.36, 0.14, head); const ang = rand(-0.4, 0.4); b1.rotation.z = ang; b2.rotation.z = -ang; }
    // 머리카락
    if (hair === 'short') part(G_.sph, hairC, 0.158, 0.13, 0.168, 0, 0.32, -0.01, head);
    else if (hair === 'long' || hair === 'band') {
      part(G_.sph, hairC, 0.165, 0.14, 0.175, 0, 0.32, -0.015, head);
      part(G_.box, hairC, 0.3, 0.42, 0.1, 0, 0.12, -0.09, head);
      if (hair === 'band') { const b = part(G_.cyl, 0xd03040, 0.163, 0.04, 0.172, 0, 0.36, -0.005, head); b.rotation.x = -0.15; }
    } else if (hair === 'cap') {
      const cc = o.hatColor || pick([0xc23b3b, 0x2f5fa0, 0x2f7d4f, 0x222222, 0xe0a030]);
      part(G_.sph, cc, 0.162, 0.12, 0.172, 0, 0.34, 0, head); part(G_.box, cc, 0.22, 0.02, 0.16, 0, 0.33, 0.17, head);
    } else if (hair === 'beanie') part(G_.sph, o.hatColor || pick([0x3a6ea5, 0x7a3a8a, 0xa03030]), 0.165, 0.16, 0.175, 0, 0.35, 0, head);
    else if (hair === 'none') part(G_.sph, dark(skin, 0.82), 0.153, 0.1, 0.162, 0, 0.36, -0.02, head);
    else if (hair === 'mohawk') { for (let k = 0; k < 5; k++) { const sp = new THREE.Mesh(new THREE.ConeGeometry(0.035, 0.18, 4), mat(hairC)); sp.position.set(0, 0.44 - Math.abs(k - 2) * 0.02, 0.1 - k * 0.06); head.add(sp); } }
    else if (hair === 'afro') part(G_.sph, hairC, 0.26, 0.24, 0.26, 0, 0.36, -0.03, head);
    else if (hair === 'bowl') { part(G_.sph, hairC, 0.17, 0.13, 0.18, 0, 0.33, 0, head); part(G_.box, hairC, 0.3, 0.05, 0.05, 0, 0.33, 0.15, head); }
    // 수염
    if (o.stache || (o.stache == null && R() < 0.2)) { const st = part(G_.box, hairC === 0xe9cf73 ? 0x8a6a2a : dark(hairC, 0.9), 0.12, 0.025, 0.03, 0, 0.13, 0.165, head); st.rotation.z = 0; part(G_.box, dark(hairC, 0.9), 0.03, 0.05, 0.03, -0.06, 0.11, 0.16, head); part(G_.box, dark(hairC, 0.9), 0.03, 0.05, 0.03, 0.06, 0.11, 0.16, head); }
    if (o.beard || (o.beard == null && R() < 0.12)) part(G_.sph, hairC, 0.11, 0.07, 0.07, 0, 0.06, 0.1, head);
    if (o.glasses || (o.glasses == null && R() < 0.15)) { const gc = typeof o.glasses === 'number' ? o.glasses : 0x111111; for (const s of [-1, 1]) { const r = new THREE.Mesh(new THREE.TorusGeometry(0.05, 0.009, 4, 10), mat(gc)); r.position.set(s * 0.068, 0.27, 0.2); head.add(r); } part(G_.box, gc, 0.04, 0.01, 0.01, 0, 0.28, 0.2, head); }
    if (o.blush || (o.blush == null && R() < 0.3)) { part(G_.sph, 0xff8a8a, 0.03, 0.018, 0.01, -0.1, 0.16, 0.13, head); part(G_.sph, 0xff8a8a, 0.03, 0.018, 0.01, 0.1, 0.16, 0.13, head); }
    root.scale.setScalar(o.scale || rand(0.86, 0.98));
    root.userData.c = { legs, arms, head, body, pupils, mouth, phase: Math.random() * 6, blink: rand(1, 4), carry: 0, wave: 0, po: [0, 0], pv: [0, 0], walkStyle: o.walkStyle != null ? o.walkStyle : (R() < 0.3 ? randi(1, 3) : 0) };
    return root;
  }
  // speed: 0 정지, 1 걷기, 2 뛰기 / opt: carry, wave, work, dance, sit, talk
  function animate(ch, dt, speed, opt) {
    const c = ch.userData.c; if (!c) return;
    opt = opt || {};
    const amp = speed <= 0 ? 0 : speed < 1.5 ? 0.55 : 0.9;
    c.phase += dt * (speed <= 0 ? 0 : speed < 1.5 ? 7 : 11);
    const s = Math.sin(c.phase);
    let legAmp = amp;
    if (c.walkStyle === 1) legAmp *= 1.7;                       // 무릎 높이 걷기
    c.legs[0].rotation.x = s * legAmp; c.legs[1].rotation.x = -s * legAmp;
    c.legs[0].rotation.z = c.legs[1].rotation.z = 0;
    c.body.position.y = amp ? Math.abs(Math.cos(c.phase)) * 0.04 * amp : Math.sin(G.t * 2 + c.phase) * 0.008;
    c.body.rotation.set(0, 0, c.walkStyle === 2 ? Math.sin(c.phase) * 0.12 * amp : 0);   // 뒤뚱뒤뚱
    if (c.walkStyle === 3 && amp) c.body.rotation.x = 0.18;     // 앞으로 쏠려 걷기
    c.carry = lerp(c.carry, opt.carry ? 1 : 0, Math.min(1, dt * 8));
    c.wave = lerp(c.wave, opt.wave ? 1 : 0, Math.min(1, dt * 6));
    for (let i = 0; i < 2; i++) {
      const a = c.arms[i], sw = (i ? s : -s) * amp * 0.8;
      a.rotation.x = lerp(sw, -1.25, c.carry);
      if (opt.work) a.rotation.x = -0.9 + Math.sin(G.t * 14 + i * 3) * 0.5;
      a.rotation.z = (i ? 1 : -1) * (0.08 + c.carry * 0.05);
    }
    if (c.wave > 0.01) { c.arms[1].rotation.z = lerp(c.arms[1].rotation.z, 2.6 + Math.sin(G.t * 12) * 0.35, c.wave); c.arms[1].rotation.x *= 1 - c.wave; }
    c.head.rotation.set(0, 0, Math.sin(c.phase * 0.5) * 0.04 * amp);
    if (opt.talk) { c.mouth.scale.y = 0.014 + Math.abs(Math.sin(G.t * 18)) * 0.03; c.head.rotation.x = Math.sin(G.t * 9) * 0.05; } else c.mouth.scale.y = 0.014;
    if (opt.dance) {   // 병맛 춤
      const t = G.t * 9;
      c.body.rotation.y = Math.sin(t * 0.5) * 0.6; c.body.rotation.z = Math.sin(t) * 0.15;
      c.body.position.y = Math.abs(Math.sin(t)) * 0.12;
      c.arms[0].rotation.z = -2.2 - Math.sin(t) * 0.6; c.arms[1].rotation.z = 2.2 - Math.sin(t) * 0.6; c.arms[0].rotation.x = c.arms[1].rotation.x = Math.sin(t * 0.5) * 0.5;
      c.legs[0].rotation.x = Math.max(0, Math.sin(t)) * -1.0; c.legs[1].rotation.x = Math.max(0, -Math.sin(t)) * -1.0;
      c.head.rotation.z = Math.sin(t * 2) * 0.35;
    }
    // ---- 여러 동작 ----
    const A0 = c.arms[0], A1 = c.arms[1];
    if (opt.idle === 'phone') { A1.rotation.set(-2.5, 0, 0.55); c.head.rotation.z = 0.15; prop(ch, 'phone', true); } else prop(ch, 'phone', false);
    if (opt.idle === 'stretch') { const k = (Math.sin(G.t * 1.5) + 1) / 2; A0.rotation.set(0, 0, -2.4 - k * 0.5); A1.rotation.set(0, 0, 2.4 + k * 0.5); c.body.rotation.x = -0.1 * k; }
    if (opt.idle === 'scratch') { A1.rotation.set(-2.9, 0, 0.4 + Math.sin(G.t * 18) * 0.12); c.head.rotation.z = -0.15; }
    if (opt.idle === 'watch') { A0.rotation.set(-1.4, 0, -0.7); c.head.rotation.x = 0.35; }
    if (opt.idle === 'yawn') { A0.rotation.set(-2.6, 0, -0.3); c.mouth.scale.y = 0.05; c.head.rotation.x = -0.25; }
    if (opt.handsUp) { A0.rotation.set(0, 0, -2.85 + Math.sin(G.t * 12) * 0.05); A1.rotation.set(0, 0, 2.85 - Math.sin(G.t * 12) * 0.05); c.legs[0].rotation.x = c.legs[1].rotation.x = 0; c.mouth.scale.y = 0.04; }
    if (opt.cower) { c.body.position.y = -0.38; c.body.rotation.x = 0.5; c.legs[0].rotation.x = c.legs[1].rotation.x = -1.3; A0.rotation.set(-2.6, 0, -0.6); A1.rotation.set(-2.6, 0, 0.6); c.head.rotation.x = 0.4 + Math.sin(G.t * 30) * 0.04; }
    if (opt.flail) { A0.rotation.set(Math.sin(G.t * 20) * 0.5, 0, -2.3 - Math.sin(G.t * 17) * 0.4); A1.rotation.set(-Math.sin(G.t * 20) * 0.5, 0, 2.3 + Math.sin(G.t * 19) * 0.4); c.mouth.scale.y = 0.05; }
    if (opt.aim) { A1.rotation.set(-1.55, 0, 0.12); A0.rotation.set(-1.45, 0, -0.5); c.head.rotation.x = 0.05; }
    if (opt.cuff) { const k = Math.sin(G.t * 10); A1.rotation.set(-1.2 + k * 0.2, 0, 0.3); A0.rotation.set(-1.1 - k * 0.2, 0, -0.3); }
    if (opt.bag) { const k = (Math.sin(G.t * 7) + 1) / 2; A0.rotation.set(-1.0 - k * 0.6, 0, -0.2 + k * 0.7); A1.rotation.set(-1.0, 0, 0.35); prop(ch, 'bag', true, opt.bagSize || 1); c.head.rotation.x = 0.3; } else prop(ch, 'bag', false);
    if (c.flinch > 0) { c.flinch -= dt; c.body.rotation.x = -c.flinch * 1.5; c.head.rotation.x = -c.flinch * 2; }
    if (opt.sit) { c.legs[0].rotation.x = c.legs[1].rotation.x = -1.5; c.body.position.y = -0.33; c.body.rotation.set(0, 0, 0); }
    // 데굴데굴 눈알 (스프링)
    c.blink -= dt;
    let tx = 0, ty = 0;
    if (amp || opt.dance) { tx = Math.sin(G.t * 13 + c.phase) * 0.018; ty = Math.cos(G.t * 11) * 0.016; }
    if (c.blink < 0) { c.blink = rand(0.5, 2.5); c.pv[0] += rand(-0.6, 0.6); c.pv[1] += rand(-0.6, 0.6); }
    for (let k = 0; k < 2; k++) { const tgt = k ? ty : tx; c.pv[k] += (-(c.po[k] - tgt) * 160 - c.pv[k] * 9) * dt; c.po[k] = clamp(c.po[k] + c.pv[k] * dt, -0.022, 0.022); }
    for (const p of c.pupils) { p.position.x = p.userData.base.x + c.po[0]; p.position.y = p.userData.base.y + c.po[1]; }
  }
  // 손에 드는 소품 (휴대폰 · 돈가방)
  function prop(ch, kind, on, size) {
    const c = ch.userData.c; c.props = c.props || {};
    let m = c.props[kind];
    if (!on) { if (m) m.visible = false; return; }
    if (!m) {
      m = new THREE.Group();
      if (kind === 'phone') { const b = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.1, 0.012), mat(0x222222)); m.add(b); const sc = new THREE.Mesh(new THREE.PlaneGeometry(0.04, 0.08), new THREE.MeshBasicMaterial({ color: 0x5ab0ff })); sc.position.z = 0.007; m.add(sc); m.position.set(0, -0.66, 0.06); }
      else { const b = new THREE.Mesh(new THREE.SphereGeometry(0.16, 8, 6), mat(0x3a3020)); b.scale.set(1, 0.85, 0.8); m.add(b); const k = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.07, 0.08, 6), mat(0x3a3020)); k.position.y = 0.15; m.add(k); const sym = new THREE.Mesh(new THREE.PlaneGeometry(0.12, 0.12), new THREE.MeshBasicMaterial({ map: CITY.textTex('₩', '#3a3020', '#ffe066', 64, 64), transparent: true })); sym.position.z = 0.13; m.add(sym); m.position.set(0, -0.78, 0.05); }
      c.arms[kind === 'phone' ? 1 : 1].add(m); c.props[kind] = m;
    }
    m.visible = true; if (size) m.scale.setScalar(size);
  }
  // 정해진 씨앗으로 같은 모습 만들기 (저장해도 같은 사람)
  function seeded(seed, o) { const orig = Math.random; Math.random = srng(seed); try { return make(o || {}); } finally { Math.random = orig; } }
  return Object.assign(C, { make, animate, mat, seeded });
})();
