// ===================== 집 · 탈것 · 집에서 하는 것들 =====================
const HOMES = (() => {
  const H = {};
  H.list = [
    { id: 'old', name: '행복빌라 반지하 원룸', price: 0, spot: 'home_old', emoji: '🏚️', desc: '곰팡이 핀 벽, 물 새는 천장. 침대·낡은 컴퓨터·냉장고',
      layout: { w: 7, d: 6, floor: 0x7a6a50, wall: 0x9a9078, bed: [-2.2, -1.8], desk: [1.8, -2.4], fridge: [2.9, 0.6], bucket: [0.2, -0.6], rugs: [[-0.3, 0.6, 2, 1.4, 0x6a4a4a]], window: [[0, 2.6, -2.98, 1.4, 0.4]] } },
    { id: 'officetel', name: '하늘 오피스텔 2203호', price: 30000000, spot: 'home_officetel', emoji: '🏢', desc: '깔끔한 원룸. + TV(내일 뉴스 소문), 커피머신, 소파',
      layout: { w: 10, d: 8, floor: 0xc8a878, wall: 0xf1ede4, bed: [-3.6, -2.8], desk: [3.2, -3.4], fridge: [4.4, 1.4], tv: [0, -3.6], coffee: [4.2, -0.6], sofa: [0, -0.6, Math.PI], plants: [[-4.4, 3.2]], rugs: [[0, -1.6, 3, 2, 0x5a7aa0]], lamps: [[-4.4, -0.8]], window: [[-2, 1.8, -3.98, 2.4, 1.4], [2, 1.8, -3.98, 2.4, 1.4]] } },
    { id: 'apt', name: '푸른숲 아파트 1501호', price: 90000000, spot: 'home_apt', emoji: '🏬', desc: '넓은 집. + 러닝머신(최대 체력↑), 오락기, 고양이',
      layout: { w: 14, d: 10, floor: 0xb08a5a, wall: 0xfaf6ee, bed: [-5.4, -3.6], bedColor: 0x8ca0e0, desk: [5, -4.4], fridge: [6.4, 2.6], tv: [0, -4.6], coffee: [6.2, 0.4], sofa: [0, -1.4, Math.PI], treadmill: [-5.6, 2.2], arcade: [-3.4, 3.8], cat: [1.5, 1.5], plants: [[-6.4, -0.4], [3.2, 4.2]], rugs: [[0, -2.6, 4, 2.6, 0xd0a060]], lamps: [[-2.6, -4.2]], frames: [[-2, -4.84, 0, '🌊', '#1c7ed6'], [2, -4.84, 0, '🌻', '#f08c00']], window: [[-4, 1.8, -4.98, 3, 1.6], [4, 1.8, -4.98, 3, 1.6]] } },
    { id: 'house', name: '바닷가 전원주택', price: 220000000, spot: 'home_house', emoji: '🏡', desc: '마당 딸린 집. + 텃밭(농사), 바베큐 그릴, 피아노',
      layout: { w: 18, d: 13, floor: 0xa87a4a, wall: 0xfff4e0, bed: [-7.2, -5], bedColor: 0xf0a0a0, desk: [-2.6, -5.8], fridge: [-0.4, -5.9], tv: [-4.4, 0.6, 0], coffee: [1.6, -5.9], sofa: [-4.4, 3.2, Math.PI], arcade: [-8.2, 2.4], cat: [-6, 4], piano: [-7.8, -1.2], garden: [[4.6, -3.4], [7, -3.4], [4.6, -0.8]], gardenArea: [6, -1.8, 6.4, 6.2], grill: [7.2, 2.6], treadmill: [3.2, 4.6], plants: [[2.4, 0.4]], rugs: [[-4.4, 2, 4, 3, 0x7a9a6a]], lamps: [[-1.6, 1.4]], window: [[-6, 1.8, -6.48, 3, 1.6], [0, 1.8, -6.48, 3, 1.6]] } },
    { id: 'pent', name: 'LUNA 펜트하우스', price: 500000000, spot: 'home_pent', emoji: '🌃', desc: '최고급. + 수영장, 트레이딩룸(내부자 정보), 망원경',
      layout: { w: 24, d: 16, floor: 0x2a2a30, wall: 0xe8e4dc, tiles: 0x34343c, bed: [-10, -6.4], bedColor: 0xe8c060, desk: [-5.4, -7.4], fridge: [10.8, -6.6], tv: [-4, 1.4], coffee: [8.8, -7.2], sofa: [-4, 4.2, Math.PI], treadmill: [-10.6, 4.6], arcade: [-8.6, 6.6], cat: [-7, 2.6], piano: [-10.4, -1.6], pool: [6, 2.6, 8, 5], trading: [1, -7.2], telescope: [10.6, 6.6], plants: [[-11.2, 1], [11.2, -2]], rugs: [[-4, 3, 5, 3.4, 0xe8e4dc]], lamps: [[-1, 5.6], [-11, -3.6]], frames: [[-6, -7.84, 0, '📈', '#e03131']], window: [[-6, 1.8, -7.98, 6, 2.2], [6, 1.8, -7.98, 6, 2.2]] } },
  ];
  H.TOWER = { id: 'tower', name: '스카이 타워 (도시 최고 빌딩)', price: 1000000000, emoji: '🏙️' };
  H.get = (id) => H.list.find((h) => h.id === id);
  H.vehicles = [
    { id: 'bike', name: '중고 자전거', price: 150000, speed: 11, emoji: '🚲', desc: '걷는 것보다 2배 빨라요' },
    { id: 'kick', name: '전동 킥보드', price: 600000, speed: 15, emoji: '🛴', desc: '배달 알바에 딱!' },
    { id: 'car', type: 'car', color: 0x9ad0f5, name: '경차 "콩이"', price: 12000000, speed: 22, emoji: '🚙', desc: '귀여운 경차' },
    { id: 'hatch', type: 'hatch', color: 0xf08c00, name: '해치백 "귤"', price: 18000000, speed: 24, emoji: '🚗', desc: '작고 날쌘 차' },
    { id: 'sedan', type: 'sedan', color: 0x495057, name: '세단 "점잖이"', price: 30000000, speed: 26, emoji: '🚘', desc: '무난한 세단' },
    { id: 'pickup', type: 'pickup', color: 0x8a5a32, name: '픽업트럭 "농부"', price: 38000000, speed: 26, emoji: '🛻', desc: '짐칸 있는 트럭' },
    { id: 'suv', type: 'suv', color: 0x5a6a4a, name: 'SUV "곰돌이"', price: 45000000, speed: 27, emoji: '🚐', desc: '튼튼한 SUV' },
    { id: 'muscle', type: 'muscle', color: 0x1c3d7a, name: '머슬카 "우르릉"', price: 80000000, speed: 36, emoji: '🏁', desc: '엔진 소리가 우렁찬 차' },
    { id: 'sports', type: 'sports', color: 0xe03131, name: '스포츠카 "번개"', price: 180000000, speed: 40, emoji: '🏎️', desc: '엄청 빠른 차' },
    { id: 'limo', type: 'limo', color: 0x111111, name: '리무진 "회장님"', price: 250000000, speed: 24, emoji: '🖤', desc: '길~다' },
    { id: 'super', type: 'super', color: 0xf8d000, name: '슈퍼카 "황금번개"', price: 400000000, speed: 48, emoji: '⚡', desc: '도시에서 제일 빠른 차' },
  ];
  H.vget = (id) => H.vehicles.find((v) => v.id === id);
  // ---------- 집에서 하는 것들 ----------
  H.sleep = () => {
    const h = S.time / 60;
    if (h < 18 && h >= 7) {
      UI.confirm('아직 낮이에요. 그래도 자고 내일 아침 7시로 넘어갈까요?', () => WORLD.nextDay(true));
    } else WORLD.nextDay(true);
  };
  H.eat = (cost, e) => { if (S.energy >= S.maxEnergy) return UI.toast('😋', '배불러요!'); if (spend(cost, '집밥')) { gainEnergy(e); WORLD.passTime(20); UI.toast('🍜', `냠냠… 체력 +${e}`); } };
  H.coffee = () => { if (S.doneToday.coffee) return UI.toast('☕', '커피는 하루 한 잔만!'); S.doneToday.coffee = 1; gainEnergy(20); WORLD.passTime(10); UI.toast('☕', '향긋한 커피 한 잔. 체력 +20'); };
  H.rest = () => { gainEnergy(12); WORLD.passTime(60); UI.toast('🛋️', '소파에서 뒹굴뒹굴… 체력 +12'); };
  H.watchTV = () => {
    WORLD.passTime(30);
    const ev = MARKET.tomorrow().filter((e) => e.code !== '*');
    if (!ev.length) return UI.toast('📺', '오늘 뉴스는 조용하네요…');
    const e = pick(ev); const c = MARKET.get(e.code);
    const right = Math.random() < 0.75; const up = right ? e.imp > 0 : e.imp < 0;
    UI.alert('📺 주식왕 뉴스 - 내일의 소문', `<p style="font-size:16px">"업계 소식통에 따르면 내일 <b>${c.name}</b>에 ${up ? '<b class="up">좋은 소식</b>' : '<b class="dn">나쁜 소식</b>'}이 있을 거라는 소문이…"</p><p class="sub" style="color:#7a8396">※ 소문은 가끔 틀려요 (약 75% 정확)</p>`);
  };
  H.insider = () => {
    if (S.doneToday.insider) return UI.toast('🕴️', '오늘 정보는 이미 받았어요');
    const ev = MARKET.tomorrow().filter((e) => e.code !== '*');
    if (!ev.length) return UI.toast('🕴️', '내일은 특별한 소식이 없어요');
    S.doneToday.insider = 1;
    const e = ev.reduce((a, b) => (Math.abs(b.imp) > Math.abs(a.imp) ? b : a));
    UI.alert('🕴️ 내부자 정보 (100% 정확)', `<p style="font-size:16px">내일 <b>${hhmm(e.t)}</b>쯤<br>「${esc(e.txt)}」</p><p>예상 영향: <b class="${e.imp > 0 ? 'up' : 'dn'}">${e.imp > 0 ? '▲' : '▼'} ${Math.round(Math.abs(e.imp) * 100)}%</b></p>`);
  };
  H.treadmill = () => {
    if (S.doneToday.run) return UI.toast('🏃', '오늘 운동은 끝! 내일 또 해요');
    if (!useEnergy(10)) return;
    UI.miniTap('🏃 러닝머신', '스페이스(또는 버튼)를 빠르게 연타! 10초 동안 80번 이상이면 성공', 80, 10, (ok, n) => {
      S.doneToday.run = 1; WORLD.passTime(40);
      if (ok) { S.maxEnergy = Math.min(160, S.maxEnergy + 5); UI.toast('💪', `최대 체력 +5 → ${S.maxEnergy}`); } else UI.toast('😮‍💨', `${n}번… 아쉬워요. 최대 체력 그대로`);
      UI.hud();
    });
  };
  H.arcade = () => UI.whack((score) => { WORLD.passTime(15); if (score >= 15) { addMoney(3000, '두더지 잡기 상품권', '🎟️'); } else UI.toast('🐹', `점수 ${score}점! (15점 이상이면 상품권)`); });
  H.petCat = (c) => { S.cat = (S.cat || 0) + 1; gainEnergy(3); G.fx.text(c.getWorldPosition(V3()).add(V3(0, 1, 0)), '❤', { color: '#ff6b8b', size: 0.5 }); UI.toast('🐱', pick(['골골골~', '냐옹!', '꾹꾹이 중…', '배를 보여준다!'])); };
  H.piano = () => { WORLD.passTime(20); gainEnergy(5); G.fx.text(PLAYER.obj.position.clone().add(V3(0, 2.4, 0)), '♪♫♪', { color: '#ffe066', size: 0.5 }); UI.toast('🎹', '띵동~ 마음이 편해져요 (체력 +5)'); };
  H.swim = () => { gainEnergy(999); WORLD.passTime(60); G.fx.splash(PLAYER.obj.position.clone()); UI.toast('🏊', '시원~하다! 체력 가득'); };
  H.telescope = () => WORLD.telescope();
  H.grill = () => {
    if (!S.fishBag.length) return UI.toast('🔥', '구울 물고기가 없어요. 부두에서 낚시해 와요');
    const f = S.fishBag.shift(); S.energy = S.maxEnergy; WORLD.passTime(30); G.fx.smoke(PLAYER.obj.position.clone().add(V3(1, 1.2, 0)));
    UI.toast('🍖', `${f.name} 구이 냠냠! 체력 가득`); UI.hud();
  };
  // 텃밭
  const CROPS = [{ id: 'tomato', name: '토마토', seed: 10000, sell: 35000, days: 2, color: 0xe03131 }, { id: 'pumpkin', name: '호박', seed: 30000, sell: 110000, days: 3, color: 0xf08c00 }, { id: 'straw', name: '딸기', seed: 5000, sell: 16000, days: 1, color: 0xff4d6d }];
  H.plotLabel = (k) => {
    const p = S.garden[k]; if (!p) return '텃밭: 씨앗 심기';
    const c = CROPS.find((x) => x.id === p.id); const left = c.days - (S.day - p.day);
    return left <= 0 ? `${c.name} 수확하기 (${won(c.sell)})` : `${c.name} 자라는 중 (${left}일 남음)`;
  };
  H.plot = (k) => {
    const p = S.garden[k];
    if (!p) return UI.choose('🌱 무엇을 심을까요?', CROPS.map((c) => ({ label: `${c.name} 씨앗 ${won(c.seed)} → ${c.days}일 뒤 ${won(c.sell)}`, fn: () => { if (spend(c.seed, c.name + ' 씨앗')) { S.garden[k] = { id: c.id, day: S.day }; H.refreshGarden(); G.fx.dust(PLAYER.obj.position.clone()); } } })));
    const c = CROPS.find((x) => x.id === p.id);
    if (S.day - p.day >= c.days) { S.garden[k] = null; addMoney(c.sell, c.name + ' 수확 판매', '🧺'); G.fx.sparkle(PLAYER.obj.position.clone().add(V3(0, 1, 0))); H.refreshGarden(); }
    else UI.toast('🌱', '아직 자라는 중이에요');
  };
  H.refreshGarden = () => {
    const r = INT.R.home_house; if (!r || !r.plots) return;
    r.plots.forEach((g, k) => {
      while (g.children.length) g.remove(g.children[0]);
      const p = S.garden[k]; if (!p) return;
      const c = CROPS.find((x) => x.id === p.id); const prog = Math.min(1, (S.day - p.day) / c.days);
      for (let i = 0; i < 4; i++) {
        const st = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.3 + prog * 0.5, 5), CITY.phong(0x2f9e44)); st.position.set((i % 2 - 0.5) * 0.8, 0.15 + prog * 0.25, (Math.floor(i / 2) - 0.5) * 0.8); g.add(st);
        if (prog >= 1) { const f = new THREE.Mesh(new THREE.SphereGeometry(0.16, 8, 6), CITY.phong(c.color)); f.position.copy(st.position).add(V3(0.1, 0.3, 0)); g.add(f); }
      }
    });
  };
  return H;
})();
