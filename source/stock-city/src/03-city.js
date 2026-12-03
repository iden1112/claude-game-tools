// ===================== 도시 =====================
const CITY = (() => {
  const P = 56, BH = 22, N = 7, I0 = -2, I1 = 8, J0 = -3, J1 = 6;
  const RX0 = (I0 - 3.5) * P, RX1 = (I1 - 2.5) * P, RZ0 = (J0 - 3.5) * P, RZ1 = (J1 - 2.5) * P; // 도로 바깥 끝
  const HW = 40; // 고속도로가 도시에서 떨어진 거리
  const bc = (i, j) => ({ x: (i - 3) * P, z: (j - 3) * P });
  const group = new THREE.Group();
  const C = { P, BH, bc, group, I0, I1, J0, J1, RX0, RX1, RZ0, RZ1, roadsX: [], roadsZ: [], chunks: [], dyn: [], spot: {}, hq: {}, zones: {}, winMats: [], lampHeads: null, nightMats: [], waterMats: [], anim: [], lots: [] };
  const lamCache = {};
  const lam = (c) => lamCache[c] || (lamCache[c] = new THREE.MeshLambertMaterial({ color: c }));
  const phong = (c, o) => new THREE.MeshPhongMaterial(Object.assign({ color: c, flatShading: true, shininess: 10 }, o || {}));
  function addCol(x0, x1, z0, z1, area) { G.colliders.push({ x0, x1, z0, z1, area: area || 'city' }); }
  C.addCol = addCol;
  function box(w, h, d, mat, x, y, z, parent, shadow) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), typeof mat === 'number' ? lam(mat) : mat);
    m.position.set(x, y, z); if (shadow !== false) { m.castShadow = true; m.receiveShadow = true; }
    (parent || group).add(m); return m;
  }
  C.box = box; C.lam = lam; C.phong = phong;
  function cyl(rt, rb, h, seg, mat, x, y, z, parent) {
    const m = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg), typeof mat === 'number' ? lam(mat) : mat);
    m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true; (parent || group).add(m); return m;
  }
  C.cyl = cyl;
  // ---------- 글자 텍스처 (간판) ----------
  const tcache = {};
  function textTex(text, bg, fg, w, h, size) {
    const k = [text, bg, fg, w, h].join('|'); if (tcache[k]) return tcache[k];
    const c = document.createElement('canvas'); c.width = w || 512; c.height = h || 128; const g = c.getContext('2d');
    g.fillStyle = bg; g.fillRect(0, 0, c.width, c.height);
    g.strokeStyle = 'rgba(255,255,255,.35)'; g.lineWidth = 6; g.strokeRect(6, 6, c.width - 12, c.height - 12);
    g.fillStyle = fg; g.textAlign = 'center'; g.textBaseline = 'middle';
    let fs = size || Math.floor(c.height * 0.55);
    g.font = `900 ${fs}px "Malgun Gothic","Apple SD Gothic Neo","Noto Sans KR",sans-serif`;
    while (g.measureText(text).width > c.width * 0.9 && fs > 10) { fs -= 2; g.font = `900 ${fs}px "Malgun Gothic","Apple SD Gothic Neo","Noto Sans KR",sans-serif`; }
    g.fillText(text, c.width / 2, c.height / 2 + 2);
    const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; t.anisotropy = 4; tcache[k] = t; return t;
  }
  C.textTex = textTex;
  function sign(text, bg, fg, w, h, x, y, z, ry, parent, tw, th) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: textTex(text, bg, fg, tw || 512, th || 128) }));
    m.position.set(x, y, z); m.rotation.y = ry || 0; (parent || group).add(m); return m;
  }
  C.sign = sign;
  // ---------- 창문 텍스처 ----------
  function winTex(wall, glass, frame, big, seed) {
    const r = srng(seed);
    const mk = () => { const c = document.createElement('canvas'); c.width = c.height = 128; return c; };
    const a = mk(), e = mk(), g = a.getContext('2d'), ge = e.getContext('2d');
    g.fillStyle = wall; g.fillRect(0, 0, 128, 128); ge.fillStyle = '#000'; ge.fillRect(0, 0, 128, 128);
    for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) {
      const x = i * 32, y = j * 32, ix = big ? 2 : 6, iy = big ? 3 : 7, w = 32 - ix * 2, h = 32 - iy * 2;
      g.fillStyle = frame; g.fillRect(x + ix - 2, y + iy - 2, w + 4, h + 4);
      const gr = g.createLinearGradient(x, y, x + w, y + h); gr.addColorStop(0, glass); gr.addColorStop(1, '#ffffff55');
      g.fillStyle = glass; g.fillRect(x + ix, y + iy, w, h); g.fillStyle = 'rgba(255,255,255,.18)'; g.fillRect(x + ix, y + iy, w * 0.35, h);
      if (r() < 0.42) { ge.fillStyle = r() < 0.75 ? `hsl(42,90%,${55 + r() * 20}%)` : '#cfe6ff'; ge.fillRect(x + ix, y + iy, w, h); }
    }
    const ta = new THREE.CanvasTexture(a), te = new THREE.CanvasTexture(e);
    for (const t of [ta, te]) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.encoding = THREE.sRGBEncoding; t.anisotropy = 4; }
    return new THREE.MeshLambertMaterial({ map: ta, emissiveMap: te, emissive: 0xffffff, emissiveIntensity: 0 });
  }
  const W = [
    winTex('#d8cdb8', '#3d5570', '#8a7f6c', false, 1),
    winTex('#6f8fae', '#23405e', '#9fb6cc', true, 2),
    winTex('#9c5a44', '#34424f', '#d8c9b0', false, 3),
    winTex('#e9ebef', '#4e6580', '#b0b6c0', false, 4),
    winTex('#3d4450', '#5d84a8', '#22262c', true, 5),
    winTex('#c9a24a', '#5a4416', '#e8d08a', true, 6),   // 금색 (스카이 타워)
    winTex('#a89880', '#4a4038', '#6a5a4a', false, 7),  // 낡은 빌라
  ];
  C.winMats = W;
  const roofMat = lam(0x5a5e66);
  function uvFix(geo, w, h, d) {
    const uv = geo.attributes.uv;
    for (let f = 0; f < 6; f++) {
      const su = f < 2 ? d / 14 : f < 4 ? w / 14 : w / 14, sv = f < 2 ? h / 14 : f < 4 ? d / 14 : h / 14;
      for (let k = 0; k < 4; k++) { const i = f * 4 + k; uv.setXY(i, uv.getX(i) * su, uv.getY(i) * sv); }
    }
  }
  function bld(x, z, w, d, h, style, opt) {
    opt = opt || {};
    const geo = new THREE.BoxGeometry(w, h, d); uvFix(geo, w, h, d);
    const wm = W[style];
    const m = new THREE.Mesh(geo, [wm, wm, roofMat, roofMat, wm, wm]);
    m.position.set(x, h / 2 + (opt.y || 0), z); m.castShadow = true; m.receiveShadow = true; group.add(m);
    if (!opt.noCol) addCol(x - w / 2, x + w / 2, z - d / 2, z + d / 2);
    if (!opt.noRoof && h > 8) {
      const r = Math.random;
      box(w + 0.4, 0.6, d + 0.4, 0x6a6e76, x, h + 0.3, z);
      if (r() < 0.8) box(2.4, 1.4, 1.6, 0x9aa0a8, x + (r() - 0.5) * w * 0.5, h + 1.2, z + (r() - 0.5) * d * 0.5);
      if (r() < 0.5) cyl(1, 1, 2.2, 8, 0x8a7a6a, x + (r() - 0.5) * w * 0.5, h + 1.6, z + (r() - 0.5) * d * 0.5);
    }
    return m;
  }
  C.bld = bld;
  // ---------- 땅 · 도로 ----------
  function ground() {
    for (let k = I0; k <= I1 + 1; k++) C.roadsX.push((k - 3.5) * P);
    for (let k = J0; k <= J1 + 1; k++) C.roadsZ.push((k - 3.5) * P);
    const grass = new THREE.Mesh(new THREE.PlaneGeometry(2400, 1400), lam(0x6f9a4e)); grass.rotation.x = -Math.PI / 2; grass.position.set(0, -0.05, RZ1 + 36 - 700); grass.receiveShadow = true; group.add(grass);
    const aw = RX1 - RX0 + 12, ad = RZ1 - RZ0 + 12;
    const asph = new THREE.Mesh(new THREE.PlaneGeometry(aw, ad), lam(0x3b3e44)); asph.rotation.x = -Math.PI / 2; asph.position.set((RX0 + RX1) / 2, 0, (RZ0 + RZ1) / 2); asph.receiveShadow = true; group.add(asph);
    // 고속도로 순환로 + 연결 도로
    const hx0 = RX0 - HW, hx1 = RX1 + HW, hz0 = RZ0 - HW, hz1 = RZ1 + 4;
    C.hw = { x0: hx0, x1: hx1, z0: hz0, z1: hz1 };
    const strip = (x, z, w, d, c) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), lam(c || 0x34373c)); m.rotation.x = -Math.PI / 2; m.position.set(x, 0.01, z); m.receiveShadow = true; group.add(m); return m; };
    strip(hx0, (hz0 + hz1) / 2, 18, hz1 - hz0 + 18); strip(hx1, (hz0 + hz1) / 2, 18, hz1 - hz0 + 18); strip((hx0 + hx1) / 2, hz0, hx1 - hx0 + 18, 18);
    for (const z of C.roadsZ) { strip((RX0 + hx0) / 2 - 3, z, HW + 6, 12); strip((RX1 + hx1) / 2 + 3, z, HW + 6, 12); }
    for (const x of C.roadsX) strip(x, (RZ0 + hz0) / 2 - 3, 12, HW + 6);
    for (const [x, z, w, d] of [[hx0 - 9.5, (hz0 + hz1) / 2, 1, hz1 - hz0 + 18], [hx1 + 9.5, (hz0 + hz1) / 2, 1, hz1 - hz0 + 18], [(hx0 + hx1) / 2, hz0 - 9.5, hx1 - hx0 + 20, 1]]) box(w, 0.8, d, 0xc8c8c8, x, 0.4, z, group, false);
    const sand = new THREE.Mesh(new THREE.PlaneGeometry(2400, 34), lam(0xe6d3a0)); sand.rotation.x = -Math.PI / 2; sand.position.set(0, 0.0, 219); sand.receiveShadow = true; group.add(sand);
    const wm = new THREE.MeshPhongMaterial({ color: 0x2f86c8, shininess: 80, specular: 0x88ccff, transparent: true, opacity: 0.92 });
    const wgeo = new THREE.PlaneGeometry(2400, 700, 80, 30); wgeo.rotateX(-Math.PI / 2);
    const water = new THREE.Mesh(wgeo, wm); water.position.set(0, -0.35, 586); group.add(water); C.water = water; water.userData.dyn = 1;
    const base = Float32Array.from(wgeo.attributes.position.array);
    C.anim.push((t) => { const p = wgeo.attributes.position; for (let i = 0; i < p.count; i++) { const x = base[i * 3], z = base[i * 3 + 2]; p.setY(i, Math.sin(x * 0.05 + t * 1.1) * 0.25 + Math.sin(z * 0.08 + t * 0.8) * 0.2); } p.needsUpdate = true; });
    const sea = new THREE.Mesh(new THREE.PlaneGeometry(2400, 700), lam(0x1d5a8a)); sea.rotation.x = -Math.PI / 2; sea.position.set(0, -1.2, 586); group.add(sea);
    addCol(-1200, 18, 234, 1200); addCol(22, 1200, 234, 1200); addCol(18, 22, 292, 1200);
    addCol(-1200, hx0 - 170, -1200, 1200); addCol(hx1 + 170, 1200, -1200, 1200); addCol(-1200, 1200, -1200, hz0 - 170);
    for (let i = I0; i <= I1; i++) for (let j = J0; j <= J1; j++) { const b = bc(i, j); box(44, 0.15, 44, 0xb7b5ae, b.x, 0.075, b.z, group, false).receiveShadow = true; }
    const dashes = [], cross = [];
    const near = (v, lines) => lines.some((L) => Math.abs(v - L) < 7);
    for (const L of C.roadsZ) for (let s = RX0; s < RX1; s += 6) if (!near(s + 1.5, C.roadsX)) dashes.push([s + 1.5, L, 0]);
    for (const L of C.roadsX) for (let s = RZ0; s < RZ1; s += 6) if (!near(s + 1.5, C.roadsZ)) dashes.push([L, s + 1.5, 1]);
    for (const hx of [hx0, hx1]) for (let s = hz0; s < hz1; s += 8) dashes.push([hx, s, 1]);
    for (let s = hx0; s < hx1; s += 8) dashes.push([s, hz0, 0]);
    for (const L of C.roadsX) for (const M2 of C.roadsZ) for (let q = -2.5; q <= 2.5; q += 1) {
      cross.push([L + q * 1.6, M2 - 8.5, 0]); cross.push([L + q * 1.6, M2 + 8.5, 0]); cross.push([L - 8.5, M2 + q * 1.6, 1]); cross.push([L + 8.5, M2 + q * 1.6, 1]);
    }
    const inst = (list, w, d, color) => {
      const im = new THREE.InstancedMesh(new THREE.PlaneGeometry(w, d).rotateX(-Math.PI / 2), lam(color), list.length);
      const o = new THREE.Object3D();
      list.forEach((p, i) => { o.position.set(p[0], 0.02, p[1]); o.rotation.set(0, p[2] ? Math.PI / 2 : 0, 0); o.updateMatrix(); im.setMatrixAt(i, o.matrix); });
      im.receiveShadow = true; group.add(im);
    };
    inst(dashes, 3, 0.25, 0xf0d050); inst(cross, 0.9, 4.5, 0xeeeeee);
    // 신호등 (교차로마다): 축별 빨강/초록
    const lights = { a0r: [], a0g: [], a1r: [], a1g: [], pole: [] };
    for (const L of C.roadsX) for (const M2 of C.roadsZ) {
      for (const [dx, dz, ax] of [[7.5, 7.5, 0], [-7.5, -7.5, 0], [7.5, -7.5, 1], [-7.5, 7.5, 1]]) {
        lights.pole.push([L + dx, M2 + dz]);
        lights['a' + ax + 'r'].push([L + dx, M2 + dz, ax]); lights['a' + ax + 'g'].push([L + dx, M2 + dz, ax]);
      }
    }
    const pole = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.1, 0.12, 4.4, 6), lam(0x2a2e34), lights.pole.length);
    const head = new THREE.InstancedMesh(new THREE.BoxGeometry(0.5, 1.1, 0.5), lam(0x1a1c20), lights.pole.length);
    const o = new THREE.Object3D();
    lights.pole.forEach((p, i) => { o.position.set(p[0], 2.2, p[1]); o.rotation.set(0, 0, 0); o.updateMatrix(); pole.setMatrixAt(i, o.matrix); o.position.y = 4.4; o.updateMatrix(); head.setMatrixAt(i, o.matrix); });
    group.add(pole, head);
    const bulb = (list, color, dy) => { const m = new THREE.InstancedMesh(new THREE.SphereGeometry(0.16, 8, 6), new THREE.MeshBasicMaterial({ color }), list.length); list.forEach((p, i) => { o.position.set(p[0], 4.4 + dy, p[1]); o.updateMatrix(); m.setMatrixAt(i, o.matrix); }); group.add(m); return m; };
    C.sig = { a0r: bulb(lights.a0r, 0xff3030, 0.28), a0g: bulb(lights.a0g, 0x30ff60, -0.28), a1r: bulb(lights.a1r, 0xff3030, 0.28), a1g: bulb(lights.a1g, 0x30ff60, -0.28) };
  }
  // 신호: 12초마다 바뀌어요 (0: 가로(x축) 차 초록, 1: 세로 차 초록)
  C.signal = (t) => Math.floor(t / 12) % 2;
  // ---------- 가로등 · 가로수 ----------
  const treePts = [];
  function lampsAndTrees(skipTrees) {
    const pts = [];
    for (let i = I0; i <= I1; i++) for (let j = J0; j <= J1; j++) {
      const b = bc(i, j);
      for (const [dx, dz] of [[-21, -21], [21, -21], [-21, 21], [21, 21]]) pts.push([b.x + dx, b.z + dz]);
      if (!skipTrees.has(i + ',' + j)) for (const [dx, dz] of [[-11, 21], [11, 21], [-11, -21], [11, -21], [21, -11], [21, 11], [-21, -11], [-21, 11]]) treePts.push([b.x + dx, b.z + dz, 1]);
    }
    const pole = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.09, 0.13, 6, 6), lam(0x3a3f48), pts.length);
    const arm = new THREE.InstancedMesh(new THREE.BoxGeometry(1.4, 0.12, 0.12), lam(0x3a3f48), pts.length);
    const headM = new THREE.MeshLambertMaterial({ color: 0xdddddd, emissive: 0xffd890, emissiveIntensity: 0 });
    const head = new THREE.InstancedMesh(new THREE.BoxGeometry(0.6, 0.18, 0.4), headM, pts.length);
    const o = new THREE.Object3D();
    pts.forEach((p, i) => {
      o.rotation.set(0, Math.atan2(-p[0], -p[1]), 0);
      o.position.set(p[0], 3, p[1]); o.updateMatrix(); pole.setMatrixAt(i, o.matrix);
      o.position.set(p[0], 6, p[1]); o.updateMatrix(); arm.setMatrixAt(i, o.matrix);
      o.position.set(p[0], 5.9, p[1]); o.updateMatrix(); head.setMatrixAt(i, o.matrix);
      addCol(p[0] - 0.2, p[0] + 0.2, p[1] - 0.2, p[1] + 0.2);
    });
    pole.castShadow = true; group.add(pole, arm, head); C.lampHeadMat = headM;
    C.lamps = { pts, head, broken: new Set() };
    C.breakLamp = (i) => { if (C.lamps.broken.has(i)) return; C.lamps.broken.add(i); const p = pts[i]; o.position.set(p[0], 5.9, p[1]); o.rotation.set(0, Math.atan2(-p[0], -p[1]), 0); o.scale.set(0.001, 0.001, 0.001); o.updateMatrix(); head.setMatrixAt(i, o.matrix); head.instanceMatrix.needsUpdate = true; G.fx.debris(V3(p[0], 5.9, p[1]), { color: 0xeeeeee }); G.fx.sparkle(V3(p[0], 5.9, p[1]), { count: 10 }); };
  }
  function plantTrees() {
    const trunk = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.16, 0.24, 2.4, 6), phong(0x6e4a2e), treePts.length);
    const ico = new THREE.IcosahedronGeometry(1.6, 0);
    const crown = new THREE.InstancedMesh(ico, phong(0x4f8f3a), treePts.length);
    const crown2 = new THREE.InstancedMesh(ico, phong(0x3f7a30), treePts.length);
    const o = new THREE.Object3D();
    treePts.forEach((p, i) => {
      const s = p[2] * (0.85 + ((i * 7919) % 100) / 300);
      o.rotation.set(0, i, 0); o.scale.setScalar(s);
      o.position.set(p[0], 1.2 * s, p[1]); o.updateMatrix(); trunk.setMatrixAt(i, o.matrix);
      o.position.set(p[0], 3.4 * s, p[1]); o.updateMatrix(); crown.setMatrixAt(i, o.matrix);
      o.scale.setScalar(s * 0.75); o.position.set(p[0] + 0.6 * s, 4.4 * s, p[1] - 0.3 * s); o.updateMatrix(); crown2.setMatrixAt(i, o.matrix);
      addCol(p[0] - 0.3, p[0] + 0.3, p[1] - 0.3, p[1] + 0.3);
    });
    for (const m of [trunk, crown, crown2]) { m.castShadow = true; m.receiveShadow = true; group.add(m); }
  }
  C.tree = (x, z, s) => treePts.push([x, z, s || 1]);
  // ---------- 일반 상가 건물 ----------
  const SHOPS = [['카페 몽글', '#6b4a3a'], ['치킨 천국', '#d9480f'], ['PC방 넥서스', '#1c3d7a'], ['한빛 약국', '#2b8a3e'], ['꽃집 봄날', '#d6336c'], ['빵굽는집', '#b0742a'], ['코인노래방', '#7048e8'], ['세탁소', '#1971c2'], ['김밥나라', '#e8590c'], ['안경점', '#495057'], ['미용실 헤어', '#c2255c'], ['분식집', '#f08c00'], ['헬스장', '#212529'], ['편한 치과', '#0c8599'], ['떡볶이', '#c92a2a'], ['문구점', '#5c940d'], ['피자 스타', '#a61e4d'], ['스터디카페', '#364fc7'], ['정육점', '#862e2e'], ['휴대폰 매장', '#0b7285']];
  let shopI = 0;
  function lot(x, z, w, d, h, style, faceZ) {
    const m = bld(x, z, w, d, h, style);
    // 1층 상가 띠 + 간판
    const [nm, col] = SHOPS[shopI++ % SHOPS.length];
    const fz = z + faceZ * (d / 2 + 0.05);
    box(w + 0.3, 0.5, 1.2, lam(new THREE.Color(col).getHex()), x, 3.6, z + faceZ * (d / 2 + 0.6));
    sign(nm, col, '#fff', Math.min(w * 0.7, 9), 1.5, x, 4.7, fz + faceZ * 0.02, faceZ > 0 ? 0 : Math.PI);
    const door = { x, z: z + faceZ * (d / 2 + 1.2), name: nm + ' (' + Math.round(h / 3.5) + '층 건물)', shop: nm, floors: Math.max(2, Math.round(h / 3.5)), color: col, idx: G.doors.length };
    box(1.8, 2.6, 0.15, 0x2a3a4a, x, 1.3, fz + faceZ * 0.05, group, false);
    G.doors.push(door);
    return m;
  }
  function genericBlock(i, j, skip) {
    const b = bc(i, j), dist = Math.hypot(b.x, b.z);
    const lots = [[-10, -10], [10, -10], [-10, 10], [10, 10]];
    lots.forEach((o, k) => {
      if (skip && skip.includes(k)) return;
      const w = rand(13, 17), d = rand(13, 17);
      const h = rand(10, 22) + Math.max(0, 1 - dist / 200) * rand(15, 60);
      lot(b.x + o[0], b.z + o[1], w, d, h, pick([0, 0, 1, 2, 3, 3, 4]), o[1] > 0 ? 1 : -1);
    });
  }
  // ---------- 벤치 · 낙서벽 ----------
  function bench(x, z, ry) {
    const g = new THREE.Group(); g.position.set(x, 0.15, z); g.rotation.y = ry || 0; group.add(g);
    box(2, 0.12, 0.6, 0x8a5a32, 0, 0.5, 0, g); box(2, 0.5, 0.1, 0x8a5a32, 0, 0.85, -0.28, g);
    box(0.1, 0.5, 0.5, 0x333333, -0.9, 0.25, 0, g); box(0.1, 0.5, 0.5, 0x333333, 0.9, 0.25, 0, g);
    const c = Math.cos(ry || 0), s = Math.sin(ry || 0);
    addCol(x - 1.1, x + 1.1, z - 1.1, z + 1.1);
  }
  C.bench = bench;
  function wall(x, z, w, ry, color) {
    const m = box(w, 2.2, 0.4, color || 0xb8b0a0, x, 1.1, z); m.rotation.y = ry || 0;
    if (Math.abs(Math.sin(ry || 0)) > 0.5) addCol(x - 0.3, x + 0.3, z - w / 2, z + w / 2); else addCol(x - w / 2, x + w / 2, z - 0.3, z + 0.3);
    return m;
  }
  // ---------- 특별한 블록들 ----------
  function plaza() { // (3,3) 시청 광장
    const b = bc(3, 3);
    box(40, 0.1, 40, 0xd4cbb8, b.x, 0.2, b.z, group, false).receiveShadow = true;
    // 시청
    bld(b.x, b.z - 13, 30, 12, 16, 3, { noRoof: true });
    box(32, 1, 14, 0xf0f0f0, b.x, 16.5, b.z - 13);
    for (let k = -3; k <= 3; k++) cyl(0.5, 0.5, 9, 10, 0xf4f4f0, b.x + k * 4, 4.5, b.z - 6.5);
    box(30, 1, 2, 0xf4f4f0, b.x, 9.4, b.z - 6.5);
    sign('주식왕 시청', '#2d3e66', '#ffe066', 10, 1.8, b.x, 11.5, b.z - 6.9, 0);
    // 분수
    cyl(5, 5.4, 0.8, 24, 0xc8c2b4, b.x, 0.5, b.z + 4); const wtr = cyl(4.6, 4.6, 0.1, 24, new THREE.MeshPhongMaterial({ color: 0x5ab0e8, shininess: 90 }), b.x, 0.9, b.z + 4);
    cyl(0.6, 0.8, 2.4, 10, 0xc8c2b4, b.x, 1.6, b.z + 4);
    const jet = new THREE.Mesh(new THREE.ConeGeometry(0.9, 3, 10, 1, true), new THREE.MeshPhongMaterial({ color: 0xbfe6ff, transparent: true, opacity: 0.6, side: THREE.DoubleSide }));
    jet.position.set(b.x, 4.2, b.z + 4); jet.rotation.x = Math.PI; jet.userData.dyn = 1; group.add(jet);
    C.anim.push((t) => { jet.scale.y = 1 + Math.sin(t * 5) * 0.08; jet.rotation.y = t; });
    addCol(b.x - 5.2, b.x + 5.2, b.z - 1.2, b.z + 9.2);
    bench(b.x - 12, b.z + 4, Math.PI / 2); bench(b.x + 12, b.z + 4, -Math.PI / 2); bench(b.x - 8, b.z + 14, Math.PI); bench(b.x + 8, b.z + 14, Math.PI);
    wall(b.x - 17, b.z + 12, 6, Math.PI / 2, 0xc9c0ae); wall(b.x + 17, b.z + 12, 6, Math.PI / 2, 0xc9c0ae);
    for (const [dx, dz] of [[-16, -2], [16, -2], [-16, 18], [16, 18]]) C.tree(b.x + dx, b.z + dz, 0.9);
    C.zones.plaza = { name: '시청 광장', x: b.x, z: b.z + 6, r: 17, walls: [[b.x - 16.75, b.z + 12, Math.PI / 2], [b.x + 16.75, b.z + 12, -Math.PI / 2], [b.x - 17.25, b.z + 12, -Math.PI / 2], [b.x + 17.25, b.z + 12, Math.PI / 2], [b.x - 8, b.z - 6.9 + 0, 0], [b.x + 8, b.z - 6.9, 0]] };
  }
  function park() { // (4,3) 공원
    const b = bc(4, 3);
    box(43, 0.12, 43, 0x6fae4a, b.x, 0.2, b.z, group, false).receiveShadow = true;
    box(4, 0.13, 43, 0xcbb98f, b.x, 0.21, b.z, group, false); box(43, 0.13, 4, 0xcbb98f, b.x, 0.21, b.z, group, false);
    const pond = new THREE.Mesh(new THREE.CircleGeometry(6, 24), new THREE.MeshPhongMaterial({ color: 0x3f8fc0, shininess: 90 })); pond.rotation.x = -Math.PI / 2; pond.position.set(b.x + 10, 0.29, b.z + 10); group.add(pond);
    addCol(b.x + 5, b.x + 15, b.z + 5, b.z + 15);
    for (let k = 0; k < 14; k++) { const a = k / 14 * Math.PI * 2; C.tree(b.x + Math.cos(a) * 17, b.z + Math.sin(a) * 17, rand(0.9, 1.3)); }
    C.tree(b.x - 10, b.z - 10, 1.4); C.tree(b.x - 12, b.z - 6, 1.1); C.tree(b.x + 10, b.z - 11, 1.2);
    bench(b.x - 4, b.z + 8, Math.PI / 2); bench(b.x + 4, b.z - 8, -Math.PI / 2); bench(b.x - 9, b.z - 3, 0); bench(b.x + 8, b.z + 3, Math.PI);
    wall(b.x - 10, b.z + 12, 7, 0, 0xa8a090); wall(b.x + 12, b.z - 4, 7, Math.PI / 2, 0xa8a090);
    // 미끄럼틀
    box(1.6, 3, 1.6, 0xe03131, b.x - 12, 1.5, b.z + 3); const sl = box(1.2, 0.2, 5, 0xf0c040, b.x - 12, 1.6, b.z + 6); sl.rotation.x = 0.55;
    addCol(b.x - 13, b.x - 11, b.z + 2, b.z + 8.5);
    C.zones.park = { name: '중앙 공원', x: b.x, z: b.z, r: 18, walls: [[b.x - 12, b.z + 11.75, Math.PI], [b.x - 8, b.z + 12.25, 0], [b.x + 11.75, b.z - 5, -Math.PI / 2], [b.x + 12.25, b.z - 3, Math.PI / 2], [b.x - 11, b.z + 4, Math.PI / 2], [b.x - 12.85, b.z + 3, -Math.PI / 2]] };
  }
  function alley() { // (1,4) 골목
    const b = bc(1, 4);
    bld(b.x - 12, b.z, 14, 40, 18, 2); bld(b.x + 12, b.z, 14, 40, 14, 0);
    for (let k = -1; k <= 1; k++) { box(1.2, 1.6, 0.8, 0x2f6f3f, b.x - 3.4, 0.95, b.z + k * 12); addCol(b.x - 4, b.x - 2.8, b.z + k * 12 - 0.5, b.z + k * 12 + 0.5); }
    G.doors.push({ x: b.x, z: b.z + 21, name: '골목 원룸촌' });
    C.zones.alley = { name: '먹자 골목', x: b.x, z: b.z, r: 18, walls: [[b.x - 4.95, b.z - 14, Math.PI / 2], [b.x - 4.95, b.z - 4, Math.PI / 2], [b.x - 4.95, b.z + 8, Math.PI / 2], [b.x + 4.95, b.z - 10, -Math.PI / 2], [b.x + 4.95, b.z + 2, -Math.PI / 2], [b.x + 4.95, b.z + 14, -Math.PI / 2]] };
    sign('먹자골목', '#c92a2a', '#fff', 6, 1.2, b.x, 6, b.z + 20, 0);
  }
  function beach() {
    // 부두
    box(4, 0.4, 70, 0x8a6a4a, 20, 0.2, 257);
    for (let z = 226; z <= 290; z += 6) { cyl(0.2, 0.2, 3, 6, 0x5a4030, 18.2, -1, z); cyl(0.2, 0.2, 3, 6, 0x5a4030, 21.8, -1, z); }
    box(0.15, 1, 70, 0x6a4a30, 18.1, 0.9, 257); box(0.15, 1, 70, 0x6a4a30, 21.9, 0.9, 257);
    addCol(17.6, 18.1, 222, 292); addCol(21.9, 22.4, 222, 292);
    C.spot.pier = { x: 20, z: 287 };
    // 수산 시장 가판대
    const mx = 44, mz = 212;
    box(8, 0.8, 4, 0x8a5a32, mx, 0.4, mz); box(8.6, 0.2, 5, 0x1c7ed6, mx, 3.4, mz + 0.4);
    cyl(0.1, 0.1, 3.3, 6, 0xdddddd, mx - 4, 1.65, mz + 2.4); cyl(0.1, 0.1, 3.3, 6, 0xdddddd, mx + 4, 1.65, mz + 2.4);
    sign('싱싱 수산', '#1c7ed6', '#fff', 5, 1, mx, 2.8, mz + 2.6, 0);
    for (let k = 0; k < 5; k++) { const f = new THREE.Mesh(new THREE.SphereGeometry(0.25, 6, 4), phong([0xd0a060, 0x8090a0, 0xe06040][k % 3])); f.scale.set(1.6, 0.6, 0.8); f.position.set(mx - 3 + k * 1.5, 0.95, mz); group.add(f); }
    addCol(mx - 4.2, mx + 4.2, mz - 2.2, mz + 2.2);
    C.spot.fishmarket = { x: mx, z: mz + 3.2 };
    // 해변 파라솔 · 방파제 벽
    for (let k = 0; k < 6; k++) { const x = -100 + k * 30 + (k > 3 ? 20 : 0), z = 222; cyl(0.06, 0.06, 2.6, 5, 0xffffff, x, 1.3, z); const u = new THREE.Mesh(new THREE.ConeGeometry(1.8, 0.8, 8), phong(pick([0xe03131, 0xf0c040, 0x1c7ed6, 0x2b8a3e]))); u.position.set(x, 2.8, z); u.castShadow = true; group.add(u); }
    wall(-40, 205, 10, 0, 0x9a948a); wall(60, 205, 10, 0, 0x9a948a);
    C.zones.beach = { name: '해변 산책로', x: 0, z: 214, r: 50, walls: [[-43, 204.75, Math.PI], [-37, 205.25, 0], [57, 204.75, Math.PI], [63, 205.25, 0], [-38, 204.75, Math.PI], [62, 205.25, 0]] };
  }
  function skyTower() { // (3,2)
    const b = bc(3, 2);
    bld(b.x, b.z, 38, 38, 14, 5, { noRoof: true });
    bld(b.x, b.z, 26, 26, 150, 5, { noCol: true, y: 14, noRoof: true });
    bld(b.x, b.z, 20, 20, 40, 5, { noCol: true, y: 164, noRoof: true });
    bld(b.x, b.z, 13, 13, 18, 5, { noCol: true, y: 204, noRoof: true });
    const gold = phong(0xe8c060, { shininess: 80, specular: 0xffffff });
    for (const y of [14, 164, 204, 222]) box(y === 14 ? 30 : y === 164 ? 24 : y === 204 ? 17 : 11, 1, y === 14 ? 30 : y === 164 ? 24 : y === 204 ? 17 : 11, gold, b.x, b.y || y + 0.5, b.z).position.y = y + 0.5;
    cyl(0.6, 1.4, 40, 8, gold, b.x, 243, b.z);
    const beacon = new THREE.Mesh(new THREE.SphereGeometry(1.2, 10, 8), new THREE.MeshBasicMaterial({ color: 0xff3030 })); beacon.position.set(b.x, 264, b.z); beacon.userData.dyn = 1; group.add(beacon);
    C.anim.push((t) => { beacon.visible = Math.sin(t * 3) > 0; });
    sign('SKY TOWER', '#1a1407', '#ffd43b', 20, 3.2, b.x, 10, b.z + 19.1, 0);
    sign('스카이 타워 · 매물 10억', '#1a1407', '#fff', 14, 1.6, b.x, 6.5, b.z + 19.1, 0);
    C.spot.tower = { x: b.x, z: b.z + 20.5, top: 264 };
    box(6, 4, 0.3, 0x1a2a3a, b.x, 2, b.z + 19.1, group, false);
  }
  function hqBlock(i, j, co) {
    const b = bc(i, j);
    const h = co.height;
    const style = co.style;
    bld(b.x, b.z - 3, 26, 26, h, style, { noRoof: true });
    box(27, 0.8, 27, 0x2a2e36, b.x, h + 0.4, b.z - 3);
    // 옥상 간판 (네 방향)
    const sg = new THREE.Group(); sg.position.set(b.x, h + 4, b.z - 3); group.add(sg);
    for (let k = 0; k < 4; k++) { const s = sign(co.name, '#' + co.color.toString(16).padStart(6, '0'), '#fff', 18, 4.5, Math.sin(k * Math.PI / 2) * 9, 0, Math.cos(k * Math.PI / 2) * 9, k * Math.PI / 2, sg); }
    box(1, 6, 1, 0x333333, 0, -3, 0, sg);
    // 로비
    box(10, 5, 1.6, new THREE.MeshLambertMaterial({ color: co.color }), b.x, 2.5, b.z + 10.6);
    sign(co.name + ' 본사', '#ffffff', '#' + co.color.toString(16).padStart(6, '0'), 8, 1.3, b.x, 5.8, b.z + 11.45, 0);
    box(4, 3, 0.2, 0x1a2a3a, b.x, 1.5, b.z + 11.45, group, false);
    bench(b.x - 9, b.z + 18, 0); bench(b.x + 9, b.z + 18, 0);
    C.tree(b.x - 16, b.z + 16); C.tree(b.x + 16, b.z + 16);
    C.hq[co.code] = { x: b.x, z: b.z - 3, top: h, door: { x: b.x, z: b.z + 13 } };
    G.doors.push({ x: b.x, z: b.z + 13, name: co.name + ' 본사' });
  }
  function homeOld() { // (1,5) 반지하 빌라
    const b = bc(1, 5);
    const x = b.x - 8, z = b.z + 8;
    bld(x, z, 18, 14, 10, 6, { noRoof: false });
    // 반지하 창 + 녹슨 계단
    box(18.2, 1, 0.3, 0x4a4038, x, 0.5, z + 7.1);
    for (let k = 0; k < 3; k++) box(3, 0.25, 1, 0x6a5040, x + 6, 0.3 - k * 0.0 + k * 0.25, z + 8.5 + k * 0, group);
    box(1.6, 2.3, 0.2, 0x5a3a2a, x + 6, 1.15, z + 7.12, group, false);
    sign('행복빌라 B01', '#5a4a3a', '#f0e0c0', 3.2, 0.7, x + 6, 2.8, z + 7.2, 0, group, 256, 64);
    // 금 간 벽, 에어컨 실외기
    box(0.1, 3, 0.05, 0x2a2a2a, x - 3, 5, z + 7.06, group, false).rotation.z = 0.4;
    box(1.2, 1, 0.6, 0xb0b0a8, x - 6, 0.5, z + 7.6);
    C.spot.home_old = { x: x + 6, z: z + 9.3 };
    genericBlock(1, 5, [2]);
  }
  function officetel() { // (5,1)
    const b = bc(5, 1);
    bld(b.x, b.z, 20, 20, 64, 1);
    box(8, 4, 1.4, 0x22303f, b.x, 2, b.z + 10.6);
    sign('하늘 오피스텔', '#0b3d6e', '#fff', 10, 1.6, b.x, 6, b.z + 10.15, 0);
    C.spot.home_officetel = { x: b.x, z: b.z + 12.5 };
    C.tree(b.x - 14, b.z + 16); C.tree(b.x + 14, b.z + 16); bench(b.x - 8, b.z + 17, 0);
  }
  function apartment() { // (1,1)
    const b = bc(1, 1);
    for (const [dx, nm] of [[-10, '101동'], [10, '102동']]) {
      bld(b.x + dx, b.z - 2, 12, 30, 48, 3);
      sign(nm, '#ffffff', '#2b8a3e', 6, 2.6, b.x + dx, 43, b.z + 13.06, 0);
    }
    sign('푸른숲 아파트', '#2b8a3e', '#fff', 9, 1.5, b.x - 10, 6, b.z + 13.06, 0);
    box(4, 3, 0.4, 0x2a3a2a, b.x - 10, 1.5, b.z + 13.1, group, false);
    C.spot.home_apt = { x: b.x - 10, z: b.z + 15 };
    C.tree(b.x, b.z + 18); C.tree(b.x - 18, b.z + 18); C.tree(b.x + 18, b.z + 18);
  }
  function penthouse() { // (5,3)
    const b = bc(5, 3);
    bld(b.x, b.z, 22, 22, 96, 4);
    const gold = phong(0xe8c060, { shininess: 80 });
    box(24, 2, 24, gold, b.x, 97, b.z); box(14, 6, 14, 0x9fd0ff, b.x, 101, b.z);
    box(10, 5, 1.6, 0x111111, b.x, 2.5, b.z + 11.6);
    sign('LUNA 펜트하우스', '#111111', '#e8c060', 11, 1.8, b.x, 6.5, b.z + 11.1, 0);
    C.spot.home_pent = { x: b.x, z: b.z + 13.5 };
    C.tree(b.x - 15, b.z + 16); C.tree(b.x + 15, b.z + 16);
  }
  function house() { // (0,6) 전원주택
    const b = bc(0, 6);
    box(43, 0.12, 43, 0x7fbf5a, b.x, 0.2, b.z, group, false);
    const x = b.x, z = b.z - 2;
    box(14, 6, 10, 0xf4ecd8, x, 3, z); addCol(x - 7, x + 7, z - 5, z + 5);
    const roof = new THREE.Mesh(new THREE.ConeGeometry(10.5, 4.5, 4), phong(0xb04a3a)); roof.rotation.y = Math.PI / 4; roof.scale.set(1, 1, 0.75); roof.position.set(x, 8.2, z); roof.castShadow = true; group.add(roof);
    box(1.8, 2.8, 0.2, 0x8a5a32, x, 1.4, z + 5.05, group, false);
    for (const dx of [-4.5, 4.5]) box(2, 1.6, 0.15, 0x9fd0ff, x + dx, 3.4, z + 5.05, group, false);
    cyl(0.6, 0.6, 3, 8, 0x8a8a8a, x + 4, 9, z - 2);
    // 울타리
    for (let k = -20; k <= 20; k += 2) { if (Math.abs(k) > 2) box(0.2, 1.1, 0.2, 0xffffff, x + k, 0.75, b.z + 20.5); }
    box(40, 0.12, 0.1, 0xffffff, x, 1.1, b.z + 20.5);
    C.spot.home_house = { x, z: z + 7 };
    for (const [dx, dz] of [[-14, -14], [14, -14], [-15, 8], [15, 8], [-6, -16]]) C.tree(b.x + dx, b.z + dz, 1.2);
  }
  function store() { // (2,5) 편의점
    const b = bc(2, 5);
    const x = b.x, z = b.z + 9;
    bld(x, z, 20, 12, 5.5, 3, { noRoof: true });
    box(20.4, 1.2, 12.4, 0x2f9e44, x, 5.6, z);
    sign('냥이마트 24', '#2f9e44', '#fff', 10, 1.4, x, 5.6, z + 6.25, 0);
    box(14, 3.2, 0.15, new THREE.MeshPhongMaterial({ color: 0xbfe6ff, emissive: 0x334455, transparent: true, opacity: 0.8 }), x, 1.8, z + 6.05, group, false);
    C.spot.store = { x, z: z + 7.6 };
    genericBlock(2, 5, [2, 3]);
  }
  function restaurant() { // (4,5)
    const b = bc(4, 5);
    const x = b.x - 10, z = b.z + 10;
    bld(x, z, 15, 13, 7, 2, { noRoof: true });
    box(15.6, 1, 2, 0xffd43b, x, 4, z + 7);
    sign('번개 치킨', '#e8590c', '#fff', 8, 1.6, x, 5.8, z + 6.6, 0);
    for (let k = 0; k < 3; k++) { const sc = buildScooter(0xe8590c); sc.position.set(x + 4 + k * 1.6, 0.15, z + 9); sc.rotation.y = 0.3; group.add(sc); }
    C.spot.restaurant = { x, z: z + 8.6 };
    genericBlock(4, 5, [2]);
  }
  function carwash() { // (5,5)
    const b = bc(5, 5);
    box(40, 0.1, 40, 0x9aa0a8, b.x, 0.2, b.z, group, false);
    for (const [dx, dz] of [[-9, -6], [9, -6], [-9, 8], [9, 8]]) { cyl(0.25, 0.25, 6, 8, 0xd0d4da, b.x + dx, 3, b.z + dz); addCol(b.x + dx - 0.3, b.x + dx + 0.3, b.z + dz - 0.3, b.z + dz + 0.3); }
    box(20, 0.5, 16, 0x1c7ed6, b.x, 6.2, b.z + 1);
    sign('반짝 손세차', '#1c7ed6', '#fff', 10, 1.8, b.x, 7.4, b.z + 9.1, 0);
    box(6, 3.2, 5, 0xf1f3f5, b.x + 14, 1.6, b.z - 14); addCol(b.x + 11, b.x + 17, b.z - 16.5, b.z - 11.5);
    box(3, 1, 0.6, 0x228be6, b.x - 14, 0.5, b.z - 10); // 호스 통
    C.spot.carwash = { x: b.x, z: b.z + 1, office: { x: b.x + 14, z: b.z - 11 } };
  }
  function warehouse() { // (0,3)
    const b = bc(0, 3);
    bld(b.x, b.z - 10, 34, 18, 11, 0, { noRoof: true });
    box(35, 1, 19, 0x6a7a8a, b.x, 11.5, b.z - 10);
    sign('번쩍택배 물류센터', '#f08c00', '#fff', 14, 2, b.x, 9, b.z - 0.9, 0);
    box(40, 0.1, 22, 0x8a8f96, b.x, 0.2, b.z + 9, group, false);
    const zones = [['A', 0xe03131, b.x - 12], ['B', 0x1c7ed6, b.x], ['C', 0x2b8a3e, b.x + 12]];
    C.spot.parcelZones = zones.map(([n, c, x]) => {
      const pad = box(7, 0.06, 6, new THREE.MeshLambertMaterial({ color: c, transparent: true, opacity: 0.55 }), x, 0.27, b.z + 14, group, false);
      sign(n, '#' + c.toString(16).padStart(6, '0'), '#fff', 2, 2, x, 2.2, b.z + 17.2, 0, group, 128, 128);
      return { name: n, color: c, x, z: b.z + 14 };
    });
    C.spot.parcelTruck = { x: b.x + 2, z: b.z + 4 };
    C.spot.warehouse = { x: b.x, z: b.z + 4 };
  }
  function buildScooter(color) {
    const g = new THREE.Group();
    box(0.5, 0.35, 1.4, phong(color), 0, 0.55, 0, g); box(0.45, 0.25, 0.7, 0x222222, 0, 0.85, -0.25, g);
    cyl(0.04, 0.04, 1, 6, 0x888888, 0, 1, 0.6, g).rotation.x = -0.3;
    for (const z of [-0.55, 0.6]) { const w = cyl(0.25, 0.25, 0.14, 12, 0x222222, 0, 0.27, z, g); w.rotation.z = Math.PI / 2; }
    box(0.7, 0.06, 0.06, 0x333333, 0, 1.45, 0.75, g);
    return g;
  }
  C.buildScooter = buildScooter;
  // ---------- 바깥 언덕 · 나무 ----------
  // ---------- 외곽: 시골 · 농장 · 주유소 · 산 ----------
  function outskirts() {
    const hw = C.hw, R = srng(99);
    const inBand = (x, z) => (x < hw.x0 - 14 || x > hw.x1 + 14 || z < hw.z0 - 14) && x > hw.x0 - 165 && x < hw.x1 + 165 && z > hw.z0 - 165 && z < 200;
    // 밭
    const fields = [0x8fb84a, 0xc8b45a, 0x6a9a3a, 0xa8c860, 0x9a7a4a];
    for (let k = 0; k < 40; k++) {
      const x = lerp(hw.x0 - 160, hw.x1 + 160, R()), z = lerp(hw.z0 - 160, 190, R());
      if (!inBand(x, z) || !inBand(x + 20, z + 20) || !inBand(x - 20, z - 20)) continue;
      const f = new THREE.Mesh(new THREE.PlaneGeometry(rand(22, 40), rand(22, 40)), lam(pick(fields))); f.rotation.x = -Math.PI / 2; f.position.set(x, 0.02, z); f.receiveShadow = true; group.add(f);
      for (let r = -3; r <= 3; r++) { const row = new THREE.Mesh(new THREE.PlaneGeometry(18, 0.6), lam(0x5a7a2a)); row.rotation.x = -Math.PI / 2; row.position.set(x, 0.03, z + r * 3); group.add(row); }
    }
    // 농가 · 헛간 · 풍차
    for (let k = 0; k < 14; k++) {
      const x = lerp(hw.x0 - 150, hw.x1 + 150, R()), z = lerp(hw.z0 - 150, 180, R());
      if (!inBand(x, z)) continue;
      if (k % 3 === 0) { box(10, 6, 8, 0xa83a2a, x, 3, z); const rf = new THREE.Mesh(new THREE.ConeGeometry(7.5, 3.5, 4), phong(0x5a3a2a)); rf.rotation.y = Math.PI / 4; rf.scale.z = 0.8; rf.position.set(x, 7.7, z); rf.castShadow = true; group.add(rf); addCol(x - 5, x + 5, z - 4, z + 4); }
      else if (k % 3 === 1) { box(8, 4, 7, 0xf4ecd8, x, 2, z); const rf = new THREE.Mesh(new THREE.ConeGeometry(6, 3, 4), phong(0x3a5a8a)); rf.rotation.y = Math.PI / 4; rf.scale.z = 0.85; rf.position.set(x, 5.5, z); rf.castShadow = true; group.add(rf); addCol(x - 4, x + 4, z - 3.5, z + 3.5); G.doors.push({ x, z: z + 4.6, name: '시골 농가' }); }
      else { cyl(0.8, 1.6, 14, 8, 0xf4f4f0, x, 7, z); const bl = new THREE.Group(); bl.position.set(x, 13, z + 1.7); group.add(bl); for (let i = 0; i < 4; i++) { const w = box(0.6, 6, 0.1, 0xdddddd, 0, 0, 0, bl); w.geometry.translate(0, 3, 0); w.rotation.z = i * Math.PI / 2; } bl.userData.dyn = 1; C.anim.push((t) => (bl.rotation.z = t * 0.8)); addCol(x - 1.6, x + 1.6, z - 1.6, z + 1.6); }
    }
    // 고속도로 주유소
    const gx = hw.x1 + 26, gz = (hw.z0 + hw.z1) / 2;
    box(16, 0.4, 12, 0x2b8a3e, gx, 5.2, gz); for (const [dx, dz] of [[-6, -4], [6, -4], [-6, 4], [6, 4]]) { cyl(0.25, 0.25, 5, 8, 0xdddddd, gx + dx, 2.5, gz + dz); }
    for (const dx of [-3, 3]) { box(0.8, 1.8, 0.6, 0xe03131, gx + dx, 0.9, gz); addCol(gx + dx - 0.5, gx + dx + 0.5, gz - 0.4, gz + 0.4); }
    sign('부릉 주유소', '#2b8a3e', '#fff', 8, 1.2, gx, 4.4, gz + 6.05, 0);
    C.spot.gas = { x: gx, z: gz + 2.5 };
    // 나무 · 먼 산
    for (let k = 0; k < 260; k++) { const x = lerp(hw.x0 - 165, hw.x1 + 165, R()), z = lerp(hw.z0 - 165, 195, R()); if (inBand(x, z)) C.tree(x, z, rand(1.2, 2.2)); }
    for (let k = 0; k < 18; k++) {
      const a = Math.PI + k / 17 * Math.PI, r = 760;
      const hill = new THREE.Mesh(new THREE.ConeGeometry(rand(110, 200), rand(90, 200), 7), phong(k % 2 ? 0x5d8a48 : 0x6a8f5a)); hill.position.set(Math.cos(a) * r * 1.1, 20, Math.sin(a) * r * 0.8 - 60); group.add(hill);
      if (k % 3 === 0) { const cap = new THREE.Mesh(new THREE.ConeGeometry(50, 40, 7), phong(0xf4f6f8)); cap.position.copy(hill.position).add(V3(0, 70, 0)); group.add(cap); }
    }
  }
  // ---------- 은행 · 경찰서 · 병원 · 총포사 · 자동차 매장 ----------
  function front(i, j, w, d, h, style, nm, bg, fg) {
    const b = bc(i, j), x = b.x, z = b.z + 9;
    bld(x, z, w, d, h, style, { noRoof: h < 8 });
    sign(nm, bg, fg, Math.min(w * 0.8, 12), 1.6, x, Math.min(h - 1, 7), z + d / 2 + 0.06, 0);
    box(3, 3, 0.2, 0x1a2a3a, x, 1.5, z + d / 2 + 0.05, group, false);
    genericBlock(i, j, [2, 3]);
    return { x, z: z + d / 2 + 2 };
  }
  function civic() {
    const bk = bc(2, 1);
    C.spot.bank = front(2, 1, 22, 13, 14, 3, '🏦 황금은행', '#1a1407', '#ffd43b');
    for (let k = -2; k <= 2; k++) cyl(0.55, 0.55, 8, 10, 0xf4f0e0, bk.x + k * 4.2, 4, bk.z + 16.3);
    box(21, 1, 2.6, 0xf4f0e0, bk.x, 8.4, bk.z + 16.3);
    C.spot.police = front(5, 2, 24, 13, 12, 3, '🚓 주식왕 경찰서', '#1c3d7a', '#fff');
    box(24.2, 1.2, 13.2, 0x1c3d7a, C.spot.police.x, 6, C.spot.police.z - 8.5);
    C.spot.hospital = front(1, 2, 24, 13, 18, 3, '🏥 튼튼 병원', '#ffffff', '#e03131');
    box(3, 1, 0.3, 0xe03131, C.spot.hospital.x, 16, C.spot.hospital.z - 1.85); box(1, 3, 0.3, 0xe03131, C.spot.hospital.x, 16, C.spot.hospital.z - 1.85);
    C.spot.gunshop = front(6, 4, 14, 10, 6, 2, '🔫 불꽃 총포사', '#3a2a1a', '#ff922b');
    C.spot.dealer = front(3, 5, 22, 12, 7, 1, '🚗 부릉부릉 자동차', '#c92a2a', '#fff');
    const gb = bc(6, 1); bld(gb.x - 7, gb.z + 9, 10, 12, 8, 0, {}); bld(gb.x + 9, gb.z + 9, 8, 12, 8, 0, {});
    box(8, 0.5, 13, 0xf08c00, gb.x + 1, 7.7, gb.z + 9); for (const dx of [-2.6, 4.6]) cyl(0.2, 0.2, 7.5, 8, 0x555555, gb.x + dx, 3.75, gb.z + 15);
    sign('🔧 부릉 정비소 · 튜닝', '#f08c00', '#111', 9, 1.4, gb.x + 1, 6.6, gb.z + 15.3, 0);
    box(6, 0.04, 10, 0x6a6e76, gb.x + 1, 0.17, gb.z + 9, group, false); for (let k = 0; k < 4; k++) box(0.3, 0.05, 1.2, 0xffd43b, gb.x - 1.4 + (k % 2) * 4.8, 0.2, gb.z + 6 + Math.floor(k / 2) * 5, group, false);
    C.spot.garage = { x: gb.x + 1, z: gb.z + 12 };
    genericBlock(6, 1, [2, 3]);
    return ['2,1', '5,2', '1,2', '6,4', '3,5', '6,1'];
  }
  // ---------- 거리 소품: 버스정류장 · 소화전 · 쓰레기통 ----------
  function props() {
    const R = srng(5), hyd = [], bins = [];
    for (let i = I0; i <= I1; i++) for (let j = J0; j <= J1; j++) {
      const b = bc(i, j);
      if (R() < 0.5) hyd.push([b.x + 21, b.z + rand(-15, 15)]);
      if (R() < 0.6) bins.push([b.x + rand(-15, 15), b.z + 21]);
      if (R() < 0.12) { const x = b.x + 8, z = b.z + 20.8; box(4, 0.1, 1.4, 0x2a6aa8, x, 2.6, z); box(0.1, 2.5, 1.2, 0x9aa0a8, x - 1.9, 1.3, z); box(0.1, 2.5, 1.2, 0x9aa0a8, x + 1.9, 1.3, z); box(3.6, 0.1, 0.5, 0x6a4a2a, x, 0.6, z - 0.3); sign('🚌 정류장', '#2a6aa8', '#fff', 1.6, 0.4, x, 2.3, z + 0.65, 0, group, 256, 64); }
    }
    const o = new THREE.Object3D();
    const im = (list, geo, color, y) => { const m = new THREE.InstancedMesh(geo, phong(color), list.length); list.forEach((p, i) => { o.position.set(p[0], y, p[1]); o.updateMatrix(); m.setMatrixAt(i, o.matrix); addCol(p[0] - 0.3, p[0] + 0.3, p[1] - 0.3, p[1] + 0.3); }); m.castShadow = true; group.add(m); };
    im(hyd, new THREE.CylinderGeometry(0.2, 0.25, 0.8, 8), 0xe03131, 0.55); C.hydrants = hyd.map((p) => ({ x: p[0], z: p[1], t: 0 })); im(bins, new THREE.CylinderGeometry(0.3, 0.26, 0.9, 8), 0x2b8a3e, 0.6);
  }
  // ---------- 성능: 가만히 있는 건물들을 구역(청크)마다 재질별로 합치기 ----------
  function batch() {
    group.updateMatrixWorld(true);
    const CH = 112, buckets = new Map(), details = [], nm = new THREE.Matrix3(), v = new THREE.Vector3();
    const list = [];
    group.traverse((o) => { if (o.isMesh && !o.isInstancedMesh) list.push(o); });
    const dynAnc = (o) => { for (let p = o; p; p = p.parent) if (p.userData && p.userData.dyn) return true; return false; };
    const chunkOf = (x, z) => Math.floor(x / CH) + ',' + Math.floor(z / CH);
    for (const o of list) {
      if (dynAnc(o)) continue;
      const g = o.geometry; if (!g.boundingSphere) g.computeBoundingSphere();
      const sc = o.matrixWorld.getMaxScaleOnAxis(), rad = g.boundingSphere.radius * sc;
      if (rad > 45) continue;
      o.getWorldPosition(v);
      const key = chunkOf(v.x, v.z);
      const mats = Array.isArray(o.material) ? o.material : [o.material];
      if (mats.some((m) => m.map && !Array.isArray(o.material) && m.isMeshBasicMaterial)) { if (rad < 6) details.push([key, o]); continue; }
      nm.getNormalMatrix(o.matrixWorld);
      const pos = g.attributes.position, nor = g.attributes.normal, uv = g.attributes.uv, idx = g.index;
      const groups = g.groups.length ? g.groups : [{ start: 0, count: idx ? idx.count : pos.count, materialIndex: 0 }];
      for (const gr of groups) {
        const mat = mats[gr.materialIndex] || mats[0];
        const bk = key + '|' + mat.uuid;
        let B = buckets.get(bk); if (!B) { B = { key, mat, p: [], n: [], u: [] }; buckets.set(bk, B); }
        for (let i = gr.start; i < gr.start + gr.count; i++) {
          const k = idx ? idx.getX(i) : i;
          v.fromBufferAttribute(pos, k).applyMatrix4(o.matrixWorld); B.p.push(v.x, v.y, v.z);
          if (nor) { v.fromBufferAttribute(nor, k).applyMatrix3(nm).normalize(); B.n.push(v.x, v.y, v.z); } else B.n.push(0, 1, 0);
          if (uv) B.u.push(uv.getX(k), uv.getY(k)); else B.u.push(0, 0);
        }
      }
      o.parent.remove(o);
    }
    const chunks = new Map();
    const getC = (key) => { let c = chunks.get(key); if (!c) { const [i, j] = key.split(',').map(Number); c = { main: new THREE.Group(), detail: new THREE.Group(), x: (i + 0.5) * CH, z: (j + 0.5) * CH }; group.add(c.main, c.detail); chunks.set(key, c); } return c; };
    for (const B of buckets.values()) {
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(B.p, 3)); geo.setAttribute('normal', new THREE.Float32BufferAttribute(B.n, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(B.u, 2));
      geo.computeBoundingSphere();
      const m = new THREE.Mesh(geo, B.mat); m.castShadow = true; m.receiveShadow = true; getC(B.key).main.add(m);
    }
    for (const [key, o] of details) getC(key).detail.attach(o);
    C.chunks = [...chunks.values()];
  }
  C.cull = (cam) => {
    for (const c of C.chunks) { const d = Math.hypot(c.x - cam.x, c.z - cam.z); c.main.visible = d < 560; c.detail.visible = d < 230; }
  };
  C.build = function (companies) {
    ground();
    const special = new Set(['3,3', '4,3', '1,4', '3,2', '1,5', '5,1', '1,1', '5,3', '0,6', '2,5', '4,5', '5,5', '0,3']);
    companies.forEach((co) => special.add(co.block.join(',')));
    plaza(); park(); alley(); beach(); skyTower();
    companies.forEach((co) => hqBlock(co.block[0], co.block[1], co));
    homeOld(); officetel(); apartment(); penthouse(); house(); store(); restaurant(); carwash(); warehouse();
    civic().forEach((k) => special.add(k));
    for (let i = I0; i <= I1; i++) for (let j = J0; j <= J1; j++) if (!special.has(i + ',' + j)) genericBlock(i, j);
    lampsAndTrees(new Set(['4,3', '0,6']));
    outskirts(); props();
    plantTrees();
    batch();
    return group;
  };
  C.groundY = (x, z) => {
    const i = Math.round(x / P + 3), j = Math.round(z / P + 3);
    if (i < I0 || i > I1 || j < J0 || j > J1) return 0;
    const b = bc(i, j); return Math.abs(x - b.x) <= 22 && Math.abs(z - b.z) <= 22 ? 0.15 : 0;
  };
  C.update = (t, night) => {
    for (const f of C.anim) f(t);
    for (const m of W) m.emissiveIntensity = night * 0.95;
    if (C.lampHeadMat) C.lampHeadMat.emissiveIntensity = night * 1.4;
  };
  return C;
})();
