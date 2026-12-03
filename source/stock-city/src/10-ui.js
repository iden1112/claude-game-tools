// ===================== 화면 UI · 휴대폰 · 컴퓨터 · 미니게임 =====================
const UI = (() => {
  const U = { app: null, stockSel: null, qty: 1 };
  // ---------- 알림 ----------
  U.toast = (icon, html, cls) => {
    const box = $('toasts'); const d = document.createElement('div'); d.className = 'toast ' + (cls || '');
    d.innerHTML = `<span class="ic">${icon}</span><div>${html}</div>`; box.appendChild(d);
    while (box.children.length > 4) box.removeChild(box.firstChild);
    setTimeout(() => { d.style.transition = 'opacity .4s'; d.style.opacity = 0; setTimeout(() => d.remove(), 400); }, 3800);
  };
  U.hud = () => {
    const open = MARKET.isOpen();
    $('clock').innerHTML = `<span>📅 ${S.day}일</span><span>${S.weather === 'rain' ? '🌧️' : '☀️'} ${hhmm(S.time)}</span><span class="mk ${open ? '' : 'off'}">${open ? '장 열림' : '장 마감'}</span>`;
    $('money').textContent = '💵 ' + won(S.cash);
    const pv = MARKET.portfolioValue();
    $('asset').textContent = `주식 ${wonShort(pv)} · 총자산 ${wonShort(S.cash + pv)} / 목표 10억`;
    $('energyTxt').textContent = `${Math.round(S.energy)}/${S.maxEnergy}`; $('energyBar').style.width = (S.energy / S.maxEnergy * 100) + '%';
    $('sTime').textContent = hhmm(S.time);
  };
  U.ticker = () => {
    const items = S.news.slice(0, 6).map((n) => `<b class="${n.up ? 'up' : 'dn'}">${n.up ? '▲' : '▼'}</b> ${esc(n.txt)}`);
    const st = MARKET.co.map((c) => { const ch = MARKET.change(c); return `${c.name} <b class="${ch >= 0 ? 'up' : 'dn'}">${c.price.toLocaleString()} (${ch >= 0 ? '+' : ''}${(ch * 100).toFixed(1)}%)</b>`; });
    $('tickerTxt').innerHTML = '📰 ' + items.concat(st).join(' &nbsp;·&nbsp; ');
  };
  U.phoneDot = () => { $('phoneDot').style.display = S.unread > 0 ? 'block' : 'none'; };
  U.objective = () => {
    const o = $('obj');
    if (G.job) { o.classList.remove('hidden'); $('objT').textContent = G.job.title + ' (휴대폰 알바 앱에서 그만두기)'; $('objD').innerHTML = G.job.text(); return; }
    if (G.waypoint) { o.classList.remove('hidden'); $('objT').textContent = '📍 길 안내'; $('objD').textContent = G.waypoint.name; return; }
    o.classList.add('hidden');
  };
  U.updateArrow = () => {
    const a = $('arrow');
    const t = G.job && G.job.target ? G.job.target() : G.waypoint;
    if (!t || (t.area || 'city') !== G.area) { a.classList.add('hidden'); $('objDist').textContent = ''; return; }
    const p = PLAYER.obj.position, dx = t.x - p.x, dz = t.z - p.z, d = Math.hypot(dx, dz);
    if (G.waypoint && !G.job && d < 4) { G.waypoint = null; U.objective(); U.toast('📍', '도착했어요!'); }
    $('objDist').textContent = d > 3 ? `📍 ${Math.round(d)}m` : '';
    if (d < 3) { a.classList.add('hidden'); return; }
    a.classList.remove('hidden');
    const ang = Math.atan2(dx, dz) - PLAYER.camYaw; // 화면 기준
    a.style.transform = `rotate(${(-ang + Math.PI) * 180 / Math.PI}deg)`;
  };
  // 말풍선
  let bub = null;
  U.bubble = (ch, text) => { bub = { ch, t: 4.5 }; $('bubble').textContent = text; $('bubble').classList.remove('hidden'); };
  U.updateBubble = (dt) => {
    if (!bub) return; bub.t -= dt; const el = $('bubble');
    if (bub.t <= 0) { el.classList.add('hidden'); bub = null; return; }
    const v = bub.ch.position.clone().add(V3(0, 2.3, 0)).project(G.camera);
    if (v.z > 1) { el.classList.add('hidden'); return; }
    el.classList.remove('hidden'); el.style.left = ((v.x + 1) / 2 * innerWidth) + 'px'; el.style.top = ((1 - v.y) / 2 * innerHeight) + 'px';
  };
  // ---------- 모달 ----------
  let onClose = null;
  U.openModal = (title, html, close, cls) => {
    $('mTitle').innerHTML = title; $('mBody').innerHTML = html; $('mBody').className = 'mb ' + (cls || ''); $('modal').className = cls === 'side' ? 'side' : ''; G.modalOpen = true; onClose = close || null;
    try { document.exitPointerLock(); } catch (e) {}
    if (G.phoneOpen) U.togglePhone();
  };
  U.closeModal = () => { if (G.talkOpen) return TALK.close(); if (!G.modalOpen) return; $('modal').classList.add('hidden'); G.modalOpen = false; const f = onClose; onClose = null; f && f(); };
  U.alert = (title, html) => U.openModal(title, html + '<div style="text-align:right;margin-top:12px"><button class="btn" onclick="UI.closeModal()">확인</button></div>');
  U.confirm = (msg, yes) => { U.openModal('확인', `<p style="font-size:15px">${msg}</p><div class="choice"><button class="btn gray" id="cNo">아니요</button><button class="btn" id="cYes">네</button></div>`); $('cNo').onclick = () => U.closeModal(); $('cYes').onclick = () => { U.closeModal(); yes(); }; };
  U.choose = (title, opts) => {
    U.openModal(title, opts.map((o, i) => `<button class="btn" style="display:block;width:100%;margin:6px 0;text-align:left" data-i="${i}">${o.label}</button>`).join(''));
    $('mBody').querySelectorAll('button[data-i]').forEach((b) => (b.onclick = () => { U.closeModal(); opts[+b.dataset.i].fn(); }));
  };
  // ---------- 휴대폰 ----------
  const APPS = [
    ['stock', '주식', '📈', 'linear-gradient(135deg,#ff6b6b,#c92a2a)'], ['news', '뉴스', '📰', 'linear-gradient(135deg,#4dabf7,#1864ab)'], ['wallet', '지갑', '💳', 'linear-gradient(135deg,#ffd43b,#f08c00)'], ['estate', '부동산', '🏠', 'linear-gradient(135deg,#69db7c,#2b8a3e)'],
    ['car', '차량', '🚗', 'linear-gradient(135deg,#adb5bd,#495057)'], ['map', '지도', '🗺️', 'linear-gradient(135deg,#63e6be,#0ca678)'], ['job', '알바', '👷', 'linear-gradient(135deg,#ffa94d,#e8590c)'], ['bag', '가방', '🎒', 'linear-gradient(135deg,#e599f7,#ae3ec9)'], ['friends', '친구', '💕', 'linear-gradient(135deg,#ffa8a8,#e03131)'], ['set', '설정', '⚙️', 'linear-gradient(135deg,#868e96,#343a40)'],
  ];
  U.togglePhone = () => {
    if (G.modalOpen) return;
    G.phoneOpen = !G.phoneOpen; $('phone').classList.toggle('hidden', !G.phoneOpen);
    if (G.phoneOpen) { try { document.exitPointerLock(); } catch (e) {} }
    if (G.phoneOpen) { U.app = null; renderHome(); }
  };
  function renderHome() {
    U.app = null;
    $('appArea').innerHTML = `<div style="padding:18px 16px 4px"><div style="font-size:40px;font-weight:200">${hhmm(S.time)}</div><div style="opacity:.8">${S.day}일차 · 총자산 ${wonShort(S.cash + MARKET.portfolioValue())}</div></div><div id="home">${APPS.map(([id, nm, em, bg]) => `<button class="app" data-a="${id}"><span class="ai" style="background:${bg}">${em}${id === 'news' && S.unread ? `<span class="bd">${S.unread}</span>` : ''}</span>${nm}</button>`).join('')}</div>`;
    $('appArea').querySelectorAll('.app').forEach((b) => (b.onclick = () => U.openApp(b.dataset.a)));
  }
  $('phoneHome').onclick = () => renderHome();
  U.openApp = (id, force) => {
    if (force && !G.phoneOpen) U.togglePhone();
    if (!G.phoneOpen) return;
    U.app = id; const A = $('appArea');
    const hd = (t) => `<div class="hd"><button id="back">‹</button>${t}</div>`;
    if (id === 'stock') A.innerHTML = `<div class="scr">${hd('📈 주식왕 증권')}<div class="sec" id="stockBody"></div></div>`, renderStock();
    else if (id === 'news') { S.unread = 0; U.phoneDot(); A.innerHTML = `<div class="scr">${hd('📰 주식왕 뉴스')}<div class="sec">${S.news.length ? S.news.map((n) => `<div class="row"><div class="grow"><div class="sub">${n.d}일차 ${n.t} ${n.code !== '*' ? '· ' + MARKET.get(n.code).name : '· 시장 전체'}</div><div class="nm" style="font-weight:700">${esc(n.txt)}</div></div><span style="font-size:20px">${n.up ? '📈' : '📉'}</span></div>`).join('') : '<p>아직 뉴스가 없어요</p>'}<p class="sub" style="color:#7a8396">💡 사건이 터진 회사 건물에서 불꽃·연기가 나요. 좋은 뉴스는 오르고, 나쁜 뉴스는 떨어져요. 장 마감 중에 나온 뉴스는 다음날 09:00에 반영돼요.</p></div></div>`; }
    else if (id === 'wallet') {
      const pv = MARKET.portfolioValue();
      A.innerHTML = `<div class="scr">${hd('💳 내 지갑')}<div class="sec"><div class="row" style="flex-direction:column;align-items:flex-start"><div class="sub">총자산</div><div class="big">${won(S.cash + pv)}</div><div class="sub">현금 ${won(S.cash)} · 주식 ${won(pv)}</div><div class="bar" style="width:100%;height:10px"><i style="width:${Math.min(100, (S.cash + pv) / 1e9 * 100)}%;background:linear-gradient(90deg,#ffd43b,#f08c00)"></i></div><div class="sub">스카이 타워(10억)까지 ${Math.min(100, (S.cash + pv) / 1e9 * 100).toFixed(2)}%</div></div>
        <div class="row"><div class="grow"><div class="nm">📊 기록</div><div class="sub">알바로 번 돈 ${won(S.stats.jobPay)} · 주식 실현손익 ${won(S.stats.stockProfit)} · 낚은 물고기 ${S.stats.fish}마리</div></div></div>
        <div class="nm" style="margin:10px 0 6px;font-weight:800">입출금 내역</div>${S.log.slice(0, 40).map((l) => `<div class="row"><div class="grow"><div class="nm" style="font-weight:600">${esc(l.txt)}</div><div class="sub">${l.d}일차 ${l.t}</div></div><b class="${l.amt >= 0 ? 'up' : 'dn'}">${l.amt >= 0 ? '+' : ''}${l.amt.toLocaleString()}</b></div>`).join('')}</div></div>`;
    }
    else if (id === 'estate') renderEstate();
    else if (id === 'car') renderCars();
    else if (id === 'map') renderMap();
    else if (id === 'job') renderJobApp();
    else if (id === 'bag') {
      const ks = Object.keys(S.inv).filter((k) => S.inv[k] > 0);
      A.innerHTML = `<div class="scr">${hd('🎒 가방')}<div class="sec">${ks.length ? ks.map((k) => { const v = TALK.ITEMS[k]; return `<div class="row"><span style="font-size:26px">${v.em}</span><div class="grow"><div class="nm">${k} × ${S.inv[k]}</div><div class="sub">${v.eat ? '먹으면 체력 +' + v.eat : v.gift ? '선물하면 친밀도 +' + v.gift : '긁어 보기!'}</div></div>${v.eat || v.lotto ? `<button class="btn" data-use="${k}">${v.lotto ? '긁기' : '먹기'}</button>` : ''}</div>`; }).join('') : '<p>비어 있어요. 냥이마트에서 물건을 사요!</p>'}${S.fishBag.length ? `<div class="row"><span style="font-size:26px">🐟</span><div class="grow"><div class="nm">물고기 ${S.fishBag.length}마리</div><div class="sub">${S.fishBag.map((f) => f.name).join(', ')}</div></div></div>` : ''}<p class="sub" style="color:#7a8396">시민에게 말을 걸어 「선물 주기」를 하면 친해져요. 부탁받은 물건도 여기 있어야 해요.</p></div></div>`;
      A.querySelectorAll('[data-use]').forEach((b) => (b.onclick = () => { TALK.useItem(b.dataset.use); U.openApp('bag'); }));
    }
    else if (id === 'friends') {
      const list = Object.entries(S.friends).filter(([, f]) => f.f > 0).sort((a, b) => b[1].f - a[1].f);
      A.innerHTML = `<div class="scr">${hd('💕 친구 목록')}<div class="sec">${list.length ? list.map(([id, f]) => `<div class="row"><div class="grow"><div class="nm">${esc(f.name || id)}</div><div class="sub">${f.f >= 10 ? '👑 베프' : f.f >= 5 ? '😊 친구' : '🙂 아는 사이'} · 친밀도 ${f.f}${f.req ? ` · 부탁: ${f.req.item} (${won(f.req.reward)})` : ''}</div></div><span>${'❤️'.repeat(Math.min(5, Math.floor(f.f / 2)))}</span></div>`).join('') : '<p>아직 친구가 없어요. 길에서 시민에게 E로 말을 걸어 봐요!</p>'}<p class="sub" style="color:#7a8396">매일 인사하면 친밀도 +1, 선물·부탁을 들어주면 더 올라요. 친밀도 5: 용돈, 10: 베프 (주식 소문이 더 정확해져요)</p></div></div>`;
    }
    else if (id === 'set') { const sl = (k, label, min, max, step, fmt) => `<div class="row" style="flex-direction:column;align-items:stretch"><div style="display:flex;justify-content:space-between"><b>${label}</b><span id="v_${k}">${fmt(OPT[k])}</span></div><input type="range" min="${min}" max="${max}" step="${step}" value="${OPT[k]}" data-k="${k}" style="width:100%"></div>`;
      const tg = (k, label, desc) => `<div class="row"><div class="grow"><div class="nm">${label}</div><div class="sub">${desc}</div></div><button class="btn ${OPT[k] ? 'green' : 'gray'}" data-t="${k}">${OPT[k] ? '켜짐' : '꺼짐'}</button></div>`;
      A.innerHTML = `<div class="scr">${hd('⚙️ 설정')}<div class="sec">${sl('sens', '🖱️ 마우스 감도', 0.2, 3, 0.1, (v) => (+v).toFixed(1) + '배')}${sl('vol', '🔊 소리 크기', 0, 1, 0.05, (v) => Math.round(v * 100) + '%')}${sl('fov', '👀 시야각 (FOV)', 55, 100, 1, (v) => v + '°')}
        ${tg('news', '📰 주식 속보 알림', '회사에 일이 생기면 화면에 뜨는 알림 (꺼도 뉴스 앱·전광판엔 나와요)')}${tg('bob', '🚶 걸을 때 화면 흔들림', '어지러우면 꺼요')}${tg('invert', '↕️ 마우스 위아래 반전', '')}${tg('shadows', '🌗 그림자', '꺼면 더 빨라져요 (느린 컴퓨터·폰)')}
        <button class="btn" style="width:100%;margin:8px 0" onclick="toggleFs()">⛶ 전체화면 켜기/끄기</button><button class="btn" style="width:100%;margin:8px 0" id="sv">💾 지금 저장하기</button><button class="btn red" style="width:100%" id="nw">🔄 처음부터 새로 시작</button><p class="sub" style="color:#7a8396">자고 일어날 때마다 자동 저장돼요.<br>조작: 화면 클릭 후 마우스로 둘러보기 · WASD 이동 · Shift 달리기 · Space 점프 · 클릭 공격 · 1~5 무기 · R 장전 · E 상호작용(꾹)·말 걸기 · F 차 타기/뺏기 · P 휴대폰 · M 지도 · I 가방 · G 춤</p></div></div>`; $('sv').onclick = () => saveGame(); A.querySelectorAll('input[data-k]').forEach((r) => (r.oninput = () => { OPT[r.dataset.k] = +r.value; const f = { sens: (v) => (+v).toFixed(1) + '배', vol: (v) => Math.round(v * 100) + '%', fov: (v) => v + '°' }[r.dataset.k]; $('v_' + r.dataset.k).textContent = f(r.value); saveOpt(); }));
      A.querySelectorAll('[data-t]').forEach((b) => (b.onclick = () => { const k = b.dataset.t; OPT[k] = !OPT[k]; saveOpt(); if (k === 'shadows') G.renderer.shadowMap.enabled = OPT.shadows, G.scene.traverse((o) => o.material && (o.material.needsUpdate = true)); U.openApp('set'); })); $('nw').onclick = () => U.confirm('정말 처음부터 시작할까요? 저장된 게임이 지워져요', () => { try { localStorage.removeItem(SAVE_KEY); } catch (e) {} location.reload(); }); }
    const b = $('back'); if (b) b.onclick = () => (U.app === 'stock' && U.stockSel ? (U.stockSel = null, U.openApp('stock')) : renderHome());
  };
  // ---------- 주식 앱 ----------
  function spark(c) {
    const h = c.hist.slice(-40), mn = Math.min(...h), mx = Math.max(...h), w = 60, hh = 22;
    const pts = h.map((v, i) => `${(i / (h.length - 1) * w).toFixed(1)},${(hh - (v - mn) / (mx - mn || 1) * hh).toFixed(1)}`).join(' ');
    const up = MARKET.change(c) >= 0;
    return `<svg width="${w}" height="${hh}"><polyline points="${pts}" fill="none" stroke="${up ? '#e03131' : '#1c7ed6'}" stroke-width="1.6"/></svg>`;
  }
  function renderStock() {
    const B = $('stockBody'); if (!B) return;
    const open = MARKET.isOpen();
    if (!U.stockSel) {
      const pv = MARKET.portfolioValue();
      B.innerHTML = `<div class="row"><div class="grow"><div class="sub">주문 가능 현금</div><div class="big">${won(S.cash)}</div><div class="sub">보유 주식 평가 ${won(pv)}</div></div><span class="pill" style="background:${open ? '#d3f9d8' : '#eee'}">${open ? '🟢 장 열림' : '⚪ 장 마감 (09~18시)'}</span></div>` +
        MARKET.co.map((c) => { const ch = MARKET.change(c), p = S.portfolio[c.code]; return `<div class="row" data-c="${c.code}" style="cursor:pointer"><span style="font-size:22px">${c.emoji}</span><div class="grow"><div class="nm">${c.name} <span class="pill">${c.sector}</span></div><div class="sub">${p ? `보유 ${p.q}주 · 평단 ${Math.round(p.avg).toLocaleString()} · <b class="${c.price >= p.avg ? 'up' : 'dn'}">${((c.price / p.avg - 1) * 100).toFixed(1)}%</b>` : c.code}</div></div>${spark(c)}<div style="text-align:right"><div class="nm">${c.price.toLocaleString()}</div><div class="${ch > 0 ? 'up' : ch < 0 ? 'dn' : 'fl'}" style="font-size:12px;font-weight:700">${ch >= 0 ? '▲' : '▼'} ${(Math.abs(ch) * 100).toFixed(2)}%</div></div></div>`; }).join('');
      B.querySelectorAll('[data-c]').forEach((r) => (r.onclick = () => { U.stockSel = r.dataset.c; U.qty = 1; renderStock(); }));
      return;
    }
    const c = MARKET.get(U.stockSel), ch = MARKET.change(c), p = S.portfolio[c.code], mb = MARKET.maxBuy(c.code);
    const news = S.news.filter((n) => n.code === c.code).slice(0, 3);
    B.innerHTML = `<div class="row" style="flex-direction:column;align-items:stretch"><div style="display:flex;justify-content:space-between"><div><div class="nm" style="font-size:16px">${c.emoji} ${c.name}</div><div class="sub">${c.sector} · 전일 ${c.prevClose.toLocaleString()}</div></div><div style="text-align:right"><div class="big ${ch >= 0 ? 'up' : 'dn'}">${c.price.toLocaleString()}</div><div class="${ch >= 0 ? 'up' : 'dn'}" style="font-weight:800">${ch >= 0 ? '+' : ''}${(ch * 100).toFixed(2)}%</div></div></div><canvas class="chart" id="chart" width="600" height="300"></canvas><div style="display:flex;gap:6px;margin-top:6px"><button class="btn gray" id="cv0" style="flex:1;padding:4px">최근 흐름</button><button class="btn gray" id="cv1" style="flex:1;padding:4px">일봉 (날짜별)</button></div></div>
      <div class="row" style="flex-direction:column;align-items:stretch">${p ? `<div>보유 <b>${p.q}주</b> · 평단 ${Math.round(p.avg).toLocaleString()} · 평가 ${won(p.q * c.price)} <b class="${c.price >= p.avg ? 'up' : 'dn'}">(${c.price >= p.avg ? '+' : ''}${won((c.price - p.avg) * p.q)})</b></div>` : '<div class="sub">보유하지 않음</div>'}
      <div style="margin-top:8px;font-weight:800">수량: <span class="big" id="qv">${U.qty}</span> 주 <span class="sub">(≈ ${won(U.qty * c.price)})</span></div>
      <div class="qty"><button data-q="-10">-10</button><button data-q="-1">-1</button><button data-q="1">+1</button><button data-q="10">+10</button><button data-q="100">+100</button><button data-q="1000">+1000</button><button data-m="buy">최대 매수(${mb})</button><button data-m="sell">전부(${p ? p.q : 0})</button><button data-m="half">절반</button></div>
      <div class="choice"><button class="btn red" id="buyB" ${open ? '' : 'disabled'}>매수 (사기)</button><button class="btn blue" id="sellB" ${open && p ? '' : 'disabled'}>매도 (팔기)</button></div>${open ? '' : '<div class="sub" style="margin-top:6px">⏰ 장이 닫혀 있어요. 09:00~18:00에 거래할 수 있어요</div>'}</div>
      <div class="nm" style="margin:8px 0 4px;font-weight:800">관련 뉴스</div>${news.length ? news.map((n) => `<div class="row"><div class="grow"><div class="sub">${n.d}일차 ${n.t}</div>${esc(n.txt)}</div>${n.up ? '📈' : '📉'}</div>`).join('') : '<div class="sub">아직 없어요</div>'}`;
    drawChart(c, U.chartMode || 0);
    $('cv0').onclick = () => { U.chartMode = 0; drawChart(c, 0); }; $('cv1').onclick = () => { U.chartMode = 1; drawChart(c, 1); };
    B.querySelectorAll('[data-q]').forEach((b) => (b.onclick = () => { U.qty = Math.max(1, U.qty + +b.dataset.q); renderStock(); }));
    B.querySelectorAll('[data-m]').forEach((b) => (b.onclick = () => { const m = b.dataset.m; U.qty = Math.max(1, m === 'buy' ? mb : m === 'sell' ? (p ? p.q : 1) : Math.floor((p ? p.q : 2) / 2)); renderStock(); }));
    $('buyB').onclick = () => { MARKET.buy(c.code, U.qty); renderStock(); };
    $('sellB').onclick = () => { MARKET.sell(c.code, U.qty); U.qty = 1; renderStock(); };
  }
  function drawChart(c, mode) {
    const cv = $('chart'); if (!cv) return; const g = cv.getContext('2d'), W = cv.width, H = cv.height;
    const h = mode ? c.daily.concat([c.price]) : c.hist.slice(-120);
    g.clearRect(0, 0, W, H); const mn = Math.min(...h), mx = Math.max(...h), pad = 24;
    g.strokeStyle = '#eef1f7'; g.lineWidth = 1; g.font = '18px sans-serif'; g.fillStyle = '#9aa3b5';
    for (let k = 0; k <= 3; k++) { const y = pad + (H - pad * 2) * k / 3; g.beginPath(); g.moveTo(0, y); g.lineTo(W, y); g.stroke(); g.fillText(Math.round(mx - (mx - mn) * k / 3).toLocaleString(), 6, y - 4); }
    const up = h[h.length - 1] >= h[0], col = up ? '#e03131' : '#1c7ed6';
    const X = (i) => i / (h.length - 1) * (W - 10) + 5, Y = (v) => pad + (H - pad * 2) * (1 - (v - mn) / (mx - mn || 1));
    const grd = g.createLinearGradient(0, 0, 0, H); grd.addColorStop(0, up ? 'rgba(224,49,49,.25)' : 'rgba(28,126,214,.25)'); grd.addColorStop(1, 'rgba(255,255,255,0)');
    g.beginPath(); h.forEach((v, i) => (i ? g.lineTo(X(i), Y(v)) : g.moveTo(X(i), Y(v)))); g.lineTo(X(h.length - 1), H); g.lineTo(X(0), H); g.closePath(); g.fillStyle = grd; g.fill();
    g.beginPath(); h.forEach((v, i) => (i ? g.lineTo(X(i), Y(v)) : g.moveTo(X(i), Y(v)))); g.strokeStyle = col; g.lineWidth = 3; g.stroke();
    const p = S.portfolio[c.code]; if (p && p.avg > mn && p.avg < mx) { g.setLineDash([8, 6]); g.strokeStyle = '#f08c00'; g.lineWidth = 2; g.beginPath(); g.moveTo(0, Y(p.avg)); g.lineTo(W, Y(p.avg)); g.stroke(); g.setLineDash([]); g.fillStyle = '#f08c00'; g.fillText('내 평단', W - 80, Y(p.avg) - 6); }
  }
  U.refreshStock = () => { U.hud(); U.ticker(); if (G.phoneOpen && U.app === 'stock') renderStock(); };
  // ---------- 부동산 ----------
  function renderEstate() {
    const A = $('appArea');
    const row = (h) => {
      const own = S.homes.includes(h.id), here = S.home === h.id;
      return `<div class="row"><span style="font-size:28px">${h.emoji}</span><div class="grow"><div class="nm">${h.name}</div><div class="sub">${h.desc}</div><div style="font-weight:800;margin-top:3px">${h.price ? won(h.price) : '무료 (처음 집)'}</div></div><div style="display:flex;flex-direction:column;gap:4px">${own ? (here ? '<span class="pill" style="background:#d3f9d8">🏠 사는 곳</span>' : `<button class="btn green" data-mv="${h.id}">이사</button>`) + (h.price && !here ? `<button class="btn gray" data-sell="${h.id}">팔기</button>` : '') : `<button class="btn" data-buy="${h.id}">구매</button>`}<button class="btn gray" data-go="${h.id}">위치</button></div></div>`;
    };
    const T = HOMES.TOWER;
    A.innerHTML = `<div class="scr"><div class="hd"><button id="back">‹</button>🏠 우리동네 부동산</div><div class="sec"><div class="row" style="background:linear-gradient(135deg,#1a1407,#5a4416);color:#fff"><span style="font-size:32px">🏙️</span><div class="grow"><div class="nm" style="color:#ffd43b">${T.name}</div><div class="sub" style="color:#e8d08a">도시에서 가장 높은 빌딩. 사면 게임 클리어!</div><div style="font-weight:900;font-size:16px">${won(T.price)}</div></div><button class="btn gold" id="buyTower">구매</button></div>${HOMES.list.map(row).join('')}<p class="sub" style="color:#7a8396">집은 산 값의 90%에 다시 팔 수 있어요. 이사하면 그 집에서 자고, 그 집의 가구를 쓸 수 있어요.</p></div></div>`;
    $('back').onclick = renderHome;
    $('buyTower').onclick = () => { if (S.cash < T.price) return U.toast('🏙️', `현금이 ${wonShort(T.price - S.cash)} 부족해요 (주식은 팔아서 현금으로!)`); U.confirm(`정말 ${won(T.price)}로 스카이 타워를 살까요?`, () => { addMoney(-T.price, '스카이 타워 매입', '🏙️'); WORLD.ending(); }); };
    A.querySelectorAll('[data-buy]').forEach((b) => (b.onclick = () => { const h = HOMES.get(b.dataset.buy); if (S.cash < h.price) return U.toast('❌', `${wonShort(h.price - S.cash)} 부족해요`); U.confirm(`${h.name}을(를) ${won(h.price)}에 살까요?`, () => { addMoney(-h.price, h.name + ' 매입', '🏠'); S.homes.push(h.id); S.home = h.id; U.toast('🎉', `내 집 마련! 이제 ${h.name}에서 살아요`); G.fx.confetti(PLAYER.obj.position.clone().add(V3(0, 2, 0))); saveGame(true); renderEstate(); }); }));
    A.querySelectorAll('[data-mv]').forEach((b) => (b.onclick = () => { S.home = b.dataset.mv; U.toast('📦', `${HOMES.get(S.home).name}(으)로 이사했어요`); renderEstate(); }));
    A.querySelectorAll('[data-sell]').forEach((b) => (b.onclick = () => { const h = HOMES.get(b.dataset.sell); U.confirm(`${h.name}을(를) ${won(h.price * 0.9)}에 팔까요?`, () => { S.homes = S.homes.filter((x) => x !== h.id); addMoney(h.price * 0.9, h.name + ' 매도', '🏠'); renderEstate(); }); }));
    A.querySelectorAll('[data-go]').forEach((b) => (b.onclick = () => { const h = HOMES.get(b.dataset.go); U.setWaypoint(CITY.spot[h.spot], h.name); }));
  }
  // ---------- 차량 ----------
  function renderCars() {
    const A = $('appArea');
    A.innerHTML = `<div class="scr"><div class="hd"><button id="back">‹</button>🚗 탈것 마켓</div><div class="sec">${HOMES.vehicles.map((v) => { const own = S.vehicles.includes(v.id); return `<div class="row"><span style="font-size:30px">${v.emoji}</span><div class="grow"><div class="nm">${v.name}</div><div class="sub">${v.desc} · 속도 ${v.speed}</div><div style="font-weight:800">${won(v.price)}</div></div>${own ? (S.vehicle === v.id ? '<span class="pill" style="background:#d3f9d8">타는 중</span>' : `<button class="btn green" data-use="${v.id}">이걸로 타기</button>`) : `<button class="btn" data-buy="${v.id}">구매</button>`}</div>`; }).join('')}<p class="sub" style="color:#7a8396">산 탈것은 바로 내 앞으로 배달돼요. <b>F 키</b>(폰은 「탑승」 버튼)로 타고 내려요. 자동차는 W 가속, A/D 핸들이에요.</p></div></div>`;
    $('back').onclick = renderHome;
    A.querySelectorAll('[data-buy]').forEach((b) => (b.onclick = () => { const v = HOMES.vget(b.dataset.buy); if (S.cash < v.price) return U.toast('❌', `${wonShort(v.price - S.cash)} 부족해요`); U.confirm(`${v.name}을(를) ${won(v.price)}에 살까요?`, () => { addMoney(-v.price, v.name + ' 구매', v.emoji); S.vehicles.push(v.id); S.vehicle = v.id; U.toast(v.emoji, 'F 키로 타요!'); renderCars(); }); }));
    A.querySelectorAll('[data-use]').forEach((b) => (b.onclick = () => { S.vehicle = b.dataset.use; if (PLAYER.vehicle) PLAYER.setVehicle(S.vehicle); renderCars(); }));
  }
  // ---------- 지도 ----------
  U.setWaypoint = (p, name) => { if (!p) return; G.waypoint = { x: p.x, z: p.z, name, area: 'city' }; U.objective(); U.toast('📍', `${name}(으)로 길 안내를 시작해요`); if (G.phoneOpen) U.togglePhone(); };
  function places() {
    const h = HOMES.get(S.home);
    return [['🏠 우리 집', CITY.spot[h.spot]], ['🏪 편의점', CITY.spot.store], ['🍗 번개 치킨', CITY.spot.restaurant], ['🚿 손세차', CITY.spot.carwash.office], ['📦 물류센터', CITY.spot.warehouse], ['🎣 부두', CITY.spot.pier], ['🐟 수산 시장', CITY.spot.fishmarket], ['🏛️ 시청 광장', { x: CITY.zones.plaza.x, z: CITY.zones.plaza.z + 12 }], ['🌳 공원', CITY.zones.park], ['🏙️ 스카이 타워', CITY.spot.tower], ['🏦 은행', CITY.spot.bank], ['🔫 총포사', CITY.spot.gunshop], ['🏥 병원', CITY.spot.hospital], ['🚓 경찰서', CITY.spot.police], ['🚗 자동차 매장', CITY.spot.dealer]];
  }
  function renderMap() {
    const A = $('appArea');
    A.innerHTML = `<div class="scr"><div class="hd"><button id="back">‹</button>🗺️ 지도 · 택시</div><div class="sec"><canvas id="mapc" width="600" height="600" style="width:100%;border-radius:12px;background:#6f9a4e"></canvas><div class="sub" style="margin:6px 0">길 안내를 누르면 화살표가 길을 알려줘요. 택시는 8,000원 (바로 이동)</div>${places().map(([n, p], i) => `<div class="row" style="padding:6px 10px"><div class="grow nm" style="font-weight:700">${n}</div><button class="btn gray" data-w="${i}" style="padding:5px 9px">길 안내</button><button class="btn" data-t="${i}" style="padding:5px 9px">🚕 택시</button></div>`).join('')}</div></div>`;
    $('back').onclick = renderHome;
    const P_ = places();
    A.querySelectorAll('[data-w]').forEach((b) => (b.onclick = () => { const [n, p] = P_[+b.dataset.w]; U.setWaypoint(p, n); }));
    A.querySelectorAll('[data-t]').forEach((b) => (b.onclick = () => { const [n, p] = P_[+b.dataset.t]; if (G.area !== 'city') return U.toast('🚕', '밖으로 나가서 불러요'); if (!spend(8000, '택시 (' + n + ')', '🚕')) return; WORLD.teleport(p.x, p.z + 1.5); WORLD.passTime(10); U.togglePhone(); }));
    drawMap();
  }
  function drawMap() {
    const cv = $('mapc'); if (!cv) return; const g = cv.getContext('2d'), W = 600, sc = W / 860, X = (x) => (x + 430) * sc, Y = (z) => (z + 560) * sc;
    g.fillStyle = '#6f9a4e'; g.fillRect(0, 0, W, W);
    g.fillStyle = '#2f86c8'; g.fillRect(0, Y(234), W, W); g.fillStyle = '#e6d3a0'; g.fillRect(0, Y(202), W, Y(234) - Y(202));
    const hw = CITY.hw; g.strokeStyle = '#34373c'; g.lineWidth = 18 * sc; g.strokeRect(X(hw.x0), Y(hw.z0), (hw.x1 - hw.x0) * sc, (hw.z1 - hw.z0) * sc);
    g.fillStyle = '#3b3e44'; g.fillRect(X(CITY.RX0), Y(CITY.RZ0), (CITY.RX1 - CITY.RX0) * sc, (CITY.RZ1 - CITY.RZ0) * sc);
    for (let i = CITY.I0; i <= CITY.I1; i++) for (let j = CITY.J0; j <= CITY.J1; j++) { const b = CITY.bc(i, j); g.fillStyle = '#b7b5ae'; g.fillRect(X(b.x - 22), Y(b.z - 22), 44 * sc, 44 * sc); }
    g.fillStyle = '#6fae4a'; const pk = CITY.zones.park; g.fillRect(X(pk.x - 21), Y(pk.z - 21), 42 * sc, 42 * sc);
    g.fillStyle = '#8a6a4a'; g.fillRect(X(18), Y(222), 4 * sc, 70 * sc);
    g.font = 'bold 16px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    for (const co of MARKET.co) { const h = CITY.hq[co.code]; g.fillStyle = '#' + co.color.toString(16).padStart(6, '0'); g.fillRect(X(h.x - 13), Y(h.z - 13), 26 * sc, 26 * sc); g.fillText(co.emoji, X(h.x), Y(h.z)); }
    for (const [n, p] of places()) { g.fillText(n.split(' ')[0], X(p.x), Y(p.z - 4)); }
    const pp = PLAYER.obj.position; if (G.area === 'city') { g.save(); g.translate(X(pp.x), Y(pp.z)); g.rotate(-PLAYER.yaw + Math.PI); g.fillStyle = '#ff3b5c'; g.beginPath(); g.moveTo(0, -14); g.lineTo(10, 10); g.lineTo(-10, 10); g.fill(); g.restore(); }
    const t = G.job && G.job.target ? G.job.target() : G.waypoint; if (t) { g.strokeStyle = '#ffe066'; g.lineWidth = 4; g.beginPath(); g.arc(X(t.x), Y(t.z), 12, 0, 7); g.stroke(); }
  }
  // ---------- 알바 앱 ----------
  function renderJobApp() {
    const A = $('appArea');
    const hired = JOBS.order.filter((id) => S.hired[id]);
    A.innerHTML = `<div class="scr"><div class="hd"><button id="back">‹</button>👷 내 알바</div><div class="sec">${G.job ? `<div class="row" style="background:#fff3bf"><div class="grow"><div class="nm">지금: ${G.job.title}</div><div class="sub">${G.job.text()}</div></div><button class="btn red" id="quit">그만두기</button></div>` : ''}${hired.length ? hired.map((id) => { const d = JOBS.defs[id]; return `<div class="row"><span style="font-size:28px">${d.emoji}</span><div class="grow"><div class="nm">${d.name}</div><div class="sub">${JOBS.todayText(id)}</div><div class="sub">⏰ ${d.hours[0]}~${d.hours[1]}시 · 💵 ${won(JOBS.payFor(id))} · 경력 ${S.exp[id] || 0}회 · ${S.doneToday[id] ? '✅ 오늘 완료' : '⬜ 오늘 아직'}</div></div><button class="btn gray" data-go="${id}">길 안내</button></div>`; }).join('') : '<div class="row"><div class="grow">아직 합격한 알바가 없어요.<br><b>집에 있는 컴퓨터</b>로 「알바천국」에 들어가서 지원하세요!</div></div>'}<div class="row"><span style="font-size:28px">🎣</span><div class="grow"><div class="nm">낚시 (자유 부업)</div><div class="sub">부두 끝에서 낚시 → 수산 시장에 팔기. 낚싯대 ${S.hasRod ? '있음 ✅' : '없음 (수산 시장 30,000원)'} · 가방 ${S.fishBag.length}/10</div></div><button class="btn gray" id="goFish">길 안내</button></div></div></div>`;
    $('back').onclick = renderHome;
    if ($('quit')) $('quit').onclick = () => U.confirm('알바를 그만둘까요? 오늘 급여를 받지 못해요', () => { JOBS.quit(); renderJobApp(); });
    $('goFish').onclick = () => U.setWaypoint(CITY.spot.pier, '부두 낚시터');
    A.querySelectorAll('[data-go]').forEach((b) => (b.onclick = () => U.setWaypoint(JOBS.startSpot(b.dataset.go), JOBS.defs[b.dataset.go].name)));
  }
  // ---------- 집 컴퓨터 ----------
  U.openComputer = () => {
    const render = (tab) => {
      const jobs = JOBS.order.map((id) => { const d = JOBS.defs[id], h = S.hired[id]; return `<div class="job"><span class="em">${d.emoji}</span><div style="flex:1"><div style="font-weight:900;font-size:16px">${d.name} <span class="pill">${d.where}</span></div><div style="font-size:13px;color:#556;margin:3px 0">${d.desc}</div><div style="font-size:12px;color:#7a8396">⏰ ${d.hours[0]}:00~${d.hours[1]}:00 · 💵 1회 ${won(JOBS.payFor(id))} (경력 쌓이면 ↑) · ⚡ 체력 ${d.energy}</div><div style="font-size:12px;color:#e8590c;font-weight:700">${JOBS.todayText(id)}</div></div>${h ? `<div style="display:flex;flex-direction:column;gap:4px"><span class="pill" style="background:#d3f9d8">✅ 합격</span><button class="btn gray" data-quit="${id}" style="padding:4px 8px;font-size:11px">그만두기</button></div>` : `<button class="btn gold" data-apply="${id}">지원하기</button>`}</div>`; }).join('');
      $('mBody').innerHTML = `<div class="pcwin"><div style="display:flex;background:#e9ecef"><button class="btn ${tab === 'job' ? 'gold' : 'gray'}" data-tab="job" style="border-radius:0">🔎 알바천국</button><button class="btn ${tab === 'stock' ? 'red' : 'gray'}" data-tab="stock" style="border-radius:0">📈 주식 (HTS)</button><button class="btn ${tab === 'news' ? 'blue' : 'gray'}" data-tab="news" style="border-radius:0">📰 뉴스</button></div>` +
        (tab === 'job' ? `<div class="tb">🔎 알바천국 · 오늘의 채용 공고</div>${jobs}<div style="padding:10px 14px;font-size:12px;color:#7a8396">합격하면 근무지에 가서 E로 시작해요. 일이 끝나면 휴대폰으로 급여가 바로 들어와요! (알바마다 하루 1번)</div>` :
          tab === 'stock' ? `<div class="tb" style="background:#c92a2a">📈 주식왕 HTS</div><div style="padding:10px"><table style="width:100%;border-collapse:collapse;font-size:14px">${MARKET.co.map((c) => { const ch = MARKET.change(c), p = S.portfolio[c.code]; return `<tr style="border-bottom:1px solid #eee"><td style="padding:6px">${c.emoji} <b>${c.name}</b></td><td>${spark(c)}</td><td style="text-align:right"><b>${c.price.toLocaleString()}</b></td><td style="text-align:right" class="${ch >= 0 ? 'up' : 'dn'}">${ch >= 0 ? '+' : ''}${(ch * 100).toFixed(2)}%</td><td style="text-align:right;color:#556">${p ? p.q + '주' : '-'}</td></tr>`; }).join('')}</table><button class="btn" style="margin-top:10px;width:100%" id="openPhoneStock">휴대폰 주식 앱으로 사고팔기</button></div>` :
            `<div class="tb" style="background:#1864ab">📰 뉴스</div><div style="padding:10px">${S.news.slice(0, 15).map((n) => `<div style="padding:6px;border-bottom:1px solid #eee">${n.up ? '📈' : '📉'} <span style="color:#7a8396;font-size:12px">${n.d}일차 ${n.t}</span> ${esc(n.txt)}</div>`).join('') || '아직 뉴스가 없어요'}</div>`) + '</div>';
      $('mBody').querySelectorAll('[data-tab]').forEach((b) => (b.onclick = () => render(b.dataset.tab)));
      $('mBody').querySelectorAll('[data-apply]').forEach((b) => (b.onclick = () => { const id = b.dataset.apply; S.hired[id] = true; WORLD.passTime(20); U.toast('📩', `<b>${JOBS.defs[id].name} 합격!</b><small>문자: "내일부터, 아니 오늘부터 나오세요~" (${JOBS.defs[id].where})</small>`); render('job'); }));
      $('mBody').querySelectorAll('[data-quit]').forEach((b) => (b.onclick = () => { delete S.hired[b.dataset.quit]; render('job'); }));
      const ops = $('openPhoneStock'); if (ops) ops.onclick = () => { U.closeModal(); U.openApp('stock', true); };
    };
    U.openModal('🖥️ 내 컴퓨터', '', null, 'pc'); render('job');
  };
  // ---------- 편의점 계산 ----------
  U.checkout = (cust, sale, done) => {
    const items = cust.items.map((g) => ({ nm: g[0], em: g[1], pr: g[2], scanned: false }));
    if (sale && items.length) { const f = items[0]; items.push({ nm: f.nm + ' (1+1)', em: f.em, pr: 0, scanned: false }); }
    let stage = 'scan';
    const total = () => items.reduce((a, it) => a + it.pr, 0);
    const render = () => {
      const tot = total();
      if (stage === 'scan') {
        $('mBody').innerHTML = `<p>손님이 내려놓은 물건을 하나씩 눌러 <b>바코드를 찍어요</b> 📟</p><div class="items">${items.map((it, i) => `<button class="item ${it.scanned ? 'done' : ''}" data-i="${i}">${it.em}<small>${it.nm}</small><small>${it.pr ? won(it.pr) : '증정'}</small></button>`).join('')}</div><div class="big">합계: ${won(items.filter((i) => i.scanned).reduce((a, i) => a + i.pr, 0))}</div>`;
        $('mBody').querySelectorAll('[data-i]').forEach((b) => (b.onclick = () => { const it = items[+b.dataset.i]; if (it.scanned) return; it.scanned = true; WORLD.sfx('beep'); if (items.every((x) => x.scanned)) stage = 'pay'; render(); }));
      } else {
        const paid = tot <= 1000 ? 1000 : tot <= 5000 ? (Math.random() < 0.5 ? 5000 : 10000) : tot <= 10000 ? 10000 : tot <= 50000 ? 50000 : Math.ceil(tot / 10000) * 10000;
        const ch = paid - tot; const opts = [ch, ch + pick([100, 500, 1000]), Math.max(0, ch - pick([100, 500, 1000]))].filter((v, i, a) => a.indexOf(v) === i);
        while (opts.length < 3) opts.push(ch + 1000 * opts.length);
        opts.sort(() => Math.random() - 0.5);
        $('mBody').innerHTML = `<div class="big">합계 ${won(tot)}</div><p style="font-size:16px">손님이 <b>${won(paid)}</b>을(를) 냈어요 💵<br>거스름돈은 얼마일까요?</p><div class="choice">${opts.map((v) => `<button class="btn" data-v="${v}">${won(v)}</button>`).join('')}</div>`;
        $('mBody').querySelectorAll('[data-v]').forEach((b) => (b.onclick = () => { const ok = +b.dataset.v === ch; WORLD.sfx(ok ? 'pay' : 'break'); U.closeModal(); done(ok, ok ? 500 : -1000); }));
      }
    };
    U.openModal('🏪 계산대', '', null); render();
  };
  // ---------- 낚시 ----------
  U.fishing = (fish, done) => {
    U.openModal('🎣 낚시', `<div style="text-align:center"><p id="fMsg" style="font-size:18px;font-weight:800">찌를 바라보는 중… 🎏</p><div id="fishUI" class="hidden"><div id="fishZone"></div><div id="fishIcon">🐟</div><div id="fishProg"></div></div><button class="btn gold" id="fBtn" style="margin-top:12px;width:220px;font-size:18px">기다리는 중…</button><p class="sub" style="color:#7a8396">입질(!)이 오면 바로 누르기 → 버튼(스페이스)을 누르고 있으면 초록 칸이 올라가요. 물고기를 칸 안에 두세요!</p></div>`, () => { cancelAnimationFrame(raf); removeEventListener('keydown', kd); removeEventListener('keyup', ku); if (!finished) done(false); });
    let stage = 'wait', t = rand(1.5, 4.2), raf = 0, hold = false, finished = false, zone = 0.3, zv = 0, fy = 0.5, fv = 0, fT = 0, prog = 0.3, last = performance.now();
    const zh = 0.32 - fish.diff * 0.14;
    const btn = $('fBtn');
    const press = () => { if (stage === 'bite') { stage = 'reel'; $('fishUI').classList.remove('hidden'); $('fMsg').textContent = `${fish.price >= 100000 ? '엄청 무거워요!!' : '걸렸다!'} 놓치지 마요!`; btn.textContent = '꾹 눌러 감기'; } hold = true; };
    const kd = (e) => { if (e.code === 'Space') { e.preventDefault(); if (!e.repeat) press(); } }, ku = (e) => { if (e.code === 'Space') hold = false; };
    addEventListener('keydown', kd); addEventListener('keyup', ku);
    btn.onpointerdown = (e) => { e.preventDefault(); press(); }; btn.onpointerup = () => (hold = false); btn.onpointerleave = () => (hold = false);
    const end = (ok) => { finished = true; U.closeModal(); done(ok); };
    const loop = (now) => {
      const dt = Math.min(0.05, (now - last) / 1000); last = now;
      if (stage === 'wait') { t -= dt; if (t <= 0) { stage = 'bite'; t = 1.1; $('fMsg').innerHTML = '<span style="font-size:40px">❗</span> 입질!!'; btn.textContent = '지금 누르기!'; WORLD.sfx('beep'); } }
      else if (stage === 'bite') { t -= dt; if (t <= 0) { $('fMsg').textContent = '너무 늦었어요…'; return setTimeout(() => end(false), 600); } }
      else if (stage === 'reel') {
        zv += (hold ? 2.6 : -2.2) * dt; zv *= 0.92; zone = clamp(zone + zv * dt * 2.2, 0, 1 - zh); if (zone <= 0 || zone >= 1 - zh) zv = 0;
        fT -= dt; if (fT <= 0) { fT = rand(0.3, 1.2) / (0.5 + fish.diff); fv = rand(-1, 1) * (0.3 + fish.diff * 0.9); }
        fy = clamp(fy + fv * dt, 0.02, 0.98); if (fy <= 0.02 || fy >= 0.98) fv *= -1;
        const inZ = fy >= zone && fy <= zone + zh; prog = clamp(prog + (inZ ? 0.28 : -0.2 - fish.diff * 0.08) * dt, 0, 1);
        const H = 260; $('fishZone').style.bottom = zone * H + 'px'; $('fishZone').style.height = zh * H + 'px'; $('fishIcon').style.bottom = (fy * H - 14) + 'px'; $('fishProg').style.height = prog * 100 + '%';
        $('fishIcon').textContent = fish.emoji;
        if (prog >= 1) return end(true); if (prog <= 0) return end(false);
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
  };
  // ---------- 러닝머신 연타 ----------
  U.miniTap = (title, desc, need, secs, done) => {
    let n = 0, t = secs, on = false, raf, last = performance.now(), fin = false;
    U.openModal(title, `<div style="text-align:center"><p>${desc}</p><div class="big" id="tapN">0 / ${need}</div><div class="bar" style="height:14px"><i id="tapBar" style="width:0"></i></div><p id="tapT" style="font-size:20px;font-weight:800">${secs}초</p><button class="btn gold" id="tapB" style="width:240px;font-size:20px;padding:18px">🏃 달려!</button></div>`, () => { cancelAnimationFrame(raf); removeEventListener('keydown', kd); if (!fin) { fin = true; done(n >= need, n); } });
    const hit = () => { on = true; n++; $('tapN').textContent = `${n} / ${need}`; $('tapBar').style.width = Math.min(100, n / need * 100) + '%'; };
    const kd = (e) => { if (e.code === 'Space') { e.preventDefault(); if (!e.repeat) hit(); } };
    addEventListener('keydown', kd); $('tapB').onpointerdown = (e) => { e.preventDefault(); hit(); };
    const loop = (now) => { const dt = (now - last) / 1000; last = now; if (on) t -= dt; $('tapT').textContent = Math.max(0, t).toFixed(1) + '초'; if (t <= 0) { fin = true; U.closeModal(); done(n >= need, n); return; } raf = requestAnimationFrame(loop); };
    raf = requestAnimationFrame(loop);
  };
  // ---------- 두더지 ----------
  U.whack = (done) => {
    let score = 0, t = 20, raf, last = performance.now(), fin = false, holes = Array(9).fill(0);
    U.openModal('🐹 두더지 잡기', `<div style="text-align:center"><div class="big">점수 <span id="wS">0</span> · <span id="wT">20</span>초</div><div id="wG" style="display:grid;grid-template-columns:repeat(3,90px);gap:10px;justify-content:center;margin:12px 0">${holes.map((_, i) => `<button data-h="${i}" style="height:90px;border-radius:50%;border:none;background:#6b4a2a;font-size:44px"></button>`).join('')}</div></div>`, () => { cancelAnimationFrame(raf); if (!fin) { fin = true; done(score); } });
    const bs = $('wG').querySelectorAll('button');
    bs.forEach((b) => (b.onpointerdown = () => { const i = +b.dataset.h; if (holes[i] > 0) { holes[i] = 0; score++; $('wS').textContent = score; WORLD.sfx('pick'); } }));
    let spawn = 0;
    const loop = (now) => {
      const dt = (now - last) / 1000; last = now; t -= dt; spawn -= dt;
      if (spawn <= 0) { spawn = rand(0.35, 0.8); holes[randi(0, 8)] = rand(0.6, 1.1); }
      holes.forEach((h, i) => { if (h > 0) holes[i] = Math.max(0, h - dt); bs[i].textContent = holes[i] > 0 ? '🐹' : ''; });
      $('wT').textContent = Math.max(0, Math.ceil(t));
      if (t <= 0) { fin = true; U.closeModal(); done(score); return; }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
  };
  $('mClose').onclick = () => U.closeModal();
  $('phoneBtn').onclick = () => U.togglePhone();
  $('setBtn').onclick = () => { if (G.modalOpen) return; U.openApp('set', true); };
  $('phoneX').onclick = () => G.phoneOpen && U.togglePhone();
  return U;
})();
