// ===================== 세계 (시간 · 날씨 · 이동 · 엔딩) · 메인 루프 =====================
const WORLD = (() => {
  const W = { soundOn: true };
  let hemi, sun, amb, roomLight, rain, clouds = [], cine = null;
  // ---------- 소리 ----------
  let ac = null;
  const VOL = () => (OPT.vol == null ? 0.8 : OPT.vol) * 1.4;
  function noise(d, vol, lp) {
    if (!W.soundOn || !VOL()) return; try { ac = ac || new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { return; }
    const n = Math.floor(ac.sampleRate * d), b = ac.createBuffer(1, n, ac.sampleRate), ch = b.getChannelData(0); for (let i = 0; i < n; i++) ch[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 2);
    const s = ac.createBufferSource(), g = ac.createGain(), f = ac.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = lp || 3000; s.buffer = b; g.gain.value = vol * VOL(); s.connect(f); f.connect(g); g.connect(ac.destination); s.start();
  }
  let sirenOsc = null;
  W.siren = (on) => {
    if (!W.soundOn || !VOL()) on = false;
    try { ac = ac || new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { return; }
    if (on && !sirenOsc) { const o = ac.createOscillator(), g = ac.createGain(), l = ac.createOscillator(), lg = ac.createGain(); o.type = 'sawtooth'; o.frequency.value = 700; l.frequency.value = 1.6; lg.gain.value = 250; l.connect(lg); lg.connect(o.frequency); g.gain.value = 0.015 * VOL(); o.connect(g); g.connect(ac.destination); o.start(); l.start(); sirenOsc = { o, l, g }; }
    else if (!on && sirenOsc) { sirenOsc.o.stop(); sirenOsc.l.stop(); sirenOsc = null; }
  };
  function tone(f, d, type, vol, slide) {
    if (!W.soundOn || !VOL()) return; vol = (vol || 0.08) * VOL(); try { ac = ac || new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { return; }
    const o = ac.createOscillator(), g = ac.createGain(); o.type = type || 'sine'; o.frequency.value = f; if (slide) o.frequency.exponentialRampToValueAtTime(slide, ac.currentTime + d);
    g.gain.setValueAtTime(vol || 0.08, ac.currentTime); g.gain.exponentialRampToValueAtTime(0.0001, ac.currentTime + d); o.connect(g); g.connect(ac.destination); o.start(); o.stop(ac.currentTime + d);
  }
  W.sfx = (k, arg) => {
    if (k === 'pay') { tone(880, 0.12, 'square', 0.05); setTimeout(() => tone(1320, 0.2, 'square', 0.05), 90); }
    else if (k === 'beep') tone(1500, 0.07, 'square', 0.04);
    else if (k === 'pick') tone(600, 0.08, 'triangle', 0.08, 900);
    else if (k === 'drop') tone(300, 0.12, 'triangle', 0.09, 180);
    else if (k === 'break') tone(200, 0.3, 'sawtooth', 0.06, 60);
    else if (k === 'buy') tone(700, 0.1, 'sine', 0.07, 1000);
    else if (k === 'click') tone(1000, 0.03, 'sine', 0.03);
    else if (k === 'shot') { noise(0.18, 0.35, 2500); tone(140, 0.12, 'square', 0.06, 60); }
    else if (k === 'shotgun') { noise(0.35, 0.5, 1800); tone(90, 0.2, 'square', 0.08, 40); }
    else if (k === 'shotFar') noise(0.15, Math.max(0.03, 0.2 - (arg || 20) * 0.002), 1200);
    else if (k === 'boom') { noise(1.2, 0.6, 600); tone(60, 0.8, 'sine', 0.2, 30); }
    else if (k === 'punch') { noise(0.08, 0.3, 900); tone(120, 0.08, 'sine', 0.15, 60); }
    else if (k === 'swing') noise(0.12, 0.08, 4000);
    else if (k === 'reload') { tone(400, 0.05, 'square', 0.04); setTimeout(() => tone(600, 0.05, 'square', 0.04), 400); }
    else if (k === 'glass') { noise(0.3, 0.2, 8000); tone(2400, 0.2, 'triangle', 0.03, 1800); }
    else if (k === 'pop') { noise(0.4, 0.3, 1500); }
    else if (k === 'siren') { tone(700, 0.4, 'sawtooth', 0.03, 1000); setTimeout(() => tone(1000, 0.4, 'sawtooth', 0.03, 700), 400); }
    else if (k === 'alarm') { for (let i = 0; i < 6; i++) setTimeout(() => tone(i % 2 ? 900 : 1200, 0.25, 'square', 0.05), i * 260); }
    else if (k === 'door') tone(300, 0.1, 'triangle', 0.06, 200);
    else if (k === 'jump') tone(300, 0.1, 'sine', 0.04, 500);
    else if (k === 'blip') tone(rand(500, 800), 0.03, 'square', 0.015);
    else if (k === 'tick') tone(1800, 0.02, 'sine', 0.02);
    else if (k === 'ding') { tone(1320, 0.5, 'sine', 0.08); setTimeout(() => tone(1050, 0.7, 'sine', 0.07), 250); }
  };
  // ---------- 장면 ----------
  W.init = () => {
    const canvas = $('c');
    const r = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
    r.setPixelRatio(Math.min(2, devicePixelRatio)); r.setSize(innerWidth, innerHeight); r.outputEncoding = THREE.sRGBEncoding;
    r.shadowMap.enabled = OPT.shadows; r.shadowMap.type = THREE.PCFSoftShadowMap;
    G.renderer = r;
    G.scene = new THREE.Scene(); G.scene.background = new THREE.Color(0x9fd0f0); G.scene.fog = new THREE.Fog(0x9fd0f0, 120, 520);
    G.camera = new THREE.PerspectiveCamera(70, innerWidth / innerHeight, 0.05, 1500);
    hemi = new THREE.HemisphereLight(0xdfefff, 0x6a7a5a, 0.75); G.scene.add(hemi);
    amb = new THREE.AmbientLight(0xffffff, 0.15); G.scene.add(amb);
    sun = new THREE.DirectionalLight(0xfff2dc, 0.95); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
    const sc = sun.shadow.camera; sc.left = -70; sc.right = 70; sc.top = 70; sc.bottom = -70; sc.near = 1; sc.far = 400; sun.shadow.bias = -0.0005;
    G.scene.add(sun, sun.target);
    roomLight = new THREE.PointLight(0xfff0d8, 0, 30, 1.6); G.scene.add(roomLight);
    G.fx = new FX3D(G.scene, { look: 'toon', unit: 1, quality: matchMedia('(pointer:coarse)').matches ? 0.6 : 1 });
    addEventListener('resize', () => { G.camera.aspect = innerWidth / innerHeight; G.camera.updateProjectionMatrix(); r.setSize(innerWidth, innerHeight); });
    // 구름
    const cm = new THREE.MeshLambertMaterial({ color: 0xffffff, transparent: true, opacity: 0.92 });
    for (let k = 0; k < 22; k++) { const g = new THREE.Group(); for (let i = 0; i < 4; i++) { const s = new THREE.Mesh(new THREE.IcosahedronGeometry(rand(8, 14), 1), cm); s.position.set(i * 10 - 15, rand(-2, 3), rand(-5, 5)); s.scale.y = 0.5; g.add(s); } g.position.set(rand(-500, 500), rand(150, 210), rand(-500, 300)); G.scene.add(g); clouds.push(g); }
    // 비
    const N = 2500, pos = new Float32Array(N * 3); for (let i = 0; i < N; i++) { pos[i * 3] = rand(-40, 40); pos[i * 3 + 1] = rand(0, 40); pos[i * 3 + 2] = rand(-40, 40); }
    const rg = new THREE.BufferGeometry(); rg.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    rain = new THREE.Points(rg, new THREE.PointsMaterial({ color: 0xaaccee, size: 0.12, transparent: true, opacity: 0.7 })); rain.visible = false; G.scene.add(rain);
    // 도시 · 실내 · 사람
    G.scene.add(CITY.build(MARKET.co));
    for (const [k, h] of HOMES.list.entries()) INT.buildHome(h, 2000 + k * 60);
    INT.buildStore(2400);
    ELEV.build();
    PLACES.build(); COMBAT.init();
    PLAYER.init(); PLAYER.bindInput(canvas);
    NPCS.init();
    cityInteracts();
  };
  // ---------- 도시의 상호작용 지점 ----------
  function cityInteracts() {
    const add = (o) => G.interacts.push(Object.assign({ area: 'city', r: 2.2 }, o));
    for (const h of HOMES.list) {
      const s = CITY.spot[h.spot];
      const tw = { officetel: 'officetel', apt: 'apt', pent: 'pent' }[h.id];
      if (tw) add({ x: s.x, z: s.z, label: () => `🏢 ${ELEV.TOWERS[tw].name} 로비 들어가기`, act: () => ELEV.enterLobby(tw) });
      else add({ x: s.x, z: s.z, label: () => S.homes.includes(h.id) ? `${h.emoji} ${h.name} 들어가기` : `${h.name} (${wonShort(h.price)} · 휴대폰 부동산 앱)`, act: () => { if (S.homes.includes(h.id)) W.enterInterior('home_' + h.id); else UI.openApp('estate', true); } });
    }
    const st = CITY.spot.store; add({ x: st.x, z: st.z, label: () => '🏪 냥이마트 24 들어가기', act: () => W.enterInterior('store') });
    const r = INT.R.store;
    G.interacts.push({ area: 'store', x: r.counter.x, z: r.counter.z, r: 1.6, cond: () => !G.job && S.hired.store && !S.doneToday.store, label: () => '🏪 편의점 알바 시작하기', act: () => JOBS.start('store') });
    G.interacts.push({ area: 'store', x: r.counter.x - 1.6, z: r.counter.z, r: 1.6, cond: () => !G.job, label: () => '🛒 물건 사기 (먹을 것 · 선물 · 복권)', act: () => TALK.shop() });
    const shopper = CHAR.seeded(888, { outfit: 'apron', outfitColor: 0x2f9e44, hair: 'bowl' }); shopper.position.set(r.counter.x + 0.3, 0, r.counter.z + 1.7); shopper.rotation.y = Math.PI; shopper.visible = false; G.scene.add(shopper); W.storeClerk = shopper;
    TALK.addRoomNpc('store', TALK.make('clerk', '점장님', 'citizen', '투덜', '냥이마트 점장'), shopper, r.counter.x + 0.3, r.counter.z - 0.4, 1.4);
    G.interacts.push({ area: 'store', x: r.counter.x, z: r.counter.z, r: 2.2, cond: () => !G.job && COMBAT.cur() !== 'fist' && !ROB.cur, label: () => '🔫 「돈 내놔!」 냥이마트 털기', act: () => ROB.startStore('냥이마트', 'nyang', shopper) });
    const rs = CITY.spot.restaurant; add({ x: rs.x, z: rs.z, cond: () => !G.job, label: () => S.hired.delivery && !S.doneToday.delivery ? '🛵 배달 알바 시작하기' : '🍗 치킨 사 먹기 (18,000원 · 체력 +50)', act: () => { if (S.hired.delivery && !S.doneToday.delivery) JOBS.start('delivery'); else if (S.energy < S.maxEnergy && spend(18000, '번개 치킨', '🍗')) { gainEnergy(50); W.passTime(20); } } });
    const cw = CITY.spot.carwash.office; add({ x: cw.x, z: cw.z, cond: () => !G.job, label: () => '🚿 손세차 알바 시작하기', act: () => JOBS.start('carwash') });
    const wh = CITY.spot.warehouse; add({ x: wh.x - 6, z: wh.z - 2, r: 3, cond: () => !G.job, label: () => '📦 택배 상하차 알바 시작하기', act: () => JOBS.start('parcel') });
    for (const zk in CITY.zones) { const z = CITY.zones[zk]; add({ x: z.x, z: z.z + (zk === 'plaza' ? 12 : 0), r: zk === 'beach' ? 8 : 4, cond: () => !G.job && S.hired.clean && !S.doneToday.clean && JOBS.today('clean').zone === zk, label: () => `🧹 청소 알바 시작 (${JOBS.methodName[JOBS.today('clean').method]})`, act: () => JOBS.start('clean') }); }
    const fm = CITY.spot.fishmarket;
    add({ x: fm.x - 2, z: fm.z, r: 2.2, label: () => S.hasRod ? `🐟 물고기 팔기 (${S.fishBag.length}마리 · ${won(S.fishBag.reduce((a, f) => a + f.price, 0))})` : '🎣 낚싯대 사기 (30,000원)', act: () => { if (!S.hasRod) { if (spend(30000, '낚싯대', '🎣')) { S.hasRod = true; UI.toast('🎣', '부두 끝으로 가서 낚시해요!'); } } else JOBS.sellFish(); } });
    const pr = CITY.spot.pier; add({ x: pr.x, z: pr.z, r: 3.5, label: () => '🎣 낚시하기 (체력 5)', act: () => JOBS.fish() });
    const tw = CITY.spot.tower; add({ x: tw.x - 3.5, z: tw.z, r: 3, label: () => '🏙️ 스카이 타워 로비 들어가기 (전망대 88층)', act: () => ELEV.enterLobby('tower') });
    add({ x: tw.x + 3.5, z: tw.z, r: 3, label: () => S.won ? '🏙️ 내 빌딩 스카이 타워' : '🏙️ 스카이 타워 매물 안내 (10억)', act: () => UI.alert('🏙️ 스카이 타워', S.won ? '<p>이 도시에서 가장 높은 빌딩, 바로 당신의 빌딩이에요! 👑</p>' : `<p>높이 264m, 도시에서 가장 높은 빌딩이에요.<br>지금 주인이 <b>10억 원</b>에 팔려고 내놓았어요.</p><p>현금 10억이 모이면 휴대폰 <b>부동산 앱</b>에서 살 수 있어요.<br>지금 총자산: <b>${won(S.cash + MARKET.portfolioValue())}</b></p>`) });
    for (const co of MARKET.co) { const h = CITY.hq[co.code]; add({ x: h.door.x, z: h.door.z, r: 2.5, label: () => `${co.emoji} ${co.name} 본사 들어가기`, act: () => ELEV.enterLobby(co.code) }); }
    for (const d of G.doors) if (d.shop) add({ x: d.x, z: d.z, r: 2.2, label: () => `🚪 ${d.shop} 들어가기${d.floors > 1 ? ` (${d.floors}층 건물)` : ''}`, act: () => PLACES.enter(d) });
    const civ = [['gunshop', '불꽃 총포사', '#3a2a1a'], ['hospital', '튼튼 병원', '#e03131'], ['police', '주식왕 경찰서', '#1c3d7a'], ['dealer', '부릉부릉 자동차', '#c92a2a']];
    civ.forEach(([k, nm, col], i) => { const s = CITY.spot[k]; const door = { x: s.x, z: s.z, shop: nm, floors: k === 'hospital' ? 6 : 1, color: col, idx: 9000 + i }; add({ x: s.x, z: s.z, r: 2.6, label: () => `🚪 ${nm} 들어가기`, act: () => PLACES.enter(door) }); });
    add({ x: CITY.spot.bank.x, z: CITY.spot.bank.z, r: 2.6, label: () => '🏦 황금은행 들어가기', act: () => W.enterInterior('bank') });
    add({ x: CITY.spot.garage.x, z: CITY.spot.garage.z - 3, r: 6, label: () => PLAYER.vehicle && PLAYER.vehicle.speed >= 20 ? '🔧 정비소에서 차 튜닝하기' : '🔧 부릉 정비소 (차를 타고 들어와요)', act: () => TUNE.open() });
    const fm2 = CITY.spot.fishmarket; const seller = CHAR.seeded(1212, { outfit: 'apron', outfitColor: 0x1c7ed6, hair: 'band', stache: true }); seller.position.set(fm2.x + 1.5, 0.15, fm2.z - 4.6); G.scene.add(seller); W.seller = seller;
    TALK.addRoomNpc('city', TALK.make('seller', '수산 이모', 'seller', '수다', '싱싱 수산 사장님'), seller, fm2.x + 1.5, fm2.z - 0.2, 2.2);
  }
  // ---------- 실내 드나들기 ----------
  let returnPos = null;
  function fade(fn) { const f = $('fade'); f.style.opacity = 1; setTimeout(() => { fn(); setTimeout(() => (f.style.opacity = 0), 60); }, 330); }
  W.exitLabel = (id) => id === 'lobby' || !ELEV.towerOf(id) ? '🚪 밖으로 나가기' : '🛗 엘리베이터 타기';
  W.enterInterior = (id, noFade, from) => {
    const go = () => {
      if (PLAYER.vehicle) PLAYER.setVehicle(null);
      if (G.area === 'city') returnPos = PLAYER.obj.position.clone();
      for (const k in INT.R) INT.R[k].g.visible = k === id;
      const r = INT.R[id];
      CITY.group.visible = !!r.view; G.area = id;
      ELEV.roomVisible(id);
      if (W.storeClerk) W.storeClerk.visible = id === 'store';
      let sp = r.spawn, yaw = Math.PI;
      if (from === 'elev' && id === 'lobby') { sp = { x: r.ox, z: -r.d / 2 + 1.6 }; yaw = 0; }
      if (from === 'elev' && r.elevSpawn) { sp = r.elevSpawn; yaw = 0; }
      WORLD.sfx('door');
      if (id === 'elev') yaw = 0;
      PLAYER.obj.position.set(sp.x, r.y || 0, sp.z); PLAYER.yaw = yaw; PLAYER.pitch = 0;
      UI.objective();
      if (id === 'home_house') HOMES.refreshGarden();
    };
    noFade ? go() : fade(go);
  };
  W.exitInterior = () => {
    const id = G.area, t = ELEV.towerOf(id);
    if (id !== 'lobby' && t) return ELEV.toCab(t[0], t[1]);
    fade(() => {
      INT.R[id].g.visible = false; CITY.group.visible = true; G.area = 'city'; ELEV.roomVisible('city'); COMBAT.holesVisible(); if (W.storeClerk) W.storeClerk.visible = false;
      let p = returnPos;
      if (id === 'lobby') { const d = ELEV.TOWERS[G.tower].door; p = V3(d.x, 0, d.z + 1.5); }
      else if (!p || id.startsWith('home_')) { const h = HOMES.get(id.replace('home_', '')); const s = id === 'store' ? CITY.spot.store : CITY.spot[h.spot]; p = V3(s.x, 0, s.z + 2.5); }
      PLAYER.obj.position.set(p.x, 0, p.z); PLAYER.yaw = 0; PLAYER.pitch = 0; UI.objective();
    });
  };
  W.teleport = (x, z) => fade(() => { if (G.area !== 'city') { INT.R[G.area].g.visible = false; CITY.group.visible = true; G.area = 'city'; ELEV.roomVisible('city'); } PLAYER.obj.position.set(x, 0, z); });
  // ---------- 시간 ----------
  W.passTime = (min) => { S.time += min; UI.hud(); };
  W.nextDay = (slept) => fade(() => {
    if (G.job) JOBS.quit();
    const before = S.cash + MARKET.portfolioValue();
    S.day++; S.time = 7 * 60; S.doneToday = {};
    S.energy = slept ? S.maxEnergy : Math.round(S.maxEnergy * 0.6);
    S.weather = Math.random() < 0.25 ? 'rain' : 'sun';
    MARKET.newDay(); MARKET.update(S.time);
    const home = 'home_' + S.home;
    if (G.area !== home) { if (G.area !== 'city') INT.R[G.area].g.visible = false; W.enterInterior(home, true); }
    const r = INT.R[home]; const b = HOMES.get(S.home).layout.bed; PLAYER.obj.position.set(r.ox + b[0] + 1.5, r.y || 0, b[1]); PLAYER.yaw = Math.PI / 2; PLAYER.pitch = 0;
    G.waypoint = null; UI.objective(); HOMES.refreshGarden();
    saveGame(true); UI.hud(); UI.ticker();
    UI.toast('🌅', `<b>${S.day}일차 아침이에요!</b><small>${S.weather === 'rain' ? '🌧️ 오늘은 비 (배달 할증!)' : '☀️ 맑음'} · 총자산 ${wonShort(before)} · 자동 저장됨</small>`);
  });
  // ---------- 회사 사건 효과 ----------
  const live = [];
  W.companyFx = (code, kind) => {
    const h = CITY.hq[code]; if (!h) return;
    const top = V3(h.x, h.top + 2, h.z);
    if (kind === 'party') { G.fx.confetti(top); G.fx.sparkle(top, { rainbow: true, count: 40, radius: 8 }); G.fx.pillar && G.fx.pillar(V3(h.x, h.top, h.z), { color: 0xffd43b }); const t0 = G.t; live.push({ until: G.t + 25, f: () => { if (Math.random() < 0.05) G.fx.confetti(top); } }); }
    else if (kind === 'spark') { G.fx.sparkle(top, { ramp: FX3D.RAMPS.gold, count: 50, radius: 10 }); G.fx.coins(top); }
    else if (kind === 'fire') { const a = G.fx.fire(V3(h.x + 6, h.top * 0.6, h.z + 13.4), { size: 8 }), b = G.fx.smoke(top, { wind: 1, size: 3 }); G.fx.explosion(V3(h.x + 6, h.top * 0.6, h.z + 13.4), { size: 6 }); live.push({ until: G.t + 40, stop: () => { a.stop(); b.stop(); } }); }
    else { const b = G.fx.smoke(top, { wind: 0.6 }); live.push({ until: G.t + 35, stop: () => b.stop() }); }
  };
  // ---------- 망원경 ----------
  W.telescopeFrom = (from, look) => { CITY.group.visible = true; cine = { t: 0, dur: 6, from, look, end: () => { CITY.group.visible = G.area === 'city' || !!(INT.R[G.area] && INT.R[G.area].view); } }; UI.toast('🔭', '와… 저 멀리까지 보여요!'); };
  W.telescope = () => {
    CITY.group.visible = true; const tw = CITY.spot.tower; const hp = CITY.spot.home_pent;
    cine = { t: 0, dur: 7, from: V3(hp.x, 104, hp.z - 5), look: V3(tw.x, 120, tw.z), end: () => { CITY.group.visible = G.area === 'city'; } };
    UI.toast('🔭', '와… 도시가 한눈에! 저기 스카이 타워가 보여요');
  };
  // ---------- 엔딩 ----------
  W.ending = () => {
    S.won = true; saveGame(true);
    if (G.area !== 'city') { INT.R[G.area].g.visible = false; CITY.group.visible = true; G.area = 'city'; PLAYER.obj.position.set(CITY.spot.tower.x, 0, CITY.spot.tower.z + 3); }
    const tw = CITY.spot.tower;
    cine = { t: 0, dur: 9, orbit: true, look: V3(tw.x, 0, tw.z - 20), end: () => {
      UI.alert('👑 축하합니다! 도시 최고 빌딩의 주인!', `<div style="text-align:center"><div style="font-size:60px">🏙️👑</div><p style="font-size:18px">반지하 원룸 50만원에서 시작해서<br><b>${S.day}일 만에</b> 스카이 타워의 주인이 되었어요!</p><p>알바로 번 돈: <b>${won(S.stats.jobPay)}</b><br>주식으로 번 돈: <b>${won(S.stats.stockProfit)}</b><br>낚은 물고기: <b>${S.stats.fish}마리</b></p><p style="color:#7a8396">게임 클리어! 계속 도시에서 놀 수 있어요.</p></div>`);
    } };
    for (let k = 0; k < 6; k++) setTimeout(() => { G.fx.confetti(V3(tw.x + rand(-15, 15), 230 - k * 30, tw.z + rand(-15, 15))); G.fx.explosion(V3(tw.x + rand(-40, 40), rand(150, 260), tw.z + rand(-40, 40)), { size: 4 }); G.fx.sparkle(V3(tw.x, 266, tw.z), { rainbow: true, count: 60, radius: 20 }); }, k * 1200);
    G.fx.rarity(V3(tw.x, 1, tw.z + 20), 3, { ground: V3(tw.x, 0, tw.z + 20) });
  };
  // ---------- 조명 · 하늘 ----------
  const dayC = new THREE.Color(0x9fd0f0), duskC = new THREE.Color(0xf0a070), nightC = new THREE.Color(0x0c1426), rainC = new THREE.Color(0x7a8a9a), tmpC = new THREE.Color();
  function sky() {
    const h = S.time / 60;
    const sunUp = clamp((h - 6) / 13, 0, 1);
    const night = W.night = h < 6 ? 1 : h < 7 ? 1 - (h - 6) : h < 18.5 ? 0 : h < 20 ? (h - 18.5) / 1.5 : 1;
    const dusk = h > 17 && h < 20 ? 1 - Math.abs(h - 18.7) / 1.4 : h > 5.5 && h < 7.5 ? 1 - Math.abs(h - 6.5) : 0;
    tmpC.copy(dayC); if (S.weather === 'rain') tmpC.lerp(rainC, 0.7); tmpC.lerp(duskC, clamp(dusk, 0, 1) * 0.6).lerp(nightC, night);
    const inside = G.area !== 'city' && !(INT.R[G.area] && INT.R[G.area].view);
    if (inside) { G.scene.background.set(0x1a1e26); G.scene.fog.near = 200; G.scene.fog.far = 900; }
    else { G.scene.background.copy(tmpC); G.scene.fog.color.copy(tmpC); G.scene.fog.near = S.weather === 'rain' ? 60 : 160; G.scene.fog.far = S.weather === 'rain' ? 320 : 620; }
    const a = Math.PI * sunUp, p = PLAYER.obj.position;
    sun.position.set(p.x + Math.cos(a) * 80, p.y + 20 + Math.sin(a) * 110, p.z + 50); sun.target.position.copy(p);
    const dayI = (1 - night) * (S.weather === 'rain' ? 0.45 : 1);
    sun.intensity = inside ? 0.2 : 0.12 + dayI * 0.72; sun.color.setHSL(0.1, 0.6, 0.6 + dayI * 0.3);
    hemi.intensity = inside ? 0.42 : 0.22 + dayI * 0.42; amb.intensity = inside ? 0.1 : 0.08 + night * 0.12;
    roomLight.intensity = inside ? 0.75 : 0; if (inside && INT.R[G.area]) roomLight.position.copy(INT.R[G.area].lightPos);
    CITY.update(G.t, inside ? 0 : night);
    rain.visible = S.weather === 'rain' && !inside;
    for (const k in INT.R) { const r = INT.R[k]; if (r.windows) for (const w of r.windows) w.material.color.copy(tmpC).lerp(new THREE.Color(0xffffff), 0.3 * (1 - night)); }
  }
  // ---------- 메인 루프 ----------
  let last = performance.now(), saveT = 0;
  const inCityNow = () => G.area === 'city';
  function frame(now) {
    requestAnimationFrame(frame);
    const dt = Math.min(0.05, (now - last) / 1000); last = now;
    if (!G.started) { G.renderer.render(G.scene, G.camera); return; }
    G.t += dt;
    if (!G.modalOpen && !cine) {
      S.time += dt * 1.0;
      if (S.time >= 24 * 60) { UI.toast('😵', '밤 12시가 넘어 길에서 잠들었어요… (병원비 30,000원)'); S.cash -= 30000; S.log.unshift({ d: S.day, t: '24:00', txt: '병원비', amt: -30000 }); W.nextDay(false); S.time = 7 * 60; }
    }
    MARKET.update(S.time);
    if (!cine) PLAYER.update(dt);
    if (G.job && G.job.update) G.job.update(dt);
    ELEV.update(dt); ELEV.animate(dt);
    COMBAT.update(dt); COMBAT.tracers(dt); COMBAT.detailUpdate(dt);
    if (W.storeClerk && G.area === 'store') { const rb = ROB.cur && ROB.cur.clerk === W.storeClerk; CHAR.animate(W.storeClerk, dt, 0, { talk: TALK.speaking && TALK.speaking.id === 'clerk', bag: rb, bagSize: rb ? ROB.cur.bagSize : 1 }); }
    if (W.seller && inCityNow()) CHAR.animate(W.seller, dt, 0, { talk: TALK.speaking && TALK.speaking.role === 'seller', wave: !TALK.speaking && Math.sin(G.t) > 0.7 });
    const inCity = G.area === 'city';
    NPCS.update(dt, G.camera.position, inCity);
    CITY.cull(G.camera.position);
    JOBS.updateMarkers(G.t);
    for (const c of clouds) { c.position.x += dt * 2; if (c.position.x > 600) c.position.x = -600; }
    if (rain.visible) { const pa = rain.geometry.attributes.position; for (let i = 0; i < pa.count; i++) { let y = pa.getY(i) - dt * 30; if (y < 0) y += 40; pa.setY(i, y); } pa.needsUpdate = true; rain.position.set(G.camera.position.x, 0, G.camera.position.z); }
    for (let i = live.length - 1; i >= 0; i--) { const l = live[i]; if (l.f) l.f(); if (G.t > l.until) { l.stop && l.stop(); live.splice(i, 1); } }
    // 실내 소품
    const ro = INT.R.home_old; if (ro && ro.bucket && G.area === 'home_old') { const d = ro.bucket.userData.drop; d.position.y -= dt * 4; if (d.position.y < 0.3) d.position.y = 2.6; }
    for (const k of ['home_apt', 'home_house', 'home_pent']) { const r = INT.R[k]; if (r && r.cat && G.area === k) { r.cat.userData.tail.rotation.x = Math.sin(G.t * 3) * 0.5; r.cat.rotation.y = 0.6 + Math.sin(G.t * 0.3) * 0.8; } }
    if (cine) {
      cine.t += dt; const k = cine.t / cine.dur;
      if (cine.orbit) { const tw = CITY.spot.tower, a = k * Math.PI * 1.2; G.camera.position.set(tw.x + Math.sin(a) * 120, 20 + k * 240, tw.z + Math.cos(a) * 120); G.camera.lookAt(tw.x, 40 + k * 200, tw.z); }
      else { G.camera.position.copy(cine.from); G.camera.lookAt(cine.look); }
      if (cine.t >= cine.dur) { const e = cine.end; cine = null; e && e(); }
    } else if (!G.freeCam && !TALK.preview) PLAYER.updateCamera(dt);
    sky();
    G.fx.update(dt, G.camera);
    UI.updateArrow(); UI.updateBubble(dt);
    saveT += dt; if (saveT > 1) { saveT = 0; UI.hud(); if (G.job) UI.objective(); }
    G.renderer.render(G.scene, G.camera);
  }
  W.start = (fresh) => {
    if (!fresh) { const s = loadGame(); if (s) S = s; }
    MARKET.init(fresh ? null : S.market);
    for (const k of ['home_old']) INT.R[k].g.visible = false;
    G.started = true; $('intro').classList.add('hidden');
    if (S.pos) { G.area = 'city'; PLAYER.obj.position.set(S.pos[0], 0, S.pos[1]); }
    else W.enterInterior('home_' + S.home, true), PLAYER.yaw = Math.PI * 0.5, PLAYER.obj.position.set(INT.R['home_' + S.home].ox + HOMES.get(S.home).layout.bed[0] + 1.5, 0, HOMES.get(S.home).layout.bed[1]);
    PLAYER.rebuild(); UI.hud(); UI.ticker(); UI.phoneDot(); HOMES.refreshGarden();
    if (fresh) {
      setTimeout(() => TALK.customize(0), 300);
      setTimeout(() => UI.toast('🏚️', '<b>반지하 원룸에서 눈을 떴어요.</b><small>통장 잔고 50만원… 여기서 시작이에요!</small>'), 600);
      setTimeout(() => UI.toast('🎯', '<b>목표: 도시에서 제일 높은 「스카이 타워」(10억) 사기</b><small>알바로 돈을 벌고, 뉴스를 보고 주식을 사고팔아요</small>'), 4500);
      setTimeout(() => UI.toast('💡', '<b>컴퓨터</b> 앞에서 E → 알바 지원 · <b>P</b> 휴대폰(주식·뉴스·지도)'), 8500);
      S.flags.tutPc = 1;
    } else UI.toast('👋', `${S.day}일차, 다시 오셨네요!`);
    setInterval(() => G.started && saveGame(true), 60000);
    addEventListener('beforeunload', () => saveGame(true));
  };
  W.loop = () => requestAnimationFrame(frame);
  return W;
})();

