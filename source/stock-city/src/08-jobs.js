// ===================== 알바 (부업) =====================
const JOBS = (() => {
  const J = {};
  J.defs = {
    clean: { id: 'clean', name: '거리 청소 알바', emoji: '🧹', pay: 38000, energy: 20, hours: [6, 21], where: '날마다 바뀌는 청소 구역', desc: '공원·광장·해변·골목을 청소해요. 날마다 구역과 방법(쓰레기 줍기·낙서 지우기·걸레질·낙엽 쓸기)이 바뀌어요.' },
    store: { id: 'store', name: '편의점 알바', emoji: '🏪', pay: 48000, energy: 25, hours: [8, 23], where: '냥이마트 24', desc: '손님 물건을 찍어 계산하고 거스름돈을 줘요. 진열대가 비면 창고에서 박스를 가져와 채워요.' },
    delivery: { id: 'delivery', name: '치킨 배달 알바', emoji: '🛵', pay: 30000, energy: 20, hours: [10, 22], where: '번개 치킨', desc: '번개 치킨에서 음식을 받아 시간 안에 배달해요. 빨리 가면 팁! 자전거·킥보드가 있으면 훨씬 편해요.' },
    carwash: { id: 'carwash', name: '손세차 알바', emoji: '🚿', pay: 42000, energy: 22, hours: [9, 19], where: '반짝 손세차', desc: '차에 묻은 얼룩을 거품으로 문질러 닦고 물로 헹궈요. 날마다 차 종류와 대수가 달라요.' },
    parcel: { id: 'parcel', name: '택배 상하차 알바', emoji: '📦', pay: 62000, energy: 35, hours: [6, 22], where: '번쩍택배 물류센터', desc: '트럭에서 택배를 내려 A·B·C 구역에 맞게 옮겨요. 깨지기 쉬운 상자를 들고 뛰면 깨져요!' },
  };
  J.order = ['clean', 'store', 'delivery', 'carwash', 'parcel'];
  J.payFor = (id) => Math.round(J.defs[id].pay * (1 + 0.05 * Math.min(S.exp[id] || 0, 20)) / 100) * 100;
  J.today = (id) => {
    const r = srng(S.day * 31 + id.length * 7 + 3);
    if (id === 'clean') { const z = ['park', 'plaza', 'beach', 'alley'][Math.floor(r() * 4)]; const m = ['trash', 'graffiti', 'mop', 'leaves'][Math.floor(r() * 4)]; return { zone: z, method: m, n: 6 + Math.floor(r() * 5) }; }
    if (id === 'store') { const k = Math.floor(r() * 4); return { customers: 5 + Math.floor(r() * 4), empty: k, sale: r() < 0.3 }; }
    if (id === 'delivery') return { orders: 3 + Math.floor(r() * 3) };
    if (id === 'carwash') return { cars: 1 + Math.floor(r() * 2), type: ['sedan', 'suv', 'truck', 'sports'][Math.floor(r() * 4)], wax: r() < 0.35 };
    if (id === 'parcel') return { boxes: 9 + Math.floor(r() * 5), fragile: r() < 0.4 ? 0.5 : 0.2 };
  };
  J.methodName = { trash: '쓰레기 줍기', graffiti: '낙서 지우기', mop: '바닥 얼룩 걸레질', leaves: '낙엽 쓸기' };
  J.todayText = (id) => {
    const t = J.today(id);
    if (id === 'clean') return `오늘: ${CITY.zones[t.zone].name} · ${J.methodName[t.method]}`;
    if (id === 'store') return `오늘: 손님 ${t.customers}명${t.sale ? ' · 1+1 행사날' : ''}`;
    if (id === 'delivery') return `오늘: 주문 ${t.orders}건${S.weather === 'rain' ? ' · 비 할증 +30%' : ''}`;
    if (id === 'carwash') return `오늘: ${({ sedan: '승용차', suv: 'SUV', truck: '트럭', sports: '스포츠카' })[t.type]} ${t.cars}대${t.wax ? ' · 왁스까지' : ''}`;
    if (id === 'parcel') return `오늘: 상자 ${t.boxes}개${t.fragile > 0.3 ? ' · 깨지기 쉬운 물건 많음!' : ''}`;
  };
  J.startSpot = (id) => {
    if (id === 'clean') { const z = CITY.zones[J.today('clean').zone]; return { x: z.x, z: z.z }; }
    if (id === 'store') return CITY.spot.store;
    if (id === 'delivery') return CITY.spot.restaurant;
    if (id === 'carwash') return CITY.spot.carwash.office;
    if (id === 'parcel') return CITY.spot.warehouse;
  };
  J.canStart = (id) => {
    const d = J.defs[id], h = S.time / 60;
    if (!S.hired[id]) return '아직 이 알바에 합격하지 않았어요 (집 컴퓨터에서 지원)';
    if (S.doneToday[id]) return '오늘 근무는 끝났어요. 내일 또 와요!';
    if (G.job) return '다른 알바를 하는 중이에요';
    if (h < d.hours[0] || h >= d.hours[1]) return `근무 시간이 아니에요 (${d.hours[0]}:00 ~ ${d.hours[1]}:00)`;
    return null;
  };
  // ---------- 표시 (마커) ----------
  const markers = [];
  const ringGeo = new THREE.RingGeometry(0.7, 0.9, 24).rotateX(-Math.PI / 2), diaGeo = new THREE.OctahedronGeometry(0.28);
  function marker(x, z, color, parent, y) {
    const g = new THREE.Group(); g.position.set(x, (y || 0) + 0.05, z);
    const ring = new THREE.Mesh(ringGeo, new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.8, side: THREE.DoubleSide })); g.add(ring);
    const d = new THREE.Mesh(diaGeo, new THREE.MeshBasicMaterial({ color })); d.position.y = 2.2; g.add(d); g.userData.d = d;
    (parent || G.scene).add(g); markers.push(g); return g;
  }
  J.marker = marker;
  function clearMarkers() { for (const m of markers) m.parent && m.parent.remove(m); markers.length = 0; }
  J.updateMarkers = (t) => { for (const m of markers) { m.userData.d.rotation.y = t * 2; m.userData.d.position.y = 2.2 + Math.sin(t * 3) * 0.15; } };
  const tmp = [];
  function own(o, parent) { (parent || G.scene).add(o); tmp.push(o); return o; }
  function clearTmp() { for (const o of tmp) o.parent && o.parent.remove(o); tmp.length = 0; }
  // ---------- 시작 · 끝 ----------
  J.start = (id) => {
    const why = J.canStart(id); if (why) return UI.toast('🙅', why);
    if (!useEnergy(J.defs[id].energy)) return;
    const job = MAKERS[id](J.today(id));
    job.id = id; job.extra = 0; G.job = job;
    UI.toast(J.defs[id].emoji, `<b>${J.defs[id].name} 시작!</b><small>${J.todayText(id)}</small>`);
    UI.objective();
  };
  J.finish = (msg) => {
    const job = G.job; if (!job) return;
    const pay = Math.max(0, J.payFor(job.id) + job.extra + (job.id === 'delivery' && S.weather === 'rain' ? Math.round(J.payFor(job.id) * 0.3) : 0));
    S.exp[job.id] = (S.exp[job.id] || 0) + 1; S.doneToday[job.id] = 1; S.stats.jobPay += pay;
    job.cleanup && job.cleanup(); clearMarkers(); clearTmp(); G.job = null; G.carry = null; PLAYER.setCarry(null);
    G.fx.confetti(PLAYER.obj.position.clone().add(V3(0, 2, 0))); G.fx.coins(PLAYER.obj.position.clone().add(V3(0, 1.5, 0)));
    addMoney(pay, J.defs[job.id].name + ' 급여', '💵');
    if (msg) UI.toast('👏', msg);
    UI.objective(); WORLD.sfx('pay');
  };
  J.quit = () => {
    const job = G.job; if (!job) return;
    job.cleanup && job.cleanup(); clearMarkers(); clearTmp(); S.doneToday[job.id] = 1; G.job = null; G.carry = null; PLAYER.setCarry(null);
    UI.toast('🚪', '알바를 그만두고 나왔어요. 오늘 급여는 없어요'); UI.objective();
  };
  // ---------- 텍스처 ----------
  function sprayTex() {
    const c = document.createElement('canvas'); c.width = 256; c.height = 160; const g = c.getContext('2d');
    for (let k = 0; k < 4; k++) { g.strokeStyle = `hsl(${rand(0, 360)},90%,55%)`; g.lineWidth = rand(6, 16); g.lineCap = 'round'; g.beginPath(); g.moveTo(rand(20, 236), rand(20, 140)); for (let i = 0; i < 5; i++) g.quadraticCurveTo(rand(0, 256), rand(0, 160), rand(20, 236), rand(20, 140)); g.stroke(); }
    g.font = '900 56px sans-serif'; g.fillStyle = `hsl(${rand(0, 360)},90%,60%)`; g.strokeStyle = '#111'; g.lineWidth = 4; const w = pick(['ZOOM', '꿀잼', 'YOLO', '★★', 'BOOM', '헤헤', 'LOVE']); g.strokeText(w, 30, 100); g.fillText(w, 30, 100);
    const t = new THREE.CanvasTexture(c); return t;
  }
  // ---------- 알바별 ----------
  const MAKERS = {};
  // 1) 청소
  MAKERS.clean = (T) => {
    const Z = CITY.zones[T.zone], job = { title: '🧹 청소 알바 · ' + Z.name, targets: [], carried: 0, left: 0 };
    const spotIn = () => { for (let k = 0; k < 30; k++) { const x = Z.x + rand(-Z.r, Z.r) * 0.85, z = Z.z + rand(-Z.r, Z.r) * (T.zone === 'beach' ? 0.15 : 0.85); if (!PLAYER.blocked(x, z, 0.6, 'city')) return [x, z]; } return [Z.x, Z.z]; };
    const gy = (x, z) => CITY.groundY(x, z) + (T.zone === 'park' || T.zone === 'plaza' ? 0.12 : 0);
    if (T.method === 'trash') {
      const bin = own(new THREE.Group()); CITY.cyl(0.45, 0.4, 1.1, 10, CITY.phong(0x2b8a3e), 0, 0.55, 0, bin); CITY.box(1, 0.1, 1, CITY.phong(0x237032), 0, 1.12, 0, bin);
      const [bx, bz] = [Z.x + 2, Z.z + 2]; bin.position.set(bx, gy(bx, bz), bz); marker(bx, bz, 0x69db7c, null, gy(bx, bz));
      job.targets.push({ area: 'city', x: bx, z: bz, r: 1.8, bin: true, label: () => job.carried ? `쓰레기통에 버리기 (${job.carried}개)` : '쓰레기통 (주운 쓰레기를 여기에)', act: () => { if (!job.carried) return; job.left -= job.carried; job.carried = 0; PLAYER.setCarry(null); G.fx.poof(V3(bx, 1.2, bz)); WORLD.sfx('drop'); if (job.left <= 0) J.finish('깨끗해졌어요!'); UI.objective(); } });
      for (let i = 0; i < T.n + 2; i++) {
        const [x, z] = spotIn(); const kind = i % 3;
        const m = own(new THREE.Mesh(kind === 0 ? new THREE.IcosahedronGeometry(0.22, 0) : kind === 1 ? new THREE.CylinderGeometry(0.09, 0.09, 0.26, 8) : new THREE.DodecahedronGeometry(0.3, 0), CITY.phong(kind === 0 ? 0xeeeeee : kind === 1 ? 0xd03030 : 0x333333)));
        m.position.set(x, gy(x, z) + 0.15, z); if (kind === 1) m.rotation.z = Math.PI / 2; m.castShadow = true;
        const t = { area: 'city', x, z, r: 1.4, mesh: m, label: () => job.carried >= 3 ? '손이 꽉 찼어요! 쓰레기통부터' : '쓰레기 줍기', act: () => { if (job.carried >= 3) return; t.done = true; m.visible = false; job.carried++; PLAYER.setCarry('trash'); G.fx.dust(V3(x, 0.3, z)); WORLD.sfx('pick'); UI.objective(); } };
        job.targets.push(t);
      }
      job.left = T.n + 2;
      job.text = () => `쓰레기 ${job.left}개 남음 · 들고 있는 것 ${job.carried}/3 (최대 3개씩 버리기)`;
    } else if (T.method === 'graffiti') {
      const walls = Z.walls.slice(0, Math.min(Z.walls.length, Math.max(4, T.n - 2)));
      walls.forEach(([x, z, ry]) => {
        const m = own(new THREE.Mesh(new THREE.PlaneGeometry(1.8, 1.1), new THREE.MeshBasicMaterial({ map: sprayTex(), transparent: true })));
        const nx = Math.sin(ry), nz = Math.cos(ry);
        m.position.set(x + nx * 0.02, 1.2, z + nz * 0.02); m.rotation.y = ry;
        const t = { area: 'city', x: x + nx * 1.2, z: z + nz * 1.2, r: 1.6, hold: 2.2, mesh: m, label: () => '낙서 지우기 (꾹 누르기)', act: () => { t.done = true; m.visible = false; G.fx.sparkle(V3(x + nx * 0.3, 1.2, z + nz * 0.3), { ramp: FX3D.RAMPS.water }); WORLD.sfx('pick'); if (job.targets.every((q) => q.done)) J.finish('벽이 반짝반짝!'); UI.objective(); } };
        job.targets.push(t);
      });
      job.text = () => `낙서 ${job.targets.filter((q) => !q.done).length}개 남음 · 가까이 가서 E를 꾹`;
    } else {
      const leaves = T.method === 'leaves';
      for (let i = 0; i < T.n + (leaves ? 0 : 3); i++) {
        const [x, z] = spotIn();
        let m;
        if (leaves) { m = own(new THREE.Group()); for (let k = 0; k < 6; k++) { const l = new THREE.Mesh(new THREE.IcosahedronGeometry(rand(0.2, 0.35), 0), CITY.phong(pick([0xe8590c, 0xf08c00, 0xc92a2a, 0xd9a43a]))); l.position.set(rand(-0.4, 0.4), 0.12, rand(-0.4, 0.4)); l.scale.y = 0.4; m.add(l); } }
        else { m = own(new THREE.Mesh(new THREE.CircleGeometry(rand(0.5, 0.8), 12), new THREE.MeshBasicMaterial({ color: pick([0x4a3a22, 0x3a2e22, 0x5a4a2a]), transparent: true, opacity: 0.85 }))); m.rotation.x = -Math.PI / 2; }
        m.position.set(x, gy(x, z) + 0.03, z);
        const t = { area: 'city', x, z, r: 1.5, hold: leaves ? 1.6 : 1.3, mesh: m, label: () => leaves ? '낙엽 쓸기 (꾹)' : '걸레질 (꾹)', act: () => { t.done = true; m.visible = false; leaves ? G.fx.leaves(V3(x, 0.4, z)) : G.fx.sparkle(V3(x, 0.4, z), { ramp: FX3D.RAMPS.water, count: 10 }); WORLD.sfx('pick'); if (job.targets.every((q) => q.done)) J.finish(leaves ? '낙엽이 싹!' : '바닥이 반짝반짝!'); UI.objective(); } };
        job.targets.push(t);
      }
      job.text = () => `${leaves ? '낙엽 더미' : '얼룩'} ${job.targets.filter((q) => !q.done).length}개 남음 · E를 꾹`;
    }
    job.target = () => { if (T.method === 'trash' && (job.carried >= 3 || (job.carried && job.targets.every((q) => q.bin || q.done)))) return job.targets[0]; let best = null, bd = 1e9; const p = PLAYER.obj.position; for (const q of job.targets) if (!q.done && !q.bin) { const d = Math.hypot(q.x - p.x, q.z - p.z); if (d < bd) { bd = d; best = q; } } return best || job.targets[0]; };
    return job;
  };
  // 2) 편의점
  const GOODS = [
    [['콜라', '🥤', 1500], ['생수', '💧', 900], ['우유', '🥛', 1800], ['캔커피', '☕', 2200]],
    [['감자칩', '🥔', 1700], ['초코바', '🍫', 1200], ['젤리', '🍬', 1000], ['쿠키', '🍪', 2100]],
    [['컵라면', '🍜', 1300], ['봉지라면', '🍝', 950], ['짜장라면', '🥡', 1400]],
    [['제육도시락', '🍱', 4900], ['삼각김밥', '🍙', 1200], ['샌드위치', '🥪', 2800], ['핫도그', '🌭', 2000]],
  ];
  J.GOODS = GOODS;
  MAKERS.store = (T) => {
    const r = INT.R.store, job = { title: '🏪 편의점 알바', targets: [], served: 0, need: T.customers, custs: [], spawnT: 3, spawned: 0, angry: 0 };
    r.shelves.forEach((s, k) => { s.stock = k === T.empty ? 1 : randi(6, 12); s.items.forEach((m, i) => (m.visible = i < s.stock)); });
    job.text = () => {
      if (G.area !== 'store') return '냥이마트 24로 가서 들어가요';
      const low = r.shelves.filter((s) => s.stock <= 3).map((s) => s.nm);
      return `손님 ${job.served}/${job.need}명 계산 완료${low.length ? ` · ⚠️ ${low.join(', ')} 진열대가 비어가요 (창고에서 박스)` : ''}${T.sale ? ' · 오늘 1+1 행사!' : ''}`;
    };
    const ctr = r.counter;
    job.targets.push({ area: 'store', x: ctr.x, z: ctr.z, r: 1.6, label: () => { const c = job.custs.find((q) => q.st === 'counter' && q.qi === 0); return c ? '계산하기' : '계산대 (손님을 기다리는 중)'; }, act: () => { const c = job.custs.find((q) => q.st === 'counter' && q.qi === 0); if (c) UI.checkout(c, T.sale, (ok, tip) => { job.extra += tip; c.st = 'leave'; c.happy = ok; job.served++; G.fx.text(c.ch.position.clone().add(V3(0, 2.3, 0)), ok ? '감사합니다!' : '거스름돈이 틀려요!', { color: ok ? '#69db7c' : '#ff6b6b', size: 0.35 }); UI.objective(); if (job.served >= job.need) setTimeout(() => G.job === job && J.finish('오늘 편의점 근무 끝! 수고했어요'), 1200); }); } });
    job.targets.push({ area: 'store', x: r.storage.x, z: r.storage.z, r: 1.6, label: () => G.carry === 'box' ? '(박스를 들고 있어요 → 빈 진열대로)' : '창고에서 물건 박스 들기', act: () => { if (G.carry === 'box') return; G.carry = 'box'; PLAYER.setCarry('box'); WORLD.sfx('pick'); } });
    r.shelves.forEach((s) => job.targets.push({ area: 'store', x: s.x, z: s.z, r: 1.5, label: () => G.carry === 'box' ? `${s.nm} 진열하기 (${s.stock}/${s.max})` : `${s.nm} 진열대 ${s.stock}/${s.max}`, act: () => { if (G.carry !== 'box') return UI.toast('📦', '창고(왼쪽 뒤)에서 박스를 먼저 들고 와요'); s.stock = s.max; s.items.forEach((m) => (m.visible = true)); G.carry = null; PLAYER.setCarry(null); G.fx.sparkle(V3(s.x, 1.4, s.z - 1.2), { count: 12 }); WORLD.sfx('drop'); UI.objective(); } }));
    job.update = (dt) => {
      if (G.area === 'store' && job.spawned < job.need + job.angry && job.custs.filter((c) => c.st !== 'gone').length < 3) {
        job.spawnT -= dt;
        if (job.spawnT <= 0) { job.spawnT = rand(7, 13); job.spawned++; const ch = CHAR.make(); ch.position.set(r.ox - 1, 0, 5.2); r.g.parent.add(ch); const s = pick(r.shelves); job.custs.push({ ch, st: 'shelf', shelf: s, t: 0, want: randi(1, 3), items: [], qi: 0, pat: 45 }); }
      }
      let qi = 0;
      for (const c of job.custs) {
        if (c.st === 'gone') continue;
        let tx = c.ch.position.x, tz = c.ch.position.z, mv = 0;
        if (c.st === 'shelf') { tx = c.shelf.x; tz = c.shelf.z - 0.3; if (dist2(c.ch, tx, tz) < 0.2) { c.st = 'take'; c.t = 0; } }
        else if (c.st === 'take') {
          c.t += dt;
          if (c.t > 1.2) {
            const s = c.shelf;
            if (s.stock >= 1) { const n = Math.min(c.want, s.stock); s.stock -= n; s.items.forEach((m, i) => (m.visible = i < s.stock)); for (let i = 0; i < n; i++) c.items.push(pick(GOODS[s.k])); if (Math.random() < 0.4) { const s2 = pick(r.shelves); if (s2.stock > 0) { s2.stock--; s2.items.forEach((m, i) => (m.visible = i < s2.stock)); c.items.push(pick(GOODS[s2.k])); } } c.st = 'counter'; UI.objective(); }
            else if (c.t > 9) { c.st = 'leave'; job.angry++; job.extra -= 2000; G.fx.text(c.ch.position.clone().add(V3(0, 2.3, 0)), '물건이 없잖아! 😠', { color: '#ff6b6b', size: 0.35 }); UI.toast('😠', '진열대가 비어서 손님이 그냥 갔어요 (-2,000원)'); }
            else if (!c.complained) { c.complained = 1; G.fx.text(c.ch.position.clone().add(V3(0, 2.3, 0)), `${s.nm} 없어요?`, { color: '#ffe066', size: 0.3 }); }
          }
        }
        else if (c.st === 'counter') { c.qi = qi++; tx = ctr.custX - c.qi * 0.1; tz = ctr.custZ + c.qi * 0.9; c.pat -= dt; if (c.pat < 0) { c.st = 'leave'; job.angry++; job.extra -= 2000; UI.toast('😤', '너무 오래 기다린 손님이 떠났어요 (-2,000원)'); } }
        else if (c.st === 'leave') { tx = r.ox - 1; tz = 5.6; if (dist2(c.ch, tx, tz) < 0.3) { c.st = 'gone'; c.ch.parent.remove(c.ch); continue; } }
        const dx = tx - c.ch.position.x, dz = tz - c.ch.position.z, d = Math.hypot(dx, dz);
        if (d > 0.12) { const sp = Math.min(d, 2.2 * dt); c.ch.position.x += dx / d * sp; c.ch.position.z += dz / d * sp; c.ch.rotation.y = Math.atan2(dx, dz); mv = 1; }
        else if (c.st === 'counter') c.ch.rotation.y = Math.PI * 1.0 + 0;
        if (c.st === 'counter' && d <= 0.12) c.ch.rotation.y = Math.PI;
        CHAR.animate(c.ch, dt, mv, { carry: c.items.length > 0 && c.st !== 'leave' });
      }
    };
    job.cleanup = () => { for (const c of job.custs) if (c.ch.parent) c.ch.parent.remove(c.ch); };
    job.target = () => G.area !== 'store' ? { x: CITY.spot.store.x, z: CITY.spot.store.z, area: 'city' } : (G.carry === 'box' ? ((s) => ({ x: s.x, z: s.z, area: 'store' }))(r.shelves.reduce((a, b) => (b.stock < a.stock ? b : a))) : job.targets[0]);
    return job;
  };
  function dist2(ch, x, z) { return Math.hypot(ch.position.x - x, ch.position.z - z); }
  // 3) 배달
  MAKERS.delivery = (T) => {
    const R0 = CITY.spot.restaurant;
    const job = { title: '🛵 치킨 배달', targets: [], done: 0, need: T.orders, phase: 'pickup', timer: 0, dest: null, m: null };
    const pickupT = { area: 'city', x: R0.x, z: R0.z, r: 2, label: () => job.phase === 'pickup' ? '치킨 받기 🍗' : '번개 치킨', act: () => { if (job.phase !== 'pickup') return; nextDest(); WORLD.sfx('pick'); } };
    job.targets.push(pickupT);
    let pm = marker(R0.x, R0.z, 0xffd43b, null, 0.15);
    function nextDest() {
      const p = PLAYER.obj.position;
      const cand = G.doors.filter((d) => { const dd = Math.hypot(d.x - p.x, d.z - p.z); return dd > 45 && dd < 170; });
      job.dest = pick(cand.length ? cand : G.doors); job.phase = 'deliver';
      const dd = Math.hypot(job.dest.x - p.x, job.dest.z - p.z);
      job.timer = Math.round(dd / 4.6 * 1.25 + 15);
      G.carry = 'bag'; PLAYER.setCarry('bag');
      pm.visible = false; job.m = marker(job.dest.x, job.dest.z, 0xff6b6b, null, 0.15);
      const t = { area: 'city', x: job.dest.x, z: job.dest.z, r: 2.2, label: () => '배달 완료하기 🔔', act: () => {
        t.done = true; job.targets.splice(job.targets.indexOf(t), 1); job.m.parent.remove(job.m);
        const tip = job.timer > 0 ? 3000 + Math.round(job.timer * 50) : -2000; job.extra += tip; job.done++;
        G.carry = null; PLAYER.setCarry(null);
        G.fx.text(V3(job.dest.x, 2.5, job.dest.z), tip > 0 ? `팁 +${won(tip)}` : '늦었잖아요! -2,000원', { color: tip > 0 ? '#ffe066' : '#ff6b6b', size: 0.4 });
        WORLD.sfx('drop');
        if (job.done >= job.need) J.finish('배달 완료! 오늘 수고 많았어요');
        else { job.phase = 'pickup'; pm.visible = true; }
        UI.objective();
      } };
      job.targets.push(t); UI.objective();
    }
    job.update = (dt) => { if (job.phase === 'deliver') job.timer -= dt; };
    job.text = () => job.phase === 'pickup' ? `번개 치킨에서 음식 받기 (${job.done}/${job.need})` : `📍 ${job.dest.name}에 배달! ⏱️ ${job.timer > 0 ? Math.ceil(job.timer) + '초' : '시간 초과!'} (${job.done + 1}/${job.need})`;
    job.target = () => job.phase === 'pickup' ? pickupT : job.dest;
    return job;
  };
  // 4) 세차
  MAKERS.carwash = (T) => {
    const C0 = CITY.spot.carwash;
    const job = { title: '🚿 손세차 알바', targets: [], car: null, step: 'wait', carsDone: 0, need: T.cars };
    const colors = [0xf1f3f5, 0x222222, 0xc92a2a, 0x1c7ed6, 0xe8c060, 0x2b8a3e];
    function spawnCar() {
      const car = own(NPCS.buildCar(pick(colors), T.type)); car.position.set(C0.x, 0.2, C0.z); job.car = car;
      const L = car.userData.len, Wd = T.type === 'truck' ? 2.3 : 1.9;
      const n = randi(6, 9);
      job.targets = job.targets.filter((q) => q.keep);
      for (let i = 0; i < n; i++) {
        const side = i % 4; let x, y, z, rx = 0, ry = 0;
        if (side === 0) { x = Wd / 2 + 0.02; y = rand(0.5, 1); z = rand(-L * 0.4, L * 0.4); ry = Math.PI / 2; }
        else if (side === 1) { x = -Wd / 2 - 0.02; y = rand(0.5, 1); z = rand(-L * 0.4, L * 0.4); ry = -Math.PI / 2; }
        else if (side === 2) { x = rand(-0.6, 0.6); y = 1.07; z = L * rand(0.28, 0.45); rx = -Math.PI / 2; }
        else { x = rand(-0.6, 0.6); y = 0.8; z = -L / 2 - 0.02; ry = Math.PI; }
        const d = new THREE.Mesh(new THREE.CircleGeometry(rand(0.18, 0.3), 10), new THREE.MeshBasicMaterial({ color: pick([0x5a4024, 0x6b4a2a, 0x3a3020]) }));
        d.position.set(x, y, z); d.rotation.set(rx, ry, 0); car.add(d);
        const wx = C0.x + x * (side < 2 ? 1.9 : 1), wz = C0.z + (side === 2 ? L / 2 + 0.9 : side === 3 ? -L / 2 - 0.9 : z);
        const t = { area: 'city', x: side < 2 ? C0.x + Math.sign(x) * (Wd / 2 + 0.9) : C0.x + x, z: wz, r: 1.3, hold: T.wax ? 1.6 : 1.1, mesh: d, label: () => T.wax ? '거품 + 왁스 문지르기 (꾹)' : '거품 문지르기 (꾹)', act: () => { t.done = true; d.visible = false; G.fx.poof(d.getWorldPosition(V3())); G.fx.sparkle(d.getWorldPosition(V3()), { count: 8 }); WORLD.sfx('pick'); if (job.targets.filter((q) => q.spot).every((q) => q.done)) job.step = 'rinse'; UI.objective(); }, spot: true };
        job.targets.push(t);
      }
      job.targets.push({ area: 'city', x: C0.x - 2.6, z: C0.z, r: 3.2, hold: 2.4, cond: () => job.step === 'rinse', label: () => '물로 헹구기 (꾹)', act: () => {
        G.fx.splash(V3(C0.x, 1.2, C0.z), { size: 1.2 }); G.fx.sparkle(V3(C0.x, 1.8, C0.z), { rainbow: true, count: 25 }); WORLD.sfx('drop');
        job.carsDone++; job.step = 'leave'; job.leaveT = 0; UI.objective();
      } });
      job.step = 'scrub'; UI.objective();
    }
    job.update = (dt) => {
      if (job.step === 'wait') spawnCar();
      if (job.step === 'leave') {
        job.leaveT += dt; job.car.position.z += dt * job.leaveT * 6;
        if (job.leaveT > 2.2) { job.car.parent.remove(job.car); if (job.carsDone >= job.need) J.finish('차가 반짝반짝! 손님이 좋아해요'); else job.step = 'wait'; }
      }
    };
    job.text = () => job.step === 'scrub' ? `얼룩 ${job.targets.filter((q) => q.spot && !q.done).length}개 남음 (차 ${job.carsDone + 1}/${job.need}대)` : job.step === 'rinse' ? '차 옆에서 물로 헹구기!' : '다음 차가 들어와요';
    job.target = () => { if (job.step === 'rinse') return { x: C0.x - 2.6, z: C0.z }; const p = PLAYER.obj.position; let b = null, bd = 1e9; for (const q of job.targets) if (q.spot && !q.done) { const d = Math.hypot(q.x - p.x, q.z - p.z); if (d < bd) { bd = d; b = q; } } return b || { x: C0.x, z: C0.z }; };
    return job;
  };
  // 5) 택배
  MAKERS.parcel = (T) => {
    const TR = CITY.spot.parcelTruck, ZN = CITY.spot.parcelZones;
    const job = { title: '📦 택배 상하차', targets: [], left: T.boxes, done: 0, broken: 0, box: null };
    const truck = own(NPCS.buildCar(0xf08c00, 'truck')); truck.position.set(TR.x, 0.2, TR.z - 3.4); truck.rotation.y = Math.PI;
    const stack = own(new THREE.Group()); stack.position.set(TR.x, 0.2, TR.z);
    const boxes = [];
    for (let i = 0; i < T.boxes; i++) { const b = CITY.box(0.7, 0.5, 0.6, CITY.phong(0xc8a070), (i % 3 - 1) * 0.75, 0.25 + Math.floor(i / 3) % 3 * 0.52, Math.floor(i / 9) * 0.65 - 0.3, stack); boxes.push(b); }
    job.targets.push({ area: 'city', x: TR.x, z: TR.z + 1.4, r: 2, label: () => job.box ? '(상자를 들고 있어요)' : `트럭에서 상자 꺼내기 (${job.left}개 남음)`, act: () => {
      if (job.box || job.left <= 0) return;
      job.left--; const b = boxes.pop(); if (b) b.visible = false;
      job.box = { zone: pick(ZN), fragile: Math.random() < T.fragile }; G.carry = 'parcel'; PLAYER.setCarry('parcel', job.box.zone.color, job.box.fragile); WORLD.sfx('pick'); UI.objective();
    } });
    ZN.forEach((zn) => job.targets.push({ area: 'city', x: zn.x, z: zn.z, r: 3.2, label: () => job.box ? `${zn.name} 구역에 내려놓기` : `${zn.name} 구역`, act: () => {
      if (!job.box) return;
      if (job.box.zone !== zn) { UI.toast('❗', `이 상자는 ${job.box.zone.name} 구역이에요!`); return; }
      job.box = null; G.carry = null; PLAYER.setCarry(null); job.done++;
      const b = CITY.box(0.7, 0.5, 0.6, CITY.phong(0xc8a070), zn.x + rand(-2.5, 2.5), 0.5, zn.z + rand(-2, 2)); tmp.push(b);
      G.fx.dust(V3(zn.x, 0.4, zn.z)); WORLD.sfx('drop');
      if (job.left <= 0) J.finish(job.broken ? `상자 ${job.broken}개는 깨졌지만… 수고했어요` : '완벽한 분류! 수고했어요');
      UI.objective();
    } }));
    job.update = () => {
      if (job.box && job.box.fragile && PLAYER.running()) {
        job.broken++; job.extra -= 4000; G.fx.debris(PLAYER.obj.position.clone().add(V3(0, 1.2, 0))); UI.toast('💥', '깨지기 쉬운 상자를 들고 뛰다 깨뜨렸어요! (-4,000원)');
        job.box = null; G.carry = null; PLAYER.setCarry(null); WORLD.sfx('break');
        if (job.left <= 0) J.finish('겨우 끝났어요…');
        UI.objective();
      }
    };
    job.text = () => job.box ? `들고 있는 상자 → <b style="color:#${job.box.zone.color.toString(16).padStart(6, '0')}">${job.box.zone.name} 구역</b>${job.box.fragile ? ' ⚠️깨지기 쉬움! 뛰지 마요(Shift ✕)' : ''}` : `트럭에서 상자 꺼내기 (${job.done}/${T.boxes} 완료)`;
    job.target = () => job.box ? job.box.zone : { x: TR.x, z: TR.z + 1.4 };
    return job;
  };
  J.interactsNow = () => G.job ? G.job.targets.filter((t) => !t.done && (!t.cond || t.cond())) : [];
  // ---------- 낚시 ----------
  J.FISH = [
    { name: '장화', emoji: '👢', price: 0, w: 8, diff: 0.2 }, { name: '고등어', emoji: '🐟', price: 4000, w: 30, diff: 0.35 }, { name: '우럭', emoji: '🐟', price: 9000, w: 22, diff: 0.45 },
    { name: '광어', emoji: '🐠', price: 16000, w: 16, diff: 0.55 }, { name: '참돔', emoji: '🐡', price: 26000, w: 11, diff: 0.65 }, { name: '방어', emoji: '🐟', price: 42000, w: 7, diff: 0.75 },
    { name: '참치', emoji: '🐋', price: 130000, w: 3, diff: 0.9 }, { name: '황금 잉어', emoji: '✨', price: 400000, w: 0.6, diff: 1 },
  ];
  J.fish = () => {
    if (!S.hasRod) return UI.toast('🎣', '낚싯대가 없어요. 해변 「싱싱 수산」에서 사요 (30,000원)');
    if (S.fishBag.length >= 10) return UI.toast('🎒', '가방이 꽉 찼어요 (10마리). 수산 시장에 팔아요');
    if (!useEnergy(5)) return;
    const tot = J.FISH.reduce((a, f) => a + f.w, 0); let r = Math.random() * tot, f = J.FISH[0];
    for (const x of J.FISH) { r -= x.w; if (r <= 0) { f = x; break; } }
    const bob = PLAYER.obj.position.clone().add(V3(0, 0, 6)); bob.y = 0;
    G.fx.splash(bob, { size: 0.6 });
    UI.fishing(f, (ok) => {
      WORLD.passTime(15);
      if (!ok) return UI.toast('💨', '놓쳤어요…');
      G.fx.splash(bob, { size: 0.8 }); S.stats.fish++;
      if (!f.price) return UI.toast('👢', '장화를 낚았어요… 버렸어요');
      S.fishBag.push({ name: f.name, price: f.price });
      if (f.price >= 100000) G.fx.rarity(PLAYER.obj.position.clone().add(V3(0, 1.5, 0)), 3, { ground: PLAYER.obj.position.clone() });
      UI.toast(f.emoji, `<b>${f.name}</b>를 낚았어요! (${won(f.price)}) · 가방 ${S.fishBag.length}/10`);
    });
  };
  J.sellFish = () => {
    if (!S.fishBag.length) return UI.toast('🐟', '팔 물고기가 없어요');
    const sum = S.fishBag.reduce((a, f) => a + f.price, 0), n = S.fishBag.length; S.fishBag = [];
    addMoney(sum, `물고기 ${n}마리 판매`, '🐟');
  };
  return J;
})();
