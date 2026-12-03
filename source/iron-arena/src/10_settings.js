// ================= 설정 =================
const KEY_NAMES = { Space: 'Space', ShiftLeft: '왼쪽 Shift', ShiftRight: '오른쪽 Shift', ControlLeft: '왼쪽 Ctrl', ControlRight: '오른쪽 Ctrl', AltLeft: '왼쪽 Alt', AltRight: '오른쪽 Alt', Tab: 'Tab', CapsLock: 'CapsLock', Enter: 'Enter', Backspace: 'Backspace', ArrowUp: '↑', ArrowDown: '↓', ArrowLeft: '←', ArrowRight: '→', Backquote: '`', Minus: '-', Equal: '=', BracketLeft: '[', BracketRight: ']', Semicolon: ';', Quote: "'", Comma: ',', Period: '.', Slash: '/', Backslash: '\\' };
function keyName(code) {
  if (!code) return '없음';
  if (KEY_NAMES[code]) return KEY_NAMES[code];
  if (code.startsWith('Key')) return code.slice(3);
  if (code.startsWith('Digit')) return code.slice(5);
  if (code.startsWith('Numpad')) return '숫자패드 ' + code.slice(6);
  return code;
}
const KEY_ACTIONS = [
  ['fwd', '앞으로'], ['back', '뒤로'], ['left', '왼쪽'], ['right', '오른쪽'], ['run', '달리기'], ['jump', '점프'],
  ['parry', '패링'], ['heal', '회복약'], ['dash', '대쉬'], ['weapon', '무기 바꾸기 (준비 시간)'], ['board', '점수판'],
];
// 설정 항목: [키, 이름, 종류, 옵션, 설명]
const S_TABS = {
  ctrl: [
    ['sens', '마우스 감도', 'range', { min: 0.1, max: 3, step: 0.05, fmt: (v) => v.toFixed(2) }],
    ['invertY', '위아래 반전', 'toggle', null, '마우스를 올리면 아래를 봐요'],
    ['swapMouse', '마우스 버튼 바꾸기', 'toggle', null, '켜면 우클릭 공격 · 좌클릭 방어'],
    ['blockToggle', '방어 방식', 'seg', [[false, '누르고 있기'], [true, '눌러서 켜고 끄기']]],
    ['runToggle', '달리기 방식', 'seg', [[false, '누르고 있기'], [true, '눌러서 켜고 끄기']]],
  ],
  view: [
    ['fullscreen', '전체화면', 'fs', null, 'F11 키로도 돼요'],
    ['quality', '그래픽 품질', 'seg', [[0, '낮음'], [1, '중간'], [2, '높음']], '낮음: 그림자 끄기 · 해상도 낮춤 (느린 컴퓨터용)'],
    ['fov', '시야각 (FOV)', 'range', { min: 55, max: 105, step: 1, fmt: (v) => v + '°' }],
    ['viewDist', '보이는 거리', 'range', { min: 0.6, max: 2, step: 0.1, fmt: (v) => Math.round(v * 100) + '%' }, '안개가 시작되는 거리'],
    ['bright', '밝기', 'range', { min: 0.6, max: 1.5, step: 0.05, fmt: (v) => Math.round(v * 100) + '%' }],
    ['camDist', '카메라 거리', 'range', { min: 2, max: 5.5, step: 0.1, fmt: (v) => v.toFixed(1) + 'm' }],
    ['camSide', '카메라 위치', 'seg', [[-1, '왼쪽 어깨'], [0, '가운데'], [1, '오른쪽 어깨']]],
    ['shake', '화면 흔들림', 'toggle', null, '맞거나 패링할 때 화면이 흔들려요'],
  ],
  hud: [
    ['incoming', '공격 방향 표시', 'toggle', null, '상대 공격이 오는 쪽을 조준점 둘레에 빨갛게 (패링 도우미)'],
    ['dmgNum', '대미지 숫자', 'toggle'],
    ['tags', '이름표·체력바', 'toggle', null, '다른 사람 머리 위'],
    ['keyHelp', '조작키 안내', 'toggle', null, '화면 오른쪽 아래'],
    ['showFps', 'FPS 표시', 'toggle'],
    ['cross', '조준점 색', 'seg', [['#ffffff', '흰색'], ['#5aff6a', '초록'], ['#ffe14a', '노랑'], ['#ff4a4a', '빨강'], ['#4ae0ff', '하늘']]],
    ['crossSize', '조준점 크기', 'range', { min: 0.6, max: 1.8, step: 0.1, fmt: (v) => Math.round(v * 100) + '%' }],
  ],
  sound: [
    ['vol', '전체 소리', 'range', { min: 0, max: 1, step: 0.05, fmt: (v) => Math.round(v * 100) + '%' }],
    ['sfx', '효과음 크기', 'range', { min: 0, max: 1.5, step: 0.05, fmt: (v) => Math.round(v * 100) + '%' }],
  ],
};
let sTab = 'ctrl', capturing = null, settingsFrom = null;
function openSettings() {
  settingsFrom = G.overlay; G.overlay = 'settings';
  if (document.pointerLockElement) document.exitPointerLock();
  $('settings').classList.remove('hide'); renderSettings();
}
function closeSettings() {
  capturing = null; window.keyCapture = null;
  $('settings').classList.add('hide');
  G.overlay = settingsFrom; settingsFrom = null;
  if (G.overlay === 'pause') $('pause').classList.remove('hide');
}
document.querySelectorAll('#settings .stab').forEach((b) => { b.onclick = () => { sTab = b.dataset.t; capturing = null; window.keyCapture = null; renderSettings(); }; });
$('b-sdone').onclick = closeSettings;
$('b-sreset').onclick = () => {
  if (sTab === 'keys') SETTINGS.keys = Object.assign({}, DEFAULT_KEYS);
  else for (const [k] of S_TABS[sTab]) if (k in DEFAULT_SETTINGS) SETTINGS[k] = DEFAULT_SETTINGS[k];
  saveSettings(); applySettings(); renderSettings();
};
['b-tsettings', 'b-lsettings', 'b-psettings'].forEach((id) => { $(id).onclick = openSettings; });

function renderSettings() {
  document.querySelectorAll('#settings .stab').forEach((b) => b.classList.toggle('on', b.dataset.t === sTab));
  const body = $('sbody');
  if (sTab === 'keys') {
    body.innerHTML = KEY_ACTIONS.map(([k, n]) => `<div class="srow"><div class="lb">${n}</div><div><button class="kbtn ${capturing === k ? 'wait' : ''}" data-k="${k}">${capturing === k ? '키를 누르세요… (Esc 취소)' : esc(keyName(SETTINGS.keys[k]))}</button></div><div></div></div>`).join('') +
      `<div class="srow"><div class="lb">공격 · 방어</div><div style="color:#c9b38b;font-size:13px">${SETTINGS.swapMouse ? '우클릭 공격 · 좌클릭 방어' : '좌클릭 공격 · 우클릭 방어'} <small style="color:#9c8a6c">(조작 탭에서 바꿔요)</small></div><div></div></div>`;
    body.querySelectorAll('.kbtn').forEach((b) => { b.onclick = () => { capturing = b.dataset.k; window.keyCapture = onCapture; renderSettings(); }; });
    return;
  }
  body.innerHTML = S_TABS[sTab].map(([k, name, type, opt, help]) => {
    const v = SETTINGS[k]; let ctl = '', val = '';
    if (type === 'range') { ctl = `<input type="range" data-k="${k}" min="${opt.min}" max="${opt.max}" step="${opt.step}" value="${v}">`; val = opt.fmt(+v); }
    else if (type === 'toggle') ctl = `<div class="seg"><button data-k="${k}" data-v="1" class="${v ? 'on' : ''}">켜기</button><button data-k="${k}" data-v="0" class="${!v ? 'on' : ''}">끄기</button></div>`;
    else if (type === 'seg') ctl = `<div class="seg">${opt.map(([ov, on], i) => `<button data-k="${k}" data-i="${i}" class="${v === ov ? 'on' : ''}">${on}</button>`).join('')}</div>`;
    else if (type === 'fs') ctl = `<div class="seg"><button id="b-fs" class="${document.fullscreenElement ? 'on' : ''}">${document.fullscreenElement ? '전체화면 끄기' : '전체화면으로'}</button></div>`;
    return `<div class="srow"><div class="lb">${name}${help ? `<small>${help}</small>` : ''}</div><div>${ctl}</div><div class="val" id="sv-${k}">${val}</div></div>`;
  }).join('');
  body.querySelectorAll('input[type=range]').forEach((inp) => {
    inp.oninput = () => { const k = inp.dataset.k, row = S_TABS[sTab].find((r) => r[0] === k); SETTINGS[k] = +inp.value; $('sv-' + k).textContent = row[3].fmt(+inp.value); saveSettings(); applySettings(); };
  });
  body.querySelectorAll('.seg button[data-k]').forEach((b) => {
    b.onclick = () => {
      const k = b.dataset.k, row = S_TABS[sTab].find((r) => r[0] === k);
      SETTINGS[k] = row[2] === 'toggle' ? b.dataset.v === '1' : row[3][+b.dataset.i][0];
      saveSettings(); applySettings(); renderSettings();
    };
  });
  const fs = $('b-fs'); if (fs) fs.onclick = toggleFullscreen;
}
function onCapture(code) {
  const act = capturing; capturing = null; window.keyCapture = null;
  if (act && code !== 'Escape') {
    const old = SETTINGS.keys[act];
    for (const k in SETTINGS.keys) if (k !== act && SETTINGS.keys[k] === code) SETTINGS.keys[k] = old; // 겹치면 서로 바꿔요
    SETTINGS.keys[act] = code; saveSettings(); applySettings();
  }
  renderSettings();
}
function toggleFullscreen() {
  try {
    if (document.fullscreenElement) document.exitFullscreen();
    else { const p = document.documentElement.requestFullscreen(); if (p && p.catch) p.catch(() => popup('이 브라우저에서는 전체화면이 막혀 있어요', '#ff8a70')); }
  } catch (e) {}
}
document.addEventListener('fullscreenchange', () => { if (G.overlay === 'settings' && sTab === 'view') renderSettings(); });

// ---------- 적용 ----------
let curQuality = -1;
function applyQuality() {
  const q = SETTINGS.quality; if (q === curQuality) return; curQuality = q;
  const dpr = window.devicePixelRatio || 1;
  renderer.setPixelRatio(q === 0 ? Math.min(0.75, dpr) : q === 1 ? Math.min(1, dpr) : Math.min(1.75, dpr));
  renderer.setSize(innerWidth, innerHeight);
  sun.castShadow = q > 0;
  const size = q === 1 ? 1024 : 2048;
  if (sun.shadow.mapSize.x !== size) { sun.shadow.mapSize.set(size, size); if (sun.shadow.map) { sun.shadow.map.dispose(); sun.shadow.map = null; } }
  try { if (FX) FX.quality = q === 0 ? 0.5 : 0.8; } catch (e) {}
}
function applyView() {
  if (!scene.fog) return;
  if (scene.fog.baseNear == null || scene.fog._map !== WORLD.id) { scene.fog.baseNear = scene.fog.near; scene.fog.baseFar = scene.fog.far; scene.fog._map = WORLD.id; }
  scene.fog.near = scene.fog.baseNear * SETTINGS.viewDist; scene.fog.far = scene.fog.baseFar * SETTINGS.viewDist;
  camera.far = Math.max(200, scene.fog.far + 60); camera.updateProjectionMatrix();
}
function applySettings() {
  camera.fov = SETTINGS.fov; camera.updateProjectionMatrix();
  applyQuality(); applyView();
  renderer.domElement.style.filter = SETTINGS.bright !== 1 ? `brightness(${SETTINGS.bright})` : '';
  AU.setVol(SETTINGS.vol * SETTINGS.sfx);
  const c = $('cross'); c.style.setProperty('--cc', SETTINGS.cross); c.style.setProperty('--cs', SETTINGS.crossSize);
  $('keys').classList.toggle('hide', !SETTINGS.keyHelp);
  $('fps').classList.toggle('hide', !SETTINGS.showFps);
  const K = (a) => `<b>${esc(keyName(KB(a)))}</b>`, ml = SETTINGS.swapMouse ? '우클릭' : '좌클릭', mr = SETTINGS.swapMouse ? '좌클릭' : '우클릭';
  $('keys').innerHTML = `공격 <b>${ml}</b> · 방향 <b>마우스 움직임</b><br>방어 <b>${mr}</b>(${SETTINGS.blockToggle ? '켜고 끄기' : '누르기'}) · 패링 ${K('parry')}<br>` +
    `회복약 ${K('heal')} · 대쉬 ${K('dash')}(4초) · 달리기 ${K('run')} · 점프 ${K('jump')}<br>무기 바꾸기 ${K('weapon')}(준비 시간) · 점수 ${K('board')} · 메뉴 <b>Esc</b>`;
  $('dash').innerHTML = `<span class="cd" id="dashcd"></span>💨 대쉬 ${K('dash')}`;
  $('potion').innerHTML = `<span class="ico"></span>회복약 ${K('heal')}`;
}
// FPS
let fpsN = 0, fpsT0 = 0;
function fpsTick(t) {
  if (!SETTINGS.showFps) return;
  fpsN++; if (t - fpsT0 >= 0.5) { $('fps').textContent = Math.round(fpsN / (t - fpsT0)) + ' FPS'; fpsN = 0; fpsT0 = t; }
}
applySettings();
addEventListener('keydown', (e) => { if (e.code === 'Escape' && G.overlay === 'settings' && !capturing) closeSettings(); });
