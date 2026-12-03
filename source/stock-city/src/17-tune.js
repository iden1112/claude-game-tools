// ===================== 정비소: 차 색 · 엔진 · 가속 · 핸들링 · 니트로 · 방탄 · 수리 =====================
const TUNE = (() => {
  const T = {};
  const UP = [
    ['eng', '🔧 엔진 (최고 속도)', [300000, 800000, 2000000, 5000000], '단계마다 최고 속도 +12%'],
    ['acc', '⚙️ 변속기 (가속)', [200000, 600000, 1500000], '단계마다 가속 +30%'],
    ['hand', '🛞 서스펜션 (핸들링)', [200000, 500000, 1200000], '단계마다 핸들 꺾임 +22%'],
  ];
  const COLORS = [0xe03131, 0x1c7ed6, 0x2b8a3e, 0xf8d000, 0xf08c00, 0x7048e8, 0xff6bcb, 0x111111, 0xf8f9fa, 0x868e96, 0x0ca678, 0x8a5a32, 0x00e5ff, 0xc8a050];
  T.open = () => {
    const V = PLAYER.vehicle;
    if (!V || V.speed < 20 || !PLAYER.vmesh) return UI.toast('🔧', '자동차를 타고 정비소 안으로 들어와요!');
    const tu = V.tune || (V.tune = {}), m = PLAYER.vmesh;
    const render = () => {
      const lv = (k) => tu[k] || 0;
      $('mBody').innerHTML = `<p>🚗 <b>${V.name}</b> · 현금 <b>${won(S.cash)}</b>${V.world ? ' <span class="pill">길에서 탄 차: 튜닝은 이 차에만 남아요</span>' : ' <span class="pill" style="background:#d3f9d8">내 차: 튜닝이 저장돼요</span>'}</p>
        ${UP.map(([k, n, prices, d]) => { const l = lv(k), max = prices.length, p = prices[l]; return `<div class="row"><div class="grow"><div class="nm">${n} <span class="pill">Lv ${l}/${max}</span></div><div class="sub">${d}</div><div class="bar" style="height:6px"><i style="width:${l / max * 100}%;background:#f08c00"></i></div></div>${l < max ? `<button class="btn gold" data-u="${k}">${won(p)}</button>` : '<span class="pill" style="background:#d3f9d8">최고!</span>'}</div>`; }).join('')}
        <div class="row"><div class="grow"><div class="nm">🔥 니트로</div><div class="sub">Shift를 누르면 파란 불꽃과 함께 1.6배 가속</div></div>${tu.nitro ? '<span class="pill" style="background:#d3f9d8">장착됨</span>' : `<button class="btn gold" data-x="nitro">${won(1000000)}</button>`}</div>
        <div class="row"><div class="grow"><div class="nm">🛡️ 방탄 차체</div><div class="sub">차 안에서 총에 맞을 때 피해가 확 줄어요</div></div>${tu.armor ? '<span class="pill" style="background:#d3f9d8">장착됨</span>' : `<button class="btn gold" data-x="armor">${won(2500000)}</button>`}</div>
        <div class="row"><div class="grow"><div class="nm">🧰 수리 · 타이어 교체</div><div class="sub">펑크 난 타이어 · 깨진 유리 · 찌그러진 차를 고쳐요</div></div><button class="btn" id="fix">${won(20000)}</button></div>
        <div class="nm" style="margin:10px 0 6px;font-weight:800">🎨 도색 (${won(50000)})</div><div style="display:flex;flex-wrap:wrap;gap:6px">${COLORS.map((c) => `<button data-c="${c}" style="width:40px;height:40px;border-radius:10px;border:3px solid ${m.userData.paint === c ? '#ffe066' : '#fff'};background:#${c.toString(16).padStart(6, '0')}"></button>`).join('')}</div>`;
      $('mBody').querySelectorAll('[data-u]').forEach((b) => (b.onclick = () => { const k = b.dataset.u, U = UP.find((u) => u[0] === k); if (!spend(U[2][tu[k] || 0], '정비소 ' + U[1], '🔧')) return; tu[k] = (tu[k] || 0) + 1; fx(); render(); }));
      $('mBody').querySelectorAll('[data-x]').forEach((b) => (b.onclick = () => { const k = b.dataset.x; if (!spend(k === 'nitro' ? 1000000 : 2500000, '정비소 ' + (k === 'nitro' ? '니트로' : '방탄 차체'), '🔧')) return; tu[k] = 1; fx(); render(); }));
      $('fix').onclick = () => { if (!spend(20000, '정비소 수리', '🧰')) return; for (const w of m.userData.wheels) if (w.userData.flat) { w.userData.flat = false; w.scale.set(1, 1, 1); w.position.y += 0.1; } m.children[0].rotation.set(0, 0, 0); const def = NPCS.TYPES[m.userData.type]; if (V.world && def) V.speed = def.speed; if (PLAYER.ownCar) { PLAYER.ownCar.hp = 100; if (PLAYER.ownCar.dmgParts) PLAYER.ownCar.dmgParts = { tires: 0 }; if (PLAYER.ownCar.smoke) { PLAYER.ownCar.smoke.stop(); PLAYER.ownCar.smoke = null; } } fx(); render(); };
      $('mBody').querySelectorAll('[data-c]').forEach((b) => (b.onclick = () => { if (!spend(50000, '정비소 도색', '🎨')) return; const c = +b.dataset.c; NPCS.repaint(m, c); tu.color = c; G.fx.sparkle(PLAYER.obj.position.clone().add(V3(0, 1.5, 0)), { rainbow: true, count: 20 }); render(); }));
    };
    const fx = () => { G.fx.sparkle(PLAYER.obj.position.clone().add(V3(0, 1.5, 0)), { count: 25 }); WORLD.sfx('reload'); };
    UI.openModal('🔧 부릉 정비소 · 튜닝', ''); render();
  };
  return T;
})();
