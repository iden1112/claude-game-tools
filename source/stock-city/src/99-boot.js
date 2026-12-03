// ===================== 시작 =====================
(function boot() {
  try { WORLD.init(); } catch (e) { $('loading').textContent = '오류: ' + e.message; throw e; }
  MARKET.init(null);
  G.camera.position.set(60, 90, 160); G.camera.lookAt(0, 30, -40);
  $('loading').classList.add('hidden'); $('intro').classList.remove('hidden');
  if (!hasSave()) $('btnContinue').classList.add('hidden');
  $('btnContinue').onclick = () => WORLD.start(false);
  $('btnNew').onclick = () => { if (hasSave()) UI.confirm('새로 시작하면 저장된 게임이 지워져요. 괜찮아요?', () => { S = newState(); WORLD.start(true); }); else { S = newState(); WORLD.start(true); } };
  WORLD.loop();
})();
