// ===================== 주식 시장 =====================
const MARKET = (() => {
  const CO = [
    { code: 'HNL', name: '하늘전자', sector: '전자', price: 72000, vol: 0.008, color: 0x1c7ed6, block: [2, 2], height: 110, style: 1, emoji: '📱' },
    { code: 'BGM', name: '번개모터스', sector: '자동차', price: 185000, vol: 0.009, color: 0xc92a2a, block: [4, 2], height: 80, style: 4, emoji: '🚗' },
    { code: 'NYM', name: '냠냠푸드', sector: '식품', price: 23000, vol: 0.007, color: 0xf08c00, block: [2, 3], height: 48, style: 0, emoji: '🍪' },
    { code: 'PRJ', name: '푸른제약', sector: '제약', price: 48000, vol: 0.016, color: 0x2b8a3e, block: [2, 4], height: 62, style: 3, emoji: '💊' },
    { code: 'BYE', name: '별빛엔터', sector: '엔터', price: 31000, vol: 0.014, color: 0xd6336c, block: [3, 4], height: 56, style: 1, emoji: '🎤' },
    { code: 'HGC', name: '한강건설', sector: '건설', price: 15000, vol: 0.011, color: 0x5c7cfa, block: [4, 4], height: 70, style: 0, emoji: '🏗️' },
    { code: 'CCG', name: '코코게임즈', sector: '게임', price: 8200, vol: 0.02, color: 0x7048e8, block: [3, 1], height: 66, style: 4, emoji: '🎮' },
    { code: 'MRE', name: '미래에너지', sector: '에너지', price: 4100, vol: 0.026, color: 0x0ca678, block: [1, 3], height: 52, style: 3, emoji: '⚡' },
  ];
  // 사건 (회사에 일어나는 일) — imp: 주가 영향 범위, fx: 건물에서 터지는 효과
  const GOOD = [
    ['{n} 신제품 대박, 예약 주문 폭주', 0.12, 0.3, 'party'], ['{n} 해외 대규모 수주 계약', 0.15, 0.35, 'party'], ['{n} 실적 깜짝 발표 "역대 최대 이익"', 0.1, 0.25, 'party'],
    ['{n} 정부 지원 사업 선정', 0.06, 0.16, 'spark'], ['{n} 인수합병 소문… 큰손들 매수', 0.15, 0.45, 'spark'], ['{n} 배당금 2배 인상', 0.05, 0.14, 'spark'],
  ];
  const BAD = [
    ['{n} 공장 화재 발생', -0.28, -0.12, 'fire'], ['{n} 대표 횡령 의혹, 검찰 압수수색', -0.38, -0.18, 'smoke'], ['{n} 대규모 리콜 사태', -0.25, -0.1, 'smoke'],
    ['{n} 노조 파업 돌입', -0.15, -0.06, 'smoke'], ['{n} 실적 쇼크, 적자 전환', -0.24, -0.1, 'smoke'], ['{n} 해킹으로 고객 정보 유출', -0.2, -0.08, 'smoke'],
  ];
  const SECTOR = {
    '전자': [['{n} 반도체 슈퍼 호황, 공장 풀가동', 0.15, 0.32, 'party'], ['{n} 신형 스마트폰 배터리 폭발 논란', -0.3, -0.12, 'fire']],
    '자동차': [['{n} 전기차 판매량 세계 1위', 0.15, 0.35, 'party'], ['{n} 자율주행차 시험 중 사고', -0.25, -0.1, 'smoke']],
    '식품': [['{n} 신상 과자 품절 대란', 0.12, 0.3, 'party'], ['{n} 과자에서 이물질 검출', -0.22, -0.08, 'smoke']],
    '제약': [['{n} 신약 임상 3상 성공!', 0.35, 0.8, 'party'], ['{n} 신약 임상 실패…', -0.5, -0.28, 'smoke']],
    '엔터': [['{n} 소속 아이돌 빌보드 1위', 0.2, 0.45, 'party'], ['{n} 간판 그룹 멤버 탈퇴', -0.3, -0.12, 'smoke']],
    '건설': [['{n} 신도시 재개발 수주', 0.15, 0.38, 'party'], ['{n} 공사 현장 부실시공 적발', -0.3, -0.12, 'smoke']],
    '게임': [['{n} 신작 게임 전 세계 흥행', 0.3, 0.8, 'party'], ['{n} 신작 출시날 서버 폭파', -0.35, -0.15, 'fire']],
    '에너지': [['{n} 꿈의 배터리 기술 발표', 0.35, 0.9, 'party'], ['{n} 발전소 폭발 사고', -0.45, -0.2, 'fire']],
  };
  const MACRO = [
    ['한국은행 기준금리 인하! 증시 훈풍', 0.03, 0.08], ['외국인 투자자 대량 매수', 0.02, 0.06],
    ['글로벌 경기 침체 우려 확산', -0.08, -0.03], ['기준금리 깜짝 인상', -0.07, -0.02],
  ];
  for (const c of CO) c.base0 = c.price;
  const M = { co: CO, open: false, events: [], tickAcc: 0 };
  function init(saved) {
    for (const c of CO) {
      const s = saved && saved.c && saved.c[c.code];
      c.price = s ? s.p : c.price; c.fair = s ? s.f : c.price; c.open0 = s ? s.o : c.price; c.prevClose = s ? s.pc : c.price;
      c.hist = s ? s.h : seedHist(c); c.daily = s ? s.d : [c.price];
      c.fx = null;
    }
    M.events = saved && saved.ev ? saved.ev : [];
    if (!M.events.length) { schedule(S.day); schedule(S.day + 1); }
  }
  function seedHist(c) { const h = []; let p = c.price; for (let i = 0; i < 60; i++) { p *= Math.exp(gauss() * c.vol); h.unshift(Math.round(p)); } h[h.length - 1] = c.price; return h; }
  M.serialize = () => { const c = {}; for (const x of CO) c[x.code] = { p: x.price, f: x.fair, o: x.open0, pc: x.prevClose, h: x.hist.slice(-120), d: x.daily.slice(-40) }; return { c, ev: M.events }; };
  M.init = init;
  M.get = (code) => CO.find((c) => c.code === code);
  M.isOpen = () => { const h = S.time / 60; return h >= 9 && h < 18; };
  // 하루치 사건 미리 정하기 (TV 소문 · 내부자 정보가 내일 사건을 미리 알려줘요)
  function schedule(day) {
    if (M.events.some((e) => e.day === day)) return;
    const n = randi(4, 6);
    for (let i = 0; i < n; i++) {
      const t = randi(7 * 60, 22 * 60);
      if (Math.random() < 0.12) { const m = pick(MACRO); M.events.push({ day, t, code: '*', txt: m[0], imp: rand(m[1], m[2]), fx: null, done: false }); continue; }
      const c = pick(CO); const pool = Math.random() < 0.55 ? GOOD.concat([SECTOR[c.sector][0]]) : BAD.concat([SECTOR[c.sector][1]]);
      const sec = Math.random() < 0.35 ? (Math.random() < 0.5 ? SECTOR[c.sector][0] : SECTOR[c.sector][1]) : pick(pool);
      M.events.push({ day, t, code: c.code, txt: sec[0].replace('{n}', c.name), imp: rand(sec[1], sec[2]), fx: sec[3], done: false });
    }
    M.events.sort((a, b) => a.day - b.day || a.t - b.t);
  }
  M.schedule = schedule;
  M.tomorrow = () => M.events.filter((e) => e.day === S.day + 1 && !e.done);
  M.newDay = () => {
    for (const c of CO) { c.prevClose = c.price; c.daily.push(c.price); if (c.daily.length > 40) c.daily.shift(); c.fair *= Math.pow(c.base0 * Math.pow(1.01, S.day) / c.fair, 0.12); }
    M.events = M.events.filter((e) => e.day >= S.day);
    schedule(S.day); schedule(S.day + 1);
  };
  function fire(e) {
    e.done = true;
    const targets = e.code === '*' ? CO : [M.get(e.code)];
    for (const c of targets) {
      const imp = e.code === '*' ? e.imp * rand(0.6, 1.4) : e.imp;
      c.fair *= 1 + imp;
      if (M.isOpen()) c.price *= Math.exp(Math.log(1 + imp) * 0.35);
      c.price = Math.max(100, Math.round(c.price));
    }
    const up = e.imp > 0;
    const n = { d: S.day, t: hhmm(S.time), txt: e.txt, code: e.code, up };
    S.news.unshift(n); if (S.news.length > 60) S.news.length = 60;
    S.unread = (S.unread || 0) + 1;
    if (OPT.news) UI.toast(up ? '📈' : '📉', `<b>[속보]</b> ${esc(e.txt)}<small>${M.isOpen() ? '주가가 움직이고 있어요' : '장이 열리면(09:00) 반영돼요'}</small>`);
    UI.ticker(); UI.phoneDot();
    if (e.code !== '*' && e.fx) WORLD.companyFx(e.code, e.fx);
  }
  function tick() {
    for (const c of CO) {
      c.fair *= Math.exp(gauss() * c.vol * 0.2);
      const gap = Math.log(c.fair / c.price);
      c.price *= Math.exp(gap * 0.18 + gauss() * c.vol * 0.5);
      c.price = Math.max(100, c.price);
      const tickSize = c.price >= 100000 ? 100 : c.price >= 10000 ? 50 : c.price >= 1000 ? 5 : 1;
      c.price = Math.round(c.price / tickSize) * tickSize;
      c.hist.push(c.price); if (c.hist.length > 240) c.hist.shift();
    }
  }
  let lastMin = -1;
  M.update = (gameMin) => {
    // 사건 시간 되면 터뜨리기
    for (const e of M.events) if (!e.done && (e.day < S.day || (e.day === S.day && e.t <= gameMin))) fire(e);
    const open = M.isOpen();
    if (open && !M.open) { for (const c of CO) { c.open0 = c.price; const gap = Math.log(c.fair / c.price); c.price = Math.round(c.price * Math.exp(gap * 0.5)); } UI.toast('🔔', '주식시장이 열렸어요 (09:00 ~ 18:00)'); }
    if (!open && M.open) UI.toast('🔕', '주식시장이 닫혔어요. 내일 09:00에 다시 열려요');
    M.open = open;
    const step = Math.floor(gameMin / 3);
    if (open && step !== lastMin) { if (lastMin >= 0) tick(); lastMin = step; UI.refreshStock(); }
  };
  M.change = (c) => (c.price - c.prevClose) / c.prevClose;
  M.portfolioValue = () => { let v = 0; for (const k in S.portfolio) { const c = M.get(k); if (c) v += S.portfolio[k].q * c.price; } return v; };
  const FEE = 0.0015;
  M.buy = (code, q) => {
    const c = M.get(code); if (!M.isOpen()) return UI.toast('🔕', '장이 닫혀 있어요 (09:00~18:00)');
    q = Math.floor(q); if (q <= 0) return;
    const cost = Math.ceil(c.price * q * (1 + FEE));
    if (cost > S.cash) return UI.toast('❌', '현금이 부족해요');
    const p = S.portfolio[code] || { q: 0, avg: 0 };
    p.avg = (p.avg * p.q + c.price * q) / (p.q + q); p.q += q; S.portfolio[code] = p;
    addMoney(-cost, `${c.name} ${q}주 매수`, '📈');
    WORLD.sfx('buy');
  };
  M.sell = (code, q) => {
    const c = M.get(code); if (!M.isOpen()) return UI.toast('🔕', '장이 닫혀 있어요 (09:00~18:00)');
    const p = S.portfolio[code]; if (!p) return; q = Math.min(Math.floor(q), p.q); if (q <= 0) return;
    const got = Math.floor(c.price * q * (1 - FEE - 0.002));
    const profit = got - p.avg * q; S.stats.stockProfit += profit;
    p.q -= q; if (p.q <= 0) delete S.portfolio[code];
    addMoney(got, `${c.name} ${q}주 매도 (${profit >= 0 ? '+' : ''}${wonShort(profit)})`, profit >= 0 ? '🤑' : '😭');
    if (profit > 0 && profit > 300000) G.fx && G.fx.coins(PLAYER.obj.position.clone().add(V3(0, 2, 0)));
  };
  M.maxBuy = (code) => { const c = M.get(code); return Math.floor(S.cash / (c.price * (1 + FEE))); };
  return M;
})();
