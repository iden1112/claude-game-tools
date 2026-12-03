// ================= 전투: 공격 · 맞힘 · 방어 · 패링 · 회복 =================
// 맞았는지는 '맞는 쪽' 컴퓨터가 정해요 (내가 F 를 누른 순간이 정확히 반영되게).
const ATK_COST = { heavy: 12, medium: 8, light: 5 };
const DIR_MULT = { L: 1, R: 1, O: 1.12, S: 0.92 };
const DIR_ARC = { L: 1.25, R: 1.25, O: 0.6, S: 0.36 }; // 맞힐 수 있는 좌우 각도(라디안)
let swingSeq = 0;
const enemies = (a, b) => a !== b && (G.mode !== 'team' || a.team !== b.team);

function tryAttack(a, want) {
  const t = now(), w = a.w;
  if (G.phase !== 'fight' || !a.alive || a.busy(t)) return false;
  if (a.exhausted) { if (a === G.me) popup('스태미나가 없어서 공격할 수 없어요', '#ffb070'); return false; }
  let dir = want && w.moves.includes(want) ? want : null;
  if (!dir) {
    const side = w.moves.replace(/[OS]/g, '');
    if (side.length) { a.lastSide = a.lastSide === 'L' ? 'R' : 'L'; dir = side.includes(a.lastSide) ? a.lastSide : side[0]; }
    else dir = w.moves[0];
  }
  a.stamina -= ATK_COST[w.c]; a.runT = t; if (a.stamina <= 0) { a.stamina = 0; a.exhausted = true; }
  a.blocking = false;
  emit({ t: 'sw', id: a.id, sid: a.id + '.' + (++swingSeq), dir });
  return true;
}
function onSwing(m) {
  const a = G.actors.get(m.id); if (!a || !a.alive) return;
  a.swing = { dir: m.dir, t0: now(), sid: m.sid, done: false, cancel: false, sound: false, wid: a.wid };
  a.blocking = false;
  if (G.isHost) botsSeeSwing(a);
}
function cancelSwing(a) { if (a.swing) a.swing.cancel = true; }

// 맞는 범위 안인지
const _v1 = V3(), _v2 = V3(), _v3 = V3();
function inReach(A, V, wid, dir, extra = 0) {
  const w = W(wid);
  const dx = V.pos.x - A.pos.x, dz = V.pos.z - A.pos.z, dist = Math.hypot(dx, dz);
  if (Math.abs(V.pos.y - A.pos.y) > 1.7) return false;
  if (dist > w.range + RADIUS + 0.1 + extra) return false;
  if (dist > 0.35) { const ang = Math.abs(angDiff(A.yaw, Math.atan2(dx, dz))); if (ang > DIR_ARC[dir] + extra * 0.4) return false; }
  return true;
}
function checkHit(A, sw, V) {
  if (!V.alive || !enemies(A, V)) return false;
  if (!inReach(A, V, sw.wid, sw.dir)) return false;
  if (lineBlocked(A.chest(_v1), V.chest(_v2))) return false;
  return true;
}
function resolveHit(A, sw, V) {
  const t = now(), w = W(sw.wid), vw = V.w;
  // 패링?
  if (V.parry && V.parry.att === A.id && t - V.parry.t <= PARRY_WIN + 0.06) {
    V.parry = null; V.lockUntil = 0;
    emit({ t: 'par', a: A.id, v: V.id, sid: sw.sid, dmg: CLASS_INFO[vw.c].parryDmg });
    return;
  }
  let dmg = w.dmg * DIR_MULT[sw.dir] * rand(0.95, 1.05), bl = false;
  if (V.blocking && V.stunUntil < t) {
    const toA = Math.atan2(A.pos.x - V.pos.x, A.pos.z - V.pos.z);
    if (Math.abs(angDiff(V.yaw, toA)) < 1.6) { bl = true; dmg *= 1 - vw.block * (1 - w.pierce); }
  }
  dmg = Math.max(1, Math.round(dmg));
  const hp = Math.max(0, V.hp - dmg);
  const fl = !bl && !CLASS_INFO[vw.c].armor;
  emit({ t: 'hit', a: A.id, v: V.id, sid: sw.sid, dmg, bl: bl ? 1 : 0, fl: fl ? 1 : 0, hp, dir: sw.dir });
  if (hp <= 0) emit({ t: 'died', id: V.id, by: A.id });
}
// 매 프레임: 휘두르는 순간이 오면, 내가 맡은 캐릭터(나·봇)가 맞았는지 검사
function updateCombat(dt) {
  const t = now();
  for (const A of G.actors.values()) {
    const sw = A.swing; if (!sw) continue;
    const w = W(sw.wid), el = t - sw.t0;
    if (sw.cancel) { if (el > 0.1) A.swing = null; continue; }
    if (!sw.sound && el >= w.wu) { sw.sound = true; AU.swing(A.pos, w.c === 'heavy'); }
    if (!sw.done && el >= w.wu + RELEASE_T * 0.5) {
      sw.done = true;
      if (A.alive) for (const V of G.actors.values()) if (V.isLocal && checkHit(A, sw, V)) resolveHit(A, sw, V);
    }
    if (el > w.wu + RELEASE_T + w.rec) A.swing = null;
  }
  // 내가 맡은 캐릭터: 패링 시간이 지나면 실패, 회복약 효과
  for (const a of G.actors.values()) {
    if (!a.isLocal) continue;
    if (a.parry && t - a.parry.t > PARRY_WIN + 0.1) a.parry = null;
    if (a.drinkUntil > t && a.alive && a.healGiven < 30) { const add = Math.min(30 - a.healGiven, 30 / 1.2 * dt); a.healGiven += add; a.hp = Math.min(100, a.hp + add); }
  }
}

// ---------- 맞았을 때 (모든 컴퓨터) ----------
function onHit(m) {
  const A = G.actors.get(m.a), V = G.actors.get(m.v); if (!V) return;
  const t = now();
  V.hp = m.hp;
  if (V.drinkUntil > t) V.drinkUntil = 0;
  if (m.fl) { cancelSwing(V); V.flinchUntil = t + 0.32; }
  const p = V.chest(V3());
  if (m.bl) { sparks(p, 12); AU.clang(p, false); fx.text(p.clone().add(V3(0, 0.6, 0)), '방어', { color: '#cfd8e0', size: 0.4 }); }
  else { blood(p, 10); fx.hit(p, { size: 0.3, color: 0xffe0c0 }); AU.thud(p, A && A.w.c === 'heavy'); }
  if (A && A === G.me) { hitMarker(m.hp <= 0); if (SETTINGS.dmgNum) fx.text(p.clone().add(V3(rand(-0.3, 0.3), 0.7, 0)), String(m.dmg), { color: m.bl ? '#aab8c8' : '#ffd24a', size: 0.5 }); }
  if (V === G.me) { hurtFlash(m.bl ? 0.35 : 0.8); if (A) hurtDir(A); camShake(m.bl ? 0.08 : 0.18); }
}
// 패링 성공: 공격한 사람이 기절 + 조금 다침
function onParry(m) {
  const A = G.actors.get(m.a), V = G.actors.get(m.v); if (!A || !V) return;
  const t = now();
  cancelSwing(A); A.stunUntil = t + CLASS_INFO[A.w.c].stun; A.blocking = false;
  A.hp = Math.max(0, A.hp - m.dmg);
  V.parryAnimUntil = t + 0.35; V.lockUntil = 0; V.parry = null;
  const p = bladePoint(A, 0.7, V3());
  sparks(p, 30, 0xfff2a0); fx.flash && fx.flash(p, { size: 1.2, color: 0xfff6c0 }); fx.ring(p, { color: 0xffe080, size: 1.4 });
  AU.parry(p);
  fx.text(A.chest(V3()).add(V3(0, 0.9, 0)), '기절!', { color: '#ffe066', size: 0.32 });
  if (V === G.me) { popup('패링 성공!', '#ffe066'); camShake(0.1); }
  if (A === G.me) { popup('패링 당했어요! 기절', '#ff8a6a'); stunFx(CLASS_INFO[A.w.c].stun); }
  if (A.isLocal && A.hp <= 0 && A.alive) emit({ t: 'died', id: A.id, by: V.id });
}
function onDied(m) {
  const a = G.actors.get(m.id); if (!a || !a.alive) return;
  a.alive = false; a.hp = 0; a.swing = null; a.blocking = false; a.drawTag();
  const by = G.actors.get(m.by);
  feed(by ? `<b style="color:${hex(by.color)}">${esc(by.name)}</b> ⚔ <b style="color:${hex(a.color)}">${esc(a.name)}</b>` : `${esc(a.name)} 쓰러짐`);
  fx.dust(a.pos.clone().add(V3(0, 0.3, 0)), { count: 10 });
  if (a === G.me) { centerMsg('쓰러졌어요', by ? by.name + '에게 졌어요 · 다음 라운드를 기다려요' : ''); G.specIdx = 0; }
  if (G.isHost) checkRoundEnd();
}

// ---------- 패링 (F) ----------
// 상대가 무기를 들어 올린 곳(빨갛게 빛나는 무기)에 조준점을 대고 눌러야 해요.
function rayDist(o, d, p) { _v3.subVectors(p, o); const s = _v3.dot(d); if (s < 0) return 1e9; return _v3.addScaledVector(d, -s).length(); }
function parryTarget(V, o, d) {
  const t = now(); let best = null, bd = 0.46;
  for (const A of G.actors.values()) {
    const sw = A.swing; if (!sw || sw.cancel || !A.alive || !enemies(A, V)) continue;
    const el = t - sw.t0; if (el > W(sw.wid).wu + 0.05) continue;
    if (!inReach(A, V, sw.wid, sw.dir, 1.2)) continue;
    for (let f = 0.35; f <= 1.001; f += 0.13) { const dd = rayDist(o, d, bladePoint(A, f, _v1)); if (dd < bd) { bd = dd; best = A; } }
  }
  return best;
}
function tryParry(V, att) {
  const t = now();
  if (G.phase !== 'fight' || !V.alive || V.stunUntil > t || V.lockUntil > t || V.drinkUntil > t || V.flinchUntil > t) return;
  if (V.swing && !V.swing.cancel && t - V.swing.t0 < V.w.wu + RELEASE_T) return;
  V.parryAnimUntil = t + 0.3; V.lockUntil = t + 0.55; V.blocking = false;
  let A = att || null;
  if (!A && V === G.me) {
    camera.getWorldDirection(_v2);
    A = parryTarget(V, camera.position, _v2);
  }
  V.parry = A ? { att: A.id, t } : null;
  emit({ t: 'pa', id: V.id });
}
function onParryAnim(m) { const a = G.actors.get(m.id); if (a && !a.isLocal) a.parryAnimUntil = now() + 0.3; if (a) AU.noiseBurst(0.12, 2000, 4000, 0.15, 'bandpass', 2, a.pos); }

// ---------- 회복약 (Q, 한 판에 하나) ----------
function tryHeal(a) {
  const t = now();
  if (G.phase !== 'fight' || a.healLeft <= 0 || a.hp >= 100 || a.busy(t)) { if (a === G.me && a.healLeft <= 0) popup('회복약은 한 판에 하나예요', '#ffb070'); return; }
  a.healLeft = 0; emit({ t: 'heal', id: a.id });
}
function onHeal(m) {
  const a = G.actors.get(m.id); if (!a) return;
  a.healLeft = 0; a.drinkUntil = now() + 1.2; a.healGiven = 0; a.blocking = false;
  if (a === G.me) AU.gulp();
  fx.sparkle(a.chest(V3()), { ramp: 'heal', count: 14 });
}
function onDash(m) { const a = G.actors.get(m.id); if (a) AU.noiseBurst(0.25, 400, 1400, 0.3, 'bandpass', 1, a.pos); }
