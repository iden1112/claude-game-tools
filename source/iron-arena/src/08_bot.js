// ================= 봇 (방장 컴퓨터가 움직여요) =================
const BOT_NAMES = ['아서', '랜슬롯', '가웨인', '퍼시벌', '트리스탄', '갤러해드', '모드레드', '베디비어', '케이', '보스'];
const BOT_SKILL = [ // 쉬움 · 보통 · 어려움
  { parry: 0.08, block: 0.25, react: 0.45, atkGap: [0.9, 1.8], dash: 0.05, aim: 0.35 },
  { parry: 0.25, block: 0.38, react: 0.3, atkGap: [0.5, 1.2], dash: 0.12, aim: 0.15 },
  { parry: 0.48, block: 0.35, react: 0.18, atkGap: [0.3, 0.8], dash: 0.2, aim: 0.05 },
];
const _bw = V3();
function botSkill(b) { return BOT_SKILL[b.diff != null ? b.diff : 1]; }
// 누가 휘두르기 시작했을 때: 그 공격을 받을 봇이 막을지·패링할지 정해요
function botsSeeSwing(A) {
  const sw = A.swing; if (!sw) return;
  const hitAt = sw.t0 + W(sw.wid).wu + RELEASE_T * 0.5;
  for (const b of G.actors.values()) {
    if (!b.bot || !b.isLocal || !b.alive || !enemies(A, b)) continue;
    if (!inReach(A, b, sw.wid, sw.dir, 0.8)) continue;
    const S = botSkill(b), r = Math.random(), leadMin = 0.08;
    const room = W(sw.wid).wu - S.react; // 반응할 시간이 있어야 해요
    if (room < 0.05) continue;
    if (r < S.parry) b.plan = { type: 'parry', at: hitAt - rand(leadMin, Math.min(0.32, room)), att: A.id };
    else if (r < S.parry + S.block) b.plan = { type: 'block', from: sw.t0 + S.react, until: hitAt + 0.2 };
    else if (r < S.parry + S.block + S.dash) b.plan = { type: 'dash', at: sw.t0 + S.react + 0.05, att: A.id };
  }
}
function botThink(b, dt) {
  const t = now(), S = botSkill(b);
  _bw.set(0, 0, 0);
  if (!b.alive || G.phase !== 'fight') { b.blocking = false; driveActor(b, _bw, false, false, dt); return; }
  // 목표 찾기
  if (!b.target || !b.target.alive || t > (b.retarget || 0)) {
    let best = null, bd = 1e9;
    for (const o of G.actors.values()) if (o.alive && enemies(b, o)) { const d = o.pos.distanceTo(b.pos) + (o === b.target ? -3 : 0); if (d < bd) { bd = d; best = o; } }
    b.target = best; b.retarget = t + rand(1, 2.5);
  }
  const T = b.target;
  // 계획 실행 (패링·방어·대쉬)
  b.blocking = false;
  const pl = b.plan;
  if (pl) {
    if (pl.type === 'parry' && t >= pl.at) { const A = G.actors.get(pl.att); if (A && A.swing && !A.swing.cancel) tryParry(b, A); b.plan = null; }
    else if (pl.type === 'block') { if (t >= pl.from && t <= pl.until && !b.busy(t)) b.blocking = true; if (t > pl.until) b.plan = null; }
    else if (pl.type === 'dash' && t >= pl.at) { const A = G.actors.get(pl.att); if (A) { const d = V3(b.pos.x - A.pos.x, 0, b.pos.z - A.pos.z).normalize(); d.applyAxisAngle(V3(0, 1, 0), rand(-0.6, 0.6)); tryDash(b, d); } b.plan = null; }
  }
  if (!T) { driveActor(b, _bw, false, false, dt); return; }
  const dx = T.pos.x - b.pos.x, dz = T.pos.z - b.pos.z, dist = Math.hypot(dx, dz);
  // 바라보기
  const want = Math.atan2(dx, dz) + (b.aimErr || 0);
  if (t > (b.aimT || 0)) { b.aimErr = rand(-S.aim, S.aim); b.aimT = t + rand(0.3, 0.8); }
  const turn = b.stunUntil > t ? 0 : 7 * dt;
  b.yaw += clamp(angDiff(b.yaw, want), -turn, turn);
  // 거리 유지 + 옆걸음
  const w = b.w, keep = w.range * 0.78;
  if (t > (b.strafeT || 0)) { b.strafe = Math.random() < 0.5 ? -1 : 1; if (Math.random() < 0.3) b.strafe = 0; b.strafeT = t + rand(0.8, 2); }
  const fx_ = dx / (dist || 1), fz_ = dz / (dist || 1);
  let mv = dist > keep + 0.4 ? 1 : dist < keep - 0.6 ? -0.7 : 0;
  _bw.set(fx_ * mv - fz_ * b.strafe * 0.6, 0, fz_ * mv + fx_ * b.strafe * 0.6);
  // 막혔으면 돌아가기
  if (b.detourUntil > t) _bw.copy(b.detour);
  else if (_bw.lengthSq() > 0.1 && b.speedNow < 0.4) { b.stuckT = (b.stuckT || 0) + dt; if (b.stuckT > 0.5) { b.stuckT = 0; b.detour = V3(-fz_, 0, fx_).multiplyScalar(Math.random() < 0.5 ? 1 : -1); b.detourUntil = t + rand(0.6, 1.2); b.jumpNow = true; } }
  else b.stuckT = 0;
  if (_bw.lengthSq() > 1) _bw.normalize();
  const run = dist > 7 && b.stamina > 40;
  // 회복약
  if (b.hp < 45 && b.healLeft > 0 && (dist > 4.5 || Math.random() < 0.004)) tryHeal(b);
  // 공격
  if (!b.blocking && !pl && dist < w.range + 0.25 && t > (b.atkT || 0) && !b.busy(t) && !b.exhausted && b.stamina > 15) {
    const ang = Math.abs(angDiff(b.yaw, Math.atan2(dx, dz)));
    if (ang < 0.5) { const mv2 = w.moves; tryAttack(b, mv2[(Math.random() * mv2.length) | 0]); b.atkT = t + w.wu + w.rec + rand(...S.atkGap); }
  }
  const jump = !!b.jumpNow; b.jumpNow = false;
  driveActor(b, _bw, run, jump, dt);
}
