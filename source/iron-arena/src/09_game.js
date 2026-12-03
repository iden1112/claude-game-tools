// ================= 게임 진행 (로비 · 라운드 · 조작 · 카메라 · 화면) =================
const G = {
  phase: 'title', myId: 'me', hostId: 'me', isHost: true, online: false,
  actors: new Map(), me: null, mode: 'ffa', target: 5, round: 0, scores: {}, prepEnd: 0, fightStart: 0, roundEnding: false,
  lobby: null, specIdx: 0, botW: {}, joining: false, overlay: null, lastMap: '',
};
const PLAY = (p) => p === 'prep' || p === 'fight' || p === 'rend';
let myWeapon = 'long';
try { myWeapon = localStorage.getItem('iron_w') || 'long'; if (!WMAP[myWeapon]) myWeapon = 'long'; } catch (e) {}
const helmOf = (id) => { let h = 0; for (const c of String(id)) h = (h * 31 + c.charCodeAt(0)) | 0; return Math.abs(h) % 2; };
function defaultLobby() { return { players: [], map: 'castle', mode: 'ffa', target: 5, bots: 0, diff: 1 }; }

// ---------- 화면 전환 ----------
function show(id) { ['title', 'lobby', 'result', 'pause'].forEach((s) => $(s).classList.toggle('hide', s !== id)); }
function backToTitle(why) {
  netClose(); G.online = false; clearActors(); G.phase = 'title'; G.joining = false;
  if (document.pointerLockElement) document.exitPointerLock();
  $('hud').classList.add('hide'); $('wpick').classList.add('hide'); $('settings').classList.add('hide'); G.overlay = null; show('title');
  $('tstatus').innerHTML = why ? `<span class="bad">${esc(why)}</span>` : '';
}
function clearActors() { for (const a of G.actors.values()) a.remove(); G.actors.clear(); G.me = null; }
function myName() { const n = ($('nick').value || '').trim().slice(0, 10) || '기사' + ((Math.random() * 90 + 10) | 0); $('nick').value = n; SETTINGS.nick = n; saveSettings(); return n; }

// ---------- 첫 화면 버튼 ----------
$('nick').value = SETTINGS.nick || '';
$('b-solo').onclick = () => {
  AU.init(); myName(); netClose();
  Object.assign(G, { myId: 'me', hostId: 'me', isHost: true, online: false });
  G.lobby = defaultLobby(); G.lobby.bots = 3; G.lobby.players = [{ id: 'me', name: SETTINGS.nick, wid: myWeapon }];
  G.phase = 'lobby'; show('lobby'); renderLobby();
};
$('b-host').onclick = () => {
  AU.init(); const name = myName();
  const code = (window.__localNet ? 'L' : '') + makeCode();
  $('tstatus').textContent = '방 만드는 중…';
  G.myId = randId();
  netConnect(code, () => {
    Object.assign(G, { hostId: G.myId, isHost: true, online: true });
    G.lobby = defaultLobby(); G.lobby.players = [{ id: G.myId, name, wid: myWeapon }];
    G.phase = 'lobby'; show('lobby'); renderLobby(); $('lstatus').innerHTML = '<span class="ok">방이 만들어졌어요! 친구에게 위 코드를 알려 주세요</span>';
  }, (why) => { $('tstatus').innerHTML = `<span class="bad">${esc(why)}</span>`; });
};
$('b-join').onclick = () => {
  AU.init(); const name = myName();
  const code = ($('joincode').value || '').trim().toUpperCase();
  if (code.length < 5) { $('tstatus').innerHTML = '<span class="bad">방 코드 5글자를 넣어 주세요</span>'; return; }
  $('tstatus').textContent = '방에 들어가는 중…';
  G.myId = randId(); G.isHost = false; G.lobby = null;
  netConnect(code, () => {
    Object.assign(G, { isHost: false, online: true, hostId: '' }); G.joining = true;
    const hello = () => netSend({ t: 'hello', from: G.myId, name, wid: myWeapon, ver: NET_VER });
    hello(); NET.helloTimer = setInterval(() => { if (G.joining) hello(); else clearInterval(NET.helloTimer); }, 1000);
    NET.joinTimer = setTimeout(() => { if (G.joining) backToTitle('방을 찾지 못했어요. 코드를 확인하거나 방장이 방을 열어 뒀는지 물어보세요'); }, 9000);
  }, (why) => { $('tstatus').innerHTML = `<span class="bad">${esc(why)}</span>`; });
};
$('joincode').addEventListener('keydown', (e) => { if (e.key === 'Enter') $('b-join').click(); });
$('b-weapon').onclick = () => openPicker();

// ---------- 로비 ----------
const mapSel = $('s-map');
mapSel.innerHTML = MAPS.map((m) => `<option value="${m.id}">${m.name}</option>`).join('') + '<option value="random">랜덤 (라운드마다)</option>';
function renderLobby() {
  const L = G.lobby; if (!L) return;
  $('lb-title').textContent = G.online ? '방 코드' : '혼자 연습';
  $('lb-code').textContent = G.online ? NET.code : '봇과 대전';
  $('lb-code').style.letterSpacing = G.online ? '8px' : '2px';
  const humans = L.players.length, bots = Math.min(L.bots, 8 - humans);
  let html = L.players.map((p, i) => `<li><span class="dot" style="background:${hex(COLORS[i % 8])}"></span>${esc(p.name)}${p.id === G.hostId ? ' <span class="tag">방장</span>' : ''}${p.id === G.myId ? ' <span class="tag" style="background:#2f4d1b">나</span>' : ''}<span class="w">${esc(W(p.wid).name)}</span></li>`).join('');
  for (let i = 0; i < bots; i++) html += `<li style="opacity:.75"><span class="dot" style="background:#777"></span>🤖 ${BOT_NAMES[i]} <span class="w">${['쉬움', '보통', '어려움'][L.diff]}</span></li>`;
  $('lb-players').innerHTML = html;
  mapSel.value = L.map; $('s-mode').value = L.mode; $('s-target').value = String(L.target); $('s-bots').value = String(L.bots); $('s-diff').value = String(L.diff);
  ['s-map', 's-mode', 's-target', 's-bots', 's-diff'].forEach((id) => { $(id).disabled = !G.isHost; });
  $('lb-hostonly').textContent = G.isHost ? '' : '(방장만 바꿀 수 있어요)';
  $('lb-weapon').textContent = W(myWeapon).name + ' · ' + CLASS_INFO[W(myWeapon).c].name;
  const total = humans + bots;
  $('b-start').classList.toggle('hide', !G.isHost);
  $('b-start').disabled = total < 2;
  if (!G.isHost) $('lstatus').innerHTML = G.phase === 'lobby' ? '방장이 시작하길 기다려요…' : '<span class="ok">게임 진행 중 — 다음 라운드부터 함께해요</span>';
  else if (total < 2) $('lstatus').innerHTML = G.online ? '친구를 기다리거나 봇을 넣어 주세요' : '봇을 1명 이상 넣어 주세요';
}
function hostLobbyChanged() { if (G.isHost) { emit({ t: 'lobby', lobby: G.lobby }); } }
[['s-map', 'map', String], ['s-mode', 'mode', String], ['s-target', 'target', Number], ['s-bots', 'bots', Number], ['s-diff', 'diff', Number]].forEach(([id, key, f]) => {
  $(id).onchange = () => { if (!G.isHost) return; G.lobby[key] = f($(id).value); hostLobbyChanged(); };
});
$('b-lweapon').onclick = () => openPicker();
$('b-start').onclick = () => { if (G.isHost) { G.scores = {}; G.round = 0; startRound(); } };
$('b-leave').onclick = () => { if (NET.online) netSend({ t: 'bye', from: G.myId }); backToTitle(); };
function hostRemovePlayer(id, why) {
  const L = G.lobby; const p = L.players.find((x) => x.id === id); if (!p) return;
  L.players = L.players.filter((x) => x.id !== id); delete NET.seen[id];
  if (G.actors.has(id)) emit({ t: 'left', id, name: p.name });
  hostLobbyChanged();
}

// ---------- 메시지 처리 ----------
function handleMsg(m) {
  switch (m.t) {
    case 'hello': if (!G.isHost) return; {
      if (m.ver !== NET_VER) { netSend({ t: 'reject', to: m.from, from: G.myId, why: '게임 버전이 달라요. 새로고침(F5) 해 주세요' }); return; }
      const L = G.lobby; let p = L.players.find((x) => x.id === m.from);
      if (!p) { if (L.players.length >= 8) { netSend({ t: 'reject', to: m.from, from: G.myId, why: '방이 꽉 찼어요 (최대 8명)' }); return; } p = { id: m.from, name: String(m.name || '?').slice(0, 10), wid: WMAP[m.wid] ? m.wid : 'long' }; L.players.push(p); feed(`${esc(p.name)} 님이 들어왔어요`); }
      hostLobbyChanged();
      if (PLAY(G.phase)) netSend({ t: 'ingame', to: m.from, from: G.myId });
      return;
    }
    case 'reject': backToTitle(m.why); return;
    case 'lobby':
      G.lobby = m.lobby; if (m.from !== G.myId) G.hostId = m.from;
      if (G.joining) { G.joining = false; clearTimeout(NET.joinTimer); G.phase = 'lobby'; show('lobby'); }
      if (G.phase === 'lobby' || G.phase === 'over') renderLobby();
      return;
    case 'ingame': G.phase = 'wait'; renderLobby(); return;
    case 'pick': if (!G.isHost) return; { const p = G.lobby.players.find((x) => x.id === m.from); if (p && WMAP[m.wid]) { p.wid = m.wid; hostLobbyChanged(); } } return;
    case 'start': onStart(m); return;
    case 'wp': { const a = G.actors.get(m.id); if (a && WMAP[m.wid]) a.setWeapon(m.wid); if (G.isHost) { const p = G.lobby.players.find((x) => x.id === m.id); if (p) p.wid = m.wid; } } return;
    case 's': onState(m); return;
    case 'sw': onSwing(m); return;
    case 'hit': onHit(m); return;
    case 'par': onParry(m); return;
    case 'died': onDied(m); return;
    case 'pa': onParryAnim(m); return;
    case 'heal': onHeal(m); return;
    case 'dash': onDash(m); return;
    case 'rend': onRoundEnd(m); return;
    case 'over': onOver(m); return;
    case 'tolobby': toLobby(); return;
    case 'left': { const a = G.actors.get(m.id); if (a) { a.remove(); G.actors.delete(m.id); feed(`${esc(m.name || a.name)} 님이 나갔어요`); if (G.isHost) checkRoundEnd(); } } return;
    case 'bye': if (G.isHost) hostRemovePlayer(m.from); else if (m.from === G.hostId) netLost('방장이 방을 나갔어요'); return;
  }
}

// ---------- 라운드 ----------
function shuffle(a) { for (let i = a.length - 1; i > 0; i--) { const j = (Math.random() * (i + 1)) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; }
function ensureMap(id) { if (WORLD.id !== id) buildMap(id); }
function startRound() {
  const L = G.lobby; G.round++;
  let mapId = L.map === 'random' ? MAPS[(Math.random() * MAPS.length) | 0].id : L.map;
  if (L.map === 'random' && MAPS.length > 1) while (mapId === G.lastMap) mapId = MAPS[(Math.random() * MAPS.length) | 0].id;
  G.lastMap = mapId; ensureMap(mapId);
  const humans = L.players.slice(0, 8), nb = Math.min(L.bots, 8 - humans.length);
  const roster = humans.map((p) => ({ id: p.id, owner: p.id, name: p.name, wid: p.wid, helm: helmOf(p.id) }));
  for (let i = 0; i < nb; i++) {
    const id = 'b' + i; if (!G.botW[id]) G.botW[id] = WEAPONS[(Math.random() * WEAPONS.length) | 0].id;
    roster.push({ id, owner: G.myId, name: '🤖' + BOT_NAMES[i], wid: G.botW[id], bot: 1, diff: L.diff, helm: i % 2 });
  }
  const sp = WORLD.spawns.slice(); const order = L.mode === 'team' ? [0, 4, 1, 5, 2, 6, 3, 7] : shuffle([0, 1, 2, 3, 4, 5, 6, 7]);
  roster.forEach((r, i) => {
    r.team = L.mode === 'team' ? i % 2 : i; r.color = L.mode === 'team' ? TEAM_COLORS[r.team] : COLORS[i % 8];
    const s = sp[order[i] % sp.length]; r.x = s[0] + rand(-0.5, 0.5); r.y = s[1]; r.z = s[2] + rand(-0.5, 0.5); r.yaw = s[3];
  });
  if (L.mode === 'team') { // 팀마다 한쪽에 모이게
    roster.forEach((r) => { const base = r.team === 0 ? 0 : 4; const k = roster.filter((q) => q.team === r.team).indexOf(r); const s = sp[(base + k) % sp.length]; r.x = s[0]; r.z = s[2]; r.yaw = s[3]; });
  }
  emit({ t: 'start', round: G.round, map: mapId, mode: L.mode, target: L.target, roster, scores: G.scores, prep: 5 });
}
function onStart(m) {
  G.joining = false;
  ensureMap(m.map); clearActors();
  G.round = m.round; G.mode = m.mode; G.target = m.target; G.scores = m.scores || {};
  for (const r of m.roster) {
    const a = new Actor(r); a.diff = r.diff; G.actors.set(r.id, a);
    if (r.id === G.myId) G.me = a;
  }
  G.phase = 'prep'; G.prepEnd = now() + (m.prep || 5); G.fightStart = G.prepEnd; G.roundEnding = false; G.specIdx = 0;
  ['title', 'lobby', 'result'].forEach((s) => $(s).classList.add('hide'));
  if (G.overlay !== 'picker') $('pause').classList.add('hide');
  $('hud').classList.remove('hide');
  centerMsg(`${m.round} 라운드`, (MAPS.find((x) => x.id === m.map) || {}).name || '');
  if (G.me) { camYaw = G.me.yaw; camYSm = G.me.pos.y; }
  feedClear();
}
function startFight() {
  G.phase = 'fight'; G.fightStart = now();
  centerMsg('싸워라!', ''); AU.horn();
  if (G.overlay === 'picker') closePicker();
}
function aliveGroups() {
  const s = new Set(); for (const a of G.actors.values()) if (a.alive) s.add(G.mode === 'team' ? 't' + a.team : a.id); return s;
}
function checkRoundEnd(force) {
  if (!G.isHost || G.phase !== 'fight' || G.roundEnding) return;
  const g = aliveGroups();
  if (g.size > 1 && !force) return;
  G.roundEnding = true;
  setTimeout(() => {
    let win = null;
    if (force) { // 시간 초과: 남은 체력이 가장 많은 쪽
      const tot = {}; for (const a of G.actors.values()) if (a.alive) { const k = G.mode === 'team' ? 't' + a.team : a.id; tot[k] = (tot[k] || 0) + a.hp; }
      let best = -1; for (const k in tot) if (tot[k] > best) { best = tot[k]; win = k; }
    } else win = [...aliveGroups()][0] || null;
    const sc = Object.assign({}, G.scores); if (win) sc[win] = (sc[win] || 0) + 1;
    const winName = !win ? '' : win[0] === 't' && G.mode === 'team' ? TEAM_NAMES[+win.slice(1)] : (G.actors.get(win) || {}).name || '?';
    emit({ t: 'rend', win, winName, scores: sc });
    const done = win && sc[win] >= G.target;
    setTimeout(() => { if (G.phase !== 'rend') return; if (done) emit({ t: 'over', win, winName, scores: sc, names: nameTable() }); else startRound(); }, done ? 2500 : 3800);
  }, 1300);
}
function nameTable() { const o = {}; for (const a of G.actors.values()) o[a.id] = [a.name, a.color]; return o; }
function onRoundEnd(m) {
  G.phase = 'rend'; G.scores = m.scores;
  const meWin = G.me && (m.win === G.me.id || (G.mode === 'team' && m.win === 't' + G.me.team));
  centerMsg(m.win ? (meWin ? '라운드 승리!' : m.winName + ' 라운드 승리') : '무승부', scoreLine());
  if (meWin) AU.horn();
}
function onOver(m) {
  G.phase = 'over';
  const meWin = G.me && (m.win === G.me.id || (G.mode === 'team' && m.win === 't' + G.me.team));
  setTimeout(() => {
    if (G.phase !== 'over') return;
    if (document.pointerLockElement) document.exitPointerLock();
    $('pause').classList.add('hide');
    $('rs-title').textContent = meWin ? '🏆 승리!' : '패배…';
    const rows = Object.entries(m.scores).sort((a, b) => b[1] - a[1]).map(([k, v]) => {
      const nm = k[0] === 't' && G.mode === 'team' ? TEAM_NAMES[+k.slice(1)] : (m.names[k] || ['?'])[0];
      const col = k[0] === 't' && G.mode === 'team' ? TEAM_COLORS[+k.slice(1)] : (m.names[k] || [0, 0xffffff])[1];
      return `<div><b style="color:${hex(col)}">${esc(nm)}</b> — ${v} 라운드</div>`;
    }).join('');
    $('rs-body').innerHTML = `<div style="font-size:20px;margin-bottom:8px">${esc(m.winName)} 우승</div>` + rows;
    $('b-tolobby').textContent = G.isHost ? '로비로' : '로비로 (방장 기다리기)';
    show('result'); $('hud').classList.add('hide');
  }, 1500);
}
$('b-tolobby').onclick = () => { if (G.isHost) emit({ t: 'tolobby' }); else toLobby(); };
function toLobby() {
  clearActors(); G.phase = 'lobby'; $('hud').classList.add('hide');
  if (document.pointerLockElement) document.exitPointerLock();
  show('lobby'); renderLobby();
}

// ---------- 키 ----------
window.onKeyDown = (code) => {
  if (!PLAY(G.phase) || G.overlay) return;
  const a = G.me; if (!a) return;
  if (code === KB('run') && SETTINGS.runToggle) { G.runOn = !G.runOn; return; }
  if (code === KB('parry')) tryParry(a);
  else if (code === KB('heal')) tryHeal(a);
  else if (code === KB('dash')) { if (G.phase === 'fight') { const d = wishDir(a); if (!tryDash(a, d) && a === G.me && now() < a.dashReady) popup('대쉬 준비 중…', '#cfd8e0'); } }
  else if (code === KB('weapon')) { if (G.phase === 'prep') { if (document.pointerLockElement) document.exitPointerLock(); openPicker(); } else popup('무기는 라운드 시작 전 준비 시간에만 바꿀 수 있어요', '#cfd8e0'); }
};
window.onAttackPress = () => {
  if (!PLAY(G.phase) || G.overlay) return;
  if (!G.me || !G.me.alive) { G.specIdx++; return; }
  tryAttack(G.me, mouseDir());
};
window.wantLock = () => PLAY(G.phase) && !G.overlay;
window.onUnlock = () => { if (PLAY(G.phase) && !G.overlay) { G.overlay = 'pause'; show('pause'); } };
$('b-resume').onclick = () => { G.overlay = null; $('pause').classList.add('hide'); lockPointer(); };
$('b-quit').onclick = () => { if (NET.online) netSend({ t: 'bye', from: G.myId }); backToTitle(); };

// ---------- 내 캐릭터 조작 ----------
let camYaw = 0, camPitch = 0.05, camYSm = 0, shake = 0, jumpHeld = false;
function wishDir(a) {
  const f = V3(Math.sin(a.yaw), 0, Math.cos(a.yaw)), r = V3(-Math.cos(a.yaw), 0, Math.sin(a.yaw)), w = V3();
  if (KEYS[KB('fwd')]) w.add(f); if (KEYS[KB('back')]) w.sub(f); if (KEYS[KB('right')]) w.add(r); if (KEYS[KB('left')]) w.sub(r);
  return w.lengthSq() ? w.normalize() : w;
}
function updateMe(dt) {
  const a = G.me; if (!a) return;
  const t = now(), live = pointerLocked && !G.overlay;
  if (live) {
    const s = 0.0022 * SETTINGS.sens;
    camYaw -= MOUSE.dx * s; camPitch = clamp(camPitch - MOUSE.dy * s * (SETTINGS.invertY ? -1 : 1), -1.0, 0.85);
  }
  MOUSE.dx = MOUSE.dy = 0;
  if (a.alive && a.stunUntil < t) a.yaw = camYaw; // 바라보는 방향 = 카메라 방향
  a.pitch = camPitch;
  const canMove = live && G.phase !== 'prep' && a.alive;
  const wish = canMove ? wishDir(a) : V3();
  if (!KEYS[KB('fwd')]) G.runOn = false;
  const run = canMove && (SETTINGS.runToggle ? G.runOn : KEYS[KB('run')]) && KEYS[KB('fwd')];
  const jump = canMove && KEYS[KB('jump')] && !jumpHeld; jumpHeld = !!KEYS[KB('jump')];
  if (a.busy(t) || !a.alive) MOUSE.blockOn = false;
  a.blocking = canMove && (SETTINGS.blockToggle ? MOUSE.blockOn : MOUSE.r) && !a.busy(t) && G.phase === 'fight';
  driveActor(a, wish, run, jump, dt);
}
// ---------- 카메라 ----------
const _cf = V3(), _cr = V3(), _ch = V3(), _cd = V3(), _cp = V3();
function updateCamera(dt) {
  let a = G.me, spec = false;
  if (!a || !a.alive) {
    const alive = [...G.actors.values()].filter((x) => x.alive);
    if (alive.length && (!a || !a.alive) && (G.phase === 'fight' || G.phase === 'rend')) { a = alive[G.specIdx % alive.length]; spec = true; }
  }
  $('spec').classList.toggle('hide', !spec);
  if (spec) $('spec').innerHTML = `관전 중: <b>${esc(a.name)}</b> · 클릭하면 다른 사람`;
  if (!a) return;
  const yaw = spec ? a.yaw : camYaw, pitch = spec ? 0.1 : camPitch;
  if (spec) camYaw += angDiff(camYaw, yaw) * (1 - Math.exp(-dt * 4));
  const Y = spec ? camYaw : yaw;
  camYSm = lerp(camYSm, a.pos.y, 1 - Math.exp(-dt * 12)); if (Math.abs(camYSm - a.pos.y) > 3) camYSm = a.pos.y;
  _cf.set(Math.sin(Y) * Math.cos(pitch), Math.sin(pitch), Math.cos(Y) * Math.cos(pitch));
  _cr.set(-Math.cos(Y), 0, Math.sin(Y));
  _ch.set(a.pos.x, camYSm + 1.62, a.pos.z).addScaledVector(_cr, 0.35 * SETTINGS.camSide);
  const dist = spec ? 4.2 : SETTINGS.camDist;
  _cd.copy(_ch).addScaledVector(_cr, 0.5 * SETTINGS.camSide).addScaledVector(_cf, -dist); _cd.y += 0.25;
  // 벽에 카메라가 묻히지 않게
  const n = 14; let ok = 1;
  for (let i = 1; i <= n; i++) { _cp.lerpVectors(_ch, _cd, i / n); if (pointInBox(_cp, 0.18)) { ok = Math.max(0.12, (i - 1.3) / n); break; } }
  camera.position.lerpVectors(_ch, _cd, ok);
  if (shake > 0) { camera.position.x += rand(-shake, shake); camera.position.y += rand(-shake, shake); shake = Math.max(0, shake - dt * 0.8); }
  camera.lookAt(_cp.copy(camera.position).add(_cf));
}
function camShake(s) { if (SETTINGS.shake) shake = Math.max(shake, s); }

// ---------- 화면 표시 ----------
let popT = 0, centerT = 0;
function popup(txt, col = '#ffe066') { const e = $('popup'); e.textContent = txt; e.style.color = col; e.style.opacity = 1; popT = now() + 1.1; }
function centerMsg(a, b) { const e = $('center'); e.innerHTML = esc(a) + (b ? `<small>${esc(b)}</small>` : ''); e.style.opacity = 1; centerT = now() + 2.2; }
function feed(html) { const d = document.createElement('div'); d.innerHTML = html; $('feed').prepend(d); setTimeout(() => d.remove(), 6000); while ($('feed').children.length > 6) $('feed').lastChild.remove(); }
function feedClear() { $('feed').innerHTML = ''; }
let hmT = 0; function hitMarker(kill) { const e = $('hitmark'); e.classList.toggle('kill', !!kill); e.style.opacity = 1; hmT = now() + 0.18; }
function hurtFlash(k) { $('dmgflash').style.boxShadow = `inset 0 0 160px rgba(200,0,0,${0.55 * k})`; setTimeout(() => { $('dmgflash').style.boxShadow = 'inset 0 0 160px rgba(200,0,0,0)'; }, 160); }
function hurtDir() {}
function stunFx(s) { $('stunfx').style.opacity = 1; setTimeout(() => { $('stunfx').style.opacity = 0; }, s * 1000); }
function scoreLine() {
  if (G.mode === 'team') return `${TEAM_NAMES[0]} ${G.scores.t0 || 0} : ${G.scores.t1 || 0} ${TEAM_NAMES[1]}`;
  return [...G.actors.values()].map((a) => `${a.name} ${G.scores[a.id] || 0}`).join(' · ');
}
let hudT = 0, hpLag = 100;
function updateHUD(dt) {
  const t = now(), a = G.me;
  if (t > popT) $('popup').style.opacity = 0;
  if (t > centerT) $('center').style.opacity = 0;
  if (t > hmT) $('hitmark').style.opacity = 0;
  $('clickme').classList.toggle('hide', pointerLocked || !!G.overlay || !PLAY(G.phase));
  // 준비 시간
  const prep = G.phase === 'prep';
  $('prep').classList.toggle('hide', !prep);
  if (prep) { const s = Math.ceil(G.prepEnd - t); $('prep').innerHTML = `준비 <b style="font-size:22px">${s}</b><br><span style="font-size:13px"><b>${keyName(KB('weapon'))}</b> 무기 바꾸기</span>`; if (s !== G._lastTick) { G._lastTick = s; if (s <= 3 && s > 0) AU.tick(); } }
  if (a) {
    const hp = Math.max(0, a.hp); hpLag = hpLag > hp ? lerp(hpLag, hp, 1 - Math.exp(-dt * 3)) : hp;
    $('hpbar').style.width = hp + '%'; $('hplag').style.width = hpLag + '%'; $('hptxt').textContent = Math.ceil(hp) + ' / 100';
    $('stbar').style.width = a.stamina + '%'; $('stwrap').classList.toggle('tired', a.exhausted);
    $('sttxt').textContent = a.exhausted ? '지침! 공격·달리기 불가' : '스태미나';
    const cd = Math.max(0, a.dashReady - t); $('dashcd').style.width = (cd / STAM.dashCd * 100) + '%'; $('dash').classList.toggle('ready', cd <= 0);
    $('potion').classList.toggle('used', a.healLeft <= 0);
    if (t > hudT) { hudT = t + 0.25; $('wname').textContent = a.w.name; $('wclass').textContent = CLASS_INFO[a.w.c].name + ' 무기'; }
    // 공격 방향 표시
    const md = mouseDir(); const shown = md && a.w.moves.includes(md) ? md : null;
    ['O', 'S', 'L', 'R'].forEach((d) => { const e = $('ad-' + d); e.classList.toggle('on', shown === d); e.style.display = a.w.moves.includes(d) ? '' : 'none'; });
  }
  $('bottom').style.display = a ? '' : 'none';
  // 들어오는 공격 표시 (패링 도우미): 상대의 왼쪽 공격은 내 화면 오른쪽에서 와요
  const inc = $('incoming').firstElementChild; let best = null, bp = 0;
  if (a && a.alive && SETTINGS.incoming) for (const A of G.actors.values()) {
    const sw = A.swing; if (!sw || sw.cancel || !enemies(A, a)) continue;
    const el = t - sw.t0, wu = W(sw.wid).wu; if (el > wu) continue;
    if (!inReach(A, a, sw.wid, sw.dir, 0.6)) continue;
    const p = el / wu; if (p > bp) { bp = p; best = sw.dir; }
  }
  if (best) {
    const side = { L: 'borderRightColor', R: 'borderLeftColor', O: 'borderTopColor', S: 'borderBottomColor' }[best];
    inc.style.borderColor = 'transparent'; inc.style[side] = `rgba(255,${bp > 0.55 ? 220 : 60},40,1)`; inc.style.opacity = 0.35 + bp * 0.65;
  } else inc.style.opacity = 0;
  // 점수
  if (t > (G._scT || 0)) {
    G._scT = t + 0.3;
    $('roundtxt').textContent = `${G.round} 라운드 · ${G.target}승`;
    let h = '';
    if (G.mode === 'team') h = [0, 1].map((i) => `<div class="s"><i style="background:${hex(TEAM_COLORS[i])}"></i>${G.scores['t' + i] || 0}</div>`).join('');
    else h = [...G.actors.values()].slice(0, 8).map((x) => `<div class="s" style="opacity:${x.alive ? 1 : 0.45}" title="${esc(x.name)}"><i style="background:${hex(x.color)}"></i>${G.scores[x.id] || 0}</div>`).join('');
    $('scores').innerHTML = h;
  }
  // 점수판 (Tab)
  const showB = KEYS[KB('board')] && PLAY(G.phase);
  $('board').classList.toggle('hide', !showB);
  if (showB) {
    const rows = [...G.actors.values()].map((x) => `<tr style="opacity:${x.alive ? 1 : 0.5}"><td><span style="color:${hex(x.color)}">●</span> ${esc(x.name)}</td><td>${esc(x.w.name)}</td><td>${Math.ceil(x.hp)}</td><td>${G.mode === 'team' ? TEAM_NAMES[x.team] : (G.scores[x.id] || 0) + '승'}</td></tr>`).join('');
    $('board').innerHTML = `<h3>점수 — ${G.round} 라운드 (${G.target}승 하면 우승)</h3><table><tr><th>이름</th><th>무기</th><th>체력</th><th>${G.mode === 'team' ? '팀' : '이긴 라운드'}</th></tr>${rows}</table>` + (G.mode === 'team' ? `<div style="margin-top:8px">${scoreLine()}</div>` : '');
  }
}

// ---------- 무기 고르기 ----------
let pickTab = 'medium';
function openPicker() {
  G.overlay = G.overlay || 'picker'; if (PLAY(G.phase)) G.overlay = 'picker';
  pickTab = W(myWeapon).c; $('wpick').classList.remove('hide'); renderPicker();
}
function closePicker() {
  $('wpick').classList.add('hide');
  if (G.overlay === 'picker') { G.overlay = null; if (PLAY(G.phase)) lockPointer(); }
}
document.querySelectorAll('#wpick .tab').forEach((b) => { b.onclick = () => { pickTab = b.dataset.c; renderPicker(); }; });
$('b-wdone').onclick = closePicker;
const MOVE_NAMES = { L: '왼쪽 베기', R: '오른쪽 베기', O: '내려찍기', S: '찌르기' };
function statBar(label, v, txt) { return `<div class="bar"><span>${label}</span><i><b style="width:${clamp(v, 0.04, 1) * 100}%"></b></i><em>${txt}</em></div>`; }
function renderPicker() {
  document.querySelectorAll('#wpick .tab').forEach((b) => b.classList.toggle('on', b.dataset.c === pickTab));
  $('wclassinfo').textContent = CLASS_INFO[pickTab].info + ` · 패링 당하면 ${CLASS_INFO[pickTab].stun}초 기절`;
  const list = WEAPONS.filter((w) => w.c === pickTab);
  $('wgrid').innerHTML = list.map((w) => {
    const spd = 1 / (w.wu + w.rec);
    return `<div class="wc ${w.id === myWeapon ? 'on' : ''}" data-w="${w.id}"><img data-th="${w.id}" style="width:100%;height:84px;object-fit:contain;background:radial-gradient(#2a2119,#120e0a);border-radius:5px;display:block">
      <div class="n">${w.name}</div><div class="d">${w.desc}</div>
      ${statBar('대미지', w.dmg / 58, w.dmg)}${statBar('공속', (spd - 0.45) / 1.6, (w.wu + w.rec).toFixed(2) + 's')}${statBar('사거리', w.range / 3.4, w.range + 'm')}
      ${statBar('이동', (w.move - 0.7) / 0.45, Math.round(w.move * 100) + '%')}${statBar('방어', w.block / 0.45, Math.round(w.block * 100) + '%')}${statBar('관통', w.pierce / 0.6, Math.round(w.pierce * 100) + '%')}
      <div class="d" style="min-height:0;margin-top:4px;color:#d8c49a">${w.moves.split('').map((m) => MOVE_NAMES[m]).join(' · ')}</div></div>`;
  }).join('');
  $('wgrid').querySelectorAll('.wc').forEach((c) => { c.onclick = () => pickWeapon(c.dataset.w); });
  $('wgrid').querySelectorAll('img[data-th]').forEach((img) => {
    const id = img.dataset.th;
    if (!THUMBS[id]) { try { THUMBS[id] = weaponThumb(id); } catch (e) { THUMBS[id] = ''; } }
    if (THUMBS[id]) img.src = THUMBS[id];
  });
}
function pickWeapon(id) {
  myWeapon = id; try { localStorage.setItem('iron_w', id); } catch (e) {}
  renderPicker();
  if (G.lobby) {
    const p = G.lobby.players.find((x) => x.id === G.myId); if (p) p.wid = id;
    if (G.isHost) hostLobbyChanged(); else netSend({ t: 'pick', from: G.myId, wid: id });
    if (G.phase === 'lobby') renderLobby();
  }
  if (G.me && G.phase === 'prep') emit({ t: 'wp', id: G.me.id, wid: id });
}

// ---------- 방장: 라운드 시간 제한 ----------
function hostTick() {
  if (!G.isHost || G.phase !== 'fight') return;
  if (now() - G.fightStart > 150) checkRoundEnd(true);
}
