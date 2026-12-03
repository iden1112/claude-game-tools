// ===================== 실내 (집들 · 편의점) =====================
const INT = (() => {
  const R = {};
  const box = (w, h, d, c, x, y, z, p) => CITY.box(w, h, d, typeof c === 'number' ? CITY.phong(c) : c, x, y, z, p);
  const cyl = (rt, rb, h, s, c, x, y, z, p) => CITY.cyl(rt, rb, h, s, typeof c === 'number' ? CITY.phong(c) : c, x, y, z, p);
  function room(id, name, ox, w, d, floorC, wallC, opt) {
    opt = opt || {};
    const g = new THREE.Group(); g.position.set(ox, opt.y || 0, 0); g.visible = false; G.scene.add(g);
    const fl = box(w, 0.2, d, floorC, 0, -0.1, 0, g); fl.castShadow = false;
    if (opt.tiles) for (let i = -w / 2 + 1; i < w / 2; i += 2) for (let j = -d / 2 + 1; j < d / 2; j += 2) if (((i + j) / 2 & 1) === 0) { const t = box(1.96, 0.02, 1.96, opt.tiles, i, 0.01, j, g); t.castShadow = false; }
    const H = opt.h || 3, T = 0.3;
    const wm = CITY.phong(wallC);
    const walls = [];
    const mk = (ww, dd, x, z, nx, nz) => { const m = box(ww, H, dd, wm, x, H / 2, z, g); m.castShadow = false; walls.push({ m, nx, nz, x, z }); };
    mk(w + T * 2, T, 0, -d / 2 - T / 2, 0, -1); mk(w + T * 2, T, 0, d / 2 + T / 2, 0, 1);
    mk(T, d, -w / 2 - T / 2, 0, -1, 0); mk(T, d, w / 2 + T / 2, 0, 1, 0);
    // 천장 · 천장등 (1인칭이라 다 막힌 방)
    const ceil = box(w + T * 2, 0.15, d + T * 2, opt.ceil || 0xf4f2ee, 0, H + 0.075, 0, g); ceil.castShadow = false;
    const lampM = new THREE.MeshBasicMaterial({ color: 0xfff6dc });
    const nx = Math.max(1, Math.round(w / 5)), nz = Math.max(1, Math.round(d / 5));
    for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) { const l = box(1.2, 0.05, 0.6, lampM, -w / 2 + (i + 0.5) * w / nx, H - 0.03, -d / 2 + (j + 0.5) * d / nz, g); l.castShadow = false; }
    // 걸레받이 · 몰딩
    for (const [ww, dd, x, z] of [[w, 0.06, 0, -d / 2 + 0.03], [w, 0.06, 0, d / 2 - 0.03], [0.06, d, -w / 2 + 0.03, 0], [0.06, d, w / 2 - 0.03, 0]]) { box(ww, 0.15, dd, 0xf4f0e8, x, 0.075, z, g).castShadow = false; box(ww, 0.1, dd, 0xffffff, x, H - 0.05, z, g).castShadow = false; }
    CITY.addCol(ox - w / 2 - 2, ox + w / 2 + 2, -d / 2 - 2, -d / 2, id); CITY.addCol(ox - w / 2 - 2, ox + w / 2 + 2, d / 2, d / 2 + 2, id);
    CITY.addCol(ox - w / 2 - 2, ox - w / 2, -d / 2, d / 2, id); CITY.addCol(ox + w / 2, ox + w / 2 + 2, -d / 2, d / 2, id);
    // 문 (문틀 + 손잡이)
    if (!opt.noDoor) {
      box(1.6, 2.5, 0.1, 0x5a3a22, 0, 1.25, d / 2 - 0.04, g).castShadow = false;
      box(1.3, 2.3, 0.08, opt.doorColor || 0x8a5a32, 0, 1.15, d / 2 - 0.08, g).castShadow = false;
      cyl(0.05, 0.05, 0.12, 8, 0xe8c060, 0.48, 1.1, d / 2 - 0.15, g).rotation.x = Math.PI / 2;
    }
    const r = { id, name, ox, oz: 0, w, d, h: H, y: opt.y || 0, g, walls, ceil, spawn: { x: ox, z: d / 2 - 1.3 }, lightPos: V3(ox, (opt.y || 0) + H - 0.4, 0) };
    R[id] = r;
    if (!opt.noDoor) G.interacts.push({ area: id, x: ox, z: d / 2 - 0.6, r: 1.8, label: () => WORLD.exitLabel(id), act: () => WORLD.exitInterior() });
    return r;
  }
  const add = (r, o, x, z, ry) => { o.position.set(x, 0, z); o.rotation.y = ry || 0; r.g.add(o); return o; };
  const col = (r, x, z, hw, hd) => CITY.addCol(r.ox + x - hw, r.ox + x + hw, z - hd, z + hd, r.id);
  const F = {};
  F.bed = (c, cheap) => { const g = new THREE.Group(); box(2.2, 0.35, 1.5, cheap ? 0x6a5a4a : 0x7a5a3a, 0, 0.25, 0, g); box(2.1, 0.22, 1.4, 0xf0f0f0, 0, 0.53, 0, g); box(1.3, 0.12, 1.42, c, 0.35, 0.68, 0, g); box(0.45, 0.16, 0.9, 0xffffff, -0.78, 0.7, 0, g); if (!cheap) box(0.12, 1.1, 1.5, 0x6a4a2a, -1.08, 0.55, 0, g); return g; };
  F.desk = (old) => {
    const g = new THREE.Group(); box(1.6, 0.06, 0.75, old ? 0x8a7a60 : 0xd8c8a8, 0, 0.75, 0, g);
    for (const [x, z] of [[-0.75, -0.33], [0.75, -0.33], [-0.75, 0.33], [0.75, 0.33]]) box(0.05, 0.75, 0.05, 0x444444, x, 0.375, z, g);
    if (old) { box(0.6, 0.5, 0.5, 0xd8d0b8, 0, 1.05, -0.12, g); const s = box(0.46, 0.36, 0.02, new THREE.MeshBasicMaterial({ color: 0x3a8a5a }), 0, 1.07, 0.14, g); }
    else { box(0.9, 0.5, 0.05, 0x222222, 0, 1.15, -0.2, g); box(0.84, 0.44, 0.01, new THREE.MeshBasicMaterial({ color: 0x4dabf7 }), 0, 1.15, -0.17, g); box(0.08, 0.3, 0.08, 0x222222, 0, 0.9, -0.22, g); }
    box(0.5, 0.03, 0.16, 0x333333, 0, 0.79, 0.15, g);
    box(0.5, 0.08, 0.5, 0x333a44, 0, 0.5, 0.7, g); box(0.5, 0.6, 0.08, 0x333a44, 0, 0.85, 0.95, g); cyl(0.04, 0.04, 0.45, 6, 0x555555, 0, 0.23, 0.7, g);
    return g;
  };
  F.fridge = (c) => { const g = new THREE.Group(); box(0.85, 1.9, 0.75, c || 0xe8ecef, 0, 0.95, 0, g); box(0.86, 0.02, 0.76, 0x999999, 0, 1.25, 0, g); box(0.04, 0.5, 0.05, 0x888888, -0.32, 1.5, 0.4, g); box(0.04, 0.4, 0.05, 0x888888, -0.32, 0.8, 0.4, g); return g; };
  F.tv = () => { const g = new THREE.Group(); box(1.9, 0.5, 0.45, 0x3a3030, 0, 0.25, 0, g); box(1.8, 1.05, 0.08, 0x111111, 0, 1.15, 0, g); const s = new THREE.Mesh(new THREE.PlaneGeometry(1.7, 0.95), new THREE.MeshBasicMaterial({ map: CITY.textTex('📺 주식왕 뉴스', '#123a6a', '#ffe066', 256, 144) })); s.position.set(0, 1.15, 0.045); g.add(s); return g; };
  F.coffee = () => { const g = new THREE.Group(); box(1.4, 0.9, 0.6, 0xd8c8a8, 0, 0.45, 0, g); box(0.4, 0.5, 0.35, 0x222222, 0.2, 1.15, 0, g); box(0.1, 0.12, 0.1, 0xffffff, 0.2, 0.96, 0.1, g); return g; };
  F.sofa = (c) => { const g = new THREE.Group(); box(2.2, 0.45, 0.9, c, 0, 0.3, 0, g); box(2.2, 0.6, 0.25, c, 0, 0.75, -0.35, g); box(0.25, 0.65, 0.9, c, -1.0, 0.45, 0, g); box(0.25, 0.65, 0.9, c, 1.0, 0.45, 0, g); return g; };
  F.plant = () => { const g = new THREE.Group(); cyl(0.22, 0.17, 0.4, 8, 0xc8743a, 0, 0.2, 0, g); const l = new THREE.Mesh(new THREE.IcosahedronGeometry(0.45, 0), CITY.phong(0x3f8f3a)); l.position.y = 0.8; l.scale.y = 1.4; l.castShadow = true; g.add(l); return g; };
  F.treadmill = () => { const g = new THREE.Group(); box(0.8, 0.2, 1.9, 0x333333, 0, 0.1, 0, g); box(0.7, 0.03, 1.6, 0x111111, 0, 0.22, 0.05, g); box(0.06, 1.1, 0.06, 0x888888, -0.36, 0.7, -0.8, g); box(0.06, 1.1, 0.06, 0x888888, 0.36, 0.7, -0.8, g); box(0.8, 0.3, 0.25, 0x333333, 0, 1.3, -0.8, g); return g; };
  F.arcade = () => { const g = new THREE.Group(); box(0.8, 1.8, 0.7, 0x7048e8, 0, 0.9, 0, g); const s = new THREE.Mesh(new THREE.PlaneGeometry(0.6, 0.5), new THREE.MeshBasicMaterial({ map: CITY.textTex('🐹 GAME', '#111', '#69db7c', 128, 96) })); s.position.set(0, 1.35, 0.36); g.add(s); box(0.7, 0.1, 0.3, 0x222222, 0, 1.0, 0.4, g); return g; };
  F.cat = () => {
    const g = new THREE.Group(); const c = 0xf0a050;
    box(0.5, 0.28, 0.25, c, 0, 0.3, 0, g); const h = cyl(0.15, 0.15, 0.22, 8, c, 0.3, 0.48, 0, g); h.rotation.z = Math.PI / 2;
    for (const z of [-0.07, 0.07]) { const e = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.12, 4), CITY.phong(c)); e.position.set(0.3, 0.64, z); g.add(e); const ey = new THREE.Mesh(new THREE.SphereGeometry(0.045, 8, 6), new THREE.MeshPhongMaterial({ color: 0xffffff })); ey.position.set(0.42, 0.52, z); g.add(ey); const pu = new THREE.Mesh(new THREE.SphereGeometry(0.018, 6, 4), new THREE.MeshBasicMaterial({ color: 0 })); pu.position.set(0.465, 0.52, z); g.add(pu); }
    for (const [x, z] of [[-0.18, -0.08], [-0.18, 0.08], [0.18, -0.08], [0.18, 0.08]]) box(0.07, 0.18, 0.07, c, x, 0.09, z, g);
    const tail = box(0.05, 0.05, 0.4, c, -0.3, 0.45, 0, g); tail.rotation.x = 0; tail.rotation.z = 0.8; tail.position.set(-0.35, 0.5, 0);
    g.userData.tail = tail; return g;
  };
  F.grill = () => { const g = new THREE.Group(); const b = cyl(0.45, 0.35, 0.4, 10, 0x222222, 0, 0.95, 0, g); for (const a of [0, 2.1, 4.2]) { const l = box(0.05, 0.8, 0.05, 0x444444, Math.cos(a) * 0.3, 0.4, Math.sin(a) * 0.3, g); } box(0.8, 0.02, 0.8, 0x888888, 0, 1.16, 0, g); return g; };
  F.telescope = () => { const g = new THREE.Group(); for (const a of [0, 2.1, 4.2]) { const l = box(0.04, 1.2, 0.04, 0x666666, Math.cos(a) * 0.25, 0.6, Math.sin(a) * 0.25, g); l.rotation.z = Math.cos(a) * 0.2; l.rotation.x = -Math.sin(a) * 0.2; } const t = cyl(0.09, 0.12, 1.2, 10, 0xeeeeee, 0, 1.4, 0, g); t.rotation.x = -1.0; return g; };
  F.trading = () => {
    const g = new THREE.Group(); box(3, 0.06, 0.9, 0x222222, 0, 0.78, 0, g); box(0.08, 0.78, 0.8, 0x111111, -1.4, 0.39, 0, g); box(0.08, 0.78, 0.8, 0x111111, 1.4, 0.39, 0, g);
    for (let k = -1; k <= 1; k++) for (const y of [1.2, 1.75]) { box(0.95, 0.52, 0.04, 0x111111, k * 0.98, y, -0.3, g); const s = new THREE.Mesh(new THREE.PlaneGeometry(0.88, 0.46), new THREE.MeshBasicMaterial({ map: CITY.textTex((k + y) % 2 > 0.5 ? '▲ +12.4%' : '▼ -3.1%', '#050a10', (k + y) % 2 > 0.5 ? '#ff6b6b' : '#5ab0ff', 128, 72) })); s.position.set(k * 0.98, y, -0.275); g.add(s); }
    return g;
  };
  F.piano = () => { const g = new THREE.Group(); box(1.6, 1.0, 0.6, 0x111111, 0, 0.5, 0, g); box(1.5, 0.05, 0.25, 0xffffff, 0, 0.78, 0.38, g); box(1.6, 0.5, 0.1, 0x111111, 0, 1.25, -0.25, g); return g; };
  F.bucket = () => { const g = new THREE.Group(); cyl(0.2, 0.16, 0.35, 10, 0x4dabf7, 0, 0.18, 0, g); const d = new THREE.Mesh(new THREE.SphereGeometry(0.04, 6, 4), new THREE.MeshPhongMaterial({ color: 0x9fd0ff })); d.position.y = 2.6; g.add(d); g.userData.drop = d; return g; };
  F.rug = (c, w, d) => { const g = new THREE.Group(); box(w, 0.02, d, c, 0, 0.01, 0, g).castShadow = false; return g; };
  F.lamp = () => { const g = new THREE.Group(); cyl(0.04, 0.04, 1.5, 6, 0x333333, 0, 0.75, 0, g); const s = cyl(0.12, 0.28, 0.3, 10, new THREE.MeshLambertMaterial({ color: 0xfff0c0, emissive: 0xffd890, emissiveIntensity: 0.6 }), 0, 1.6, 0, g); return g; };
  F.frame = (txt, c) => { const g = new THREE.Group(); const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 0.7), new THREE.MeshBasicMaterial({ map: CITY.textTex(txt, c, '#fff', 128, 90) })); m.position.y = 1.8; g.add(m); return g; };

  // 집 실내 만들기: 집 종류마다 가구 · 할 수 있는 것
  function buildHome(def, ox) {
    const L = def.layout;
    const r = room('home_' + def.id, def.name, ox, L.w, L.d, L.floor, L.wall, { tiles: L.tiles });
    const H = HOMES;
    const it = (x, z, rr, label, act, cond) => G.interacts.push({ area: r.id, x: ox + x, z, r: rr || 1.5, label, act, cond });
    // 공통: 침대 · 컴퓨터 · 냉장고
    const [bx, bz] = L.bed; add(r, F.bed(def.bedColor || 0x6a8ab0, def.id === 'old'), bx, bz); col(r, bx, bz, 1.15, 0.8);
    it(bx + 1.3, bz, 1.6, () => '침대에서 자기 (다음 날로)', () => H.sleep());
    const [dx, dz] = L.desk; add(r, F.desk(def.id === 'old'), dx, dz); col(r, dx, dz - 0.1, 0.85, 0.42);
    it(dx, dz + 0.9, 1.4, () => '컴퓨터 하기 (알바 구하기 · 주식)', () => UI.openComputer());
    const [fx, fz] = L.fridge; add(r, F.fridge(def.id === 'old' ? 0xc8c0a8 : 0xe8ecef), fx, fz); col(r, fx, fz, 0.45, 0.4);
    it(fx, fz + 0.9, 1.3, () => def.id === 'old' ? '라면 끓여 먹기 (2,000원 · 체력 +25)' : '냉장고에서 먹기 (5,000원 · 체력 +40)', () => H.eat(def.id === 'old' ? 2000 : 5000, def.id === 'old' ? 25 : 40));
    if (L.tv) { const [x, z, ry] = L.tv; add(r, F.tv(), x, z, ry || 0); col(r, x, z, 0.95, 0.3); it(x, z + 1.2, 1.5, () => 'TV 보기 (내일 뉴스 소문)', () => H.watchTV()); }
    if (L.coffee) { const [x, z] = L.coffee; add(r, F.coffee(), x, z); col(r, x, z, 0.7, 0.3); it(x, z + 0.9, 1.3, () => '커피 내리기 (하루 1번 · 체력 +20)', () => H.coffee()); }
    if (L.sofa) { const [x, z, ry] = L.sofa; add(r, F.sofa(def.sofa || 0x4a6a9a), x, z, ry || 0); col(r, x, z, 1.1, 0.45); it(x, z + 1, 1.4, () => '소파에서 쉬기 (1시간 · 체력 +12)', () => H.rest()); }
    if (L.treadmill) { const [x, z] = L.treadmill; add(r, F.treadmill(), x, z); col(r, x, z, 0.4, 0.95); it(x + 1.1, z, 1.4, () => `러닝머신 운동 (최대 체력 ${S.maxEnergy}/160)`, () => H.treadmill()); }
    if (L.arcade) { const [x, z] = L.arcade; add(r, F.arcade(), x, z); col(r, x, z, 0.4, 0.35); it(x, z + 1, 1.3, () => '오락기: 두더지 잡기', () => H.arcade()); }
    if (L.cat) { const c = add(r, F.cat(), L.cat[0], L.cat[1], 0.6); r.cat = c; it(L.cat[0], L.cat[1], 1.3, () => '고양이 쓰다듬기', () => H.petCat(c)); }
    if (L.garden) { r.plots = L.garden.map(([x, z], k) => { const p = box(1.6, 0.25, 1.6, 0x6a4a2a, x, 0.12, z, r.g); const plant = new THREE.Group(); plant.position.set(x, 0.25, z); r.g.add(plant); it(x, z, 1.3, () => H.plotLabel(k), () => H.plot(k)); return plant; }); const gr = box(L.gardenArea[2], 0.03, L.gardenArea[3], 0x7fbf5a, L.gardenArea[0], 0.015, L.gardenArea[1], r.g); gr.castShadow = false; }
    if (L.grill) { const [x, z] = L.grill; add(r, F.grill(), x, z); col(r, x, z, 0.45, 0.45); it(x, z + 0.9, 1.3, () => `바베큐 (물고기 1마리 → 체력 가득) · 가방 ${S.fishBag.length}마리`, () => H.grill()); }
    if (L.pool) { const [x, z, w, d] = L.pool; const rim = box(w + 1, 0.3, d + 1, 0xf1f3f5, x, 0.15, z, r.g); const wtr = new THREE.Mesh(new THREE.PlaneGeometry(w, d), new THREE.MeshPhongMaterial({ color: 0x3bc9db, shininess: 100, transparent: true, opacity: 0.85 })); wtr.rotation.x = -Math.PI / 2; wtr.position.set(x, 0.32, z); r.g.add(wtr); col(r, x, z, w / 2 + 0.5, d / 2 + 0.5); it(x, z + d / 2 + 1.2, 1.8, () => '수영하기 (체력 가득 · 1시간)', () => H.swim()); }
    if (L.trading) { const [x, z] = L.trading; add(r, F.trading(), x, z); col(r, x, z, 1.5, 0.45); it(x, z + 1, 1.5, () => '트레이딩룸 (내부자 정보 · 하루 1번)', () => H.insider()); }
    if (L.telescope) { const [x, z] = L.telescope; add(r, F.telescope(), x, z); it(x, z + 0.8, 1.3, () => '망원경으로 도시 보기', () => H.telescope()); }
    if (L.piano) { const [x, z] = L.piano; add(r, F.piano(), x, z); col(r, x, z, 0.8, 0.35); it(x, z + 0.9, 1.3, () => '피아노 치기', () => H.piano()); }
    if (L.bucket) { const b = add(r, F.bucket(), L.bucket[0], L.bucket[1]); r.bucket = b; it(L.bucket[0], L.bucket[1], 1.2, () => '물 새는 양동이 보기', () => UI.toast('💧', '천장에서 물이 똑똑… 빨리 돈 벌어서 이사 가자!')); }
    (L.plants || []).forEach(([x, z]) => { add(r, F.plant(), x, z); col(r, x, z, 0.25, 0.25); });
    (L.rugs || []).forEach(([x, z, w, d, c]) => add(r, F.rug(c, w, d), x, z));
    (L.lamps || []).forEach(([x, z]) => add(r, F.lamp(), x, z));
    (L.frames || []).forEach(([x, z, ry, t, c]) => add(r, F.frame(t, c), x, z, ry));
    if (L.window) for (const [x, y, z, w, h] of L.window) { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: 0xbfe0ff })); m.position.set(x, y, z); r.g.add(m); r.windows = (r.windows || []).concat(m); }
    return r;
  }
  // 편의점
  function buildStore(ox) {
    const r = room('store', '냥이마트 24', ox, 16, 12, 0xe9ecef, 0xf8f9fa, { tiles: 0xdee2e6 });
    r.shelves = [];
    const kinds = [['음료', '🥤', 0x4dabf7], ['과자', '🍪', 0xf08c00], ['라면', '🍜', 0xe03131], ['도시락', '🍱', 0x2b8a3e]];
    kinds.forEach(([nm, em, c], k) => {
      const x = -5.4 + k * 3.6, z = -3;
      const g = new THREE.Group(); g.position.set(x, 0, z); r.g.add(g);
      box(2.6, 1.8, 0.8, 0xced4da, 0, 0.9, 0, g); for (const y of [0.45, 0.95, 1.45]) box(2.65, 0.05, 0.85, 0xadb5bd, 0, y, 0.02, g);
      const items = [];
      for (let i = 0; i < 12; i++) { const it = box(0.3, 0.32, 0.3, c, -1.05 + (i % 6) * 0.42, 0.66 + Math.floor(i / 6) * 0.5, 0.25, g); it.castShadow = false; items.push(it); }
      CITY.sign(nm + ' ' + em, '#' + c.toString(16).padStart(6, '0'), '#fff', 1.6, 0.4, 0, 2.05, 0.41, 0, g, 256, 64);
      col(r, x, z, 1.35, 0.45);
      r.shelves.push({ k, nm, em, x: ox + x, z: z + 1.3, items, stock: 12, max: 12, color: c });
    });
    // 계산대
    box(3.2, 1, 0.9, 0x495057, 4.5, 0.5, 2.5, r.g); box(3.25, 0.06, 0.95, 0xf1f3f5, 4.5, 1.03, 2.5, r.g); box(0.5, 0.35, 0.4, 0x222222, 5.3, 1.25, 2.5, r.g);
    box(0.4, 0.3, 0.05, new THREE.MeshBasicMaterial({ color: 0x69db7c }), 5.3, 1.45, 2.3, r.g);
    col(r, 4.5, 2.5, 1.6, 0.45);
    r.counter = { x: ox + 4.5, z: 1.6, custX: ox + 4.5, custZ: 3.6 };
    // 창고
    box(2.4, 0.06, 2, 0x8a6a4a, -6.5, 0.03, 3.8, r.g);
    for (let i = 0; i < 6; i++) box(0.7, 0.55, 0.6, 0xc8a070, -7.1 + (i % 3) * 0.6, 0.28 + Math.floor(i / 3) * 0.56, 3.6 + (i % 2) * 0.1, r.g);
    CITY.sign('창고 📦', '#8a6a4a', '#fff', 1.4, 0.4, -6.5, 2.4, 5.8, Math.PI, r.g, 256, 64);
    col(r, -6.6, 3.8, 1.1, 0.7);
    r.storage = { x: ox - 6.5, z: 2.4 };
    box(1, 1.7, 0.8, 0xe8ecef, 7.3, 0.85, -4.6, r.g); // 냉장 쇼케이스
    CITY.sign('냥이마트 24', '#2f9e44', '#fff', 4, 0.7, 0, 2.7, -5.84, 0, r.g, 512, 96);
    r.spawn = { x: ox - 1, z: 4.6 };
    return r;
  }
  return { R, F, buildHome, buildStore, room, box, cyl, add, col };
})();
