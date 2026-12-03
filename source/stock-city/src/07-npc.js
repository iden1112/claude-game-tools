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
    p.hp -= dmg;
    G.fx.hit(p.ch.position.clone().add(V3(0, 1.3, 0)));
    if (p.talk > 0 && TALK.speaking === p.who) TALK.close();
    if (p.hp <= 0) return N.kill(p, kind);
    COMBAT.crime('assault', p.x, p.z);
    if (kind === 'punch' && p.brave) { p.mode = 'fight'; p.t = 20; say(p, pick(['어쭈?!', '너 오늘 끝났어!', '한판 붙자!']), '#ffd43b'); }
    else { p.mode = 'flee'; p.fx = from.x; p.fz = from.z; p.t = 12; say(p, pick(['아야!', '왜 때려요?!', '으앙!']), '#ff8a8a'); }
  };
  N.kill = (p, kind) => {
    p.dead = true; p.deadT = 120; p.mode = 'dead'; p.talk = 0;
    p.ch.rotation.set(-Math.PI / 2, p.ch.rotation.y, 0, 'YXZ'); p.ch.position.y = 0.3;
    const c = p.ch.userData.c; c.legs.forEach((l, i) => (l.rotation.x = i ? 0.3 : -0.2)); c.arms.forEach((a, i) => (a.rotation.z = (i ? 1 : -1) * 1.3)); c.body.position.y = 0;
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
  const carMats = {};
  N.buildCar = (color, type, mine) => {
    const T = N.TYPES[type] || N.TYPES.sedan;
    if (T.color != null && (color == null || ['police', 'taxi', 'bus', 'fbi', 'ambulance', 'limo'].includes(type))) color = T.color;
    if (color == null) color = 0x888888;
    const g = new THREE.Group(); const body = new THREE.Group(); g.add(body);
    const pm = carMats[color] || (carMats[color] = CITY.phong(color, { shininess: 70, specular: 0x666666 }));
    const glass = mine ? new THREE.MeshPhongMaterial({ color: 0x9fc4e0, transparent: true, opacity: 0.2, side: THREE.DoubleSide, depthWrite: false }) : CITY.phong(0x2a3a4a, { shininess: 100, specular: 0xaaccff });
    const { L, W, H } = T, y0 = 0.35;
    CITY.box(W, H, L, pm, 0, y0 + H / 2, 0, body);
    CITY.box(W + 0.04, 0.12, L + 0.04, CITY.phong(0x222222), 0, y0 + 0.08, 0, body);
    if (T.bus) { CITY.box(W, 1.7, L, pm, 0, y0 + H + 0.85, 0, body); CITY.box(W + 0.02, 0.9, L - 1, glass, 0, y0 + H + 0.9, 0, body); }
    else if (T.box) { CITY.box(W, 1.3, 1.8, pm, 0, y0 + H + 0.65, L / 2 - 0.9, body); CITY.box(W - 0.2, 0.6, 0.05, glass, 0, y0 + H + 0.8, L / 2 + 0.01, body); CITY.box(W + 0.1, 2.3, L - 2, CITY.phong(0xf1f3f5), 0, y0 + 1.6, -0.9, body); }
    else {
      const cl = L * T.cab, ch = T.tall ? 0.95 : 0.58 * (T.low || 1), cz = T.front ? L * 0.18 : -L * 0.04;
      g.userData.glass = CITY.box(W - 0.14, ch, cl, glass, 0, y0 + H + ch / 2, cz, body); g.userData.glassY = y0 + H;
      CITY.box(W - 0.1, 0.07, cl * 0.92, mine ? CITY.phong(color, { side: THREE.DoubleSide }) : pm, 0, y0 + H + ch + 0.03, cz, body);
      for (const s of [-1, 1]) CITY.box(0.08, ch, 0.1, pm, s * (W / 2 - 0.08), y0 + H + ch / 2, cz + cl / 2 - 0.05, body);
      if (T.front) CITY.box(W - 0.1, 0.35, L * 0.42, CITY.phong(0x333333), 0, y0 + H + 0.15, -L * 0.25, body);
    }
    if (T.scoop) CITY.box(0.6, 0.2, 0.9, CITY.phong(0x111111), 0, y0 + H + 0.1, L * 0.3, body);
    if (T.wing) { CITY.box(W, 0.06, 0.5, pm, 0, y0 + H + 0.45, -L / 2 + 0.3, body); CITY.box(0.08, 0.4, 0.08, pm, -0.6, y0 + H + 0.22, -L / 2 + 0.3, body); CITY.box(0.08, 0.4, 0.08, pm, 0.6, y0 + H + 0.22, -L / 2 + 0.3, body); }
    if (type === 'taxi') CITY.sign('TAXI', '#ffc40c', '#111', 0.7, 0.25, 0, y0 + H + 0.78, -L * 0.04, 0, body, 128, 48);
    if (type === 'police' || type === 'fbi') { const t = type === 'police' ? 'POLICE 경찰' : 'FBI'; if (type === 'police') { CITY.box(W + 0.02, 0.3, L * 0.34, CITY.phong(0x111111), 0, y0 + 0.4, 0, body); } CITY.sign(t, type === 'police' ? '#1c3d7a' : '#111', '#fff', 1.6, 0.3, W / 2 + 0.03, y0 + 0.6, 0, Math.PI / 2, body, 256, 48); CITY.sign(t, type === 'police' ? '#1c3d7a' : '#111', '#fff', 1.6, 0.3, -W / 2 - 0.03, y0 + 0.6, 0, -Math.PI / 2, body, 256, 48); }
    if (type === 'ambulance') CITY.box(W + 0.02, 0.25, L, CITY.phong(0xe03131), 0, y0 + 0.5, 0, body);
    if (T.bar || type === 'ambulance') {
      const top = y0 + H + (T.tall ? 0.95 : 0.58) + 0.12;
      const lr = CITY.box(0.45, 0.14, 0.25, new THREE.MeshBasicMaterial({ color: 0xff2020 }), -0.25, top, -L * 0.04, body, false), lb = CITY.box(0.45, 0.14, 0.25, new THREE.MeshBasicMaterial({ color: type === 'ambulance' ? 0xff2020 : 0x2050ff }), 0.25, top, -L * 0.04, body, false);
      g.userData.bar = [lr, lb];
    }
    const wr = T.bus || T.box ? 0.5 : 0.36;
    g.userData.wheels = [];
    for (const [x, z] of [[-1, 1], [1, 1], [-1, -1], [1, -1]]) { const w = CITY.cyl(wr, wr, 0.3, 12, CITY.phong(0x1a1a1a), x * W / 2, wr, z * L * 0.33, body); w.rotation.z = Math.PI / 2; w.userData.lp = [x * W / 2, z * L * 0.33]; g.userData.wheels.push(w); }
    for (const s of [-1, 1]) { CITY.box(0.4, 0.18, 0.05, new THREE.MeshBasicMaterial({ color: 0xffffdd }), s * W * 0.32, y0 + H * 0.6, L / 2 + 0.01, body, false); CITY.box(0.4, 0.15, 0.05, new THREE.MeshBasicMaterial({ color: 0xff2020 }), s * W * 0.32, y0 + H * 0.6, -L / 2 - 0.01, body, false); }
    g.userData.len = L; g.userData.type = type; g.userData.wid = W;
    return g;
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
      if (p.dead) { p.deadT -= dt; if (p.deadT <= 0) { G.scene.remove(p.ch); gen++; N.peds[idx] = makePed(p.k, true); } continue; }
      let moving = 0;
      if (p.dance > 0) p.dance -= dt;
      if (inCity && pv && pSpeed > 6) {
        const d = Math.hypot(p.x - pp.x, p.z - pp.z);
        if (d < 1.8) { N.hurt(p, pSpeed * 7, pp, 'car'); continue; }
        if (d < 9 && p.mode !== 'flee' && p.mode !== 'fight') { p.mode = 'flee'; p.fx = pp.x; p.fz = pp.z; p.t = 4; say(p, pick(['으악 차!!', '조심해요!!', '미쳤어?!']), '#ff8a8a'); }
      }
      if (p.talk > 0) { p.talk -= dt; p.ch.rotation.y = Math.atan2(pp.x - p.x, pp.z - p.z); }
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
          if (Math.random() < dt * 0.015) p.wait = rand(2, 5);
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
      if (near) CHAR.animate(p.ch, dt, p.talk > 0 || p.dance > 0 ? 0 : moving, { talk: TALK.speaking === p.who, dance: p.dance > 0, wave, work: p.punch > 0 });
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
      if (c.m.visible) { for (const w of c.m.userData.wheels) w.rotation.x += c.v * dt * 2.5; if (c.m.userData.bar) N.flashBars(c.m, G.t); }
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
  N.nearest = (x, z, r) => { let best = null, bd = r; for (const p of N.peds) { if (!p.ch.visible || p.dead) continue; const d = Math.hypot(p.x - x, p.z - z); if (d < bd) { bd = d; best = p; } } return best; };
  return N;
})();
