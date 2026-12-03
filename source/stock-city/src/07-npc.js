// ===================== 시민 · 차량 (똑똑한 NPC: 길 건너기 · 신호 · 도망 · 반격) =====================
const NPCS = (() => {
  const N = { peds: [], cars: [], parked: [] };
  const P = CITY.P, HALF = 20.3, SIDE = HALF * 2, PER = SIDE * 4;
  function ringPos(cx, cz, s) {
    s = ((s % PER) + PER) % PER; const k = Math.floor(s / SIDE), u = (s % SIDE) - HALF;
    if (k === 0) return [cx + u, cz - HALF, 0]; if (k === 1) return [cx + HALF, cz + u, 1]; if (k === 2) return [cx - u, cz + HALF, 2]; return [cx - HALF, cz - u, 3];
  }
  function ringParam(cx, cz, x, z) {
    const dx = x - cx, dz = z - cz;
    if (Math.abs(dx) > Math.abs(dz)) return dx > 0 ? SIDE + clamp(dz, -HALF, HALF) + HALF : 3 * SIDE + HALF - clamp(dz, -HALF, HALF);
    return dz < 0 ? clamp(dx, -HALF, HALF) + HALF : 2 * SIDE + HALF - clamp(dx, -HALF, HALF);
  }
  N.ringPos = ringPos;
  const LINES = ['요즘 집값이 너무 올랐어…', '오늘 날씨 좋다~', '편의점 알바 구한다던데?', '스카이 타워 주인은 누가 될까?', '주식은 뉴스 보고 사는 거야!'];
  N.talkLine = () => pick(LINES);
  // ---------- 사람 ----------
  let gen = 0;
  function blocks() { const B = []; for (let i = CITY.I0; i <= CITY.I1; i++) for (let j = CITY.J0; j <= CITY.J1; j++) B.push([i, j]); return B; }
  function makePed(k, near) {
    const seed = k * 131 + 7 + gen * 7919;
    const ch = CHAR.seeded(seed); G.scene.add(ch);
    const zone = !near && k < 6 ? CITY.zones.plaza : !near && k < 12 ? CITY.zones.park : !near && k < 15 ? CITY.zones.beach : null;
    let [i, j] = pick(blocks());
    if (near) { const pp = PLAYER.obj.position; for (let t = 0; t < 20; t++) { const [a, b] = pick(blocks()), c = CITY.bc(a, b), d = Math.hypot(c.x - pp.x, c.z - pp.z); if (d > 80 && d < 200) { i = a; j = b; break; } } }
    const b = CITY.bc(i, j), r = srng(seed);
    const p = { k, who: TALK.citizen(k + gen * 1000), ch, mode: zone ? 'wander' : 'ring', zone, cx: b.x, cz: b.z, s: rand(0, PER), dir: Math.random() < 0.5 ? 1 : -1, sp: rand(1.1, 1.7), wait: 0, tx: 0, tz: 0, talk: 0, x: 0, z: 0, hp: 100, brave: r() < 0.25, dance: 0, t: 0, say: 0, punch: 0 };
    if (zone) { p.x = zone.x + rand(-zone.r, zone.r) * 0.7; p.z = zone.z + rand(-zone.r, zone.r) * 0.5; p.tx = p.x; p.tz = p.z; }
    else { const q = ringPos(p.cx, p.cz, p.s); p.x = q[0]; p.z = q[1]; }
    return p;
  }
  N.talk = (p) => { if (p.dead || p.mode === 'flee' || p.mode === 'fight') return; p.talk = 999; p.wait = 999; TALK.open(p.who, p); };
  N.release = (p) => { p.talk = 0; p.wait = rand(1, 3); };
  const say = (p, t, c) => { if (p.say > 0) return; p.say = 3; G.fx.text(p.ch.position.clone().add(V3(0, 2.3, 0)), t, { color: c || '#ffffff', size: 0.32 }); };
  N.say = say;
  N.moveAgent = (a, tx, tz, sp, dt, area) => {
    const dx = tx - a.x, dz = tz - a.z, d = Math.hypot(dx, dz); if (d < 0.05) return d;
    const st = Math.min(d, sp * dt), mx = dx / d * st, mz = dz / d * st;
    const B = (x, z) => PLAYER.blocked(x, z, 0.3, area || 'city');
    if (!B(a.x + mx, a.z + mz)) { a.x += mx; a.z += mz; }
    else if (!B(a.x + mx, a.z)) a.x += mx;
    else if (!B(a.x, a.z + mz)) a.z += mz;
    else { const s = (a.k || 0) % 2 ? 1 : -1; if (!B(a.x - mz * s, a.z + mx * s)) { a.x -= mz * s; a.z += mx * s; } }
    a.ch.rotation.y = Math.atan2(dx, dz);
    return d;
  };
  N.alert = (x, z, r, kind, victim) => {
    for (const p of N.peds) {
      if (p.dead || p === victim || p.mode === 'fight') continue;
      const d = Math.hypot(p.x - x, p.z - z); if (d > r) continue;
      if (p.talk > 0 && TALK.speaking === p.who) TALK.close();
      p.mode = 'flee'; p.fx = x; p.fz = z; p.t = rand(8, 13); p.talk = 0; p.wait = 0;
      if (Math.random() < 0.5) say(p, pick(['꺄아악!', '살려줘!!', '엄마아!', '으악!', '경찰! 경찰!']), '#ff8a8a');
    }
    for (const c of N.cars) if (Math.hypot(c.m.position.x - x, c.m.position.z - z) < r) c.panic = 6;
  };
  N.hurt = (p, dmg, from, kind) => {
    if (p.dead) return;
    p.hp -= dmg; p.ch.userData.c.flinch = 0.3;
    G.fx.hit(p.ch.position.clone().add(V3(0, 1.3, 0)));
    if (p.talk > 0 && TALK.speaking === p.who) TALK.close();
    if (p.hp <= 0) return N.kill(p, kind);
    COMBAT.crime('assault', p.x, p.z);
    if (kind === 'punch' && p.brave) { p.mode = 'fight'; p.t = 20; say(p, pick(['어쭈?!', '너 오늘 끝났어!', '한판 붙자!']), '#ffd43b'); }
    else { p.mode = 'flee'; p.fx = from.x; p.fz = from.z; p.t = 12; say(p, pick(['아야!', '왜 때려요?!', '으앙!']), '#ff8a8a'); }
  };
  N.kill = (p, kind) => {
    p.dead = true; p.deadT = 120; p.mode = 'dead'; p.talk = 0;
    p.fall = 0; p.fallDir = Math.random() < 0.5 ? -1 : 1;
    G.fx.text(p.ch.position.clone().add(V3(0, 1, 0)), '💫', { size: 0.5 });
    if (Math.random() < 0.6) COMBAT.dropCash(p.x, p.z, randi(3, 40) * 1000);
    COMBAT.crime(kind === 'car' ? 'roadkill' : 'murder', p.x, p.z);
    N.alert(p.x, p.z, 30, 'death', p);
  };
  // ---------- 차 종류 ----------
  N.TYPES = {
    car: { name: '경차', L: 3.4, W: 1.7, H: 0.7, cab: 0.55, speed: 22 }, hatch: { name: '해치백', L: 3.8, W: 1.8, H: 0.72, cab: 0.6, speed: 24 }, sedan: { name: '세단', L: 4.3, W: 1.9, H: 0.7, cab: 0.5, speed: 26 },
    taxi: { name: '택시', L: 4.3, W: 1.9, H: 0.7, cab: 0.5, speed: 26, color: 0xffc40c }, suv: { name: 'SUV', L: 4.7, W: 2.0, H: 0.85, cab: 0.6, speed: 27 }, van: { name: '승합차', L: 4.9, W: 2.0, H: 0.9, cab: 0.7, tall: 1, speed: 22 },
    pickup: { name: '픽업트럭', L: 5.2, W: 2.0, H: 0.85, cab: 0.32, front: 1, speed: 26 }, truck: { name: '트럭', L: 6.2, W: 2.3, H: 0.9, box: 1, speed: 18 }, bus: { name: '버스', L: 10, W: 2.5, H: 1.2, bus: 1, speed: 16, color: 0x2f9e44 },
    muscle: { name: '머슬카', L: 4.7, W: 2.0, H: 0.62, cab: 0.4, speed: 36, scoop: 1 }, sports: { name: '스포츠카', L: 4.4, W: 1.95, H: 0.52, cab: 0.4, speed: 40, low: 0.8 }, super: { name: '슈퍼카', L: 4.6, W: 2.15, H: 0.45, cab: 0.36, speed: 48, wing: 1, low: 0.7 },
    limo: { name: '리무진', L: 7.6, W: 2.0, H: 0.72, cab: 0.7, speed: 24, color: 0x111111 }, police: { name: '경찰차', L: 4.4, W: 1.95, H: 0.72, cab: 0.5, speed: 36, color: 0xf8f9fa, bar: 1 },
    fbi: { name: 'FBI 차량', L: 4.8, W: 2.05, H: 0.9, cab: 0.6, speed: 34, color: 0x111111, bar: 1 }, ambulance: { name: '구급차', L: 5.2, W: 2.1, H: 0.95, cab: 0.7, tall: 1, speed: 26, color: 0xffffff },
  };
  const CIV = ['sedan', 'sedan', 'hatch', 'car', 'suv', 'van', 'pickup', 'truck', 'taxi', 'taxi', 'muscle', 'sports', 'super', 'limo', 'bus', 'suv', 'sedan', 'ambulance'];
  // ---------- 고급 차 모델: 옆모습을 뽑아낸 차체 + 유리창 + 기둥 + 바퀴(휠) + 범퍼·라이트·미러 ----------
  // 부품을 색깔별로 모아 한 덩어리로 합쳐요 (차 1대 = 그리기 몇 번)
  const CARMAT = new THREE.MeshPhongMaterial({ vertexColors: true, shininess: 70, specular: 0x777777 });
  const LIGHTMAT = new THREE.MeshBasicMaterial({ vertexColors: true });
  const GLASS = new THREE.MeshPhongMaterial({ color: 0x1e2a36, shininess: 120, specular: 0xbfd8ff });
  const mat4 = new THREE.Matrix4(), q = new THREE.Quaternion(), eul = new THREE.Euler(), one = new THREE.Vector3(1, 1, 1), tmpC = new THREE.Color();
  function Bucket() { return { p: [], n: [], c: [] }; }
  function put(B, geo, color, x, y, z, rx, ry, rz, sx, sy, sz) {
    eul.set(rx || 0, ry || 0, rz || 0); q.setFromEuler(eul); mat4.compose(V3(x || 0, y || 0, z || 0), q, V3(sx || 1, sy || 1, sz || 1));
    const g = geo.index ? geo.toNonIndexed() : geo.clone(); g.applyMatrix4(mat4); if (!g.attributes.normal) g.computeVertexNormals();
    const pa = g.attributes.position, na = g.attributes.normal; tmpC.set(color).convertSRGBToLinear();
    for (let i = 0; i < pa.count; i++) { B.p.push(pa.getX(i), pa.getY(i), pa.getZ(i)); B.n.push(na.getX(i), na.getY(i), na.getZ(i)); B.c.push(tmpC.r, tmpC.g, tmpC.b); }
  }
  function mesh(B, m) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(B.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(B.n, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(B.c, 3)); const o = new THREE.Mesh(g, m); o.castShadow = true; o.receiveShadow = true; return o; }
  const BOX = new THREE.BoxGeometry(1, 1, 1), CYL = new THREE.CylinderGeometry(1, 1, 1, 18), CYL8 = new THREE.CylinderGeometry(1, 1, 1, 8);
  function extrude(pts, depth, bevel) {
    const sh = new THREE.Shape(); sh.moveTo(pts[0][0], pts[0][1]);
    for (let i = 1; i < pts.length; i++) { const p = pts[i]; if (p.length === 4) sh.quadraticCurveTo(p[0], p[1], p[2], p[3]); else sh.lineTo(p[0], p[1]); }
    const g = new THREE.ExtrudeGeometry(sh, { depth, bevelEnabled: !!bevel, bevelThickness: bevel || 0, bevelSize: bevel || 0, bevelSegments: 2, curveSegments: 6 });
    g.translate(0, 0, -depth / 2); g.rotateY(-Math.PI / 2); return g;
  }
  // 두 점 사이 막대 (기둥)
  function beam(B, color, a, b, t) { const d = b.clone().sub(a), L = d.length(), mid = a.clone().add(b).multiplyScalar(0.5); const qq = new THREE.Quaternion().setFromUnitVectors(V3(0, 1, 0), d.normalize()); const e = new THREE.Euler().setFromQuaternion(qq); put(B, BOX, color, mid.x, mid.y, mid.z, e.x, e.y, e.z, t, L, t); }
  N.TYPES.car.prof = { hood: 0.22, cf: 0.2, cr: -0.4, ws: 0.55, rs: 0.25, rh: 0.68 }; N.TYPES.hatch.prof = { hood: 0.27, cf: 0.18, cr: -0.44, ws: 0.65, rs: 0.22, rh: 0.64 };
  N.TYPES.sedan.prof = { hood: 0.3, cf: 0.2, cr: -0.25, ws: 0.75, rs: 0.6, rh: 0.6 }; N.TYPES.taxi.prof = N.TYPES.sedan.prof; N.TYPES.police.prof = N.TYPES.sedan.prof;
  N.TYPES.suv.prof = { hood: 0.27, cf: 0.22, cr: -0.45, ws: 0.65, rs: 0.18, rh: 0.75 }; N.TYPES.fbi.prof = N.TYPES.suv.prof;
  N.TYPES.van.prof = { hood: 0.12, cf: 0.36, cr: -0.48, ws: 0.6, rs: 0.05, rh: 0.95 }; N.TYPES.ambulance.prof = N.TYPES.van.prof;
  N.TYPES.pickup.prof = { hood: 0.3, cf: 0.22, cr: -0.06, ws: 0.65, rs: 0.1, rh: 0.68, bed: 1 };
  N.TYPES.muscle.prof = { hood: 0.38, cf: 0.1, cr: -0.25, ws: 0.8, rs: 0.6, rh: 0.5 }; N.TYPES.sports.prof = { hood: 0.36, cf: 0.12, cr: -0.3, ws: 0.85, rs: 0.9, rh: 0.44 };
  N.TYPES.super.prof = { hood: 0.38, cf: 0.08, cr: -0.25, ws: 0.95, rs: 1.0, rh: 0.38 }; N.TYPES.limo.prof = { hood: 0.18, cf: 0.25, cr: -0.36, ws: 0.65, rs: 0.5, rh: 0.6 };
  N.buildCar = (color, type, mine) => {
    const T = N.TYPES[type] || N.TYPES.sedan;
    if (T.color != null && (color == null || ['police', 'taxi', 'bus', 'fbi', 'ambulance', 'limo'].includes(type))) color = T.color;
    if (color == null) color = 0x888888;
    const g = new THREE.Group(), body = new THREE.Group(); g.add(body);
    const Bb = Bucket(), Bl = Bucket(), Bg = Bucket();
    const { L, W, H } = T, y0 = 0.3, top = y0 + H, half = L / 2, dark = 0x1c1d21, chrome = 0xc8ccd2, trim = 0x2a2c30;
    const wr = T.bus || T.box ? 0.5 : (T.low ? 0.34 : 0.37), wz = L * (T.bus ? 0.36 : 0.33);
    let glassTop = top, roofY = top;
    if (T.bus || T.box) {
      put(Bb, BOX, color, 0, y0 + H / 2, 0, 0, 0, 0, W, H, L);
      if (T.bus) { put(Bb, BOX, color, 0, top + 0.85, 0, 0, 0, 0, W, 1.7, L); put(Bg, BOX, 0, 0, top + 0.95, 0, 0, 0, 0, W + 0.02, 0.85, L - 1.2); put(Bg, BOX, 0, 0, top + 0.7, half - 0.02, 0, 0, 0, W - 0.3, 1.2, 0.06); put(Bb, BOX, 0xffffff, 0, top + 1.65, 0, 0, 0, 0, W + 0.02, 0.1, L); glassTop = top + 0.5; roofY = top + 1.7; }
      else { put(Bb, BOX, color, 0, top + 0.65, half - 0.9, 0, 0, 0, W, 1.3, 1.8); put(Bg, BOX, 0, 0, top + 0.85, half + 0.01, 0, 0, 0, W - 0.2, 0.6, 0.05); put(Bb, BOX, 0xf1f3f5, 0, y0 + 1.35, -0.9, 0, 0, 0, W + 0.1, 2.3, L - 2); glassTop = top + 0.5; roofY = top + 1.3; }
    } else {
      const P = T.prof || N.TYPES.sedan.prof, low = 0.22;
      // 차체 옆모습
      const hoodZ = half - L * P.hood, bumpH = y0 + 0.32;
      const lower = [[-half + 0.2, y0], [half - 0.2, y0], [half, y0, half, y0 + 0.18], [half, bumpH], [half, top - 0.12, half - 0.18, top - 0.06], [hoodZ, top], [-half + 0.25, top - 0.02], [-half, top - 0.1, -half, top - 0.22], [-half, y0 + 0.18], [-half, y0, -half + 0.2, y0]];
      put(Bb, extrude(lower, W - 0.08, 0.04), color);
      // 유리창 (윗부분)
      const cf = L * P.cf, cr = L * P.cr, rh = P.rh * (T.low || 1);
      roofY = top + rh; glassTop = top;
      const cabin = [[cf + 0.02, top], [cf - P.ws, roofY], [cr + P.rs, roofY], [cr, top]];
      const gg = extrude(cabin, W - 0.22); put(Bg, gg, 0);
      // 지붕 · 기둥
      put(Bb, BOX, color, 0, roofY + 0.03, (cf - P.ws + cr + P.rs) / 2, 0, 0, 0, W - 0.18, 0.07, (cf - P.ws) - (cr + P.rs) + 0.06);
      for (const s of [-1, 1]) {
        const x = s * (W / 2 - 0.11);
        beam(Bb, color, V3(x, top, cf + 0.02), V3(x, roofY, cf - P.ws), 0.07);
        beam(Bb, color, V3(x, top, cr), V3(x, roofY, cr + P.rs), 0.09);
        if (cf - cr > 1.6) beam(Bb, trim, V3(x * 1.01, top, (cf + cr) / 2 - 0.1), V3(x * 1.01, roofY, (cf - P.ws + cr + P.rs) / 2), 0.06);
        // 문 틈 · 손잡이 · 거울
        put(Bb, BOX, trim, s * (W / 2 - 0.02), (y0 + top) / 2 + 0.05, cf - 0.05, 0, 0, 0, 0.02, H - 0.15, 0.02);
        put(Bb, BOX, trim, s * (W / 2 - 0.02), (y0 + top) / 2 + 0.05, (cf + cr) / 2 - 0.1, 0, 0, 0, 0.02, H - 0.15, 0.02);
        put(Bb, BOX, chrome, s * (W / 2 - 0.01), top - 0.15, cf - 0.4, 0, 0, 0, 0.03, 0.04, 0.16);
        put(Bb, BOX, chrome, s * (W / 2 - 0.01), top - 0.15, (cf + cr) / 2 - 0.5, 0, 0, 0, 0.03, 0.04, 0.16);
        put(Bb, BOX, color, s * (W / 2 + 0.08), top + 0.08, cf - 0.15, 0, 0, 0, 0.12, 0.1, 0.16); put(Bb, BOX, trim, s * (W / 2 + 0.01), top + 0.03, cf - 0.12, 0, 0, 0, 0.06, 0.03, 0.04);
      }
      if (P.bed) { const bz0 = cr - 0.05, bz1 = -half + 0.05; for (const s of [-1, 1]) put(Bb, BOX, color, s * (W / 2 - 0.05), top + 0.22, (bz0 + bz1) / 2, 0, 0, 0, 0.08, 0.44, bz0 - bz1); put(Bb, BOX, color, 0, top + 0.22, bz1 + 0.04, 0, 0, 0, W - 0.1, 0.44, 0.08); put(Bb, BOX, dark, 0, top + 0.02, (bz0 + bz1) / 2, 0, 0, 0, W - 0.2, 0.04, bz0 - bz1); }
    }
    // 범퍼 · 그릴 · 라이트 · 번호판 · 배기구
    put(Bb, BOX, dark, 0, y0 + 0.16, half + 0.02, 0, 0, 0, W - 0.02, 0.24, 0.14); put(Bb, BOX, dark, 0, y0 + 0.16, -half - 0.02, 0, 0, 0, W - 0.02, 0.24, 0.14);
    put(Bb, BOX, 0x111214, 0, y0 + 0.42, half + 0.01, 0, 0, 0, W * 0.42, 0.18, 0.04); put(Bb, BOX, chrome, 0, y0 + 0.52, half + 0.015, 0, 0, 0, W * 0.44, 0.025, 0.04);
    put(Bb, BOX, 0xf4f4f4, 0, y0 + 0.17, half + 0.1, 0, 0, 0, 0.42, 0.11, 0.02); put(Bb, BOX, 0xf4f4f4, 0, y0 + 0.36, -half - 0.01, 0, 0, 0, 0.42, 0.11, 0.02);
    put(Bb, CYL8, chrome, W * 0.3, y0 + 0.08, -half - 0.05, Math.PI / 2, 0, 0, 0.05, 0.16, 0.05);
    for (const s of [-1, 1]) {
      put(Bl, BOX, 0xfff6d8, s * W * 0.34, y0 + 0.47, half + 0.01, 0, 0, 0, W * 0.2, 0.12, 0.05);
      put(Bl, BOX, 0xff8a1a, s * W * 0.46, y0 + 0.4, half + 0.01, 0, 0, 0, 0.08, 0.06, 0.05);
      put(Bl, BOX, 0xe01818, s * W * 0.35, y0 + 0.5, -half - 0.01, 0, 0, 0, W * 0.22, 0.1, 0.05);
    }
    // 바퀴 (타이어 + 휠 + 스포크), 휠 아치
    g.userData.wheels = [];
    const wheelGeo = (() => { const B = Bucket(); put(B, CYL, 0x18181a, 0, 0, 0, 0, 0, Math.PI / 2, wr, 0.26, wr); put(B, CYL, 0x2a2a2c, 0, 0, 0, 0, 0, Math.PI / 2, wr * 0.82, 0.27, wr * 0.82); put(B, CYL, 0xc0c4ca, 0, 0, 0, 0, 0, Math.PI / 2, wr * 0.62, 0.28, wr * 0.62); put(B, CYL8, 0x6a6e76, 0, 0, 0, 0, 0, Math.PI / 2, wr * 0.18, 0.3, wr * 0.18); for (let k = 0; k < 5; k++) { const a = k / 5 * Math.PI * 2; put(B, BOX, 0x9aa0a8, 0, Math.sin(a) * wr * 0.32, Math.cos(a) * wr * 0.32, a, 0, 0, 0.29, wr * 0.55, 0.06); } return B; })();
    for (const [sx, sz] of [[-1, 1], [1, 1], [-1, -1], [1, -1]]) {
      const w = mesh(wheelGeo, CARMAT); const wg = new THREE.Group(); wg.position.set(sx * (W / 2 - 0.06), wr, sz * wz); wg.add(w); w.rotation.y = sx > 0 ? 0 : Math.PI; body.add(wg);
      wg.userData.lp = [sx * W / 2, sz * wz]; g.userData.wheels.push(wg);
      const arch = new THREE.CylinderGeometry(wr + 0.08, wr + 0.08, 0.3, 14, 1, true, -Math.PI / 2, Math.PI);
      put(Bb, arch, 0x111111, sx * (W / 2 - 0.06), wr, sz * wz, 0, 0, Math.PI / 2);
    }
    const bm = mesh(Bb, CARMAT); body.add(bm); g.userData.bodyMesh = bm; g.userData.paint = color;
    const lm = mesh(Bl, LIGHTMAT); lm.castShadow = false; body.add(lm);
    const gm = mesh(Bg, LIGHTMAT); gm.material = mine ? new THREE.MeshPhongMaterial({ color: 0x9fc4e0, transparent: true, opacity: 0.15, depthWrite: false, side: THREE.DoubleSide }) : GLASS; body.add(gm);
    g.userData.glass = gm; g.userData.glassY = glassTop;
    if (T.scoop) { const s2 = Bucket(); put(s2, BOX, 0x111111, 0, top + 0.08, half - L * 0.18, 0, 0, 0, 0.55, 0.16, 0.8); body.add(mesh(s2, CARMAT)); }
    if (T.wing) { const s2 = Bucket(); put(s2, BOX, color, 0, top + 0.42, -half + 0.3, 0, 0, 0, W, 0.06, 0.45); put(s2, BOX, dark, -0.55, top + 0.2, -half + 0.3, 0, 0, 0, 0.07, 0.42, 0.12); put(s2, BOX, dark, 0.55, top + 0.2, -half + 0.3, 0, 0, 0, 0.07, 0.42, 0.12); body.add(mesh(s2, CARMAT)); }
    if (type === 'taxi') CITY.sign('TAXI', '#ffc40c', '#111', 0.7, 0.25, 0, roofY + 0.22, -L * 0.04, 0, body, 128, 48);
    if (type === 'police' || type === 'fbi' || type === 'ambulance') {
      const s2 = Bucket();
      if (type === 'police') { put(s2, BOX, 0x111111, 0, y0 + 0.5, 0, 0, 0, 0, W - 0.02, 0.36, L * 0.34); }
      if (type === 'ambulance') put(s2, BOX, 0xe03131, 0, y0 + 0.55, 0, 0, 0, 0, W - 0.02, 0.22, L - 0.1);
      body.add(mesh(s2, CARMAT));
      const t = type === 'police' ? 'POLICE 경찰' : type === 'fbi' ? 'FBI' : '119 구급';
      CITY.sign(t, type === 'police' ? '#1c3d7a' : type === 'fbi' ? '#111' : '#e03131', '#fff', 1.6, 0.3, W / 2 - 0.02, y0 + 0.62, 0, Math.PI / 2, body, 256, 48); CITY.sign(t, type === 'police' ? '#1c3d7a' : type === 'fbi' ? '#111' : '#e03131', '#fff', 1.6, 0.3, -W / 2 + 0.02, y0 + 0.62, 0, -Math.PI / 2, body, 256, 48);
      const lr = CITY.box(0.5, 0.13, 0.26, new THREE.MeshBasicMaterial({ color: 0xff2020 }), -0.27, roofY + 0.12, -L * 0.04, body, false), lb = CITY.box(0.5, 0.13, 0.26, new THREE.MeshBasicMaterial({ color: type === 'ambulance' ? 0xff2020 : 0x2050ff }), 0.27, roofY + 0.12, -L * 0.04, body, false);
      g.userData.bar = [lr, lb];
    }
    g.userData.len = L; g.userData.type = type; g.userData.wid = W; g.userData.roofY = roofY;
    return g;
  };
  // 차 색 다시 칠하기 (정비소)
  N.repaint = (m, color) => {
    const bm = m.userData.bodyMesh; if (!bm) return; const from = new THREE.Color(m.userData.paint).convertSRGBToLinear(), to = new THREE.Color(color).convertSRGBToLinear(), ca = bm.geometry.attributes.color;
    for (let i = 0; i < ca.count; i++) if (Math.abs(ca.getX(i) - from.r) < 0.004 && Math.abs(ca.getY(i) - from.g) < 0.004 && Math.abs(ca.getZ(i) - from.b) < 0.004) ca.setXYZ(i, to.r, to.g, to.b);
    ca.needsUpdate = true; m.userData.paint = color;
  };
  N.flashBars = (m, t) => { const b = m.userData.bar; if (!b) return; const on = Math.sin(t * 14) > 0; b[0].visible = on; b[1].visible = !on; };
  // ---------- 교통 ----------
  const colors = [0xf1f3f5, 0x222222, 0xc92a2a, 0x1c7ed6, 0x868e96, 0xf08c00, 0x2b8a3e, 0xe8c060, 0x7048e8, 0x0ca678];
  function spawnCar(o) {
    o = o || {};
    const axis = Math.random() < 0.5 ? 0 : 1, lines = axis === 0 ? CITY.roadsZ : CITY.roadsX, L = pick(lines), dir = Math.random() < 0.5 ? 1 : -1;
    const type = o.type || pick(CIV), m = N.buildCar(pick(colors), type); G.scene.add(m);
    const lo = axis === 0 ? CITY.RX0 : CITY.RZ0, hi = axis === 0 ? CITY.RX1 : CITY.RZ1;
    const car = { m, axis, L, dir, pos: rand(lo, hi), sp: rand(9, 14) * (type === 'bus' || type === 'truck' ? 0.8 : 1), v: 0, lane: L + (axis ? -dir : dir) * 3, lo, hi, type, hp: 100, panic: 0 };
    N.cars.push(car); return car;
  }
  N.spawnCar = spawnCar;
  N.init = () => { for (let k = 0; k < 70; k++) N.peds.push(makePed(k)); for (let k = 0; k < 42; k++) spawnCar(); };
  N.nearestCar = (x, z, r) => { let b = null, bd = r; for (const c of N.cars.concat(N.parked)) { const d = Math.hypot(c.m.position.x - x, c.m.position.z - z); if (d < bd) { bd = d; b = c; } } return b; };
  N.takeCar = (c) => { const i = N.cars.indexOf(c); if (i >= 0) { N.cars.splice(i, 1); setTimeout(() => spawnCar(), 4000); } const j = N.parked.indexOf(c); if (j >= 0) N.parked.splice(j, 1); G.scene.remove(c.m); return c; };
  N.park = (m, type) => { m.visible = true; G.scene.add(m); N.parked.push({ m, type, parked: true }); if (N.parked.length > 12) { const o = N.parked.shift(); G.scene.remove(o.m); } };
  // ---------- 매 프레임 ----------
  N.update = (dt, camPos, inCity) => {
    const pp = PLAYER.obj.position, pv = PLAYER.vehicle, pSpeed = Math.abs(PLAYER.speed);
    for (let idx = 0; idx < N.peds.length; idx++) {
      const p = N.peds[idx];
      const near = inCity && Math.abs(p.x - camPos.x) < 110 && Math.abs(p.z - camPos.z) < 110;
      p.ch.visible = near;
      if (p.say > 0) p.say -= dt;
      if (p.dead) { if (p.fall < 1) N.fallAnim(p, dt); p.deadT -= dt; if (p.deadT <= 0) { G.scene.remove(p.ch); gen++; N.peds[idx] = makePed(p.k, true); } continue; }
      let moving = 0;
      if (p.dance > 0) p.dance -= dt;
      if (inCity && pv && pSpeed > 6) {
        const d = Math.hypot(p.x - pp.x, p.z - pp.z);
        if (d < 1.8) { N.hurt(p, pSpeed * 7, pp, 'car'); continue; }
        if (d < 9 && p.mode !== 'flee' && p.mode !== 'fight') { p.mode = 'flee'; p.fx = pp.x; p.fz = pp.z; p.t = 4; say(p, pick(['으악 차!!', '조심해요!!', '미쳤어?!']), '#ff8a8a'); }
      }
      if (p.mode !== 'flee' && p.mode !== 'fight' && p.mode !== 'handsup' && p.talk <= 0 && COMBAT.aimingAt(p.x, p.z, 18)) { p.mode = 'handsup'; p.t = rand(2.5, 4); say(p, pick(['쏘, 쏘지 마세요!!', '돈 다 드릴게요!', '살려주세요ㅠㅠ', '저 애가 셋이에요!']), '#ff8a8a'); if (Math.random() < 0.5) COMBAT.dropCash(p.x, p.z, randi(1, 8) * 1000); }
      if (p.talk > 0) { p.talk -= dt; p.ch.rotation.y = Math.atan2(pp.x - p.x, pp.z - p.z); }
      else if (p.mode === 'handsup') { p.t -= dt; p.ch.rotation.y = Math.atan2(pp.x - p.x, pp.z - p.z); if (p.t <= 0) { p.mode = 'flee'; p.fx = pp.x; p.fz = pp.z; p.t = 8; } }
      else if (p.mode === 'flee') {
        p.t -= dt; const dx = p.x - p.fx, dz = p.z - p.fz, d = Math.hypot(dx, dz) || 1;
        N.moveAgent(p, p.x + dx / d * 5, p.z + dz / d * 5, 6, dt); moving = 2;
        if (p.t <= 0) goBack(p);
      } else if (p.mode === 'fight') {
        p.t -= dt; const d = Math.hypot(pp.x - p.x, pp.z - p.z);
        if (d > 25 || p.t <= 0 || G.area !== 'city' || COMBAT.dead) goBack(p);
        else if (d > 1.2) { N.moveAgent(p, pp.x, pp.z, 5, dt); moving = 2; }
        else { p.ch.rotation.y = Math.atan2(pp.x - p.x, pp.z - p.z); p.cool = (p.cool || 0) - dt; if (p.cool <= 0) { p.cool = 1.1; p.punch = 0.3; COMBAT.hurtPlayer(7, p); } }
        if (p.punch > 0) p.punch -= dt;
      } else if (p.mode === 'back') {
        const q = ringPos(p.cx, p.cz, p.s); const d = N.moveAgent(p, q[0], q[1], p.sp * 1.3, dt); moving = 1; if (d < 0.4) p.mode = 'ring';
      } else if (p.mode === 'cross') {
        if (p.wait > 0) p.wait -= dt;
        else {
          let carNear = false;
          if (!p.started) for (const c of N.cars) { if (Math.hypot(c.m.position.x - (p.x + p.tx) / 2, c.m.position.z - (p.z + p.tz) / 2) < 15 && c.v > 1) { carNear = true; break; } }
          if (carNear) p.wait = 1;
          else { p.started = true; const d = N.moveAgent(p, p.tx, p.tz, p.sp * 1.3, dt); moving = 1; if (d < 0.3) { p.mode = 'ring'; p.cx = p.ncx; p.cz = p.ncz; p.s = p.ns; p.started = false; } }
        }
      } else if (p.wait > 0) p.wait -= dt;
      else if (p.mode === 'ring') {
        const before = Math.floor((((p.s % PER) + PER) % PER) / SIDE);
        const q0 = ringPos(p.cx, p.cz, p.s + p.dir * 0.9);
        if (G.area === 'city' && !pv && Math.hypot(q0[0] - pp.x, q0[1] - pp.z) < 0.7) { p.wait = 1.2; if (Math.random() < 0.4) say(p, pick(['비켜주세요~', '앗 죄송!', '어이쿠'])); }
        else { p.s += p.dir * p.sp * dt; moving = 1; }
        const after = Math.floor((((p.s % PER) + PER) % PER) / SIDE);
        if (before !== after && Math.random() < 0.3) startCross(p, p.dir > 0 ? after : before);
        if (p.mode === 'ring') {
          if (Math.random() < dt * 0.015) { p.wait = rand(3, 7); p.idle = pick(['phone', 'stretch', 'scratch', 'watch', 'yawn', null, 'phone']); }
          if (Math.random() < dt * 0.008) p.dir *= -1;
          const q = ringPos(p.cx, p.cz, p.s); p.x = q[0]; p.z = q[1]; if (moving) p.ch.rotation.y = (p.dir > 0 ? [Math.PI / 2, 0, -Math.PI / 2, Math.PI][q[2]] : [-Math.PI / 2, Math.PI, Math.PI / 2, 0][q[2]]);
        }
      } else if (p.mode === 'wander') {
        const d = N.moveAgent(p, p.tx, p.tz, p.sp * 0.8, dt); moving = 1;
        if (d < 0.3) { p.wait = rand(1, 6); p.tx = p.zone.x + rand(-p.zone.r, p.zone.r) * 0.8; p.tz = p.zone.z + rand(-p.zone.r, p.zone.r) * 0.6; }
      }
      p.ch.position.set(p.x, CITY.groundY(p.x, p.z), p.z);
      let wave = false;
      if (near && G.area === 'city' && p.mode === 'ring' && !pv) { const d = Math.hypot(pp.x - p.x, pp.z - p.z); if (d < 3.5) { const f = S.friends[p.who.id]; if (f && f.f >= 3) { wave = true; if (!p.waved) { p.waved = 1; say(p, '안녕 친구! 👋', '#ffe066'); } } } else if (d > 8) p.waved = 0; }
      if (p.wait <= 0 || p.mode !== 'ring') p.idle = null;
      const scared = p.mode === 'flee' && COMBAT.firedT > 3 && Math.hypot(pp.x - p.x, pp.z - p.z) < 10 && p.k % 3 === 0;
      if (near) CHAR.animate(p.ch, dt, p.talk > 0 || p.dance > 0 || p.mode === 'handsup' || scared ? 0 : moving, { talk: TALK.speaking === p.who, dance: p.dance > 0, wave, work: p.punch > 0, idle: p.talk > 0 ? null : p.idle, handsUp: p.mode === 'handsup', flail: p.mode === 'flee' && !scared, cower: scared });
    }
    // 차 (신호 지키기)
    const sig = CITY.signal(G.t);
    for (const k of ['a0r', 'a0g', 'a1r', 'a1g']) CITY.sig[k].visible = k[3] === 'g' ? sig === +k[1] : sig !== +k[1];
    for (const c of N.cars) {
      let block = false; const len = c.m.userData.len;
      const ahead = (x, z, dist, side) => { const along = c.axis === 0 ? (x - c.pos) * c.dir : (z - c.pos) * c.dir; const sd = c.axis === 0 ? Math.abs(z - c.lane) : Math.abs(x - c.lane); return along > 0 && along < (dist || 8) + len / 2 && sd < (side || 2.2); };
      if (c.panic > 0) c.panic -= dt;
      if (G.area === 'city' && ahead(pp.x, pp.z, 9)) block = true;
      if (!block) for (const o of N.cars) if (o !== c && o.axis === c.axis && o.lane === c.lane) { const d = (o.pos - c.pos) * c.dir; if (d > 0 && d < 5 + (o.m.userData.len + len) / 2) { block = true; break; } }
      if (!block && sig !== c.axis && !(c.panic > 0)) { const cross = c.axis === 0 ? CITY.roadsX : CITY.roadsZ; for (const L of cross) { const d = (L - c.pos) * c.dir; if (d > 7 + len / 2 && d < 13 + len / 2) { block = true; break; } } }
      if (!block) for (const p of N.peds) if (!p.dead && p.mode === 'cross' && p.started && ahead(p.x, p.z, 9, 3)) { block = true; break; }
      c.v = lerp(c.v, block ? 0 : c.sp * (c.panic > 0 ? 1.8 : 1), Math.min(1, dt * (block ? 6 : 1.2)));
      c.pos += c.dir * c.v * dt;
      if (c.pos > c.hi + 20) c.pos = c.lo - 20; if (c.pos < c.lo - 20) c.pos = c.hi + 20;
      if (c.axis === 0) { c.m.position.set(c.pos, 0, c.lane); c.m.rotation.y = c.dir > 0 ? Math.PI / 2 : -Math.PI / 2; }
      else { c.m.position.set(c.lane, 0, c.pos); c.m.rotation.y = c.dir > 0 ? 0 : Math.PI; }
      c.m.visible = inCity && Math.abs(c.m.position.x - camPos.x) < 230 && Math.abs(c.m.position.z - camPos.z) < 230;
      if (c.m.visible) { for (const w of c.m.userData.wheels) if (!w.userData.flat) w.rotation.x += c.v * dt / 0.37; if (c.m.userData.bar) N.flashBars(c.m, G.t); }
    }
    for (const c of N.parked) c.m.visible = inCity;
  };
  function goBack(p) {
    const i = clamp(Math.round(p.x / P + 3), CITY.I0, CITY.I1), j = clamp(Math.round(p.z / P + 3), CITY.J0, CITY.J1), b = CITY.bc(i, j);
    p.cx = b.x; p.cz = b.z; p.s = ringParam(b.x, b.z, p.x, p.z); p.mode = p.zone ? 'wander' : 'back'; p.tx = p.x; p.tz = p.z;
  }
  function startCross(p, corner) {
    const sx = corner === 1 || corner === 2 ? 1 : -1, sz = corner >= 2 ? 1 : -1;
    const horiz = Math.random() < 0.5;
    const ni = Math.round(p.cx / P + 3) + (horiz ? sx : 0), nj = Math.round(p.cz / P + 3) + (horiz ? 0 : sz);
    if (ni < CITY.I0 || ni > CITY.I1 || nj < CITY.J0 || nj > CITY.J1) return;
    const nb = CITY.bc(ni, nj), cx = p.cx + sx * HALF, cz = p.cz + sz * HALF;
    const tx = horiz ? nb.x - sx * HALF : cx, tz = horiz ? cz : nb.z - sz * HALF;
    p.mode = 'cross'; p.x = cx; p.z = cz; p.tx = tx; p.tz = tz; p.ncx = nb.x; p.ncz = nb.z; p.ns = ringParam(nb.x, nb.z, tx, tz); p.started = false; p.wait = 0;
  }
  N.fallAnim = (p, dt) => {
    p.fall = Math.min(1, p.fall + dt * 2.2); const k = p.fall * p.fall;
    p.ch.rotation.set(-Math.PI / 2 * k, p.ch.rotation.y, 0, 'YXZ'); p.ch.position.y = (p.ch.position.y || 0) * 0 + 0.3 * k;
    const c = p.ch.userData.c; c.legs.forEach((l, i) => (l.rotation.x = (i ? 0.3 : -0.2) * k)); c.arms.forEach((a, i) => { a.rotation.set(0, 0, (i ? 1 : -1) * 1.3 * k); }); c.body.position.y = 0; c.body.rotation.set(0, 0, 0); c.head.rotation.set(0, 0, 0.4 * k);
    for (const pu of c.pupils) pu.visible = k < 0.9;
  };
  N.nearest = (x, z, r) => { let best = null, bd = r; for (const p of N.peds) { if (!p.ch.visible || p.dead) continue; const d = Math.hypot(p.x - x, p.z - z); if (d < bd) { bd = d; best = p; } } return best; };
  return N;
})();
