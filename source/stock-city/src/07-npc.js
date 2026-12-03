// ===================== 시민 · 차량 =====================
const NPCS = (() => {
  const N = { peds: [], cars: [] };
  const P = CITY.P, HALF = 20.3, SIDE = HALF * 2, PER = SIDE * 4;
  function ringPos(cx, cz, s) {
    s = ((s % PER) + PER) % PER; const k = Math.floor(s / SIDE), u = (s % SIDE) - HALF;
    if (k === 0) return [cx + u, cz - HALF, 0]; if (k === 1) return [cx + HALF, cz + u, 1]; if (k === 2) return [cx - u, cz + HALF, 2]; return [cx - HALF, cz - u, 3];
  }
  const TALK = [
    '요즘 집값이 너무 올랐어…', '오늘 날씨 좋다~', '편의점 알바 구한다던데?', '스카이 타워 주인은 누가 될까?', '나 어제 주식으로 치킨값 벌었어!', '나 어제 주식으로 치킨값 날렸어…',
    '부두에서 낚시하면 꽤 짭짤해', '시청 광장 분수 예쁘지?', '전동 킥보드 하나 사고 싶다', '배달 알바는 자전거 있으면 편하대', '택배 상하차는 힘들지만 돈은 많이 줘', '반지하 살면 비 올 때 무서워…',
    '주식은 뉴스 보고 사는 거야!', '떨어질 때 사서 오를 때 파는 거지', '펜트하우스엔 수영장이 있대!', '손세차 알바 사장님 착해', '오늘도 출근… 퇴사하고 싶다', '공원에 쓰레기 버리지 마세요!',
  ];
  function talkLine() {
    if (Math.random() < 0.35) {
      const ev = MARKET.tomorrow().filter((e) => e.code !== '*');
      if (ev.length) { const e = pick(ev), c = MARKET.get(e.code); const right = Math.random() < 0.6; const good = right ? e.imp > 0 : e.imp < 0;
        return pick([`우리 삼촌이 ${c.name} 다니는데, 내일 회사 분위기가 ${good ? '엄청 좋대' : '완전 초상집이래'}…`, `${c.name}? 내일 ${good ? '대박' : '큰일'} 난다는 소문 있던데?`, `쉿! ${c.name} 내일 ${good ? '좋은' : '안 좋은'} 발표 있대 (아님 말고)`]); }
    }
    return pick(TALK);
  }
  function spawnPeds() {
    const B = [];
    for (let i = 0; i < 7; i++) for (let j = 0; j < 7; j++) B.push([i, j]);
    for (let k = 0; k < 44; k++) {
      const ch = CHAR.make(); G.scene.add(ch);
      const zone = k < 6 ? CITY.zones.plaza : k < 12 ? CITY.zones.park : k < 15 ? CITY.zones.beach : null;
      const [i, j] = pick(B), b = CITY.bc(i, j);
      const p = { ch, mode: zone ? 'wander' : 'ring', zone, cx: b.x, cz: b.z, s: rand(0, PER), dir: Math.random() < 0.5 ? 1 : -1, sp: rand(1.1, 1.7), wait: 0, tx: 0, tz: 0, talk: 0, x: 0, z: 0 };
      if (zone) { p.x = zone.x + rand(-zone.r, zone.r) * 0.7; p.z = zone.z + rand(-zone.r, zone.r) * 0.5; p.tx = p.x; p.tz = p.z; }
      N.peds.push(p);
    }
  }
  N.talk = (p) => { p.talk = 4; p.wait = 4; UI.bubble(p.ch, talkLine()); };
  // ---------- 차 ----------
  const carMats = {};
  N.buildCar = (color, type) => {
    const g = new THREE.Group(); const body = new THREE.Group(); g.add(body);
    const pm = carMats[color] || (carMats[color] = CITY.phong(color, { shininess: 60 }));
    const L = type === 'sports' ? 4.4 : type === 'suv' ? 4.6 : type === 'truck' ? 6 : type === 'car' ? 3.4 : 4.2;
    const Wd = type === 'truck' ? 2.3 : 1.9, low = type === 'sports' ? 0.75 : 1;
    CITY.box(Wd, 0.7 * low, L, pm, 0, 0.7, 0, body);
    if (type === 'truck') { CITY.box(Wd, 1.4, 1.8, pm, 0, 1.6, L / 2 - 0.9, body); CITY.box(Wd + 0.1, 2.2, L - 2, CITY.phong(0xf1f3f5), 0, 2.1, -0.9, body); }
    else { CITY.box(Wd - 0.15, 0.62 * low, L * (type === 'sports' ? 0.42 : 0.55), CITY.phong(0x9fc4e0, { shininess: 90 }), 0, 1.3 * (type === 'sports' ? 0.85 : 1), -L * 0.04, body); CITY.box(Wd - 0.12, 0.08, L * 0.5, pm, 0, 1.64 * (type === 'sports' ? 0.85 : 1), -L * 0.04, body); }
    for (const [x, z] of [[-1, 1], [1, 1], [-1, -1], [1, -1]]) { const w = CITY.cyl(0.36, 0.36, 0.28, 12, CITY.phong(0x1a1a1a), x * Wd / 2, 0.36, z * L * 0.32, body); w.rotation.z = Math.PI / 2; }
    CITY.box(0.4, 0.18, 0.05, new THREE.MeshBasicMaterial({ color: 0xffffcc }), -Wd * 0.32, 0.8, L / 2 + 0.01, body); CITY.box(0.4, 0.18, 0.05, new THREE.MeshBasicMaterial({ color: 0xffffcc }), Wd * 0.32, 0.8, L / 2 + 0.01, body);
    CITY.box(0.4, 0.15, 0.05, new THREE.MeshBasicMaterial({ color: 0xff3030 }), -Wd * 0.32, 0.8, -L / 2 - 0.01, body); CITY.box(0.4, 0.15, 0.05, new THREE.MeshBasicMaterial({ color: 0xff3030 }), Wd * 0.32, 0.8, -L / 2 - 0.01, body);
    g.userData.len = L;
    return g;
  };
  function spawnCars() {
    const colors = [0xf1f3f5, 0x222222, 0xc92a2a, 0x1c7ed6, 0x868e96, 0xf08c00, 0x2b8a3e, 0xe8c060];
    for (let k = 0; k < 26; k++) {
      const axis = k % 2, road = randi(0, 7), L = (road - 3.5) * P, dir = Math.random() < 0.5 ? 1 : -1;
      const type = pick(['sedan', 'sedan', 'suv', 'car', 'truck', 'sedan']);
      const m = N.buildCar(pick(colors), type); G.scene.add(m);
      N.cars.push({ m, axis, L, dir, pos: rand(-210, 210), sp: rand(9, 14), v: 0, lane: L + (axis ? -dir : dir) * 3 });
    }
  }
  N.init = () => { spawnPeds(); spawnCars(); };
  N.update = (dt, camPos, inCity) => {
    const pp = PLAYER.obj.position;
    for (const p of N.peds) {
      const near = inCity && Math.abs(p.x - camPos.x) < 95 && Math.abs(p.z - camPos.z) < 95;
      p.ch.visible = near;
      let moving = 0;
      if (p.talk > 0) { p.talk -= dt; const dx = pp.x - p.x, dz = pp.z - p.z; p.ch.rotation.y = Math.atan2(dx, dz); }
      else if (p.wait > 0) p.wait -= dt;
      else if (p.mode === 'ring') {
        p.s += p.dir * p.sp * dt; moving = 1;
        if (Math.random() < dt * 0.02) p.wait = rand(2, 5);
        if (Math.random() < dt * 0.01) p.dir *= -1;
      } else {
        const dx = p.tx - p.x, dz = p.tz - p.z, d = Math.hypot(dx, dz);
        if (d < 0.3) { p.wait = rand(1, 6); p.tx = p.zone.x + rand(-p.zone.r, p.zone.r) * 0.8; p.tz = p.zone.z + rand(-p.zone.r, p.zone.r) * 0.6; }
        else { p.x += dx / d * p.sp * 0.8 * dt; p.z += dz / d * p.sp * 0.8 * dt; p.ch.rotation.y = Math.atan2(dx, dz); moving = 1; }
      }
      if (p.mode === 'ring') {
        const [x, z, k] = ringPos(p.cx, p.cz, p.s); p.x = x; p.z = z;
        if (p.talk <= 0) p.ch.rotation.y = (p.dir > 0 ? [Math.PI / 2, 0, -Math.PI / 2, Math.PI][k] : [-Math.PI / 2, Math.PI, Math.PI / 2, 0][k]);
      }
      p.ch.position.set(p.x, CITY.groundY(p.x, p.z), p.z);
      if (near) CHAR.animate(p.ch, dt, moving, { wave: p.talk > 2.5 });
    }
    // 차
    for (const c of N.cars) {
      let block = false;
      const ahead = (x, z) => { const along = c.axis === 0 ? (x - c.pos) * c.dir : (z - c.pos) * c.dir; const side = c.axis === 0 ? Math.abs(z - c.lane) : Math.abs(x - c.lane); return along > 0 && along < 8 && side < 2.2; };
      if (G.area === 'city' && ahead(pp.x, pp.z)) block = true;
      if (!block) for (const o of N.cars) if (o !== c && o.axis === c.axis && o.lane === c.lane) { const d = (o.pos - c.pos) * c.dir; if (d > 0 && d < 8) { block = true; break; } }
      c.v = lerp(c.v, block ? 0 : c.sp, Math.min(1, dt * (block ? 6 : 1.2)));
      c.pos += c.dir * c.v * dt;
      if (c.pos > 230) c.pos = -230; if (c.pos < -230) c.pos = 230;
      if (c.axis === 0) { c.m.position.set(c.pos, 0, c.lane); c.m.rotation.y = c.dir > 0 ? Math.PI / 2 : -Math.PI / 2; }
      else { c.m.position.set(c.lane, 0, c.pos); c.m.rotation.y = c.dir > 0 ? 0 : Math.PI; }
      c.m.visible = inCity && Math.abs(c.m.position.x - camPos.x) < 160 && Math.abs(c.m.position.z - camPos.z) < 160;
    }
  };
  N.nearest = (x, z, r) => { let best = null, bd = r; for (const p of N.peds) { if (!p.ch.visible) continue; const d = Math.hypot(p.x - x, p.z - z); if (d < bd) { bd = d; best = p; } } return best; };
  return N;
})();
