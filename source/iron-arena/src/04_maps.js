// ================= 맵 4개 (상자 충돌 + 계단 + 건물) =================
const WORLD = { cols: [], group: null, spawns: [], id: '', bound: 40 };
const MAPS = [
  { id: 'castle', name: '성 안뜰', desc: '성벽 위로 올라갈 수 있는 성 안뜰과 본성' },
  { id: 'village', name: '중세 마을', desc: '집 안으로 들어갈 수 있는 마을과 교회' },
  { id: 'arena', name: '투기장', desc: '가운데 높은 단이 있는 원형 투기장' },
  { id: 'ruins', name: '숲 속 폐허', desc: '무너진 성벽과 올라갈 수 있는 망루' },
];
let MB = null; // 지금 만드는 맵
function col(minx, miny, minz, maxx, maxy, maxz) { WORLD.cols.push({ min: [minx, miny, minz], max: [maxx, maxy, maxz] }); }
// 바닥 높이 y 에서 시작하는 상자 (가운데 x,z)
function B(x, y, z, w, h, d, tex = 'stone', color = 0xffffff, opt = {}) {
  const geo = tiledBox(w, h, d, opt.tile || 2);
  const m = new THREE.Mesh(geo, TEX[tex] ? mat(tex, color) : cmat(color));
  m.position.set(x, y + h / 2, z); m.castShadow = opt.shadow !== false; m.receiveShadow = true; MB.add(m);
  if (opt.solid !== false) col(x - w / 2, y, z - d / 2, x + w / 2, y + h, z + d / 2);
  return m;
}
function deco(obj, x, y, z, ry = 0) { obj.position.set(x, y, z); obj.rotation.y = ry; obj.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } }); MB.add(obj); return obj; }
function ground(size, tex, color = 0xffffff, tile = 4) {
  const geo = new THREE.PlaneGeometry(size, size); geo.rotateX(-Math.PI / 2);
  const uv = geo.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * size / tile, uv.getY(i) * size / tile);
  const m = new THREE.Mesh(geo, mat(tex, color)); m.receiveShadow = true; MB.add(m); return m;
}
function strip(x, z, w, d, tex, y = 0.01, tile = 3) { // 길 같은 바닥 띠
  const geo = new THREE.PlaneGeometry(w, d); geo.rotateX(-Math.PI / 2);
  const uv = geo.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * w / tile, uv.getY(i) * d / tile);
  const m = new THREE.Mesh(geo, mat(tex)); m.position.set(x, y, z); m.receiveShadow = true; MB.add(m);
}
// 계단: (x,z) 에서 시작, dir = 'N'(+z) 'S' 'E'(+x) 'W' 로 올라가요
function stairs(x, z, dir, n, w, stepH = 0.3, stepD = 0.42, base = 0, tex = 'stone') {
  for (let i = 0; i < n; i++) {
    const h = base + stepH * (i + 1), o = stepD * i + stepD / 2;
    const dx = dir === 'E' ? o : dir === 'W' ? -o : 0, dz = dir === 'N' ? o : dir === 'S' ? -o : 0;
    const sw = dir === 'N' || dir === 'S' ? w : stepD, sd = dir === 'N' || dir === 'S' ? stepD : w;
    B(x + dx, 0, z + dz, sw, h, sd, tex, 0xe8e0d0);
  }
}
// 집: 문이 있는 네 벽 + 지붕(장식). door: 'N' 'S' 'E' 'W' (여러 개면 'NS')
function house(x, z, w, d, h, door = 'S', opt = {}) {
  const tex = opt.tex || 'plaster', t = 0.3, dw = opt.doorW || 1.7, dh = 2.5;
  const wall = (cx, cz, len, alongX, hasDoor) => {
    if (!hasDoor) { B(cx, 0, cz, alongX ? len : t, h, alongX ? t : len, tex); return; }
    const side = (len - dw) / 2;
    const off = len / 2 - side / 2;
    if (alongX) { B(cx - off, 0, cz, side, h, t, tex); B(cx + off, 0, cz, side, h, t, tex); B(cx, dh, cz, dw, h - dh, t, tex); }
    else { B(cx, 0, cz - off, t, h, side, tex); B(cx, 0, cz + off, t, h, side, tex); B(cx, dh, cz, t, h - dh, dw, tex); }
  };
  wall(x, z + d / 2, w, true, door.includes('N')); wall(x, z - d / 2, w, true, door.includes('S'));
  wall(x + w / 2, z, d, false, door.includes('E')); wall(x - w / 2, z, d, false, door.includes('W'));
  // 바닥 판자
  strip(x, z, w - 0.3, d - 0.3, 'wood', 0.015, 2);
  // 창문 장식 (바깥 벽에 어두운 판)
  const win = (wx, wy, wz, ry) => { const m = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.8, 0.06), cmat(0x2a2016)); m.position.set(wx, wy, wz); m.rotation.y = ry; MB.add(m);
    const f = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.08, 0.1), cmat(0x5a3a20)); f.position.set(wx, wy - 0.42, wz); f.rotation.y = ry; MB.add(f); };
  if (!opt.noWin) {
    if (!door.includes('E')) win(x + w / 2 + 0.16, 1.7, z, Math.PI / 2); if (!door.includes('W')) win(x - w / 2 - 0.16, 1.7, z, Math.PI / 2);
    if (w > 5) { if (!door.includes('N')) { win(x - w / 4, 1.7, z + d / 2 + 0.16, 0); win(x + w / 4, 1.7, z + d / 2 + 0.16, 0); } if (!door.includes('S')) { win(x - w / 4, 1.7, z - d / 2 - 0.16, 0); win(x + w / 4, 1.7, z - d / 2 - 0.16, 0); } }
  }
  // 지붕 (박공): 긴 쪽 방향으로
  if (opt.roof !== false) {
    const along = w >= d, L = (along ? w : d) + 0.6, S = (along ? d : w) + 0.8, rh = opt.roofH || S * 0.45;
    const shape = new THREE.Shape(); shape.moveTo(-S / 2, 0); shape.lineTo(S / 2, 0); shape.lineTo(0, rh); shape.lineTo(-S / 2, 0);
    const g = new THREE.ExtrudeGeometry(shape, { depth: L, bevelEnabled: false }); g.translate(0, 0, -L / 2);
    const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) / 2, uv.getY(i) / 2);
    const r = new THREE.Mesh(g, mat(opt.roofTex || 'roof', opt.roofColor || 0xffffff)); r.position.set(x, h, z); if (along) r.rotation.y = Math.PI / 2;
    r.castShadow = true; r.receiveShadow = true; MB.add(r);
    // 천장 (안에서 하늘이 안 보이게)
    const c = new THREE.Mesh(new THREE.PlaneGeometry(w, d), mat('wood', 0x887766)); c.rotation.x = Math.PI / 2; c.position.set(x, h - 0.01, z); MB.add(c);
  }
}
function battlements(x0, x1, z0, z1, y, alongX) { // 성가퀴
  if (alongX) for (let x = x0; x < x1 - 0.1; x += 1.4) B(x + 0.4, y, z0, 0.8, 0.8, z1 - z0, 'stone', 0xdedad0, { solid: true });
  else for (let z = z0; z < z1 - 0.1; z += 1.4) B(x0, y, z + 0.4, x1 - x0, 0.8, 0.8, 'stone', 0xdedad0, { solid: true });
}
// ---- 소품 ----
function tree(x, z, s = 1, kind = 0) {
  const g = new THREE.Group();
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.18 * s, 0.28 * s, 2.4 * s, 7), cmat(0x5a3c22)); trunk.position.y = 1.2 * s; g.add(trunk);
  if (kind === 0) { for (let i = 0; i < 3; i++) { const c = new THREE.Mesh(new THREE.ConeGeometry((1.7 - i * 0.4) * s, 2 * s, 8), cmat([0x2f5a2a, 0x386a30, 0x417a36][i])); c.position.y = (2.3 + i * 1.1) * s; g.add(c); } }
  else { const c = new THREE.Mesh(new THREE.IcosahedronGeometry(1.6 * s, 1), cmat(0x4a7a34)); c.position.y = 3.2 * s; c.scale.y = 0.85; g.add(c); const c2 = new THREE.Mesh(new THREE.IcosahedronGeometry(1.1 * s, 1), cmat(0x558a3a)); c2.position.set(0.7 * s, 3.9 * s, 0.3 * s); g.add(c2); }
  deco(g, x, 0, z, Math.random() * 6);
  col(x - 0.32 * s, 0, z - 0.32 * s, x + 0.32 * s, 4 * s, z + 0.32 * s);
}
function crate(x, z, s = 1, y = 0) { B(x, y, z, s, s, s, 'wood', 0xd8b890, { tile: 1 }); }
function barrel(x, z, y = 0) {
  const g = new THREE.Group(); const b = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.38, 1, 10), mat('wood', 0xc89a6a)); b.position.y = 0.5; g.add(b);
  [0.15, 0.85].forEach((h) => { const r = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.4, 0.06, 10), cmat(0x444444)); r.position.y = h; g.add(r); });
  deco(g, x, y, z); col(x - 0.38, y, z - 0.38, x + 0.38, y + 1, z + 0.38);
}
function hay(x, z, ry = 0) { const m = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 0.6, 1.1, 12), cmat(0xd8b65a)); m.rotation.z = Math.PI / 2; const g = new THREE.Group(); g.add(m); m.position.y = 0.6; deco(g, x, 0, z, ry);
  const a = Math.abs(Math.cos(ry)) > 0.7; col(x - (a ? 0.55 : 0.6), 0, z - (a ? 0.6 : 0.55), x + (a ? 0.55 : 0.6), 1.2, z + (a ? 0.6 : 0.55)); }
function torch(x, y, z) {
  const g = new THREE.Group(); const s = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.03, 0.5, 5), cmat(0x3a2a1a)); s.position.y = 0.25; g.add(s);
  const f = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.25, 6), new THREE.MeshBasicMaterial({ color: 0xffb040 })); f.position.y = 0.6; g.add(f);
  g.position.set(x, y, z); MB.add(g);
}
function banner(x, y, z, ry, color) {
  const g = new THREE.Group();
  const cl = new THREE.Mesh(new THREE.PlaneGeometry(1, 2.2), new THREE.MeshLambertMaterial({ color, side: THREE.DoubleSide })); cl.position.y = -1.1; g.add(cl);
  const r = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 1.2, 5), cmat(0x3a2a1a)); r.rotation.z = Math.PI / 2; g.add(r);
  const e = new THREE.Mesh(new THREE.PlaneGeometry(0.4, 0.4), new THREE.MeshLambertMaterial({ color: 0xe8c860, side: THREE.DoubleSide })); e.position.set(0, -0.9, 0.005); e.rotation.z = Math.PI / 4; g.add(e);
  g.position.set(x, y, z); g.rotation.y = ry; MB.add(g);
}
function dummy(x, z) { // 훈련용 허수아비 (장식)
  const g = new THREE.Group(); const p = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 1.8, 6), cmat(0x5a3c22)); p.position.y = 0.9; g.add(p);
  const b = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.22, 0.7, 8), cmat(0xc8a860)); b.position.y = 1.25; g.add(b);
  const h = new THREE.Mesh(new THREE.SphereGeometry(0.17, 8, 6), cmat(0xc8a860)); h.position.y = 1.78; g.add(h);
  const a = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 1.1, 5), cmat(0x5a3c22)); a.rotation.z = Math.PI / 2; a.position.y = 1.4; g.add(a);
  deco(g, x, 0, z, Math.random() * 3); col(x - 0.25, 0, z - 0.25, x + 0.25, 2, z + 0.25);
}
function stall(x, z, ry, color) { // 시장 좌판
  B(x, 0, z, ry ? 1 : 2.4, 0.9, ry ? 2.4 : 1, 'wood', 0xd0a878);
  const g = new THREE.Group();
  const c = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.08, 1.6), cmat(color)); c.position.y = 2.3; c.rotation.x = 0.15; g.add(c);
  [[-1.3, -0.7], [1.3, -0.7], [-1.3, 0.7], [1.3, 0.7]].forEach(([a, b]) => { const p = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 2.3, 5), cmat(0x5a3c22)); p.position.set(a, 1.15, b); g.add(p); });
  for (let i = 0; i < 4; i++) { const f = new THREE.Mesh(new THREE.SphereGeometry(0.12, 6, 5), cmat([0xd83a2a, 0xe8a020, 0x6aa830, 0xa03080][i])); f.position.set(-0.8 + i * 0.5, 1.0, 0); g.add(f); }
  deco(g, x, 0, z, ry ? Math.PI / 2 : 0);
}
function well(x, z) {
  const g = new THREE.Group(); const r = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 0.9, 12, 1, true), mat('stone', 0xd8d0c0)); r.material.side = THREE.DoubleSide; r.position.y = 0.45; g.add(r);
  const wtr = new THREE.Mesh(new THREE.CircleGeometry(0.95, 12), cmat(0x2a4a6a)); wtr.rotation.x = -Math.PI / 2; wtr.position.y = 0.5; g.add(wtr);
  [-0.9, 0.9].forEach((a) => { const p = new THREE.Mesh(new THREE.BoxGeometry(0.12, 2, 0.12), cmat(0x5a3c22)); p.position.set(a, 1, 0); g.add(p); });
  const rf = new THREE.Mesh(new THREE.ConeGeometry(1.4, 0.8, 4), mat('roof')); rf.position.y = 2.3; rf.rotation.y = Math.PI / 4; g.add(rf);
  deco(g, x, 0, z); col(x - 1, 0, z - 1, x + 1, 1, z + 1);
}
function rock(x, z, s = 1) { const m = new THREE.Mesh(new THREE.DodecahedronGeometry(s, 0), cmat(0x7a776e)); m.scale.y = 0.6; m.rotation.set(Math.random(), Math.random() * 3, 0); const g = new THREE.Group(); g.add(m); m.position.y = s * 0.35; deco(g, x, 0, z); col(x - s * 0.8, 0, z - s * 0.8, x + s * 0.8, s * 0.85, z + s * 0.8); }
function fence(x0, z0, x1, z1) {
  const len = Math.hypot(x1 - x0, z1 - z0), n = Math.max(1, Math.round(len / 2));
  for (let i = 0; i <= n; i++) { const x = lerp(x0, x1, i / n), z = lerp(z0, z1, i / n); const p = new THREE.Mesh(new THREE.BoxGeometry(0.12, 1.1, 0.12), cmat(0x6a4a2a)); p.position.set(x, 0.55, z); p.castShadow = true; MB.add(p); }
  const alongX = Math.abs(x1 - x0) > Math.abs(z1 - z0);
  [0.4, 0.85].forEach((y) => { const r = new THREE.Mesh(new THREE.BoxGeometry(alongX ? len : 0.06, 0.1, alongX ? 0.06 : len), cmat(0x7a5a34)); r.position.set((x0 + x1) / 2, y, (z0 + z1) / 2); r.castShadow = true; MB.add(r); });
  col(Math.min(x0, x1) - 0.1, 0, Math.min(z0, z1) - 0.1, Math.max(x0, x1) + 0.1, 1.1, Math.max(z0, z1) + 0.1);
}
function cart(x, z, ry) {
  const g = new THREE.Group(); const b = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.5, 2.2), mat('wood', 0xc8a070)); b.position.y = 0.85; g.add(b);
  [[-0.78, -0.6], [0.78, -0.6], [-0.78, 0.6], [0.78, 0.6]].forEach(([a, c]) => { const w = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.45, 0.1, 10), cmat(0x4a3420)); w.rotation.z = Math.PI / 2; w.position.set(a, 0.45, c); g.add(w); });
  const h = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.1, 1.6), cmat(0x5a3c22)); h.position.set(0, 0.6, 1.8); g.add(h);
  deco(g, x, 0, z, ry); const a = Math.abs(Math.sin(ry)) > 0.7; col(x - (a ? 1.1 : 0.75), 0, z - (a ? 0.75 : 1.1), x + (a ? 1.1 : 0.75), 1.1, z + (a ? 0.75 : 1.1));
}
function column(x, z, h, r = 0.45, broken = false) {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r * 1.05, h, 10), mat('stone', 0xe8e2d4)); m.position.set(x, h / 2, z); m.castShadow = m.receiveShadow = true; MB.add(m);
  B(x, 0, z, r * 2.6, 0.3, r * 2.6, 'stone', 0xd0c8b8);
  if (!broken) B(x, h - 0.2, z, r * 2.6, 0.3, r * 2.6, 'stone', 0xd0c8b8, { solid: false });
  col(x - r, 0, z - r, x + r, h, z + r);
}
// 원형 벽: 보이는 건 원통, 충돌은 작은 상자들로
function ringWall(R, h, tex = 'stone', seg = 64) {
  const g = new THREE.CylinderGeometry(R, R, h, seg, 1, true);
  const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * (2 * Math.PI * R) / 3, uv.getY(i) * h / 3);
  const m = new THREE.Mesh(g, mat(tex, 0xe0d8c8)); m.material = m.material.clone(); m.material.side = THREE.DoubleSide; m.position.y = h / 2; m.receiveShadow = true; MB.add(m);
  const n = Math.ceil(2 * Math.PI * R / 1.2);
  for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2, x = Math.cos(a) * (R + 0.5), z = Math.sin(a) * (R + 0.5); col(x - 0.8, 0, z - 0.8, x + 0.8, h, z + 0.8); }
}
function sky(top, bot) {
  const c = document.createElement('canvas'); c.width = 4; c.height = 256; const g = c.getContext('2d');
  const gr = g.createLinearGradient(0, 0, 0, 256); gr.addColorStop(0, top); gr.addColorStop(1, bot); g.fillStyle = gr; g.fillRect(0, 0, 4, 256);
  const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; scene.background = t;
}

// ---------- 맵 만들기 ----------
function buildMap(id) {
  if (WORLD.group) { scene.remove(WORLD.group); WORLD.group.traverse((o) => { if (o.geometry) o.geometry.dispose(); }); }
  WORLD.cols = []; WORLD.spawns = []; WORLD.id = id;
  MB = new THREE.Group(); WORLD.group = MB; scene.add(MB);
  const spawnAt = (l) => { WORLD.spawns = l.map(([x, z]) => [x, 0, z, Math.atan2(-x, -z)]); };
  const ring = (r, n, y = 0) => { for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2 + 0.3; WORLD.spawns.push([Math.cos(a) * r, y, Math.sin(a) * r, Math.atan2(-Math.cos(a), -Math.sin(a))]); } };
  if (id === 'castle') {
    sky('#7fb0e0', '#e8dcc0'); scene.fog = new THREE.Fog(0xd8d0bc, 40, 120); hemi.intensity = 0.75; sun.intensity = 1.05;
    ground(160, 'grass', 0xffffff, 4);
    strip(0, 0, 60, 60, 'cobble', 0.012, 3);
    const R = 30, T = 1.6, H = 4.2;
    // 바깥 성벽 (위로 다닐 수 있어요)
    B(0, 0, R + T / 2, 2 * R + 2 * T, H, T); B(0, 0, -R - T / 2, 2 * R + 2 * T, H, T);
    B(R + T / 2, 0, 0, T, H, 2 * R); B(-R - T / 2, 0, 0, T, H, 2 * R);
    battlements(-R - T, R + T, R + T - 0.4, R + T, H, true); battlements(-R - T, R + T, -R - T, -R - T + 0.4, H, true);
    battlements(R + T - 0.4, R + T, -R, R, H, false); battlements(-R - T, -R - T + 0.4, -R, R, H, false);
    // 모서리 탑
    [[1, 1], [1, -1], [-1, 1], [-1, -1]].forEach(([a, b]) => { B(a * (R + 0.5), 0, b * (R + 0.5), 5, 7.5, 5, 'stone', 0xd8d2c4); const c = new THREE.Mesh(new THREE.ConeGeometry(3.8, 3.5, 4), mat('roof')); c.position.set(a * (R + 0.5), 9.25, b * (R + 0.5)); c.rotation.y = Math.PI / 4; c.castShadow = true; MB.add(c); });
    // 성벽으로 올라가는 계단 (두 군데)
    stairs(-R + 1.0, -18, 'W', 0, 2); // (자리 맞춤용)
    for (let i = 0; i < 14; i++) B(-R + 1.1, 0, -22 + i * 0.42, 2.2, 0.3 * (i + 1), 0.42, 'stone', 0xe8e0d0);
    for (let i = 0; i < 14; i++) B(R - 1.1, 0, 22 - i * 0.42, 2.2, 0.3 * (i + 1), 0.42, 'stone', 0xe8e0d0);
    B(-R + 1.1, 0, -15.9, 2.2, H, 1.0); B(R - 1.1, 0, 15.9, 2.2, H, 1.0); // 계단 끝 받침
    // 성문 (남쪽, 닫혀 있음)
    B(0, 0, -R + 0.3, 5, 5.5, 1.2, 'stone', 0xc8c0b0); const gate = new THREE.Mesh(new THREE.BoxGeometry(3.2, 3.4, 0.2), mat('wood', 0x9a7a5a)); gate.position.set(0, 1.7, -R + 0.95); MB.add(gate);
    // 본성 (가운데, 문 두 개, 안에 기둥과 2층 발코니)
    const kx = 0, kz = 8, kw = 16, kd = 11, kh = 6;
    house(kx, kz, kw, kd, kh, 'NS', { tex: 'stone', roofTex: 'roof', doorW: 2.4, noWin: true });
    for (let i = 0; i < 13; i++) B(kx + kw / 2 - 1.1, 0, kz - 3.2 + i * 0.42, 1.6, 0.25 * (i + 1), 0.42, 'wood', 0xd8b890);
    B(kx + kw / 2 - 2.4, 3.25, kz + 3.5, 4.4, 0.25, 3.5, 'wood', 0xd8b890); // 발코니
    B(kx + kw / 2 - 4.5, 3.5, kz + 3.5, 0.15, 0.9, 3.5, 'wood', 0x9a7a5a); // 난간
    column(kx - 3, kz - 2, kh - 0.2, 0.35); column(kx - 3, kz + 2, kh - 0.2, 0.35); column(kx + 1, kz - 2, kh - 0.2, 0.35);
    B(kx - 5, 0, kz + 4.2, 3, 0.9, 1.2, 'wood', 0xc8a070); // 탁자
    banner(kx - 4, 5.2, kz - kd / 2 - 0.2, 0, 0xa02020); banner(kx + 4, 5.2, kz - kd / 2 - 0.2, 0, 0x2040a0);
    torch(kx - 1.6, 2.4, kz - kd / 2 - 0.25); torch(kx + 1.6, 2.4, kz - kd / 2 - 0.25);
    // 마당 소품
    well(-12, -10); stall(12, -14, 0, 0xc04040); stall(17, -9, 1, 0x4060c0); stall(-18, 4, 1, 0x40a050);
    crate(14, 0); crate(15.1, 0.3); crate(14.5, 0.1, 1, 1); barrel(-20, -18); barrel(-21, -17); barrel(20, 12); hay(-10, 20, 0.3); hay(-8.5, 21, 1.3);
    dummy(8, -20); dummy(10, -21); dummy(12, -20);
    B(-14, 0, 14, 6, 1.2, 1, 'stone', 0xd8d0c0); B(18, 0, 20, 1, 1.2, 7, 'stone', 0xd8d0c0); // 낮은 담
    house(-20, 18, 6, 5, 3.4, 'E', { tex: 'plaster' }); // 마구간
    spawnAt([[-20, -4], [-8, -22], [8, -24], [20, -4], [-22, 10], [-4, 22], [10, 22], [22, 6]]);
    WORLD.bound = R - 0.5;
  } else if (id === 'village') {
    sky('#8ab8e8', '#f0e4c8'); scene.fog = new THREE.Fog(0xe4dcc4, 45, 130); hemi.intensity = 0.8; sun.intensity = 1.0;
    ground(200, 'grass', 0xffffff, 4);
    strip(0, 0, 80, 6, 'cobble', 0.012); strip(0, 0, 6, 80, 'cobble', 0.013); strip(0, 0, 18, 18, 'cobble', 0.014);
    // 분수 광장
    const f = new THREE.Mesh(new THREE.CylinderGeometry(2.4, 2.6, 0.7, 14), mat('stone', 0xe0d8c8)); f.position.y = 0.35; f.castShadow = f.receiveShadow = true; MB.add(f);
    const fw = new THREE.Mesh(new THREE.CylinderGeometry(2.2, 2.2, 0.05, 14), cmat(0x3a6a9a)); fw.position.y = 0.68; MB.add(fw);
    const fp = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.4, 2.2, 8), mat('stone', 0xe0d8c8)); fp.position.y = 1.1; fp.castShadow = true; MB.add(fp);
    col(-2.2, 0, -2.2, 2.2, 0.7, 2.2); col(-0.4, 0, -0.4, 0.4, 2.2, 0.4);
    // 집들 (모두 들어갈 수 있어요)
    house(-14, 12, 8, 6, 3.6, 'S'); house(14, 12, 7, 7, 3.6, 'SW'); house(-14, -12, 7, 6, 3.6, 'N');
    house(14, -12, 8, 6, 3.6, 'NE', { tex: 'stone', roofColor: 0x8899aa }); house(-28, 0, 6, 8, 3.4, 'E'); house(28, 3, 6, 9, 3.4, 'W', { tex: 'wood' });
    house(-26, 24, 6, 5, 3.2, 'SE', { tex: 'wood' }); house(24, -26, 7, 5, 3.2, 'N');
    // 교회 (종탑)
    house(-2, 28, 10, 12, 5.5, 'S', { tex: 'stone', doorW: 2.2, noWin: false, roofColor: 0x7788aa });
    B(-2, 0, 35.5, 4, 11, 4, 'stone', 0xe8e2d4); const sp = new THREE.Mesh(new THREE.ConeGeometry(3, 4, 4), mat('roof', 0x7788aa)); sp.position.set(-2, 13, 35.5); sp.rotation.y = Math.PI / 4; sp.castShadow = true; MB.add(sp);
    B(-5, 0, 30, 3, 0.6, 1, 'wood', 0xb89060); B(1, 0, 30, 3, 0.6, 1, 'wood', 0xb89060); B(-5, 0, 26, 3, 0.6, 1, 'wood', 0xb89060); B(1, 0, 26, 3, 0.6, 1, 'wood', 0xb89060);
    // 대장간 (지붕 없는 작업장 + 높은 단)
    B(8, 0, -24, 6, 0.9, 4, 'stone', 0xc8c0b0); stairs(8, -21.7, 'S', 0, 2);
    for (let i = 0; i < 3; i++) B(5.5 + 0.25 + i * 0.5 - 0.5, 0, -21.6, 0.5, 0.3 * (i + 1), 0.6, 'stone', 0xd8d0c0);
    B(9.5, 0.9, -24.5, 1.4, 1, 1.2, 'stone', 0x666666); torch(9.5, 2.0, -24.5);
    // 소품
    cart(6, 6, 0.4); cart(-6, -18, 1.8); well(20, 20); stall(-8, 5, 0, 0xc05030); stall(8, -5, 0, 0x3a7ac0);
    barrel(-10, 6); barrel(-11, 7); crate(10, 6); crate(11, 6.2); crate(10.4, 6, 1, 1); hay(20, -5, 0.2); hay(21.5, -4.5, 1.2); hay(-20, -20, 0.6);
    fence(-34, -34, -34, 34); fence(34, -34, 34, 34); fence(-34, 34, 34, 34); fence(-34, -34, 34, -34);
    fence(18, 16, 24, 16); fence(-22, -24, -16, -24);
    for (let i = 0; i < 26; i++) { const a = Math.random() * Math.PI * 2, r = rand(37, 48); tree(Math.cos(a) * r, Math.sin(a) * r, rand(0.9, 1.4), i % 2); }
    tree(-20, 8, 1, 1); tree(22, -16, 1.1, 1); tree(-6, -28, 1, 0); tree(30, 22, 1.2, 0);
    banner(-1, 2.6, 0.45, 0, 0xc02828);
    spawnAt([[-22, -4], [-4, -10], [4, -18], [24, -8], [-22, 6], [-4, 10], [6, 16], [24, 12]]);
    WORLD.bound = 33.5;
  } else if (id === 'arena') {
    sky('#e8a060', '#f8e0b0'); scene.fog = new THREE.Fog(0xf0d0a0, 40, 120); hemi.intensity = 0.7; sun.intensity = 1.15;
    ground(200, 'sand', 0xffffff, 4);
    const R = 24; ringWall(R, 3.2, 'stone');
    // 관중석 (계단식, 장식)
    const stm = mat('stone', 0xc8b8a0).clone(); stm.side = THREE.DoubleSide;
    for (let i = 0; i < 5; i++) {
      const r0 = R + i * 1.6, r1 = r0 + 1.6, h = 3.2 + i * 1.2;
      const top = new THREE.Mesh(new THREE.RingGeometry(r0, r1, 64, 1), stm); top.rotation.x = -Math.PI / 2; top.position.y = h; top.receiveShadow = true; MB.add(top);
      if (i > 0) { const side = new THREE.Mesh(new THREE.CylinderGeometry(r0, r0, 1.2, 64, 1, true), stm); side.position.y = h - 0.6; MB.add(side); }
    }
    const outer = new THREE.Mesh(new THREE.CylinderGeometry(R + 8, R + 8, 9, 64, 1, true), stm); outer.position.y = 4.5; MB.add(outer);
    for (let i = 0; i < 16; i++) { const a = (i / 16) * Math.PI * 2; banner(Math.cos(a) * (R - 0.3), 3.1, Math.sin(a) * (R - 0.3), -a - Math.PI / 2, i % 2 ? 0xa02020 : 0xd0a020); }
    // 가운데 단 (네 방향 계단)
    const ph = 1.5; B(0, 0, 0, 9, ph, 9, 'stone', 0xd8d0c0);
    stairs(0, 4.5, 'S', 0, 3); // 자리 맞춤
    for (const [dx, dz, dir] of [[0, 1, 'N'], [0, -1, 'S'], [1, 0, 'E'], [-1, 0, 'W']]) {
      for (let i = 0; i < 5; i++) { const o = 4.5 + 2.1 - i * 0.42 - 0.21; const h = 0.3 * (i + 1); if (dz) B(0, 0, dz * o, 3, h, 0.42, 'stone', 0xe0d8c8); else B(dx * o, 0, 0, 0.42, h, 3, 'stone', 0xe0d8c8); }
    }
    // 기둥과 엄폐물
    for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2 + Math.PI / 8; column(Math.cos(a) * 14, Math.sin(a) * 14, i % 3 === 0 ? 2.2 : 5, 0.55, i % 3 === 0); }
    for (let i = 0; i < 4; i++) { const a = (i / 4) * Math.PI * 2; const x = Math.cos(a) * 9.5, z = Math.sin(a) * 9.5; if (i % 2) B(x, 0, z, 1, 1.3, 3.2, 'wood', 0xc0a080); else B(x, 0, z, 3.2, 1.3, 1, 'wood', 0xc0a080); }
    // 무기 걸이 (장식)
    for (let i = 0; i < 4; i++) { const a = (i / 4) * Math.PI * 2 + Math.PI / 4; const g = new THREE.Group(); const r = new THREE.Mesh(new THREE.BoxGeometry(2, 0.12, 0.12), cmat(0x5a3c22)); r.position.y = 1.4; g.add(r);
      ['zwei', 'halberd', 'long', 'mace', 'spear'].forEach((w, j) => { const m = buildWeapon(w); m.position.set(-0.8 + j * 0.4, 0.2, 0.08); m.rotation.z = 0.08; g.add(m); });
      deco(g, Math.cos(a) * (R - 0.6), 0, Math.sin(a) * (R - 0.6), -a - Math.PI / 2); }
    ring(17, 8);
    WORLD.bound = R - 0.5;
  } else { // ruins
    sky('#6a8ab0', '#c8d0c0'); scene.fog = new THREE.Fog(0xa8b8a8, 30, 95); hemi.intensity = 0.7; sun.intensity = 0.9;
    ground(200, 'grass', 0xc8d8b8, 4);
    strip(0, 0, 14, 44, 'dirt', 0.012); strip(-10, 6, 26, 6, 'dirt', 0.013);
    // 무너진 벽들
    const wall = (x, z, w, d, h) => B(x, 0, z, w, h, d, 'stone', 0xc8c4b8);
    wall(-8, 10, 8, 1, 3.2); wall(-12.5, 6, 1, 7, 2.2); wall(-4, 6.5, 1, 3, 1.3); wall(6, 12, 1, 9, 3.5); wall(10, 16, 7, 1, 2.4); wall(12, -4, 7, 1, 1.4);
    wall(-16, -10, 1, 8, 2.8); wall(-12, -14, 7, 1, 3.4); wall(4, -14, 1, 6, 2); wall(16, 4, 1, 5, 1.1); wall(-20, 14, 6, 1, 1.6); wall(20, -16, 1, 8, 3);
    // 부서진 기둥 줄
    for (let i = 0; i < 6; i++) column(-3 + (i % 2) * 6, -20 + Math.floor(i / 2) * 5, [4.5, 2, 3.5, 4.5, 1.4, 4.5][i], 0.45, i % 2 === 1);
    // 망루 (안쪽 계단으로 올라가요)
    const tx = 16, tz = 18, tw = 7, th = 6.5, t = 0.5;
    B(tx, 0, tz + tw / 2 - t / 2, tw, th, t, 'stone', 0xb8b4a8); B(tx + tw / 2 - t / 2, 0, tz, t, th, tw, 'stone', 0xb8b4a8);
    B(tx - tw / 2 + t / 2, 0, tz + 1.2, t, th, tw - 2.4 + 0.0, 'stone', 0xb8b4a8);
    B(tx - 1.6, 0, tz - tw / 2 + t / 2, tw - 3.2, th, t, 'stone', 0xb8b4a8); B(tx + 3, 0, tz - tw / 2 + t / 2, 1, th, t, 'stone', 0xb8b4a8);
    B(tx + 2.3, 2.5, tz - tw / 2 + t / 2, 1.6, th - 2.5, t, 'stone', 0xb8b4a8); // 입구 위
    for (let i = 0; i < 10; i++) B(tx - tw / 2 + 1.2, 0, tz - 2.3 + i * 0.42, 1.4, 0.3 * (i + 1), 0.42, 'stone', 0xd8d0c0);
    B(tx + 0.4, 3.0, tz + 1.9, tw - 1.2, 0.3, 2.6, 'wood', 0xc0a070); B(tx + 1.8, 3.0, tz, 2.6, 0.3, 2.2, 'wood', 0xc0a070); // 2층 바닥
    // 숲
    for (let i = 0; i < 40; i++) { const a = Math.random() * Math.PI * 2, r = rand(26, 46); tree(Math.cos(a) * r, Math.sin(a) * r, rand(0.9, 1.5), i % 3 ? 0 : 1); }
    [[-22, 0], [22, -2], [-6, 22], [8, -26], [-24, -22], [26, 10], [-18, 24]].forEach(([x, z], i) => tree(x, z, 1.1, i % 2));
    rock(-6, -6, 1.1); rock(8, 2, 0.8); rock(-18, 2, 1.3); rock(14, -22, 1); rock(2, 18, 0.9);
    const log = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.4, 5, 8), cmat(0x5a3c22)); log.rotation.z = Math.PI / 2; log.position.set(-2, 0.35, 12); log.castShadow = true; MB.add(log); col(-4.5, 0, 11.6, 0.5, 0.75, 12.4);
    // 경계 (바위 울타리)
    const Bd = 30; for (let i = 0; i < 36; i++) { const a = (i / 36) * Math.PI * 2; rock(Math.cos(a) * (Bd + 1.5), Math.sin(a) * (Bd + 1.5), rand(1.4, 2)); }
    spawnAt([[-20, -4], [-8, -4], [0, -6], [10, -8], [-8, 16], [0, 6], [10, 8], [22, 4]]);
    WORLD.bound = Bd;
  }
  // 경계 밖으로 못 나가게 (보이지 않는 벽)
  const b = WORLD.bound + 1, H = 30;
  col(-b - 2, 0, -b - 2, b + 2, H, -b); col(-b - 2, 0, b, b + 2, H, b + 2); col(-b - 2, 0, -b, -b, H, b); col(b, 0, -b, b + 2, H, b);
  buildGrid();
  if (window.applyView) applyView();
}
// 충돌 상자를 칸으로 나눠 빨리 찾기
const GRID = { cell: 4, map: new Map() };
function buildGrid() {
  GRID.map.clear();
  WORLD.cols.forEach((c, i) => {
    for (let gx = Math.floor(c.min[0] / GRID.cell); gx <= Math.floor(c.max[0] / GRID.cell); gx++)
      for (let gz = Math.floor(c.min[2] / GRID.cell); gz <= Math.floor(c.max[2] / GRID.cell); gz++) {
        const k = gx * 10007 + gz; let a = GRID.map.get(k); if (!a) GRID.map.set(k, (a = [])); a.push(c);
      }
  });
}
const _near = new Set();
function colsNear(x, z, r) {
  _near.clear();
  for (let gx = Math.floor((x - r) / GRID.cell); gx <= Math.floor((x + r) / GRID.cell); gx++)
    for (let gz = Math.floor((z - r) / GRID.cell); gz <= Math.floor((z + r) / GRID.cell); gz++) { const a = GRID.map.get(gx * 10007 + gz); if (a) for (const c of a) _near.add(c); }
  return _near;
}
