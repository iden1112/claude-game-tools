// ===================== 모든 건물 들어가기: 1층 가게 + 위층 주민 집 =====================
const PLACES = (() => {
  const PL = { cur: null };
  const B = (w, h, d, c, x, y, z, p) => INT.box(w, h, d, c, x, y, z, p);
  // 가게 종류: [이름에 들어간 말, 종류, 메뉴, 할 수 있는 것]
  const KIND = [
    ['카페', 'food', '☕', [['아메리카노', 4500, { e: 15 }], ['카페라떼', 5500, { e: 18 }], ['딸기케이크', 6500, { e: 20 }]], null],
    ['치킨', 'food', '🍗', [['후라이드 치킨', 18000, { e: 50 }], ['양념 치킨', 19000, { e: 50 }], ['콜라 1.25L', 3000, { e: 8 }]], null],
    ['PC방', 'pc', '🖥️', [['컵라면', 2500, { e: 12 }], ['아이스티', 2000, { e: 6 }]], 'pc'],
    ['약국', 'shelf', '💊', [['반창고', 3000, { hp: 15 }], ['구급상자', 12000, { hp: 60 }], ['에너지 드링크', 3000, { e: 20 }]], null],
    ['꽃집', 'shelf', '💐', [['꽃다발', 15000, { item: '꽃다발' }], ['장미 한 송이', 3000, { gift: 1 }]], null],
    ['빵', 'food', '🥐', [['크로와상', 3500, { e: 10 }], ['단팥빵', 2000, { e: 8 }], ['생크림 케이크', 25000, { item: '선물세트' }]], null],
    ['노래방', 'karaoke', '🎤', [['음료수', 1500, { e: 5 }]], 'sing'],
    ['세탁소', 'shelf', '👔', [['옷 염색 (윗옷 색 바꾸기)', 5000, { dye: 1 }]], null],
    ['김밥', 'food', '🍙', [['참치김밥', 3500, { e: 15 }], ['라볶이', 5500, { e: 20 }]], null],
    ['안경', 'shelf', '👓', [['안경 쓰기/벗기', 20000, { glasses: 1 }]], null],
    ['미용실', 'salon', '💇', [], 'salon'],
    ['분식', 'food', '🍢', [['떡볶이', 4000, { e: 15 }], ['순대', 4000, { e: 15 }], ['튀김', 3000, { e: 10 }]], null],
    ['헬스', 'gym', '🏋️', [['단백질 쉐이크', 5000, { e: 15 }]], 'gym'],
    ['치과', 'clinic', '🦷', [['스케일링 (체력 가득)', 30000, { hp: 100 }], ['뻐드렁니 교정', 80000, { teeth: 1 }]], null],
    ['떡볶이', 'food', '🌶️', [['국물 떡볶이', 4500, { e: 16 }]], null],
    ['문구', 'shelf', '✏️', [['복권', 2000, { item: '복권' }], ['공책', 1500, { gift: 1 }]], null],
    ['피자', 'food', '🍕', [['페퍼로니 피자', 15000, { e: 40 }], ['콜라', 2000, { e: 6 }]], null],
    ['스터디', 'study', '📚', [['아이스 아메리카노', 3000, { e: 12 }]], 'study'],
    ['정육', 'shelf', '🥩', [['삼겹살', 12000, { e: 35 }]], null],
    ['휴대폰', 'shelf', '📱', [['폰 케이스 바꾸기', 20000, { phone: 1 }]], null],
    ['총포사', 'gun', '🔫', [], 'gun'], ['병원', 'clinic', '🏥', [['치료 받기 (체력 가득)', 20000, { hp: 100 }], ['방탄복', 60000, { armor: 100 }]], null],
    ['경찰서', 'police', '🚓', [], 'police'], ['자동차', 'dealer', '🚗', [], 'dealer'],
  ];
  const kindOf = (name) => KIND.find((k) => name.includes(k[0])) || ['가게', 'shelf', '🏪', [['생수', 1000, { e: 4 }]], null];
  let room, res, sign, decor = {}, clerk, clerkWho, resident, resWho, wallM, floorM;
  PL.build = () => {
    room = INT.room('shop', '가게', 3100, 14, 10, 0x8a6a4a, 0xf1ede4, { h: 3.4 });
    wallM = room.walls[0].m.material; floorM = room.g.children[0].material;
    sign = new THREE.Mesh(new THREE.PlaneGeometry(5, 0.8), new THREE.MeshBasicMaterial({ map: CITY.textTex('가게', '#333', '#fff') })); sign.position.set(0, 2.8, -4.93); room.g.add(sign);
    B(4, 1.05, 0.9, 0x6a4a2a, 3.5, 0.52, -2.8, room.g); B(4.1, 0.08, 1, 0xf4f0e8, 3.5, 1.08, -2.8, room.g); INT.col(room, 3.5, -2.8, 2, 0.45);
    B(0.4, 0.3, 0.3, 0x222222, 4.6, 1.27, -2.8, room.g);
    clerk = CHAR.make({ outfit: 'apron' }); clerk.position.set(3103.5, 0, -3.9); clerk.visible = false; G.scene.add(clerk);
    clerkWho = TALK.make('clerk_x', '사장님', 'citizen', '수다', '가게 사장님'); TALK.addRoomNpc('shop', clerkWho, clerk, 3103.5, -1.9, 1.8);
    // 종류별 소품
    const mk = (k) => { const g = new THREE.Group(); room.g.add(g); decor[k] = g; return g; };
    let g = mk('food'); for (const [x, z] of [[-4, -1], [-4, 2.5], [0, 1.5]]) { B(1.2, 0.08, 1.2, 0xe8d8b8, x, 0.75, z, g); B(0.1, 0.75, 0.1, 0x444444, x, 0.37, z, g); for (const s of [-1, 1]) { B(0.45, 0.08, 0.45, 0xc23b3b, x + s * 0.9, 0.45, z, g); B(0.06, 0.45, 0.06, 0x444444, x + s * 0.9, 0.22, z, g); } }
    g = mk('pc'); for (let i = 0; i < 6; i++) { const x = -5 + (i % 3) * 2.4, z = -1 + Math.floor(i / 3) * 2.8; INT.add({ g }, INT.F.desk(false), x, z, Math.PI); }
    g = mk('shelf'); for (const x of [-4.5, -1.5]) { B(2.4, 1.8, 0.6, 0xced4da, x, 0.9, 1.5, g); for (const y of [0.5, 1.0, 1.5]) for (let i = 0; i < 5; i++) B(0.3, 0.3, 0.3, pick([0xe03131, 0x1c7ed6, 0xf08c00, 0x2b8a3e, 0xffffff]), x - 0.9 + i * 0.45, y + 0.15, 1.5, g); }
    g = mk('karaoke'); INT.add({ g }, INT.F.sofa(0x7048e8), -3, 2.5, Math.PI); INT.add({ g }, INT.F.tv(), -3, -4.2, 0); const disco = new THREE.Mesh(new THREE.IcosahedronGeometry(0.4, 1), CITY.phong(0xdddddd, { shininess: 120 })); disco.position.set(-3, 3, 0); g.add(disco); g.userData.disco = disco;
    g = mk('gym'); INT.add({ g }, INT.F.treadmill(), -5, 0); INT.add({ g }, INT.F.treadmill(), -3.5, 0); B(2, 0.1, 0.1, 0x333333, -1, 1.2, 2.5, g); B(0.4, 0.4, 0.4, 0x222222, -2, 1.2, 2.5, g); B(0.4, 0.4, 0.4, 0x222222, 0, 1.2, 2.5, g);
    g = mk('salon'); for (const x of [-5, -3]) { B(0.7, 0.5, 0.7, 0x222222, x, 0.45, -3.8, g); const mir = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 1.2), CITY.phong(0xdfe8f0, { shininess: 120 })); mir.position.set(x, 1.6, -4.93); g.add(mir); }
    g = mk('study'); for (let i = 0; i < 4; i++) { B(1.6, 0.06, 0.7, 0xd8c8a8, -5 + (i % 2) * 2.8, 0.75, -1 + Math.floor(i / 2) * 2.5, g); B(0.25, 0.4, 0.2, 0xfff0c0, -5 + (i % 2) * 2.8 + 0.5, 0.98, -1.2 + Math.floor(i / 2) * 2.5, g); }
    g = mk('gun'); B(5, 2, 0.1, 0x5a3a22, -3, 1.6, -4.9, g); for (let i = 0; i < 4; i++) B(1.6 - (i % 2) * 0.5, 0.12, 0.05, 0x222222, -3, 1 + i * 0.4, -4.82, g); B(3, 1, 0.8, 0x6a6e76, -3, 0.5, -2.5, g);
    g = mk('clinic'); for (const x of [-5, -2.5]) { B(1, 0.55, 2, 0xffffff, x, 0.4, 2.5, g); B(0.9, 0.12, 0.5, 0xbfe6ff, x, 0.72, 1.7, g); }
    g = mk('police'); for (let i = 0; i < 6; i++) B(0.08, 2.6, 0.08, 0x444444, -5.5 + i * 0.5, 1.3, 3, g); B(3, 0.1, 0.1, 0x444444, -4.25, 2.6, 3, g); INT.add({ g }, INT.F.desk(false), -2, -1, 0);
    g = mk('dealer'); g.userData.car = null;
    G.interacts.push({ area: 'shop', x: 3103.5, z: -2.0, r: 1.8, cond: () => PL.cur && (PL.cur.menu.length || PL.cur.act), label: () => PL.cur.act === 'gun' ? '🔫 총 · 총알 · 방탄복 사기' : PL.cur.act === 'police' ? '👮 민원실 (자수하기)' : PL.cur.act === 'dealer' ? '🚗 차 구경하고 사기' : `${PL.cur.em} 메뉴 보기`, act: () => PL.menu() });
    G.interacts.push({ area: 'shop', x: 3103.5, z: -2.0, r: 2.2, cond: () => PL.cur && COMBAT.cur() !== 'fist' && !['police', 'gun'].includes(PL.cur.act) && !ROB.cur, label: () => '🔫 「돈 내놔!」 가게 털기', act: () => ROB.startStore(PL.cur.name, 'b' + PL.cur.idx, clerk) });
    G.interacts.push({ area: 'shop', x: 3100 - 3, z: 0.5, r: 2.4, cond: () => PL.cur && ['pc', 'sing', 'gym', 'salon', 'study'].includes(PL.cur.act), label: () => ({ pc: '🖥️ 게임 한 판 하기 (1시간 1,000원)', sing: '🎤 노래 부르기 (2,000원)', gym: '🏋️ 운동하기 (10,000원 · 최대 체력↑)', salon: '💇 머리하기 · 꾸미기 (20,000원)', study: '📚 주식 공부하기 (2시간 3,000원 · 내일 소문)' })[PL.cur.act], act: () => PL.activity() });
    G.interacts.push({ area: 'shop', x: 3100 - 6, z: -3.6, r: 1.8, cond: () => PL.cur && PL.cur.floors > 1, label: () => `🛗 엘리베이터 (위층 · 주민 ${PL.cur.floors - 1}가구)`, act: () => ELEV.toCab(PL.cur.tid, 1) });
    elevDoorShop();
    room.elevSpawn = { x: 3100 - 6, z: -2.8 };
    // 주민 집
    res = INT.room('resident', '주민 집', 3200, 9, 7, 0xb08a5a, 0xf6efe0, { h: 2.9 });
    INT.add(res, INT.F.bed(0x8ca0e0), -3, -2.3); INT.col(res, -3, -2.3, 1.15, 0.8);
    INT.add(res, INT.F.sofa(0x6a8a5a), 1.5, 1, Math.PI); INT.col(res, 1.5, 1, 1.1, 0.45);
    INT.add(res, INT.F.tv(), 1.5, -3.1); INT.col(res, 1.5, -3.1, 0.95, 0.3);
    INT.add(res, INT.F.fridge(), 3.9, -2.8); INT.col(res, 3.9, -2.8, 0.45, 0.4);
    INT.add(res, INT.F.plant(), -4, 3); INT.add(res, INT.F.rug(0xd0a060, 3, 2), 1.5, -1); INT.add(res, INT.F.lamp(), -1.2, -3);
    res.fr = INT.F.frame('🏠', '#d6336c'); INT.add(res, res.fr, -1.5, -3.44);
    resident = CHAR.make({}); resident.position.set(3201.5, 0, 0); resident.visible = false; G.scene.add(resident);
    resWho = TALK.make('res_x', '주민', 'citizen', '수다', '주민'); TALK.addRoomNpc('resident', resWho, resident, 3201.5, 0.6, 2);
    G.interacts.push({ area: 'resident', x: 3203.9, z: -1.9, r: 1.4, label: () => '🍪 남의 냉장고 열어보기', act: () => { if (resident.visible && !PL.resDead) { NPCS.say({ ch: resident, say: 0 }, '야!! 내 푸딩!!', '#ff6b6b'); COMBAT.setWanted(Math.max(COMBAT.wanted, 1)); UI.toast('😡', '주인이 경찰에 신고했어요!'); } else { const it = pick(['삼각김밥', '콜라', '바나나우유', '초코바']); S.inv[it] = (S.inv[it] || 0) + 1; UI.toast('🍪', `${it}을(를) 슬쩍했어요… (가방)`); } } });
    G.interacts.push({ area: 'resident', x: 3200 - 1.7, z: -2.3, r: 1.5, label: () => '🛏️ 남의 침대에 누워보기', act: () => { if (resident.visible && !PL.resDead) { UI.toast('😳', `${resWho.name}: "저기요…? 그거 제 침대인데요…"`); } else { gainEnergy(10); UI.toast('😴', '푹신하다… (체력 +10)'); } } });
  };
  function elevDoorShop() { const g = new THREE.Group(); g.position.set(-6, 0, -4.88); room.g.add(g); B(1.8, 2.6, 0.2, 0x9aa0a8, 0, 1.3, 0, g); B(1.4, 2.3, 0.1, 0xd8dde3, 0, 1.15, 0.08, g); B(0.03, 2.3, 0.11, 0x666666, 0, 1.15, 0.09, g); PL.elevDoor = g; }
  // ---------- 들어가기 ----------
  PL.enter = (door, kindName) => {
    const k = kindOf(kindName || door.shop);
    const tid = 'b' + door.idx;
    PL.cur = { name: door.shop, em: k[2], kind: k[1], menu: k[3], act: k[4], floors: door.floors || 1, idx: door.idx, tid, door };
    // 엘리베이터 층 (주민 집)
    if (PL.cur.floors > 1) {
      const fl = [{ n: 1, label: door.shop, room: 'shop' }];
      for (let f = 2; f <= Math.min(PL.cur.floors, 15); f++) { const c = TALK.citizen(door.idx * 37 + f); fl.push({ n: f, label: `${f}01호 · ${c.name}네 집`, room: 'resident', res: { seed: door.idx * 37 + f, name: c.name, f } }); }
      ELEV.TOWERS[tid] = { name: door.shop + ' 건물', color: door.color || '#333', door, floors: fl };
    }
    setupShop();
    G.tower = tid; ELEV.cur = 1;
    WORLD.enterInterior('shop', false, 'door');
  };
  function setupShop() {
    const c = PL.cur;
    sign.material.map = CITY.textTex(c.em + ' ' + c.name, c.door.color || '#333', '#fff'); sign.material.needsUpdate = true;
    const tint = { food: 0xfff1dc, pc: 0x2a2e3a, shelf: 0xf4f6f8, karaoke: 0x3a1a5a, gym: 0xe8ecef, salon: 0xffeef4, study: 0xf4f0e0, gun: 0x6a5a4a, clinic: 0xffffff, police: 0xdde6f0, dealer: 0xf8f9fa }[c.kind] || 0xf1ede4;
    wallM.color.setHex(tint); floorM.color.setHex({ pc: 0x333844, karaoke: 0x2a1a3a, gym: 0x444444, clinic: 0xe8ecef, dealer: 0xdee2e6 }[c.kind] || 0x8a6a4a);
    for (const k in decor) decor[k].visible = k === c.kind;
    if (c.kind === 'dealer') { const g = decor.dealer; if (g.userData.car) g.remove(g.userData.car); const car = NPCS.buildCar(0xe03131, pick(['super', 'sports', 'muscle'])); car.position.set(-3, 0, 1); car.rotation.y = 0.6; g.add(car); g.userData.car = car; }
    PL.elevDoor.visible = c.floors > 1;
    const w = TALK.citizen(c.idx * 13 + 1); Object.assign(clerkWho, { id: 'clerk_' + c.idx, name: w.name, pers: w.pers, fav: w.fav, title: c.name + (c.act === 'police' ? ' 경찰관' : c.act === 'clinic' ? ' 의사' : ' 사장님') });
    G.scene.remove(clerk); const look = c.act === 'police' ? { outfit: 'suit', outfitColor: 0x1c3d7a, hair: 'cap', hatColor: 0x1c3d7a } : c.kind === 'clinic' ? { outfit: 'jacket', outfitColor: 0xffffff } : { outfit: 'apron', outfitColor: new THREE.Color(c.door.color || '#888').getHex() };
    const nc = CHAR.seeded(c.idx * 13 + 1, look); nc.position.copy(clerk.position); nc.visible = clerk.visible; G.scene.add(nc);
    TALK.roomNpcs.shop[0].ch = nc; clerk = nc; clerk.rotation.y = 0; PL.clerk = clerk;
  }
  PL.prepare = (f) => {
    if (f.room === 'shop') setupShop();
    if (f.room === 'resident') {
      const r = f.res, rr = srng(r.seed); PL.resDead = false;
      const home = rr() < 0.75;
      G.scene.remove(resident); resident = CHAR.seeded(r.seed); resident.position.set(3201.5, 0, -0.2); resident.visible = false; G.scene.add(resident);
      TALK.roomNpcs.resident[0].ch = resident; resident.userData.home = home; delete TALK.roomNpcs.resident[0].dead; delete TALK.roomNpcs.resident[0].hp;
      Object.assign(resWho, { id: 'res_' + r.seed, name: r.name, pers: TALK.citizen(r.seed).pers, title: `${r.f}01호 주민` });
      res.g.children.forEach(() => {});
      setTimeout(() => { if (G.area === 'resident') UI.toast(home ? '🏠' : '🚪', home ? `${r.name}: "${pick(['누구세요? 아~ 이웃이구나! 들어와요', '어? 문 안 잠갔나? 음… 반가워요?', '마침 심심했는데! 놀다 가요'])}"` : '아무도 없어요… (문이 열려 있네?)'); }, 500);
    }
  };
  PL.roomVisible = (id) => { if (clerk) clerk.visible = id === 'shop'; if (resident) resident.visible = id === 'resident' && resident.userData.home; };
  PL.animate = (dt) => {
    if (G.area === 'shop' && clerk) { const robbed = ROB.cur && ROB.cur.clerk === clerk; CHAR.animate(clerk, dt, 0, { talk: TALK.speaking === clerkWho, bag: robbed, bagSize: robbed ? ROB.cur.bagSize : 1, idle: !robbed && !TALK.speaking && Math.sin(G.t * 0.3) > 0.6 ? 'phone' : null }); if (decor.karaoke.visible) decor.karaoke.userData.disco.rotation.y += dt * 2; }
    if (G.area === 'resident' && resident && resident.visible) { const n = TALK.roomNpcs.resident[0]; if (!n.dead) CHAR.animate(resident, dt, 0, { talk: TALK.speaking === resWho }); }
  };
  // ---------- 메뉴 · 활동 ----------
  PL.menu = () => {
    const c = PL.cur;
    if (c.act === 'gun') return gunShop();
    if (c.act === 'police') return COMBAT.surrender();
    if (c.act === 'dealer') return UI.openApp('car', true);
    UI.openModal(`${c.em} ${c.name}`, `<p>현금 ${won(S.cash)}</p>${c.menu.map(([n, p, e], i) => `<div class="row"><div class="grow"><div class="nm">${n}</div><div class="sub">${e.e ? '체력 +' + e.e : e.hp ? '생명력 +' + e.hp : e.armor ? '방탄 +' + e.armor : e.item ? '가방에 넣기' : e.gift ? '친밀도 선물' : '특별 서비스'}</div></div><b>${won(p)}</b><button class="btn" data-i="${i}">사기</button></div>`).join('')}`);
    $('mBody').querySelectorAll('[data-i]').forEach((b) => (b.onclick = () => {
      const [n, p, e] = c.menu[+b.dataset.i]; if (!spend(p, c.name + ' ' + n, c.em)) return;
      if (e.e) gainEnergy(e.e); if (e.hp) { COMBAT.hp = Math.min(100, COMBAT.hp + e.hp); COMBAT.hudHp(); } if (e.armor) { COMBAT.armor = 100; COMBAT.hudHp(); }
      if (e.item) S.inv[e.item] = (S.inv[e.item] || 0) + 1; if (e.gift) S.inv['꽃다발'] = (S.inv['꽃다발'] || 0) + 0;
      if (e.dye) { S.look = Object.assign({}, S.look || {}, { shirt: pick(CHAR.SHIRTS) }); PLAYER.rebuild(); }
      if (e.glasses) { S.look = Object.assign({}, S.look || {}, { glasses: !(S.look && S.look.glasses) }); PLAYER.rebuild(); }
      if (e.teeth) { S.look = Object.assign({}, S.look || {}, { teeth: !(S.look && S.look.teeth) }); PLAYER.rebuild(); }
      if (e.phone) { $('screen').style.background = `linear-gradient(170deg,hsl(${randi(0, 360)},60%,55%),hsl(${randi(0, 360)},50%,25%))`; }
      UI.toast(c.em, `${n} 냠냠/완료!`); WORLD.sfx('beep');
    }));
  };
  PL.activity = () => {
    const a = PL.cur.act;
    if (a === 'salon') return TALK.customize(20000);
    if (a === 'pc') { if (!spend(1000, 'PC방 1시간', '🖥️')) return; UI.whack((sc) => { WORLD.passTime(60); UI.toast('🖥️', sc >= 15 ? '랭크 게임 승리! 기분 최고 (체력 +5)' : '패배… 팀원 탓이야'); if (sc >= 15) gainEnergy(5); }); }
    else if (a === 'sing') { if (!spend(2000, '코인노래방', '🎤')) return; UI.miniTap('🎤 노래 부르기', '박자 맞춰 스페이스(버튼) 연타! 10초에 60번이면 100점!', 60, 10, (ok, n) => { WORLD.passTime(30); gainEnergy(ok ? 15 : 5); UI.toast('🎤', ok ? '100점!!! 🎉 (체력 +15)' : `${Math.min(99, n)}점… (체력 +5)`); }); }
    else if (a === 'gym') { if (S.doneToday.gym) return UI.toast('🏋️', '오늘 운동 끝! 근육은 쉬어야 커요'); if (!spend(10000, '헬스장', '🏋️')) return; S.doneToday.gym = 1; UI.miniTap('🏋️ 벤치프레스', '스페이스(버튼) 연타! 10초에 70번', 70, 10, (ok) => { WORLD.passTime(60); if (ok) { S.maxEnergy = Math.min(160, S.maxEnergy + 4); UI.toast('💪', `최대 체력 +4 → ${S.maxEnergy}`); } else UI.toast('😮‍💨', '힘들다…'); UI.hud(); }); }
    else if (a === 'study') { if (!spend(3000, '스터디카페', '📚')) return; WORLD.passTime(120); const ev = MARKET.tomorrow().filter((e) => e.code !== '*'); if (!ev.length) return UI.toast('📚', '공부했지만 내일은 조용할 것 같아요'); const e = pick(ev), co = MARKET.get(e.code), ok = Math.random() < 0.7; UI.alert('📚 주식 공부 노트', `<p style="font-size:16px">기사들을 분석해 보니… 내일 <b>${co.name}</b>은(는) ${(ok ? e.imp > 0 : e.imp < 0) ? '<b class="up">오를</b>' : '<b class="dn">떨어질</b>'} 것 같아요! (정확도 70%)</p>`); }
  };
  function gunShop() {
    const W = COMBAT.W, g = (S.guns = S.guns || {});
    const render = () => {
      $('mBody').innerHTML = `<p>현금 <b>${won(S.cash)}</b> · 🛡️ 방탄 ${Math.round(COMBAT.armor)}</p>${COMBAT.ORDER.slice(1).map((k) => { const w = W[k], own = g[k]; return `<div class="row"><span style="font-size:26px">${w.em}</span><div class="grow"><div class="nm">${w.name}</div><div class="sub">피해 ${w.dmg}${w.pellets ? '×' + w.pellets : ''} · 탄창 ${w.mag}${w.auto ? ' · 연사' : ''}${own ? ` · 보유 총알 ${own.mag + own.ammo}` : ''}</div></div>${own ? `<button class="btn" data-a="${k}">총알 ${w.pack}발 ${won(w.ammoP)}</button>` : `<button class="btn gold" data-b="${k}">${won(w.price)}</button>`}</div>`; }).join('')}<div class="row"><span style="font-size:26px">🦺</span><div class="grow"><div class="nm">방탄복</div><div class="sub">맞을 때 피해를 막아줘요</div></div><button class="btn" id="armB">${won(60000)}</button></div><p class="sub" style="color:#7a8396">숫자키 1~5 또는 휠/Q로 무기를 바꿔요. 마우스 왼쪽 클릭 = 쏘기, R = 장전. 시내에서 쏘면 경찰이 와요!</p>`;
      $('mBody').querySelectorAll('[data-b]').forEach((b) => (b.onclick = () => { const k = b.dataset.b; if (!spend(W[k].price, W[k].name + ' 구매', '🔫')) return; g[k] = { mag: W[k].mag, ammo: W[k].pack }; COMBAT.select(k); render(); }));
      $('mBody').querySelectorAll('[data-a]').forEach((b) => (b.onclick = () => { const k = b.dataset.a; if (!spend(W[k].ammoP, W[k].name + ' 총알', '🔫')) return; g[k].ammo += W[k].pack; COMBAT.hud(); render(); }));
      $('armB').onclick = () => { if (!spend(60000, '방탄복', '🦺')) return; COMBAT.armor = 100; COMBAT.hudHp(); render(); };
    };
    UI.openModal('🔫 불꽃 총포사', ''); render();
  }
  return PL;
})();
