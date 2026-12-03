// ================= 무기 21종 =================
// 등급(무게): heavy 무거운 · medium 중간 · light 가벼운
// dmg 대미지 · wu 들어올리는 시간(공격 준비) · rec 휘두른 뒤 굳는 시간 · range 사거리(m) · move 이동 속도 배율
// block 방어할 때 줄여 주는 비율 · pierce 상대 방어를 뚫는 비율 · moves 쓸 수 있는 공격 방향 (L R 베기, O 내려찍기, S 찌르기)
const CLASS_INFO = {
  heavy: { name: '무거운', stun: 1.7, parryDmg: 12, armor: true, info: '대미지가 세지만 공격이 느려요 · 맞아도 공격이 끊기지 않아요 (강인함)' },
  medium: { name: '중간', stun: 1.35, parryDmg: 9, armor: false, info: '대미지·속도 모두 중간 · 무난하게 쓰기 좋아요' },
  light: { name: '가벼운', stun: 1.05, parryDmg: 7, armor: false, info: '빠르고 잘 움직이지만 약해요 · 패링 당해도 빨리 풀려요' },
};
const WEAPONS = [
  // ---- 무거운 ----
  { id: 'zwei', c: 'heavy', name: '츠바이핸더', dmg: 46, wu: 0.80, rec: 0.62, range: 2.9, move: 0.84, block: 0.42, pierce: 0, moves: 'LROS', desc: '긴 양손 대검. 사거리가 길고 균형이 좋아요' },
  { id: 'gaxe', c: 'heavy', name: '대전투도끼', dmg: 54, wu: 0.94, rec: 0.75, range: 2.6, move: 0.80, block: 0.30, pierce: 0.2, moves: 'LRO', desc: '한 방이 무시무시한 양날 도끼' },
  { id: 'hammer', c: 'heavy', name: '워해머', dmg: 49, wu: 0.88, rec: 0.68, range: 2.4, move: 0.80, block: 0.34, pierce: 0.55, moves: 'LRO', desc: '갑옷째 때려요. 방어를 많이 뚫어요' },
  { id: 'halberd', c: 'heavy', name: '할버드', dmg: 43, wu: 0.84, rec: 0.66, range: 3.4, move: 0.82, block: 0.36, pierce: 0.15, moves: 'LROS', desc: '도끼 달린 긴 창. 제일 멀리서 때려요' },
  { id: 'claymore', c: 'heavy', name: '클레이모어', dmg: 41, wu: 0.72, rec: 0.58, range: 2.75, move: 0.87, block: 0.44, pierce: 0, moves: 'LROS', desc: '무거운 무기 중에 가장 빨라요' },
  { id: 'maul', c: 'heavy', name: '그레이트 몰', dmg: 58, wu: 1.02, rec: 0.82, range: 2.3, move: 0.77, block: 0.28, pierce: 0.45, moves: 'O', desc: '거대한 쇠망치. 내려찍기만 하지만 가장 세요' },
  { id: 'flail', c: 'heavy', name: '모닝스타 플레일', dmg: 47, wu: 0.90, rec: 0.70, range: 2.7, move: 0.81, block: 0.26, pierce: 0.4, moves: 'LRO', desc: '쇠사슬 철퇴. 방어를 꽤 뚫어요' },
  // ---- 중간 ----
  { id: 'long', c: 'medium', name: '롱소드', dmg: 30, wu: 0.52, rec: 0.44, range: 2.3, move: 0.96, block: 0.40, pierce: 0, moves: 'LROS', desc: '기사의 기본 검. 모든 방향으로 공격해요' },
  { id: 'bastard', c: 'medium', name: '바스타드 소드', dmg: 33, wu: 0.57, rec: 0.48, range: 2.45, move: 0.93, block: 0.40, pierce: 0, moves: 'LROS', desc: '롱소드보다 조금 길고 묵직해요' },
  { id: 'mace', c: 'medium', name: '플랜지 메이스', dmg: 31, wu: 0.58, rec: 0.50, range: 1.95, move: 0.95, block: 0.30, pierce: 0.4, moves: 'LRO', desc: '날개 달린 철퇴. 방어를 뚫어요' },
  { id: 'axe', c: 'medium', name: '수염도끼', dmg: 34, wu: 0.60, rec: 0.52, range: 2.05, move: 0.94, block: 0.30, pierce: 0.15, moves: 'LRO', desc: '바이킹 도끼. 중간 무기 중 가장 세요' },
  { id: 'falchion', c: 'medium', name: '팔치온', dmg: 28, wu: 0.47, rec: 0.42, range: 2.05, move: 0.98, block: 0.36, pierce: 0, moves: 'LRO', desc: '넓은 외날 칼. 빠르게 베요' },
  { id: 'spear', c: 'medium', name: '창', dmg: 27, wu: 0.50, rec: 0.44, range: 3.2, move: 0.95, block: 0.32, pierce: 0.1, moves: 'SO', desc: '찌르기 전문. 멀리서 콕콕 찔러요' },
  { id: 'pick', c: 'medium', name: '워픽', dmg: 32, wu: 0.62, rec: 0.50, range: 2.0, move: 0.93, block: 0.28, pierce: 0.6, moves: 'LRO', desc: '뾰족한 망치. 방어를 가장 잘 뚫어요' },
  // ---- 가벼운 ----
  { id: 'dagger', c: 'light', name: '단검', dmg: 14, wu: 0.28, rec: 0.26, range: 1.55, move: 1.12, block: 0.22, pierce: 0, moves: 'LRS', desc: '아주 빠른 짧은 칼' },
  { id: 'rapier', c: 'light', name: '레이피어', dmg: 16, wu: 0.34, rec: 0.30, range: 2.45, move: 1.05, block: 0.30, pierce: 0.1, moves: 'SLR', desc: '가늘고 긴 찌르기 검. 가벼운 무기 중 가장 길어요' },
  { id: 'short', c: 'light', name: '숏소드', dmg: 17, wu: 0.34, rec: 0.30, range: 1.9, move: 1.06, block: 0.32, pierce: 0, moves: 'LROS', desc: '가볍고 튼튼한 짧은 검. 방어가 좋아요' },
  { id: 'hatchet', c: 'light', name: '손도끼', dmg: 19, wu: 0.38, rec: 0.32, range: 1.6, move: 1.06, block: 0.22, pierce: 0.15, moves: 'LRO', desc: '가벼운 무기 중 가장 세요' },
  { id: 'stiletto', c: 'light', name: '스틸레토', dmg: 12, wu: 0.25, rec: 0.24, range: 1.45, move: 1.15, block: 0.18, pierce: 0.6, moves: 'S', desc: '바늘 같은 단검. 제일 빠르고 방어를 뚫어요' },
  { id: 'sickle', c: 'light', name: '전투 낫', dmg: 15, wu: 0.30, rec: 0.28, range: 1.65, move: 1.10, block: 0.20, pierce: 0.2, moves: 'LRO', desc: '휘어진 날로 빠르게 베어요' },
  { id: 'messer', c: 'light', name: '메서', dmg: 16, wu: 0.32, rec: 0.28, range: 1.85, move: 1.08, block: 0.28, pierce: 0, moves: 'LRO', desc: '한 손 칼. 빠르고 무난해요' },
];
const WMAP = {}; WEAPONS.forEach((w) => { WMAP[w.id] = w; });
const W = (id) => WMAP[id] || WMAP.long;
const twoHanded = (w) => w.c === 'heavy' || w.id === 'spear';

// ---------- 무기 모델 (손잡이 = 원점, 날은 +Y 방향, 날의 '날 쪽'은 +Z) ----------
const WM = {
  steel: cmat(0xc9ced6, { shininess: 90, specular: 0x888888 }),
  dark: cmat(0x55585e, { shininess: 60 }),
  gold: cmat(0xd4a640, { shininess: 80, specular: 0x886622 }),
  bronze: cmat(0xa8703a, { shininess: 60 }),
  wood: cmat(0x6b4526), woodL: cmat(0x8a6038),
  leather: cmat(0x3a2416), red: cmat(0x8a1e1e),
};
function put(g, o) { g.add(o); return o; }
function mesh(geo, m, x = 0, y = 0, z = 0) { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.castShadow = true; return o; }
const cyl = (r1, r2, h, s = 8) => new THREE.CylinderGeometry(r1, r2, h, s);
const box = (w, h, d) => new THREE.BoxGeometry(w, h, d);
function blade(g, len, w, th, m, y0, taper = 0.25) { // 끝이 뾰족한 칼날
  const geo = new THREE.BoxGeometry(th, len, w, 1, 4, 1);
  const p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const yy = p.getY(i) / len + 0.5; // 0..1
    if (yy > 1 - taper) { const k = (1 - yy) / taper; p.setZ(i, p.getZ(i) * Math.max(0.02, k)); }
    if (Math.abs(p.getZ(i)) > 0.001) p.setX(i, p.getX(i) * 0.35); // 날 가장자리를 얇게
  }
  geo.computeVertexNormals();
  return put(g, mesh(geo, m, 0, y0 + len / 2, 0));
}
function grip(g, len, m = WM.leather, r = 0.022) { put(g, mesh(cyl(r, r, len), m, 0, len / 2 - 0.12, 0)); put(g, mesh(new THREE.SphereGeometry(r * 1.7, 8, 6), WM.gold, 0, -0.13, 0)); }
function guard(g, w, y, m = WM.gold) { put(g, mesh(box(0.035, 0.035, w), m, 0, y, 0)); }
function spikeBall(g, r, y, m) {
  put(g, mesh(new THREE.IcosahedronGeometry(r, 1), m, 0, y, 0));
  const sp = cyl(0, r * 0.32, r * 0.8, 5);
  const dirs = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, 0, 1], [0, 0, -1], [0.7, 0.7, 0], [-0.7, 0.7, 0], [0, 0.7, 0.7], [0, 0.7, -0.7], [0.7, -0.5, 0.5], [-0.7, -0.5, -0.5]];
  for (const d of dirs) {
    const v = V3(...d).normalize(); const s = mesh(sp, m, v.x * r * 1.2, y + v.y * r * 1.2, v.z * r * 1.2);
    s.quaternion.setFromUnitVectors(V3(0, 1, 0), v); g.add(s);
  }
}
function buildWeapon(id) {
  const g = new THREE.Group(); let len = 1;
  switch (id) {
    case 'zwei': grip(g, 0.5, WM.leather); guard(g, 0.46, 0.38); put(g, mesh(box(0.03, 0.03, 0.12), WM.gold, 0, 0.5, 0)); blade(g, 1.35, 0.075, 0.02, WM.steel, 0.4); len = 1.75; break;
    case 'gaxe': {
      put(g, mesh(cyl(0.028, 0.03, 1.7), WM.wood, 0, 0.6, 0)); grip(g, 0.2);
      const head = new THREE.Shape(); head.moveTo(0, -0.05); head.quadraticCurveTo(0.18, -0.24, 0.34, -0.2); head.quadraticCurveTo(0.28, 0.1, 0.34, 0.38); head.quadraticCurveTo(0.18, 0.32, 0, 0.18);
      const hg = new THREE.ExtrudeGeometry(head, { depth: 0.025, bevelEnabled: false });
      const a = mesh(hg, WM.steel, 0, 1.25, 0); a.rotation.y = -Math.PI / 2; a.position.x = 0.012; g.add(a);
      const b = mesh(hg, WM.steel, 0, 1.25, 0); b.rotation.y = Math.PI / 2; b.position.x = -0.012; g.add(b);
      put(g, mesh(box(0.07, 0.24, 0.07), WM.dark, 0, 1.32, 0)); len = 1.6; break;
    }
    case 'hammer':
      put(g, mesh(cyl(0.026, 0.028, 1.5), WM.dark, 0, 0.6, 0)); grip(g, 0.3);
      put(g, mesh(box(0.14, 0.14, 0.24), WM.steel, 0, 1.3, 0.04)); put(g, mesh(cyl(0.0, 0.055, 0.22, 4), WM.steel, 0, 1.3, -0.2)).rotation.x = -Math.PI / 2;
      put(g, mesh(cyl(0, 0.03, 0.2, 4), WM.steel, 0, 1.45, 0)); len = 1.45; break;
    case 'halberd': {
      put(g, mesh(cyl(0.024, 0.026, 2.2), WM.woodL, 0, 0.85, 0)); grip(g, 0.2);
      blade(g, 0.4, 0.07, 0.02, WM.steel, 1.92);
      const s = new THREE.Shape(); s.moveTo(0, 0); s.lineTo(0.28, -0.08); s.quadraticCurveTo(0.34, 0.12, 0.28, 0.3); s.lineTo(0, 0.2);
      const m1 = mesh(new THREE.ExtrudeGeometry(s, { depth: 0.02, bevelEnabled: false }), WM.steel, 0.01, 1.7, 0); m1.rotation.y = -Math.PI / 2; g.add(m1);
      put(g, mesh(cyl(0, 0.03, 0.22, 4), WM.steel, 0, 1.82, -0.12)).rotation.x = -Math.PI / 2;
      len = 2.3; break;
    }
    case 'claymore': grip(g, 0.42, WM.red); put(g, mesh(box(0.035, 0.05, 0.44), WM.dark, 0, 0.32, 0));
      [-1, 1].forEach((s) => put(g, mesh(new THREE.TorusGeometry(0.035, 0.008, 4, 8), WM.dark, 0, 0.32, s * 0.24)));
      blade(g, 1.2, 0.07, 0.02, WM.steel, 0.34); len = 1.55; break;
    case 'maul':
      put(g, mesh(cyl(0.03, 0.032, 1.45), WM.wood, 0, 0.55, 0)); grip(g, 0.2);
      put(g, mesh(box(0.26, 0.24, 0.42), WM.dark, 0, 1.3, 0)); put(g, mesh(box(0.28, 0.06, 0.44), WM.steel, 0, 1.18, 0)); put(g, mesh(box(0.28, 0.06, 0.44), WM.steel, 0, 1.42, 0));
      len = 1.4; break;
    case 'flail': {
      put(g, mesh(cyl(0.026, 0.028, 0.75), WM.wood, 0, 0.25, 0)); grip(g, 0.2);
      for (let i = 0; i < 6; i++) put(g, mesh(new THREE.TorusGeometry(0.03, 0.009, 4, 8), WM.dark, 0, 0.66 + i * 0.07, 0)).rotation.y = i % 2 ? Math.PI / 2 : 0;
      spikeBall(g, 0.11, 1.18, WM.dark); len = 1.3; break;
    }
    case 'long': grip(g, 0.26, WM.leather); guard(g, 0.26, 0.15); blade(g, 0.95, 0.055, 0.016, WM.steel, 0.16); len = 1.1; break;
    case 'bastard': grip(g, 0.32, WM.red); guard(g, 0.3, 0.2, WM.steel); put(g, mesh(box(0.03, 0.08, 0.04), WM.steel, 0, 0.24, 0)); blade(g, 1.05, 0.06, 0.017, WM.steel, 0.22); len = 1.27; break;
    case 'mace':
      put(g, mesh(cyl(0.022, 0.024, 0.72), WM.dark, 0, 0.24, 0)); grip(g, 0.2);
      for (let i = 0; i < 7; i++) { const a = (i / 7) * Math.PI * 2; const f = mesh(box(0.012, 0.18, 0.08), WM.steel, Math.cos(a) * 0.045, 0.66, Math.sin(a) * 0.045); f.rotation.y = -a; g.add(f); }
      put(g, mesh(cyl(0.045, 0.045, 0.2, 7), WM.dark, 0, 0.66, 0)); len = 0.78; break;
    case 'axe': {
      put(g, mesh(cyl(0.022, 0.024, 0.85), WM.woodL, 0, 0.3, 0)); grip(g, 0.2);
      const s = new THREE.Shape(); s.moveTo(0, 0.05); s.lineTo(0.08, 0.04); s.quadraticCurveTo(0.12, -0.12, 0.24, -0.18); s.quadraticCurveTo(0.26, 0.04, 0.22, 0.12); s.lineTo(0, 0.12);
      const m1 = mesh(new THREE.ExtrudeGeometry(s, { depth: 0.022, bevelEnabled: false }), WM.steel, 0.011, 0.6, 0); m1.rotation.y = -Math.PI / 2; g.add(m1);
      len = 0.8; break;
    }
    case 'falchion': {
      grip(g, 0.24, WM.leather); guard(g, 0.18, 0.13, WM.bronze);
      const s = new THREE.Shape(); s.moveTo(-0.025, 0); s.lineTo(0.025, 0); s.lineTo(0.05, 0.55); s.quadraticCurveTo(0.06, 0.78, -0.01, 0.86); s.lineTo(-0.025, 0.6); s.lineTo(-0.025, 0);
      const m1 = mesh(new THREE.ExtrudeGeometry(s, { depth: 0.012, bevelEnabled: false }), WM.steel, 0.006, 0.14, 0); m1.rotation.y = -Math.PI / 2; g.add(m1);
      len = 1.0; break;
    }
    case 'spear': put(g, mesh(cyl(0.02, 0.022, 2.0), WM.woodL, 0, 0.6, 0)); grip(g, 0.2); blade(g, 0.32, 0.07, 0.02, WM.steel, 1.6, 0.6); put(g, mesh(cyl(0.03, 0.025, 0.06), WM.dark, 0, 1.6, 0)); len = 1.92; break;
    case 'pick':
      put(g, mesh(cyl(0.022, 0.024, 0.82), WM.wood, 0, 0.28, 0)); grip(g, 0.2);
      put(g, mesh(box(0.06, 0.08, 0.1), WM.dark, 0, 0.68, 0));
      put(g, mesh(cyl(0, 0.03, 0.26, 4), WM.steel, 0, 0.68, 0.17)).rotation.x = Math.PI / 2;
      put(g, mesh(box(0.06, 0.06, 0.08), WM.steel, 0, 0.68, -0.08)); len = 0.75; break;
    case 'dagger': grip(g, 0.13, WM.leather, 0.018); guard(g, 0.12, 0.03, WM.dark); blade(g, 0.3, 0.04, 0.012, WM.steel, 0.04, 0.4); len = 0.34; break;
    case 'rapier': {
      grip(g, 0.2, WM.dark, 0.018);
      const cup = mesh(new THREE.SphereGeometry(0.07, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2), WM.gold, 0, 0.1, 0); g.add(cup);
      guard(g, 0.22, 0.1, WM.gold); put(g, mesh(new THREE.TorusGeometry(0.06, 0.007, 4, 10, Math.PI), WM.gold, 0, 0.0, 0.0)).rotation.y = Math.PI / 2;
      blade(g, 1.0, 0.022, 0.012, WM.steel, 0.1, 0.15); len = 1.1; break;
    }
    case 'short': grip(g, 0.16, WM.red); guard(g, 0.2, 0.06, WM.steel); blade(g, 0.6, 0.06, 0.016, WM.steel, 0.07, 0.2); len = 0.67; break;
    case 'hatchet': {
      put(g, mesh(cyl(0.02, 0.022, 0.55), WM.woodL, 0, 0.18, 0)); grip(g, 0.12);
      const s = new THREE.Shape(); s.moveTo(0, -0.02); s.lineTo(0.15, -0.08); s.quadraticCurveTo(0.18, 0.04, 0.15, 0.12); s.lineTo(0, 0.08);
      const m1 = mesh(new THREE.ExtrudeGeometry(s, { depth: 0.02, bevelEnabled: false }), WM.steel, 0.01, 0.4, 0); m1.rotation.y = -Math.PI / 2; g.add(m1);
      len = 0.52; break;
    }
    case 'stiletto': grip(g, 0.12, WM.dark, 0.016); guard(g, 0.08, 0.02, WM.gold); put(g, mesh(cyl(0.001, 0.012, 0.34, 4), WM.steel, 0, 0.2, 0)); len = 0.37; break;
    case 'sickle': {
      put(g, mesh(cyl(0.02, 0.022, 0.3), WM.wood, 0, 0.05, 0)); grip(g, 0.12);
      const c = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.014, 4, 16, Math.PI * 1.15), WM.steel); c.castShadow = true;
      c.rotation.y = Math.PI / 2; c.position.set(0, 0.38, 0.2); c.rotation.x = Math.PI * 0.95; g.add(c); len = 0.6; break;
    }
    case 'messer': {
      grip(g, 0.18, WM.wood); guard(g, 0.14, 0.07, WM.steel); put(g, mesh(cyl(0.008, 0.008, 0.05), WM.steel, 0, 0.07, 0.05)).rotation.x = Math.PI / 2;
      const s = new THREE.Shape(); s.moveTo(-0.02, 0); s.lineTo(0.025, 0); s.lineTo(0.03, 0.55); s.quadraticCurveTo(0.02, 0.68, -0.02, 0.72); s.lineTo(-0.02, 0);
      const m1 = mesh(new THREE.ExtrudeGeometry(s, { depth: 0.012, bevelEnabled: false }), WM.steel, 0.006, 0.08, 0); m1.rotation.y = -Math.PI / 2; g.add(m1);
      len = 0.8; break;
    }
    default: grip(g, 0.26); blade(g, 0.95, 0.055, 0.016, WM.steel, 0.16); len = 1.1;
  }
  g.userData.len = len;
  return g;
}

// ---------- 무기 고르기 화면의 미리보기 그림 ----------
let _prevR = null;
function weaponThumb(id) {
  if (!_prevR) {
    _prevR = { r: new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true }), s: new THREE.Scene(), c: new THREE.PerspectiveCamera(30, 2.4, 0.1, 20) };
    _prevR.r.setSize(240, 100); _prevR.r.outputEncoding = THREE.sRGBEncoding;
    _prevR.s.add(new THREE.HemisphereLight(0xffffff, 0x664422, 0.9)); const d = new THREE.DirectionalLight(0xffffff, 0.9); d.position.set(2, 3, 4); _prevR.s.add(d);
  }
  const P = _prevR; const w = buildWeapon(id); const L = w.userData.len;
  const holder = new THREE.Group(); holder.add(w); w.position.y = -L / 2 + 0.06; holder.rotation.z = -Math.PI / 2; holder.rotation.x = 0.35; holder.rotation.y = -0.5;
  P.s.add(holder);
  P.c.position.set(0, 0, 0.25 + L * 0.72); P.c.lookAt(0, 0, 0);
  P.r.render(P.s, P.c);
  P.s.remove(holder);
  return P.r.domElement.toDataURL();
}
const THUMBS = {};
