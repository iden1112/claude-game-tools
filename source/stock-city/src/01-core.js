'use strict';
// ===================== 공통 도구 =====================
const $ = (id) => document.getElementById(id);
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const lerp = (a, b, t) => a + (b - a) * t;
const rand = (a, b) => a + Math.random() * (b - a);
const randi = (a, b) => Math.floor(rand(a, b + 1));
const pick = (a) => a[Math.floor(Math.random() * a.length)];
function srng(seed) { let s = (seed * 2654435761) >>> 0 || 1; return () => { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; }; }
function gauss() { let u = 0, v = 0; while (!u) u = Math.random(); while (!v) v = Math.random(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); }
function won(n) { return Math.round(n).toLocaleString('ko-KR') + '원'; }
function wonShort(n) {
  const a = Math.abs(n), s = n < 0 ? '-' : '';
  if (a >= 1e8) { const e = Math.floor(a / 1e8), m = Math.floor((a % 1e8) / 1e4); return s + e + '억' + (m ? ' ' + m.toLocaleString() + '만' : '') + '원'; }
  if (a >= 1e4) return s + (Math.floor(a / 1e3) / 10).toLocaleString() + '만원';
  return s + Math.round(a).toLocaleString() + '원';
}
function hhmm(t) { const h = Math.floor(t / 60) % 24, m = Math.floor(t % 60); return String(h).padStart(2, '0') + ':' + String(m).padStart(2, '0'); }
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const V3 = (x, y, z) => new THREE.Vector3(x, y, z);

// ===================== 게임 전역 =====================
const G = {
  scene: null, camera: null, renderer: null, fx: null,
  area: 'city',            // 'city' 또는 실내 id
  colliders: [],           // {x0,x1,z0,z1,area}
  interacts: [],           // {area,x,z,r,label(),act(),hold?,cond?}
  doors: [],               // 배달 목적지
  t: 0, paused: false, modalOpen: false, phoneOpen: false,
  job: null,               // 진행 중인 알바
  carry: null,             // 들고 있는 것
};

// ===================== 저장 데이터 =====================
const SAVE_KEY = 'stockcity_save_v1';
function newState() {
  return {
    v: 1, day: 1, time: 7 * 60, cash: 500000, energy: 100, maxEnergy: 100,
    home: 'old', homes: ['old'], vehicles: [], vehicle: null, hasRod: false,
    portfolio: {}, market: null,
    hired: {}, exp: {}, doneToday: {},
    log: [{ d: 1, t: '07:00', txt: '통장 개설 (초기 자금)', amt: 500000 }],
    news: [], garden: [null, null, null], fishBag: [], cat: 0,
    flags: {}, stats: { jobPay: 0, stockProfit: 0, fish: 0 },
    pos: null, won: false, weather: 'sun', unread: 0, inv: {}, friends: {}, look: null,
  };
}
let S = newState();
function saveGame(silent) {
  try {
    S.pos = G.area === 'city' && PLAYER.obj ? [PLAYER.obj.position.x, PLAYER.obj.position.z] : null;
    S.market = MARKET.serialize();
    localStorage.setItem(SAVE_KEY, JSON.stringify(S));
    if (!silent) UI.toast('💾', '저장했어요');
  } catch (e) { if (!silent) UI.toast('⚠️', '저장할 수 없는 환경이에요'); }
}
function loadGame() {
  try { const raw = localStorage.getItem(SAVE_KEY); if (!raw) return null; const s = JSON.parse(raw); return s && s.v === 1 ? Object.assign(newState(), s) : null; } catch (e) { return null; }
}
function hasSave() { try { return !!localStorage.getItem(SAVE_KEY); } catch (e) { return false; } }

// 돈 들어오고 나가기 (휴대폰 알림)
function addMoney(amt, txt, icon) {
  S.cash += amt;
  S.log.unshift({ d: S.day, t: hhmm(S.time), txt, amt: Math.round(amt) });
  if (S.log.length > 80) S.log.length = 80;
  if (amt > 0) UI.toast(icon || '💰', `<b>입금 +${won(amt)}</b><small>${esc(txt)} · 잔액 ${won(S.cash)}</small>`, 'plus');
  else UI.toast(icon || '💳', `출금 ${won(amt)}<small>${esc(txt)} · 잔액 ${won(S.cash)}</small>`);
  UI.hud();
}
function spend(amt, txt, icon) {
  if (S.cash < amt) { UI.toast('❌', `돈이 부족해요 (${won(amt)} 필요)`); return false; }
  addMoney(-amt, txt, icon); return true;
}
function useEnergy(n) { if (S.energy < n) { UI.toast('😵', `체력이 부족해요 (${n} 필요). 집에서 자거나 먹어요`); return false; } S.energy -= n; UI.hud(); return true; }
function gainEnergy(n) { S.energy = clamp(S.energy + n, 0, S.maxEnergy); UI.hud(); }

// ===================== 설정 (새 게임을 해도 유지) =====================
const OPT_KEY = 'stockcity_opt';
const OPT = Object.assign({ sens: 1, vol: 0.8, news: true, fov: 72, shadows: true, bob: true, invert: false }, (() => { try { return JSON.parse(localStorage.getItem(OPT_KEY)) || {}; } catch (e) { return {}; } })());
function saveOpt() { try { localStorage.setItem(OPT_KEY, JSON.stringify(OPT)); } catch (e) {} }
