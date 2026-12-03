// ================= 시작 · 매 프레임 =================
buildMap('castle');
let lastT = now(), menuA = 0;
const _focus = V3();
function frame() {
  requestAnimationFrame(frame);
  const t = now(); const dt = Math.min(0.05, t - lastT); lastT = t;
  if (PLAY(G.phase)) {
    if (G.phase === 'prep' && t >= G.prepEnd) startFight();
    updateMe(dt);
    for (const a of G.actors.values()) {
      if (a === G.me) continue;
      if (a.isLocal && a.bot) botThink(a, dt);
      else if (!a.isLocal) remoteFollow(a, dt);
    }
    updateCombat(dt);
    for (const a of G.actors.values()) updateActorVisual(a, dt, t);
    updateCamera(dt); updateHUD(dt); hostTick();
    const f = G.me || [...G.actors.values()][0]; if (f) _focus.copy(f.pos);
  } else {
    // 메뉴 배경: 맵을 천천히 돌며 보기
    menuA += dt * 0.06;
    camera.position.set(Math.cos(menuA) * 26, 11, Math.sin(menuA) * 26); camera.lookAt(0, 2, 0); _focus.set(0, 0, 0);
  }
  netTick();
  placeSun(_focus);
  if (FX) { try { FX.update(dt, camera); } catch (e) {} }
  renderer.render(scene, camera);
  fpsTick(t);
}
setInterval(() => { if (document.hidden) netTick(); }, 300);
requestAnimationFrame(frame);
window.__G = G;
