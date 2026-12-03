// ===================== 대화 · 친밀도 · 부탁 · 선물 · 가방 · 상점 · 외모 꾸미기 =====================
const TALK = (() => {
  const T = { speaking: null, roomNpcs: {} };
  const LAST = ['김', '이', '박', '최', '정', '강', '조', '윤', '장', '임', '오', '한', '신', '허', '왕', '방', '마', '구', '탁', '봉'];
  const FIRST = ['똥개', '치킨', '덕배', '말숙', '춘식', '갑순', '복동', '삼식', '만두', '감자', '순대', '대충', '뚱이', '짱구', '깨순', '두부', '콩떡', '멸치', '곰탱', '꼬막', '호떡', '찐빵', '돌쇠', '봉팔', '막례', '오징', '허세', '방구', '까불', '쭈꾸미', '단무지', '꽈배기', '수박', '참치'];
  const PERS = {
    허세: { face: '😎', hi: ['나? 이 동네 주식 고수지. 어제 3억 벌었어. (거짓말)', '내 차 람보르기니인데 오늘은 겸손하게 걸어왔어.', '후… 너무 잘생겨서 피곤하다.'], gag: ['내 개인기! 눈 안 깜빡이기… …… ……… (눈물 줄줄)', '문워크 간다~ (뒤로 넘어짐)'], bye: '그래, 내 사인은 다음에 해줄게.' },
    수줍: { face: '😳', hi: ['아… 아녕하세여…', '(눈을 못 마주친다)', '저, 저한테 말 거신 거예요…?'], gag: ['개, 개인기는… 귀 움직이기…! (안 움직인다)', '(얼굴이 빨개져서 도망가려다 멈춤)'], bye: '아… 안녕히… 가세여…' },
    수다: { face: '🤪', hi: ['어머 안녕! 내 얘기 좀 들어봐, 우리 옆집 고양이가 글쎄 라면을 끓였대!', '오늘 아침에 계란 세 개 먹었는데 하나가 쌍란이었어! 대박이지?', '나 어제 꿈에서 스카이 타워 샀어. 근데 깨니까 반지하더라.'], gag: ['개인기? 숨 안 쉬고 말하기! 가나다라마바사아자차카타파하… 헥헥', '삐약삐약 병아리 춤! 삐약!'], bye: '또 놀러 와! 할 얘기 백 개 남았어!' },
    투덜: { face: '😤', hi: ['뭐요. 바빠요.', '요즘 물가가 미쳤어 아주. 삼각김밥이 얼마야 이게.', '월요일 싫어. 화요일도 싫어.'], gag: ['개인기 없어. …알았어, 한숨 크게 쉬기. 하아아아아아…', '(투덜대면서 춤을 춘다. 의외로 잘 춘다)'], bye: '그래 가. 가라고.' },
    철학: { face: '🧐', hi: ['인생은… 주식 차트 같은 거야. 오르락내리락…', '우리는 왜 사는 걸까… 아, 배고파서구나.', '자네, 돈이 행복을 살 수 있다고 믿나? …난 믿네.'], gag: ['개인기란… 존재 그 자체지. (가만히 서 있다)', '명상 춤을 보여주지. (아주 느리게 흔든다)'], bye: '가게. 자네의 차트에 빨간 불이 가득하길.' },
    엉뚱: { face: '🤡', hi: ['나 사실 외계인이야. 비밀이야. 쉿.', '방금 비둘기랑 대화했어. 걔가 주식 하래.', '내 신발 왼쪽 오른쪽 바꿔 신었는데 아무도 몰라.'], gag: ['개인기! 콧구멍으로 휘파람 불기! 피~요오옹~', '오징어 춤 가즈아~!'], bye: '안녕! 우주에서 또 만나!' },
  };
  const PKEYS = Object.keys(PERS);
  T.ITEMS = {
    '삼각김밥': { em: '🍙', price: 1200, eat: 10 }, '컵라면': { em: '🍜', price: 1300, eat: 14 }, '콜라': { em: '🥤', price: 1500, eat: 6 }, '초코바': { em: '🍫', price: 1200, eat: 7 },
    '바나나우유': { em: '🍌', price: 1700, eat: 9 }, '핫바': { em: '🌭', price: 2500, eat: 12 }, '꽃다발': { em: '💐', price: 15000, gift: 3 }, '선물세트': { em: '🎁', price: 50000, gift: 7 }, '복권': { em: '🎫', price: 2000, lotto: true },
  };
  const REQ = ['삼각김밥', '컵라면', '콜라', '초코바', '바나나우유', '핫바'];
  T.citizen = (i) => { const r = srng(i * 977 + 13); return { id: 'c' + i, name: LAST[Math.floor(r() * LAST.length)] + FIRST[Math.floor(r() * FIRST.length)], pers: PKEYS[Math.floor(r() * PKEYS.length)], fav: REQ[Math.floor(r() * REQ.length)], role: 'citizen', title: pick(['지나가는 시민', '동네 주민', '산책 중인 시민', '회사원', '백수', '대학생']) }; };
  T.make = (id, name, role, pers, title, extra) => Object.assign({ id, name, role, pers: pers || pick(PKEYS), fav: pick(REQ), title }, extra || {});
  const fr = (w) => { const f = (S.friends[w.id] = S.friends[w.id] || { f: 0, day: -1, req: null, gift: -1, milestone: 0 }); f.name = w.name + (w.title ? ' · ' + w.title : ''); return f; };
  const hearts = (f) => '❤️'.repeat(Math.min(5, Math.floor(f / 2))) + '🤍'.repeat(Math.max(0, 5 - Math.floor(f / 2)));
  // ---------- 대화창 ----------
  let typing = 0, curNpc = null, curRef = null;
  T.open = (who, ref) => {
    T.speaking = who; curNpc = who; curRef = ref; G.modalOpen = true; G.talkOpen = true;
    try { document.exitPointerLock(); } catch (e) {}
    $('talk').classList.remove('hidden');
    const first = { citizen: () => pick(PERS[who.pers].hi), recep: () => `어서 오세요, ${who.building}입니다~ 무엇을 도와드릴까요?`, guard: () => pick(['수상한 사람은 못 지나가요. …아, 당신은 괜찮아 보이네요.', '(근엄한 표정) …저 사실 배고파요.', '경비 23년차. 엘리베이터는 저쪽입니다.']), emp: () => pick(['아 깜짝이야! 일하는 척… 아니 일하는 중이었어요.', '야근 7일째예요… 살려주세요…', `${who.coName} 다닌 지 3년… 아직도 막내예요.`]), ceo: () => `오오, ${S.portfolio[who.code] ? S.portfolio[who.code].q : 0}주를 가진 귀한 주주님 아니신가! 허허허.`, tourist: () => pick(['와아~ 여기서 보니까 도시가 장난감 같아요!', '저 멀리 바다 보여요? 제 고향은 저 너머예요.', '사진 좀 찍어주실래요? 아 셀카봉 있어요.']), seller: () => pick(['싱싱한 생선 있어요~ 아 낚시 하셨구나!', '오늘 고등어가 아주 그냥 살아서 춤을 춰요!']) }[who.role] || (() => '안녕하세요!');
    T.say(first(), T.menu());
  };
  T.close = () => {
    $('talk').classList.add('hidden'); G.modalOpen = false; G.talkOpen = false;
    if (curRef && curRef.ch === undefined) {} if (curRef && NPCS.release && curRef.mode) NPCS.release(curRef);
    T.speaking = null; curNpc = null; curRef = null; clearInterval(typing);
  };
  T.say = (text, choices) => {
    const w = curNpc, f = fr(w);
    $('tFace').textContent = (PERS[w.pers] || PERS.수다).face;
    $('tName').innerHTML = `${esc(w.name)} <small>${esc(w.title || '')}</small> <span class="hearts">${hearts(f.f)}</span>`;
    const el = $('tText'); el.textContent = ''; let i = 0; clearInterval(typing);
    typing = setInterval(() => { i += 2; el.textContent = text.slice(0, i); if (i % 6 === 0) WORLD.sfx('blip'); if (i >= text.length) clearInterval(typing); }, 22);
    $('tCh').innerHTML = choices.map((c, k) => `<button data-k="${k}">${k + 1}. ${c.t}</button>`).join('');
    $('tCh').querySelectorAll('button').forEach((b) => (b.onclick = () => { clearInterval(typing); el.textContent = text; choices[+b.dataset.k].fn(); }));
    T.choices = choices;
  };
  addEventListener('keydown', (e) => { if (!G.talkOpen) return; const n = parseInt(e.key); if (n >= 1 && T.choices && T.choices[n - 1]) { e.preventDefault(); T.choices[n - 1].fn(); } });
  const back = () => ({ t: '다른 얘기', fn: () => T.say(pick(['응, 또 뭐?', '말해봐!', '……?']), T.menu()) });
  const bye = () => ({ t: '잘 가요 👋', fn: () => { T.say((PERS[curNpc.pers] || PERS.수다).bye || '안녕~', [{ t: '(대화 끝내기)', fn: T.close }]); } });
  T.menu = () => {
    const w = curNpc, f = fr(w), opts = [];
    opts.push({ t: '인사하기 👋', fn: () => {
      let extra = '';
      if (f.day !== S.day) { f.day = S.day; f.f++; extra = ' (친밀도 +1)'; G.fx.text(npcPos().add(V3(0, 2.4, 0)), '❤', { color: '#ff6b8b', size: 0.5 }); }
      let t = pick((PERS[w.pers] || PERS.수다).hi);
      if (f.f >= 5 && f.milestone < 1) { f.milestone = 1; addMoney(10000, w.name + '의 용돈', '🧧'); t = '우리 이제 친구지? 이거 용돈이야! 맛있는 거 사 먹어~'; }
      else if (f.f >= 10 && f.milestone < 2) { f.milestone = 2; t = '너는 이제 내 베프야! 앞으로 주식 소문은 너한테만 제대로 알려줄게.'; }
      T.say(t + extra, T.menu());
    } });
    if (w.role === 'recep') opts.push({ t: '층별 안내 해주세요', fn: () => T.say(ELEV.directory(G.tower), T.menu()) }, { t: '사장님 만나고 싶어요', fn: () => T.say(G.tower === 'tower' ? '회장실은 스카이 타워 주인만 들어갈 수 있어요~' : ELEV.TOWERS[G.tower] && ELEV.TOWERS[G.tower].co ? `사장실은 20층이에요. 주주님(10주 이상)만 엘리베이터 버튼이 눌려요!` : '여긴 사장님이 없어요. 관리실 아저씨는 있어요!', T.menu()) });
    if (w.role === 'ceo') opts.push({ t: '회사에 무슨 일 있어요? (주주 특권)', fn: () => T.say(ceoTip(w), T.menu()) });
    if (w.role === 'emp') opts.push({ t: '회사 분위기 어때요?', fn: () => T.say(empTip(w), T.menu()) });
    if (w.role === 'seller') opts.push({ t: '물고기 팔래요', fn: () => { T.close(); JOBS.sellFish(); } });
    if (w.role !== 'ceo' && w.role !== 'emp') opts.push({ t: '요즘 주식 뭐가 좋아요?', fn: () => T.say(tip(w), T.menu()) });
    if (w.role === 'citizen' || w.role === 'tourist') {
      if (f.req && S.inv[f.req.item]) opts.push({ t: `${T.ITEMS[f.req.item].em} ${f.req.item} 드리기 (부탁)`, fn: () => { S.inv[f.req.item]--; if (!S.inv[f.req.item]) delete S.inv[f.req.item]; addMoney(f.req.reward, w.name + ' 심부름 값', '🙏'); f.f += 2; f.req = null; G.fx.confetti(npcPos().add(V3(0, 2, 0))); T.say(pick(['우와 진짜 사왔어?! 너 최고다!', '감동이야… 눈물 난다… (눈알이 데굴데굴)', '오예! 이거 먹고 힘낼게!']) + ' (친밀도 +2)', T.menu()); } });
      else opts.push({ t: '도와드릴 거 있어요?', fn: () => {
        if (f.req) return T.say(`아까 말한 ${f.req.item}! 편의점(냥이마트)에서 하나만 사다 줘~ ${won(f.req.reward)} 줄게!`, T.menu());
        if (f.reqDay === S.day) return T.say('오늘은 괜찮아! 고마워~', T.menu());
        f.reqDay = S.day; const it = pick(REQ); f.req = { item: it, reward: Math.round(T.ITEMS[it].price * rand(4, 8) / 1000) * 1000 + 2000 };
        T.say(`사실… ${T.ITEMS[it].em} ${it}이(가) 너무 먹고 싶은데 귀찮아서… 냥이마트에서 사다 주면 ${won(f.req.reward)} 줄게!`, T.menu());
      } });
    }
    const giftable = Object.keys(S.inv).filter((k) => S.inv[k] > 0 && !T.ITEMS[k].lotto);
    if (giftable.length) opts.push({ t: '선물 주기 🎁', fn: () => T.say('뭐 주려고? 두근두근…', giftable.map((k) => ({ t: `${T.ITEMS[k].em} ${k} (${S.inv[k]}개)`, fn: () => {
      if (f.gift === S.day) return T.say('오늘은 이미 받았어~ 내일 또 줘! (뻔뻔)', T.menu());
      f.gift = S.day; S.inv[k]--; if (!S.inv[k]) delete S.inv[k];
      const love = k === w.fav, pts = (T.ITEMS[k].gift || 1) + (love ? 2 : 0); f.f += pts;
      G.fx.text(npcPos().add(V3(0, 2.4, 0)), '❤'.repeat(Math.min(3, pts)), { color: '#ff6b8b', size: 0.5 });
      T.say((love ? `헐 ${k}?! 내가 제일 좋아하는 거잖아!! 어떻게 알았어?!` : pick(['오 고마워!', '와 이거 나 주는 거야?', '…감동.'])) + ` (친밀도 +${pts})`, T.menu());
    } })).concat([back()])) });
    opts.push({ t: '개인기 보여주세요!', fn: () => { if (curRef) curRef.dance = 3.5; T.say(pick((PERS[w.pers] || PERS.수다).gag), T.menu()); } });
    opts.push(bye());
    return opts;
  };
  function npcPos() { return curRef && curRef.ch ? curRef.ch.position.clone() : PLAYER.obj.position.clone(); }
  function tip(w) {
    const f = fr(w), acc = Math.min(0.9, 0.55 + f.f * 0.03);
    const ev = MARKET.tomorrow().filter((e) => e.code !== '*');
    if (!ev.length) return pick(['요즘 시장이 조용하네~ 모르겠다!', '주식? 난 적금 해. 하하.']);
    const e = pick(ev), c = MARKET.get(e.code), good = Math.random() < acc ? e.imp > 0 : e.imp < 0;
    return pick([`우리 삼촌이 ${c.name} 다니는데, 내일 회사 분위기가 ${good ? '엄청 좋대' : '완전 초상집이래'}…`, `${c.name}? 내일 ${good ? '대박' : '큰일'} 난다는 소문 있던데? (아님 말고)`, `쉿! 내 꿈에 ${c.name} 사장이 나와서 ${good ? '웃고' : '울고'} 있었어.`]) + (f.f >= 10 ? ' (베프 정보)' : '');
  }
  function empTip(w) {
    const ev = MARKET.events.filter((e) => !e.done && e.code === w.code).sort((a, b) => a.day - b.day || a.t - b.t)[0];
    if (!ev) return pick(['요즘 조용해요. 월급만 안 오르고…', '사장님이 요즘 골프만 치세요.']);
    const good = Math.random() < 0.8 ? ev.imp > 0 : ev.imp < 0;
    return `(소곤소곤) ${ev.day === S.day ? '오늘' : '내일'} 회사에 ${good ? '좋은 발표가 있대요! 다들 신났어요' : '안 좋은 일이 터진대요… 다들 사색이에요'}. 비밀이에요!`;
  }
  function ceoTip(w) {
    const k = 'ceo_' + w.code + '_' + S.day; if (S.flags[k]) return '허허, 오늘은 그만. 내일 또 오게.';
    const ev = MARKET.events.filter((e) => !e.done && e.code === w.code).sort((a, b) => a.day - b.day || a.t - b.t)[0];
    S.flags[k] = 1;
    if (!ev) return '요즘은 큰일이 없네. 조용한 게 최고지, 허허.';
    return `${ev.day === S.day ? '오늘' : '내일'} ${hhmm(ev.t)}쯤 「${ev.txt}」… 이건 우리끼리 비밀일세. 영향은 ${ev.imp > 0 ? '▲ 오를' : '▼ 떨어질'} 거야.`;
  }
  // ---------- 근처 NPC를 상호작용 목록으로 ----------
  T.targets = () => {
    const out = [];
    if (G.area === 'city' && !PLAYER.vehicle) { const p = PLAYER.obj.position; for (const n of NPCS.peds) if (n.ch.visible && Math.abs(n.x - p.x) < 3 && Math.abs(n.z - p.z) < 3) out.push({ x: n.x, z: n.z, r: 2.4, label: () => `💬 ${n.who.name}에게 말 걸기`, act: () => NPCS.talk(n) }); }
    for (const n of T.roomNpcs[G.area] || []) if (!n.dead && n.ch && n.ch.visible) out.push({ x: n.x, z: n.z, r: n.r || 2.4, label: () => `💬 ${n.who.name}${n.who.title ? ' (' + n.who.title + ')' : ''}에게 말 걸기`, act: () => T.open(n.who, n) });
    return out;
  };
  T.addRoomNpc = (area, who, ch, x, z, r) => { (T.roomNpcs[area] = T.roomNpcs[area] || []).push({ who, ch, x, z, r }); };
  // ---------- 상점 (편의점) ----------
  T.shop = () => {
    const render = () => {
      $('mBody').innerHTML = `<p>현금 <b>${won(S.cash)}</b> · 가방 ${Object.values(S.inv).reduce((a, b) => a + b, 0)}개</p><div class="items">${Object.entries(T.ITEMS).map(([k, v]) => `<button class="item" data-k="${k}" style="width:110px;height:104px">${v.em}<small><b>${k}</b></small><small>${won(v.price)}</small><small style="color:#2b8a3e">${v.eat ? '체력 +' + v.eat : v.gift ? '선물용 ❤+' + v.gift : '1등 10만원!'}</small></button>`).join('')}</div><p class="sub" style="color:#7a8396">산 물건은 가방(I 키 · 휴대폰 가방 앱)에 들어가요. 먹거나, 시민에게 선물하거나, 부탁받은 걸 갖다 줘요.</p>`;
      $('mBody').querySelectorAll('[data-k]').forEach((b) => (b.onclick = () => { const k = b.dataset.k, v = T.ITEMS[k]; if (!spend(v.price, '냥이마트 ' + k, v.em)) return; S.inv[k] = (S.inv[k] || 0) + 1; WORLD.sfx('beep'); render(); }));
    };
    UI.openModal('🛒 냥이마트 24', ''); render();
  };
  T.useItem = (k) => {
    const v = T.ITEMS[k]; if (!S.inv[k]) return;
    if (v.lotto) { S.inv[k]--; if (!S.inv[k]) delete S.inv[k]; const r = Math.random(); if (r < 0.01) addMoney(100000, '복권 1등!', '🎉'); else if (r < 0.1) addMoney(5000, '복권 당첨', '🎫'); else UI.toast('🎫', '꽝! 다음 기회에…'); return; }
    if (!v.eat) return UI.toast(v.em, '먹을 수 없어요. 누군가에게 선물해 봐요!');
    if (S.energy >= S.maxEnergy) return UI.toast('😋', '배불러요!');
    S.inv[k]--; if (!S.inv[k]) delete S.inv[k]; gainEnergy(v.eat); UI.toast(v.em, `냠냠 ${k}! 체력 +${v.eat}`); WORLD.sfx('pick');
  };
  // ---------- 외모 꾸미기 (미용실 · 처음 시작) ----------
  T.customize = (cost, done) => {
    const L = Object.assign({ skin: 0xe8b48c, shirt: 0x3a7bd5, pants: 0x2b3550, hair: 'none', hairColor: 0x2a1d14, head: 1.1, nose: 1, stache: false, unibrow: false, glasses: false, teeth: false, oddEyes: false, cross: false, belly: 1, neck: 1, outfit: 'tee' }, S.look || {});
    const OPT = [
      ['피부', 'skin', CHAR.SKINS], ['머리 모양', 'hair', CHAR.HAIR_KINDS], ['머리 색', 'hairColor', CHAR.HAIRS], ['옷', 'outfit', CHAR.OUTFITS], ['윗옷 색', 'shirt', CHAR.SHIRTS], ['바지 색', 'pants', CHAR.PANTS],
      ['머리 크기', 'head', [0.95, 1.1, 1.25, 1.4, 1.6]], ['코 크기', 'nose', [1, 1.6, 2.2, 3]], ['목 길이', 'neck', [1, 1.4, 2, 2.6]], ['배', 'belly', [1, 1.3, 1.6]],
      ['콧수염', 'stache', [false, true]], ['일자 눈썹', 'unibrow', [false, true]], ['안경', 'glasses', [false, true]], ['뻐드렁니', 'teeth', [false, true]], ['짝짝이 눈', 'oddEyes', [false, true]], ['사시', 'cross', [false, true]],
    ];
    const show = (v) => typeof v === 'number' && v > 100 ? `<span style="display:inline-block;width:22px;height:16px;border-radius:4px;background:#${v.toString(16).padStart(6, '0')}"></span>` : typeof v === 'boolean' ? (v ? '있음' : '없음') : String(v);
    let preview = null;
    const pv = () => {
      if (preview) G.scene.remove(preview);
      preview = CHAR.make(Object.assign({}, L, { scale: 1, beard: false, blush: false, walkStyle: 0, eyes: 0.078, mouth: 0.075, ears: 1 }));
      const cam = G.camera, dir = new THREE.Vector3(); cam.getWorldDirection(dir); dir.y = 0; dir.normalize();
      preview.position.copy(cam.position).addScaledVector(dir, 2.6).add(V3(0, -1.55, 0)); preview.position.addScaledVector(new THREE.Vector3(-dir.z, 0, dir.x), -0.9);
      preview.lookAt(cam.position.x, preview.position.y, cam.position.z); G.scene.add(preview); T.preview = preview;
    };
    const render = () => {
      $('mBody').innerHTML = `<p>${cost ? `미용실 이용료 <b>${won(cost)}</b>` : '나만의 병맛 캐릭터를 만들어요! (나중에 미용실에서 또 바꿀 수 있어요)'}</p><div style="display:grid;grid-template-columns:1fr 1fr;gap:6px">${OPT.map(([n, k, arr], i) => `<div class="row" style="margin:0;padding:6px 8px"><div class="grow nm" style="font-size:12px">${n}</div><button class="btn gray" data-i="${i}" data-d="-1" style="padding:3px 9px">◀</button><span style="min-width:46px;text-align:center;font-size:12px">${show(L[k])}</span><button class="btn gray" data-i="${i}" data-d="1" style="padding:3px 9px">▶</button></div>`).join('')}</div><div class="choice"><button class="btn gray" id="cRand">🎲 랜덤 병맛</button><button class="btn gold" id="cOk">완료!</button></div>`;
      $('mBody').querySelectorAll('[data-i]').forEach((b) => (b.onclick = () => { const [, k, arr] = OPT[+b.dataset.i]; let i = arr.indexOf(L[k]); i = (i + +b.dataset.d + arr.length) % arr.length; L[k] = arr[i]; render(); pv(); }));
      $('cRand').onclick = () => { for (const [, k, arr] of OPT) L[k] = pick(arr); render(); pv(); };
      $('cOk').onclick = () => { if (cost && !spend(cost, '미용실', '💇')) return; S.look = Object.assign({}, L); PLAYER.rebuild(); UI.closeModal(); UI.toast('✨', '새로운 나! 거울을 보면 깜짝 놀랄 거예요'); done && done(); };
    };
    UI.openModal('💇 캐릭터 꾸미기', '', () => { if (preview) G.scene.remove(preview); T.preview = null; }, 'side'); render(); pv();
  };
  return T;
})();
