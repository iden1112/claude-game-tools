// ===================== 엘리베이터 건물 (로비 · 엘리베이터 · 사무실 · 사장실 · 전망대) =====================
const ELEV = (() => {
  const E = { TOWERS: {}, cur: 1, ride: null };
  const B = (w, h, d, c, x, y, z, p) => INT.box(w, h, d, c, x, y, z, p);
  const HOME_TOWER = { home_officetel: ['officetel', 22], home_apt: ['apt', 15], home_pent: ['pent', 50] };
  E.towerOf = (id) => HOME_TOWER[id] || (['office', 'ceo', 'deck', 'resident'].includes(id) ? [G.tower, E.cur] : null);
  E.riding = () => !!E.ride;
  const ownOnly = (id, txt) => () => (S.homes.includes(id) ? null : txt);
  const shares = (code) => (S.portfolio[code] ? S.portfolio[code].q : 0);
  function defs() {
    const T = E.TOWERS;
    T.officetel = { name: '하늘 오피스텔', color: '#0b3d6e', door: CITY.spot.home_officetel, floors: [{ n: 1, label: '로비', room: 'lobby' }, { n: 22, label: '2203호 (내 집)', room: 'home_officetel', need: ownOnly('officetel', '2203호 주인만 갈 수 있어요 (부동산 앱)') }] };
    T.apt = { name: '푸른숲 아파트 101동', color: '#2b8a3e', door: CITY.spot.home_apt, floors: [{ n: 1, label: '로비', room: 'lobby' }, { n: 15, label: '1501호 (내 집)', room: 'home_apt', need: ownOnly('apt', '1501호 주인만 갈 수 있어요') }] };
    T.pent = { name: 'LUNA 펜트하우스', color: '#111111', door: CITY.spot.home_pent, floors: [{ n: 1, label: '로비', room: 'lobby' }, { n: 50, label: '펜트하우스 (내 집)', room: 'home_pent', need: ownOnly('pent', '펜트하우스 주인만 갈 수 있어요') }] };
    for (const co of MARKET.co) T[co.code] = { name: co.name + ' 본사', color: '#' + co.color.toString(16).padStart(6, '0'), door: CITY.hq[co.code].door, co, floors: [{ n: 1, label: '로비', room: 'lobby' }, { n: 7, label: co.name + ' 사무실', room: 'office' }, { n: 20, label: '사장실 (주주 전용)', room: 'ceo', need: () => (shares(co.code) >= 10 ? null : `사장실은 ${co.name} 주식 10주 이상 가진 주주만 갈 수 있어요 (지금 ${shares(co.code)}주)`) }] };
    T.tower = { name: 'SKY TOWER', color: '#5a4416', door: CITY.spot.tower, floors: [{ n: 1, label: '로비', room: 'lobby' }, { n: 88, label: '전망대 (입장료 5,000원)', room: 'deck', cost: () => (S.won ? 0 : 5000) }, { n: 99, label: '회장실 (건물 주인 전용)', room: 'ceo', need: () => (S.won ? null : '스카이 타워 주인만 갈 수 있어요 (10억!)') }] };
  }
  E.directory = (tid) => { const t = E.TOWERS[tid]; return t ? `${t.name} 층별 안내예요! ` + t.floors.slice().reverse().map((f) => `${f.n}층 ${f.label}`).join(' · ') : ''; };
  // ---------- 방 만들기 ----------
  let lobby, cab, office, ceo, deck, lobbySign, officeSign, ceoSign, cabDisp, stripe;
  function elevDoor(p, x, z, ry) {
    const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry || 0; p.add(g);
    B(2.4, 3.1, 0.25, 0x9aa0a8, 0, 1.55, 0, g); B(1.9, 2.6, 0.1, 0xd8dde3, 0, 1.3, 0.12, g); B(0.03, 2.6, 0.11, 0x666666, 0, 1.3, 0.13, g);
    const d = new THREE.Mesh(new THREE.PlaneGeometry(0.7, 0.3), new THREE.MeshBasicMaterial({ map: CITY.textTex('▲▼', '#111', '#ff6b3a', 128, 56) })); d.position.set(0, 2.85, 0.13); g.add(d);
    B(0.18, 0.3, 0.06, 0x444444, 1.4, 1.2, 0.12, g); const bt = new THREE.Mesh(new THREE.CircleGeometry(0.05, 12), new THREE.MeshBasicMaterial({ color: 0xffd43b })); bt.position.set(1.4, 1.22, 0.16); g.add(bt);
    return g;
  }
  E.build = () => {
    defs();
    // 로비
    lobby = INT.room('lobby', '로비', 2600, 16, 12, 0xe9e4da, 0xf3efe6, { tiles: 0xd8d0c0, h: 4.5, doorColor: 0x2a3a4a });
    elevDoor(lobby.g, -2.5, -5.88); elevDoor(lobby.g, 2.5, -5.88);
    lobbySign = new THREE.Mesh(new THREE.PlaneGeometry(6, 0.9), new THREE.MeshBasicMaterial({ map: CITY.textTex('로비', '#333', '#fff') })); lobbySign.position.set(0, 3.8, -5.83); lobby.g.add(lobbySign);
    G.interacts.push({ area: 'lobby', x: 2600, z: -4.6, r: 2.6, label: () => '🛗 엘리베이터 부르기', act: () => E.toCab(G.tower, 1) });
    B(4, 1.1, 1.2, 0x5a3a22, 5, 0.55, -1, lobby.g); B(4.1, 0.08, 1.3, 0xf4f0e8, 5, 1.12, -1, lobby.g); INT.col(lobby, 5, -1, 2.05, 0.65);
    const rc = CHAR.seeded(555, { outfit: 'suit', hair: 'long', glasses: false }); rc.position.set(2605, 0, -2.2); rc.rotation.y = Math.PI / 2 * 0; G.scene.add(rc); lobby.recep = rc; rc.visible = false;
    const gd = CHAR.seeded(777, { outfit: 'vest', outfitColor: 0x22303f, hair: 'cap', hatColor: 0x22303f, stache: true }); gd.position.set(2594.5, 0, 3.6); gd.rotation.y = Math.PI / 2; G.scene.add(gd); lobby.guard = gd; gd.visible = false;
    lobby.npcs = [rc, gd];
    TALK.addRoomNpc('lobby', TALK.make('recep', '안내원', 'recep', '수다', '안내 데스크'), rc, 2605, -0.1, 2.6);
    TALK.addRoomNpc('lobby', TALK.make('guard', '경비 아저씨', 'guard', '투덜', '경비'), gd, 2594.5, 3.6, 2.2);
    for (const [x, z] of [[-5.5, -1.5], [-5.5, 1.5]]) { INT.add(lobby, INT.F.sofa(0x6a5040), x, z, Math.PI / 2); INT.col(lobby, x, z, 0.5, 1.1); }
    for (const [x, z] of [[-7.2, -5.2], [7.2, -5.2], [-7.2, 5], [7.2, 5]]) { INT.add(lobby, INT.F.plant(), x, z); INT.col(lobby, x, z, 0.3, 0.3); }
    INT.add(lobby, INT.F.rug(0x8a2a2a, 3, 8), 0, 1.5);
    const dir = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 2), new THREE.MeshBasicMaterial({ map: CITY.textTex('층별 안내', '#22303f', '#fff', 256, 320) })); dir.position.set(-7.98, 1.8, -3.5); dir.rotation.y = Math.PI / 2; lobby.g.add(dir);
    G.interacts.push({ area: 'lobby', x: 2600 - 7.2, z: -3.5, r: 1.8, label: () => '📋 층별 안내판 보기', act: () => UI.alert('📋 층별 안내', `<p style="font-size:16px">${E.TOWERS[G.tower].floors.slice().reverse().map((f) => `<b>${f.n}층</b> · ${f.label}`).join('<br>')}</p>`) });
    // 엘리베이터 안
    cab = INT.room('elev', '엘리베이터', 2700, 2.6, 2.6, 0x4a3a3a, 0xb8bec8, { h: 2.7, noDoor: true, ceil: 0xd8dde3 });
    B(1.9, 2.4, 0.06, 0xd8dde3, 0, 1.2, 1.26, cab.g); B(0.03, 2.4, 0.07, 0x666666, 0, 1.2, 1.24, cab.g);
    B(0.06, 0.08, 2.4, 0xe8c060, -1.26, 0.95, 0, cab.g); B(2.4, 0.08, 0.06, 0xe8c060, 0, 0.95, -1.26, cab.g);
    const mir = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 1.4), new THREE.MeshPhongMaterial({ color: 0xdfe8f0, shininess: 120, specular: 0xffffff })); mir.position.set(0, 1.7, -1.28); cab.g.add(mir);
    B(0.06, 0.9, 0.5, 0x333333, 1.27, 1.3, 0.5, cab.g);
    for (let i = 0; i < 8; i++) { const b = new THREE.Mesh(new THREE.CircleGeometry(0.035, 10), new THREE.MeshBasicMaterial({ color: 0xffe066 })); b.position.set(1.235, 1.6 - Math.floor(i / 2) * 0.17, 0.4 + (i % 2) * 0.2); b.rotation.y = -Math.PI / 2; cab.g.add(b); }
    cabDisp = new THREE.Mesh(new THREE.PlaneGeometry(0.8, 0.35), new THREE.MeshBasicMaterial({ map: CITY.textTex('1', '#050505', '#ff6b3a', 128, 56) })); cabDisp.position.set(0, 2.5, 1.22); cabDisp.rotation.y = Math.PI; cab.g.add(cabDisp);
    cab.spawn = { x: 2700, z: -0.2 };
    G.interacts.push({ area: 'elev', x: 2700.9, z: 0.5, r: 1.6, label: () => '🔢 층 버튼 누르기', act: () => E.panel() });
    G.interacts.push({ area: 'elev', x: 2700, z: 0.9, r: 1.3, label: () => { const f = curDef(); return `🚪 내리기 (${f.n}층 · ${f.label})`; }, act: () => E.arrive(curDef()) });
    // 회사 사무실
    office = INT.room('office', '사무실', 2800, 18, 12, 0x6a7080, 0xeef1f5, { tiles: 0x5a6070, doorColor: 0x9aa0a8 });
    stripe = B(18, 0.4, 0.05, 0x1c7ed6, 0, 2.2, -5.95, office.g);
    officeSign = new THREE.Mesh(new THREE.PlaneGeometry(5, 0.9), new THREE.MeshBasicMaterial({ map: CITY.textTex('회사', '#333', '#fff') })); officeSign.position.set(0, 1.6, -5.93); office.g.add(officeSign);
    for (const x of [-6, -2, 2, 6]) { const w = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 1.2), new THREE.MeshBasicMaterial({ color: 0xbfe0ff })); w.position.set(x, 1.6, -5.94); office.g.add(w); }
    office.emps = [];
    const seats = [[-5, -2], [0, -2], [5, -2], [-5, 2], [0, 2], [5, 2]];
    seats.forEach(([x, z], i) => {
      const d = INT.add(office, INT.F.desk(false), x, z, Math.PI); INT.col(office, x, z, 0.85, 0.45);
      B(0.12, 0.6, 0.9, 0x9aa0a8, x + 0.85, 0.3, z, office.g);
      if (i === 4) return; // 빈 자리 하나
      const ch = CHAR.seeded(900 + i, { outfit: pick(['suit', 'jacket', 'tee', 'vest']) }); ch.position.set(2800 + x, 0, z - 0.75); ch.rotation.y = 0; ch.visible = false; G.scene.add(ch);
      const who = TALK.make('emp' + i, '직원', 'emp', null, '사원');
      office.emps.push({ ch, who }); TALK.addRoomNpc('office', who, ch, 2800 + x, z - 1.2, 1.9);
    });
    INT.add(office, INT.F.coffee(), 7.6, 4.6, -Math.PI / 2); INT.col(office, 7.6, 4.6, 0.4, 0.75);
    G.interacts.push({ area: 'office', x: 2800 + 6.8, z: 4.6, r: 1.4, label: () => '☕ 탕비실 커피 마시기 (공짜!)', act: () => { if (S.doneToday['ofc_' + G.tower]) return UI.toast('☕', '눈치 보여서 더는 못 마시겠어요…'); S.doneToday['ofc_' + G.tower] = 1; gainEnergy(10); UI.toast('☕', '회사 커피 개꿀! 체력 +10'); } });
    const wb = new THREE.Mesh(new THREE.PlaneGeometry(3, 1.6), new THREE.MeshBasicMaterial({ map: CITY.textTex('📈 이번 분기 목표!!', '#ffffff', '#c92a2a', 384, 200) })); wb.position.set(-8.98, 1.6, 0); wb.rotation.y = Math.PI / 2; office.g.add(wb);
    G.interacts.push({ area: 'office', x: 2800 - 8, z: 0, r: 1.8, label: () => '📊 화이트보드 (우리 회사 주가 보기)', act: () => { UI.stockSel = G.tower; UI.openApp('stock', true); } });
    for (const [x, z] of [[-8.3, -5.3], [8.3, -5.3], [-8.3, 5.3]]) { INT.add(office, INT.F.plant(), x, z); INT.col(office, x, z, 0.3, 0.3); }
    B(0.5, 1.2, 0.5, 0x7fc8f8, 8.3, 0.6, -3, office.g); INT.col(office, 8.3, -3, 0.3, 0.3);
    // 사장실
    ceo = INT.room('ceo', '사장실', 2900, 12, 10, 0x6a4a2a, 0xe8dcc8, { doorColor: 0x5a3a22, ceil: 0xf0e6d2 });
    B(3.2, 0.9, 1.4, 0x5a3a22, 0, 0.45, -2.8, ceo.g); B(3.3, 0.06, 1.5, 0x3a2a1a, 0, 0.93, -2.8, ceo.g); INT.col(ceo, 0, -2.8, 1.65, 0.75);
    B(0.8, 1.6, 0.8, 0x222222, 0, 0.8, -4.2, ceo.g);
    const boss = CHAR.seeded(4242, { outfit: 'suit', belly: 1.5, stache: true, hair: 'bald', glasses: true, head: 1.3 }); boss.position.set(2900, 0, -3.9); boss.visible = false; G.scene.add(boss); ceo.boss = boss;
    ceo.bossWho = TALK.make('ceo', '사장님', 'ceo', '허세', '대표이사');
    TALK.addRoomNpc('ceo', ceo.bossWho, boss, 2900, -1.8, 2.4);
    ceoSign = new THREE.Mesh(new THREE.PlaneGeometry(4, 0.8), new THREE.MeshBasicMaterial({ map: CITY.textTex('사장실', '#3a2a1a', '#e8c060') })); ceoSign.position.set(0, 2.4, -4.95); ceo.g.add(ceoSign);
    for (const x of [-4, 4]) { const w = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 1.6), new THREE.MeshBasicMaterial({ color: 0xbfe0ff })); w.position.set(x, 1.7, -4.94); ceo.g.add(w); }
    INT.add(ceo, INT.F.sofa(0x7a2a2a), -3.5, 2.5, 0); INT.col(ceo, -3.5, 2.5, 1.1, 0.45); INT.add(ceo, INT.F.sofa(0x7a2a2a), 3.5, 2.5, 0); INT.col(ceo, 3.5, 2.5, 1.1, 0.45);
    B(1.8, 0.4, 1, 0x3a2a1a, 0, 0.2, 2.5, ceo.g); INT.col(ceo, 0, 2.5, 0.9, 0.5);
    const tro = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.08, 0.4, 10), CITY.phong(0xe8c060, { shininess: 90 })); tro.position.set(1.1, 1.15, -2.8); ceo.g.add(tro);
    INT.add(ceo, INT.F.rug(0x8a2a2a, 5, 3), 0, 1.2); INT.add(ceo, INT.F.plant(), 5.3, -4.3); INT.add(ceo, INT.F.plant(), -5.3, -4.3);
    G.interacts.push({ area: 'ceo', x: 2901.1, z: -2.1, r: 1.2, label: () => '🏆 트로피 구경하기', act: () => UI.toast('🏆', pick(['「올해의 사장님」 트로피… 자기가 자기한테 줬대요', '「골프 대회 꼴찌」 트로피네요?!', '트로피를 들어보니 생각보다 무거워요'])) });
    G.interacts.push({ area: 'ceo', x: 2900, z: 1.6, r: 1.6, cond: () => G.tower === 'tower', label: () => '👑 회장 의자에 앉아보기', act: () => { G.fx.confetti(PLAYER.obj.position.clone().add(V3(0, 2, 0))); UI.toast('👑', '이 도시에서 제일 높은 의자… 기분 최고!'); } });
    buildDeck();
  };
  // ---------- 스카이 타워 전망대 (실제 높이에서 도시가 다 보여요) ----------
  function buildDeck() {
    const tw = CITY.spot.tower, cx = tw.x, cz = tw.z - 20.5, Y = 205.1;
    const g = new THREE.Group(); g.position.set(cx, Y, cz); g.visible = false; G.scene.add(g);
    const fl = B(22, 0.4, 22, 0x8a8f96, 0, -0.2, 0, g); fl.castShadow = false;
    for (let i = -10; i <= 10; i += 2) { const t = B(0.05, 0.02, 22, 0x6a6e76, i, 0.01, 0, g); t.castShadow = false; }
    const glass = new THREE.MeshPhongMaterial({ color: 0xbfe6ff, transparent: true, opacity: 0.25, shininess: 100, depthWrite: false });
    for (const [w, d, x, z] of [[22, 0.1, 0, -11], [22, 0.1, 0, 11], [0.1, 22, -11, 0], [0.1, 22, 11, 0]]) { B(w, 1.4, d, glass, x, 0.7, z, g); B(w + 0.1, 0.08, d + 0.1, 0xe8c060, x, 1.42, z, g); }
    const id = 'deck';
    for (const [x0, x1, z0, z1] of [[-12, -10.8, -12, 12], [10.8, 12, -12, 12], [-12, 12, -12, -10.8], [-12, 12, 10.8, 12], [-6.7, 6.7, -6.7, 6.7]]) CITY.addCol(cx + x0, cx + x1, cz + z0, cz + z1, id);
    elevDoor(g, 0, 6.55);
    const sg = new THREE.Mesh(new THREE.PlaneGeometry(5, 0.8), new THREE.MeshBasicMaterial({ map: CITY.textTex('SKY DECK 88F', '#1a1407', '#ffd43b') })); sg.position.set(0, 3.6, 6.56); g.add(sg);
    G.interacts.push({ area: id, x: cx, z: cz + 7.7, r: 2.4, label: () => '🛗 엘리베이터 타기', act: () => E.toCab('tower', 88) });
    // 망원경 · 매점 · 포토존 · 관광객
    [[8.8, 8.8], [-8.8, 8.8], [8.8, -8.8], [-8.8, -8.8]].forEach(([x, z]) => { const t = INT.F.telescope(); t.position.set(x, 0, z); t.rotation.y = Math.atan2(x, z); g.add(t); G.interacts.push({ area: id, x: cx + x, z: cz + z, r: 1.6, label: () => '🔭 망원경 보기 (500원)', act: () => { if (!spend(500, '전망대 망원경', '🔭')) return; WORLD.telescopeFrom(V3(cx + x, Y + 1.6, cz + z), V3(cx + x * 30, 0, cz + z * 30)); } }); });
    B(2.4, 1.1, 1, 0xe03131, -8.8, 0.55, 0, g); B(2.6, 0.1, 1.4, 0xffd43b, -8.8, 2.3, 0, g); CITY.sign('핫도그', '#e03131', '#fff', 1.6, 0.4, -8.28, 1.6, 0, Math.PI / 2, g, 256, 64);
    CITY.addCol(cx - 10, cx - 7.6, cz - 0.6, cz + 0.6, id);
    G.interacts.push({ area: id, x: cx - 7, z: cz, r: 1.6, label: () => '🌭 하늘 핫도그 사 먹기 (3,000원 · 체력 +18)', act: () => { if (spend(3000, '전망대 핫도그', '🌭')) gainEnergy(18); } });
    const fr = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 1.6), new THREE.MeshBasicMaterial({ map: CITY.textTex('📸 PHOTO', '#d6336c', '#fff', 256, 170) })); fr.position.set(8.9, 1.5, 0); fr.rotation.y = -Math.PI / 2; g.add(fr);
    G.interacts.push({ area: id, x: cx + 8, z: cz, r: 1.8, label: () => '📸 기념사진 찍기', act: () => { G.fx.flash(PLAYER.obj.position.clone().add(V3(0, 1.6, 0)), { color: 0xffffff, size: 4 }); WORLD.sfx('pay'); UI.toast('📸', pick(['찰칵! 눈 감고 찍혔어요…', '찰칵! 병맛 표정 장인 인정', '찰칵! 뒤에 비둘기가 같이 찍혔어요'])); } });
    for (let i = 0; i < 3; i++) { const ch = CHAR.seeded(3000 + i); const x = [4, -4, 6][i], z = [-9, -9, 4][i]; ch.position.set(cx + x, Y, cz + z); ch.rotation.y = Math.atan2(x, z); g.parent.add(ch); ch.visible = false; (deckNpcs).push(ch); TALK.addRoomNpc(id, TALK.make('tour' + i, TALK.citizen(3000 + i).name, 'tourist', null, '관광객'), ch, cx + x, cz + z, 2.2); }
    deck = { id, name: '스카이 타워 전망대', ox: cx, oz: cz, w: 22, d: 22, h: 10, y: Y, g, walls: [], view: true, spawn: { x: cx, z: cz + 8.6 }, lightPos: V3(cx, Y + 3, cz) };
    INT.R.deck = deck;
  }
  const deckNpcs = [];
  // ---------- 층 이동 ----------
  function curDef() { const t = E.TOWERS[G.tower]; return t.floors.find((f) => f.n === E.cur) || t.floors[0]; }
  function setDisp(n) { cabDisp.material.map = CITY.textTex(String(n), '#050505', '#ff6b3a', 128, 56); cabDisp.material.needsUpdate = true; }
  E.enterLobby = (tid) => {
    G.tower = tid; E.cur = 1; const t = E.TOWERS[tid];
    lobbySign.material.map = CITY.textTex(t.name, t.color, '#fff'); lobbySign.material.needsUpdate = true;
    const rw = TALK.roomNpcs.lobby[0].who; rw.id = 'recep_' + tid; rw.name = TALK.citizen(tid.length * 51 + tid.charCodeAt(0)).name; rw.building = t.name; rw.title = t.name + ' 안내원';
    const gw = TALK.roomNpcs.lobby[1].who; gw.id = 'guard_' + tid; gw.name = TALK.citizen(tid.charCodeAt(0) * 7 + 3).name; gw.title = '경비';
    WORLD.enterInterior('lobby', false, 'door');
  };
  E.toCab = (tid, floor) => { G.tower = tid; E.cur = floor; setDisp(floor); WORLD.enterInterior('elev', false, 'elev'); setTimeout(() => G.area === 'elev' && !G.modalOpen && E.panel(), 650); };
  E.panel = () => {
    const t = E.TOWERS[G.tower];
    UI.openModal(`🛗 ${t.name} 엘리베이터`, `<div style="display:grid;grid-template-columns:repeat(2,1fr);gap:8px">${t.floors.slice().reverse().map((f, i) => { const why = f.need && f.need(); const c = f.cost && f.cost(); return `<button class="btn ${f.n === E.cur ? 'gray' : why ? 'gray' : 'gold'}" data-n="${f.n}" style="padding:14px;font-size:16px;text-align:left;${why ? 'opacity:.55' : ''}"><b style="font-size:22px">${f.n}</b>층 · ${f.label}${c ? ` (${won(c)})` : ''}${why ? '<br><small>🔒 ' + why + '</small>' : ''}${f.n === E.cur ? '<br><small>📍 지금 여기</small>' : ''}</button>`; }).join('')}</div><p class="sub" style="color:#7a8396;margin-top:8px">닫고 문 쪽을 보고 E를 누르면 지금 층에서 내려요.</p>`);
    $('mBody').querySelectorAll('[data-n]').forEach((b) => (b.onclick = () => {
      const f = t.floors.find((x) => x.n === +b.dataset.n); const why = f.need && f.need();
      if (why) return UI.toast('🔒', why);
      if (f.n === E.cur) { UI.closeModal(); return E.arrive(f); }
      const c = f.cost && f.cost(); if (c && !spend(c, t.name + ' ' + f.label, '🎟️')) return;
      UI.closeModal(); E.go(f);
    }));
  };
  E.go = (f) => {
    const from = E.cur, dur = Math.min(3.2, 1 + Math.abs(f.n - from) * 0.025);
    E.ride = { from, to: f.n, t: 0, dur, f, last: from };
    $('elevInd').classList.remove('hidden'); WORLD.sfx('click');
  };
  E.update = (dt) => {
    const r = E.ride; if (!r) return;
    r.t += dt; const k = Math.min(1, r.t / r.dur), e = k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
    const n = Math.round(lerp(r.from, r.to, e));
    if (n !== r.last) { r.last = n; setDisp(n); WORLD.sfx('tick'); }
    $('elevInd').innerHTML = `<span>${r.to > r.from ? '▲' : '▼'}</span> ${n}<small>층</small>`;
    G.camera.position.y += Math.sin(G.t * 40) * 0.004;
    if (k >= 1) { E.ride = null; E.cur = r.to; $('elevInd').classList.add('hidden'); WORLD.sfx('ding'); UI.toast('🛎️', `띵~ ${r.f.n}층 · ${r.f.label}`); setTimeout(() => E.arrive(r.f), 500); }
  };
  E.arrive = (f) => {
    E.cur = f.n; PLACES.prepare(f);
    if (f.room === 'office') setupCompany();
    if (f.room === 'ceo') setupCeo();
    if (f.room === 'lobby') return WORLD.enterInterior('lobby', false, 'elev');
    WORLD.enterInterior(f.room, false, 'elev');
  };
  function setupCompany() {
    const co = E.TOWERS[G.tower].co; if (!co) return;
    officeSign.material.map = CITY.textTex(co.name + ' ' + co.emoji, '#' + co.color.toString(16).padStart(6, '0'), '#fff'); officeSign.material.needsUpdate = true;
    stripe.material = CITY.phong(co.color);
    office.emps.forEach((e, i) => { const c = TALK.citizen(co.code.charCodeAt(0) * 31 + co.code.charCodeAt(1) * 7 + i); Object.assign(e.who, { id: 'emp_' + co.code + i, name: c.name, pers: c.pers, fav: c.fav, title: ['사원', '대리', '과장', '부장', '인턴'][i % 5], code: co.code, coName: co.name }); });
  }
  function setupCeo() {
    const t = E.TOWERS[G.tower], w = ceo.bossWho;
    if (G.tower === 'tower') { ceo.boss.visible = false; w.code = null; ceoSign.material.map = CITY.textTex('👑 회장실', '#1a1407', '#ffd43b'); ceoSign.material.needsUpdate = true; TALK.roomNpcs.ceo.length = 0; return; }
    TALK.roomNpcs.ceo.length = 0; TALK.addRoomNpc('ceo', w, ceo.boss, 2900, -1.8, 2.4);
    const c = TALK.citizen(t.co.code.charCodeAt(2) * 13 + 5);
    Object.assign(w, { id: 'ceo_' + t.co.code, name: c.name.slice(0, 1) + '사장', code: t.co.code, title: t.co.name + ' 대표이사' });
    ceoSign.material.map = CITY.textTex(t.co.name + ' 사장실', '#3a2a1a', '#e8c060'); ceoSign.material.needsUpdate = true;
  }
  E.roomVisible = (id) => {
    const on = (list, v) => list.forEach((c) => (c.visible = v));
    if (lobby) on(lobby.npcs, id === 'lobby');
    if (office) on(office.emps.map((e) => e.ch), id === 'office');
    if (ceo) ceo.boss.visible = id === 'ceo' && G.tower !== 'tower';
    on(deckNpcs, id === 'deck');
    PLACES.roomVisible(id); ROB.bankVisible(id === 'bank'); COMBAT.holesVisible();
  };
  E.animate = (dt) => {
    if (G.area === 'lobby') { CHAR.animate(lobby.recep, dt, 0, { talk: TALK.speaking && TALK.speaking.role === 'recep' }); CHAR.animate(lobby.guard, dt, 0, { talk: TALK.speaking && TALK.speaking.role === 'guard' }); }
    if (G.area === 'office') office.emps.forEach((e) => CHAR.animate(e.ch, dt, 0, { sit: true, work: TALK.speaking !== e.who, talk: TALK.speaking === e.who }));
    if (G.area === 'ceo') CHAR.animate(ceo.boss, dt, 0, { sit: false, talk: TALK.speaking === ceo.bossWho });
    if (G.area === 'deck') deckNpcs.forEach((c) => CHAR.animate(c, dt, 0, {}));
    PLACES.animate(dt);
  };
  return E;
})();
