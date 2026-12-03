// ===================== 시작 =====================
(function boot() {
  try { WORLD.init(); } catch (e) { $('loading').textContent = '오류: ' + e.message; throw e; }
  MARKET.init(null);
  G.camera.position.set(60, 90, 160); G.camera.lookAt(0, 30, -40);
  $('loading').classList.add('hidden'); $('intro').classList.remove('hidden');
  if (!hasSave()) $('btnContinue').classList.add('hidden');
  $('btnContinue').onclick = () => WORLD.start(false);
  $('btnNew').onclick = () => { if (hasSave()) UI.confirm('새로 시작하면 저장된 게임이 지워져요. 괜찮아요?', () => { S = newState(); WORLD.start(true); }); else { S = newState(); WORLD.start(true); } };
  // 전체화면
  const fsEl = () => document.fullscreenElement || document.webkitFullscreenElement;
  const toggleFs = () => {
    try {
      if (fsEl()) (document.exitFullscreen || document.webkitExitFullscreen).call(document);
      else { const d = document.documentElement, f = d.requestFullscreen || d.webkitRequestFullscreen; if (f) f.call(d); else UI.toast('📱', '이 기기(아이폰 사파리 등)는 전체화면을 지원하지 않아요. 공유 → 홈 화면에 추가로 열면 꽉 차요'); }
    } catch (e) { UI.toast('⚠️', '전체화면으로 바꿀 수 없어요'); }
  };
  window.toggleFs = toggleFs;
  $('fsBtn').onclick = toggleFs; $('btnFs').onclick = toggleFs;
  const fsIcon = () => { $('fsBtn').textContent = fsEl() ? '🗗' : '⛶'; $('btnFs').textContent = fsEl() ? '🗗 전체화면 끄기' : '⛶ 전체화면'; };
  document.addEventListener('fullscreenchange', fsIcon); document.addEventListener('webkitfullscreenchange', fsIcon);
  WORLD.loop();
})();
