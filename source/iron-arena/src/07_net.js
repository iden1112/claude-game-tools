// ================= 온라인 (Cloudflare 중계 서버) =================
// 같은 방 코드로 접속한 사람끼리 메시지를 주고받아요. 방장 컴퓨터가 라운드·봇을 맡아요.
// 코드가 L 로 시작하면 같은 컴퓨터의 브라우저 탭끼리 시험 (서버 안 씀).
const RELAY_URL = 'wss://tg1v1-relay.jangiden091112-d5a.workers.dev/room/';
const NET_VER = 1;
const NET = { ws: null, bc: null, online: false, code: '', seen: {}, sendT: 0, helloTimer: 0, joinTimer: 0 };

function makeCode() { const A = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'; let s = ''; for (let i = 0; i < 5; i++) s += A[(Math.random() * A.length) | 0]; return s; }
function randId() { return Math.random().toString(36).slice(2, 8); }

function netConnect(code, onOpen, onFail) {
  netClose();
  NET.code = code;
  if (code[0] === 'L') {
    const bc = new BroadcastChannel('iron-arena-' + code); NET.bc = bc;
    bc.onmessage = (e) => netRecv(e.data);
    NET.online = true; setTimeout(onOpen, 30); return;
  }
  let ws;
  try { ws = new WebSocket(RELAY_URL + 'iron-v' + NET_VER + '-' + code); } catch (e) { onFail('연결 실패'); return; }
  NET.ws = ws; let opened = false;
  const to = setTimeout(() => { if (!opened) { try { ws.close(); } catch (e) {} onFail('서버에 연결하지 못했어요 (시간 초과)'); } }, 9000);
  ws.onopen = () => { opened = true; clearTimeout(to); NET.online = true; onOpen(); };
  ws.onmessage = (e) => { try { netRecv(JSON.parse(e.data)); } catch (err) {} };
  ws.onerror = () => {};
  ws.onclose = (e) => {
    clearTimeout(to);
    if (!opened) { onFail(e.code === 1006 ? '서버에 연결하지 못했어요' : '방이 가득 찼거나 연결이 막혔어요'); return; }
    if (NET.ws === ws && NET.online) { NET.online = false; netLost('서버와 연결이 끊겼어요'); }
  };
}
function netClose() {
  NET.online = false;
  try { if (NET.ws) { NET.ws.onclose = null; NET.ws.close(); } } catch (e) {}
  try { if (NET.bc) NET.bc.close(); } catch (e) {}
  NET.ws = null; NET.bc = null; NET.seen = {}; clearInterval(NET.helloTimer); clearTimeout(NET.joinTimer);
}
function netSend(m) {
  if (!NET.online) return;
  try { if (NET.bc) NET.bc.postMessage(m); else if (NET.ws && NET.ws.readyState === 1) NET.ws.send(JSON.stringify(m)); } catch (e) {}
}
// 모두에게 일어난 일: 내 화면에도 바로 적용하고 다른 사람에게 보내요
function emit(m) { m.from = G.myId; handleMsg(m); netSend(m); }
function netRecv(m) {
  if (!m || !m.t || m.from === G.myId) return;
  if (m.to && m.to !== G.myId) return;
  NET.seen[m.from] = now();
  handleMsg(m);
}

// 위치 보내기 (초당 15번): 내가 맡은 캐릭터들
function netTick() {
  if (!NET.online) return;
  const t = now();
  if (!(G.phase === 'prep' || G.phase === 'fight' || G.phase === 'rend')) {
    if (t - NET.sendT > 2) { NET.sendT = t; netSend({ t: 'hb', from: G.myId }); }
    netWatch(); return;
  }
  if (t - NET.sendT < 1 / 15) return; NET.sendT = t;
  const list = [];
  for (const a of G.actors.values()) if (a.isLocal) {
    const f = (a.blocking ? 1 : 0) | (a.onGround ? 2 : 0) | (a.exhausted ? 4 : 0) | (a.alive ? 8 : 0) | (a.running ? 16 : 0);
    list.push([a.id, +a.pos.x.toFixed(2), +a.pos.y.toFixed(2), +a.pos.z.toFixed(2), +a.yaw.toFixed(3), +a.pitch.toFixed(2), Math.round(a.hp), f]);
  }
  if (list.length) netSend({ t: 's', from: G.myId, a: list });
  // 방장: 안 보이는 사람 정리 / 참가자: 방장이 사라졌는지
  netWatch();
}
function onState(m) {
  for (const e of m.a) {
    const a = G.actors.get(e[0]); if (!a || a.isLocal) continue;
    a.tp.set(e[1], e[2], e[3]); a.tyaw = e[4]; a.pitch = e[5];
    if (a.alive) a.hp = e[6];
    a.blocking = !!(e[7] & 1); a.tOnGround = !!(e[7] & 2); a.exhausted = !!(e[7] & 4); a.running = !!(e[7] & 16);
  }
}
let watchT = 0;
function netWatch() {
  const t = now(); if (t - watchT < 1 || !G.lobby) return; watchT = t;
  if (G.isHost) {
    for (const p of G.lobby.players.slice()) {
      if (p.id === G.myId) continue;
      const s = NET.seen[p.id] || 0; if (t - s > 9) hostRemovePlayer(p.id, '연결이 끊겼어요');
    }
  } else if (G.hostId && t - (NET.seen[G.hostId] || t) > 10) netLost('방장과 연결이 끊겼어요');
}
function netLost(why) {
  netClose(); G.online = false;
  backToTitle(why);
}
addEventListener('beforeunload', () => { if (NET.online) netSend({ t: 'bye', from: G.myId }); });
