// 화면: 버튼·카드·기록·설정을 그리고 다른 모듈을 연결만 한다
(async function (YP) {
  const $ = s => document.querySelector(s);
  const esc = t => String(t).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const { recommender: rec, storage: st, external: ext, stamp, files, rewards } = YP;

  // 활동 데이터: 한 파일 시제품은 페이지 안에, 웹앱은 activities.json에서
  async function loadActivities() {
    const el = document.getElementById('yp-acts');
    if (el) return JSON.parse(el.textContent);
    const r = await fetch('js/data/activities.json'); return r.json();
  }
  let A = [];
  try { A = await loadActivities(); } catch (e) { $('#res').innerHTML = '<p class="none">활동 목록을 불러오지 못했어요. 새로고침해 주세요.</p>'; return; }
  st.fillIds(A);
  // 사용 기록에 남길 조건 요약(시간·기분·어디서·날씨·누구랑·예산)
  const cond = () => [S.time, S.mood, S.place, S.wx, S.who, S.cost].join('/');

  // 활동 이름에 맞는 이모지(단어 우선, 없으면 분류)
  const KW = [[/보드게임|윷놀이/, '🎲'], [/레고|블록/, '🧱'], [/유통기한/, '🥫'], [/카페|커피|차 한 잔/, '☕'], [/책|서점|도서관|읽/, '📚'], [/노래|코인/, '🎤'], [/요리|레시피|라면|냉장고/, '🍳'], [/빵|쿠키|굽/, '🍞'], [/영화|다큐/, '🎬'], [/자전거|따릉이/, '🚲'], [/사진|사진관/, '📷'], [/등산|산 /, '⛰️'], [/캠핑/, '⛺'], [/바다|해변/, '🌊'], [/강|한강|호수/, '🏞️'], [/공원|숲|나무/, '🌳'], [/산책|걷|한 바퀴|골목|다른 길|정거장/, '🚶'], [/그림|그리/, '🎨'], [/전시|미술관|박물관/, '🖼️'], [/시장|마트|쇼핑/, '🛒'], [/정리|청소|빨기/, '🧹'], [/스트레칭|요가|명상|호흡/, '🧘'], [/보드게임|윷놀이|게임/, '🎲'], [/수영/, '🏊'], [/볼링/, '🎳'], [/헬스|플랭크|스쿼트|홈트|점프|계단/, '💪'], [/편지|메모|쓰기|적기/, '✍️'], [/통화|메시지|안부/, '💬'], [/음악|노래 한 곡|춤/, '🎵'], [/화분|식물/, '🪴'], [/영어|강의|단어/, '📝']];
  const CE = { '맛집·카페': '🍽️', 운동: '💪', '자연·산책': '🌳', '놀이·체험': '🎡', '문화·배움': '📚', 휴식: '😌', 아이: '🧸', '정리·생활': '🧹' };
  const emo = a => (KW.find(([r]) => r.test(a.title)) || [0, CE[a.category] || '✨'])[1];
  // 첫 화면 빈자리: 이런 걸 추천해요(흘러가는 예시)
  { const el = $('#peek'); if (el) { const pick = A.slice().sort(() => Math.random() - 0.5).slice(0, 10), h = pick.map(a => `<span>${emo(a)} ${esc(a.title)}</span>`).join(''); el.innerHTML = h + h; } }

  // 맞는 이모지가 없는 곳은 직접 만든 아이콘(css의 .ic): 원화 ₩, 도장
  const WON = '<i class="ic won" aria-hidden="true"></i>', STAMP = '<i class="ic stamp" aria-hidden="true"></i>';
  const F = {
    wx: [['sun', '☀️ 맑음'], ['cool', '🍃 서늘함'], ['rain', '🌧️ 비·눈'], ['cold', '🥶 많이 추움'], ['hot', '🥵 많이 더움']],
    time: [['5m', '🕛 5분'], ['30m', '🕧 30분'], ['1h', '🕐 1시간'], ['3h', '🕒 2~3시간'], ['half', '🕕 반나절']],
    mood: [['any', '🎲 아무거나'], ['rest', '😌 쉬고 싶어'], ['active', '🏃 움직이고 싶어'], ['new', '✨ 새로운 거'], ['done', '👍 해낸 느낌']],
    cost: [['any', '🙆 상관없음'], ['0', '🆓 무료'], ['save', '🐷 아끼는 중'], ['5k', `${WON} 5천 원 이하`], ['10k', `${WON} 1만 원 이하`], ['2', `${WON} 2만 원 이하`], ['9', '🎁 오늘은 좀 써 볼래']],
    who: [['solo', '🧍 혼자'], ['pair', '🧑‍🤝‍🧑 친구와'], ['couple', '💑 연인과'], ['parents', '👵 부모님과'], ['toddler', '👶 유아와'], ['kids', '🎒 초등생과']],
    age: [['any', '🙆 상관없음'], ['teen', '👦 10대'], ['young', '🧑 20·30대'], ['mid', '🧔 40·50대'], ['senior', '🧓 60대 이상']],
    move: [['walk', '🚶 걸어서'], ['bike', '🚲 자전거'], ['bus', '🚌 대중교통'], ['moto', '🛵 오토바이'], ['car', '🚗 자가용']],
    pwho: [],
    style: [['any', '🙆 상관없음'], ['cozy', '🛋️ 집순이·집돌이'], ['social', '🙌 활발한 편'], ['maker', '🎨 만드는 거 좋아'], ['learner', '📚 배우는 거 좋아'], ['nature', '🌿 자연이 좋아']],
    energy: [['any', '🙂 보통'], ['high', '🔋 기운 넘쳐'], ['low', '🪫 조금 지쳤어'], ['sleepy', '😪 졸려'], ['busy', '🤯 머리가 복잡해'], ['stuffy', '😤 답답해']],
    fresh: [['any', '🔁 해 본 것도 OK'], ['new', '🆕 안 해 본 것 위주']],
    place: [['any', '🙆 상관없음'], ['in', '🏢 실내'], ['out', '🌳 실외'], ['home', '🏠 집에서 가볍게']],
  };
  const TL = { '5m': '딱 5분', '30m': '약 30분', '1h': '약 1시간', '3h': '2~3시간', half: '반나절' }, CL = { 0: '무료', 2: '2만 원 이하', 9: '2만 원 이상' };
  const PL = { in: '실내', out: '실외', home: '집에서' }, DL = { 1: '걸어서 가능', 2: '대중교통 거리', 3: '차 필요' }, GL = ['빈손 OK', '가방 하나', '짐 많음'];
  const metaOf = a => `${TL[a.duration]} · ${CL[a.budget]} · ${PL[a.locationType]}`;

  // ---- 조건: 저장값 + 하루 첫 접속이면 자동 기본값 ----
  const S = { move: 'bus', wx: 'sun', time: '1h', cost: 'any', who: 'solo', place: 'any', mood: 'any', age: 'any', style: 'any', energy: 'any', fresh: 'any' };
  F.pwho = F.who;
  const saved = st.getFilters(); Object.assign(S, saved); delete S.day;
  // 내 프로필(나이대·성격·평소 누구랑). 예전에 조건에서 고른 나이대·성격이 있으면 프로필로 옮김
  let P = st.getProfile();
  if (!P && ((saved.age && saved.age !== 'any') || (saved.style && saved.style !== 'any'))) { P = { age: saved.age || 'any', style: saved.style || 'any', pwho: 'solo' }; st.setProfile(P); }
  const PP = P || { age: 'any', style: 'any', pwho: 'solo' };
  S.age = PP.age; S.style = PP.style; S.pwho = PP.pwho;
  let autoMsg = '';
  if (saved.day !== st.today()) { const d = rec.autoDefaults(new Date(), saved); Object.assign(S, d.S); if (P) S.who = PP.pwho; autoMsg = d.note; }
  const lab = (k, v) => (F[k].find(x => x[0] === v) || ['', ''])[1];
  const sumUp = () => {
    $('#sum').innerHTML = ['cost', 'who', 'move', 'energy', 'fresh'].filter(k => !['energy', 'fresh'].includes(k) || S[k] !== 'any').map(k => `<i>${k === 'cost' && S[k] === 'any' ? '🙆 예산 상관없음' : lab(k, S[k])}</i>`).join('');
    $('#auto').textContent = autoMsg; goSub();
  };
  // 버튼 안 작은 줄: 지금 고른 상황(시간·기분·날씨·누구랑)을 보여 줘서 무엇으로 추천하는지 한눈에
  // goHint: 추천을 보여 준 뒤 '또 눌러도 돼요' 안내(남은 횟수). null이면 상황 줄
  let goHint = null;
  const goSub = () => { const g = $('#gosub'); if (!g) return; if (goHint) { g.textContent = goHint; g.classList.add('hint'); return; } g.classList.remove('hint'); g.innerHTML = ['time', 'mood', 'wx', 'who'].filter(k => !(k === 'mood' && S.mood === 'any')).map(k => lab(k, S[k])).join('<b>·</b>'); };
  const paint = k => { document.querySelectorAll(`.chips[data-k="${k}"] button`).forEach(x => x.setAttribute('aria-pressed', x.dataset.v === S[k])); goSub(); };
  document.querySelectorAll('.filters .chips[data-k]').forEach(el => {
    const k = el.dataset.k;
    el.innerHTML = F[k].map(([v, l]) => `<button data-v="${v}" aria-pressed="${S[k] === v}">${l}</button>`).join('');
    el.addEventListener('click', e => {
      const b = e.target.closest('button'); if (!b) return; S[k] = b.dataset.v; paint(k);
      if (k === 'wx') wxMsg('직접 골랐어요.');
      if (['age', 'style', 'pwho'].includes(k)) {
        if (k === 'pwho') { S.who = S.pwho; paint('who'); }
        st.setProfile({ age: S.age, style: S.style, pwho: S.pwho }); $('#pask').hidden = true; $('#pmsg').textContent = '저장했어요. 이제 추천이 여기에 맞춰져요.';
      }
      autoMsg = ''; st.saveFilters(S); sumUp(); reset();
    });
  });

  // ---- 날씨: 내 위치 → Open-Meteo. 위치 거부·실패면 직접 고르기 ----
  const wxMsg = t => { $('#wxmsg').textContent = t; };
  const wxSay = w => `지금 ${w.tempC}°C${w.feelC !== w.tempC ? `(체감 ${w.feelC}°C)` : ''} ${w.desc} → "${lab('wx', w.wx)}"로 맞췄어요.`;
  function useWx(w) { S.wx = w.wx; paint('wx'); st.saveFilters(S); reset(); wxMsg(wxSay(w)); }
  async function askWeather() {
    const btn = $('#wxbtn'); btn.disabled = true; wxMsg('날씨 확인 중…');
    try {
      const c = st.getWx(); if (c) { useWx(c); return; }
      const loc = await ext.getLocation();
      if (!loc || loc.denied) { wxMsg(loc && loc.denied ? '위치 권한이 꺼져 있어요. 위에서 날씨를 직접 골라 주세요.' : '위치를 못 받았어요. 위에서 날씨를 직접 골라 주세요.'); return; }
      const w = await ext.getCurrentWeather(loc.lat, loc.lon);
      if (!w.wx) { wxMsg('날씨를 불러오지 못했어요. 위에서 직접 골라 주세요.'); return; }
      st.setWx(w); useWx(w);
    } finally { btn.disabled = false; }
  }
  $('#wxbtn').onclick = askWeather;
  // 시작할 때: 30분 안에 받은 날씨가 있거나 위치가 이미 허용돼 있으면 묻지 않고 자동으로
  (async () => {
    const c = st.getWx(); if (c) { useWx(c); return; }
    if ((await ext.locationPermission()) === 'granted') askWeather(); else wxMsg('누르면 지금 내 위치 날씨로 맞춰요.');
  })();

  // ---- 추천·다시 돌리기 ----
  const MAX = 3; let seen = [], tries = 0, ban = {}, t0 = 0;
  const reset = () => { seen = []; tries = 0; ban = {}; t0 = 0; goHint = null; goSub(); };
  const WHY = [['far', '🛣️ 너무 멀어요'], ['cost', '💸 돈 쓰기 싫어요'], ['gear', '🎒 준비물 귀찮아요'], ['meh', '🤷 그냥 다른 거']];

  function shuffleFx(r, done) {
    try { navigator.vibrate && navigator.vibrate(30); } catch (e) {}
    if (matchMedia('(prefers-reduced-motion:reduce)').matches) { done(); return; }
    r.classList.remove('pop'); r.classList.add('spin'); let n = 0;
    r.innerHTML = '<p style="margin:0">골라 보는 중…</p><h2 class="big"></h2>';
    const h2 = r.querySelector('.big'), it = setInterval(() => {
      h2.textContent = A[Math.floor(Math.random() * A.length)].title;
      if (++n > 5) { clearInterval(it); r.classList.remove('spin'); done(); void r.offsetWidth; r.classList.add('pop'); }
    }, 60);
  }

  function actionLinks(a) {
    if (a.actionType === 'youtube') return `<a class="pri" href="${ext.links.youtube(a.searchKeyword)}" target="_blank" rel="noopener">▶️ 유튜브에서 따라하기</a>`;
    if (a.actionType === 'map') return `<a class="pri" href="${ext.links.naverMap(a.searchKeyword)}" target="_blank" rel="noopener">🗺️ 네이버 지도에서 찾기</a><a href="${ext.links.kakaoMap(a.searchKeyword)}" target="_blank" rel="noopener">📍 카카오맵</a>`;
    return '';
  }

  // 설명 말풍선: 첫 외침(…! / …?)은 굵게
  const tipHtml = t => { const m = String(t).match(/^(.+?[!?])\s+(.*)$/); return m ? `<b>${esc(m[1])}</b> ${esc(m[2])}` : esc(t); };
  function card(a, mode) {
    const r = $('#res'), left = MAX - tries, home = a.locationType === 'home';
    goHint = mode === 'pick' ? null : left > 0 ? `🔄 한 번 더 누르면 다른 거 · ${left}번 남음` : '👆 본 것 중에서 하나 골라 볼까요?'; goSub();
    r.innerHTML = `<p style="margin:0">${a.duration === '5m' ? '딱 5분, 이거 어때요?' : home ? '나가긴 싫다면, 이거라도 어때요?' : '오늘은 이거 어때요?'}</p><h2 class="big reveal"><span class="em" aria-hidden="true">${emo(a)}</span><mark class="hl"><span class="ttl">${esc(a.title)}</span></mark><i class="spk s1" aria-hidden="true"></i><i class="spk s2" aria-hidden="true"></i><i class="spk s3" aria-hidden="true"></i></h2>
    <div class="meta"><span>⏱️ ${TL[a.duration]}</span><span>${a.budget ? WON : '🆓'} ${typeof a.price === 'number' ? (a.price ? `약 ${a.price.toLocaleString('ko-KR')}원` : '무료') : CL[a.budget]}</span><span>${{ in: '🏢', out: '🌳', home: '🏠' }[a.locationType]} ${PL[a.locationType]}</span>${home || a.duration === '5m' ? '' : `<span>${['', '🚶', '🚌', '🚗'][a.distanceLevel]} ${DL[a.distanceLevel]}</span><span>${['👐', '👜', '🧳'][a.prepLevel]} ${GL[a.prepLevel]}</span>`}</div>
    <p class="tip">${tipHtml(a.tip)}</p>
    <div class="acts">${actionLinks(a)}<button id="done">다녀왔어요! 🎉</button>${mode === 'pick' || left <= 0 ? '' : `<button id="again">🔄 다른 거 볼래요 (${left}번 남음)</button>`}</div>
    ${left <= 0 && mode !== 'pick' && seen.length > 1 ? `<div class="why"><b>세 번 다 돌렸어요. 본 것 중에 하나만 골라 볼까요?</b><div class="chips" id="seen">${seen.map((x, i) => `<button data-i="${i}">${esc(x.title)}</button>`).join('')}</div></div>` : ''}
    ${mode === 'pick' ? '<p class="left">좋아요, 이걸로 가요. 새로 돌리려면 조건을 바꿔 보세요.</p>' : ''}`;
    r.querySelectorAll('.acts a').forEach(l => { l.addEventListener('click', () => st.track('open', a, { r: /youtube/.test(l.href) ? 'yt' : /kakao/.test(l.href) ? 'kakao' : 'naver' })); });
    const ag = $('#again');
    if (ag) ag.onclick = () => {
      ag.remove(); const w = document.createElement('div'); w.className = 'why';
      w.innerHTML = `<b>어떤 점이 안 끌려요?</b><div class="chips">${WHY.map(([v, l]) => `<button data-v="${v}">${l}</button>`).join('')}</div>`;
      r.appendChild(w);
      w.onclick = e => { const b = e.target.closest('button'); if (!b) return; st.track('skip', a, { r: b.dataset.v }); if (b.dataset.v !== 'meh') ban[b.dataset.v] = 1; tries++; go(true); };
    };
    const sv = $('#seen'); if (sv) sv.onclick = e => { const b = e.target.closest('button'); if (b) { st.track('pick', seen[+b.dataset.i]); card(seen[+b.dataset.i], 'pick'); } };
    $('#done').onclick = () => {
      const before = rewards.gotIds(rewards.badges(st.getLog(), A, st));
      st.track('done', a);
      const e = st.addLog(a), now = rewards.badges(st.getLog(), A, st), fresh = now.filter(b => b.got && !before.has(b.id));
      draw(); $('#done').textContent = '기록했어요'; $('#done').disabled = true; openDone(a, e, fresh);
    };
  }

  function fallback(r) {
    const alt = rec.relax(A, S); st.track('none', null, { c: cond(), r: alt ? alt.name : '' });
    if (!alt) { r.innerHTML = '<p class="none">조건에 맞는 게 없어요. "지금 어때요?"에서 하나를 바꿔 보세요.</p>'; return; }
    r.innerHTML = `<p style="margin:0">딱 맞는 조건은 없지만, 이건 어때요?</p><p class="left" style="margin:4px 0 10px">${alt.name} 조건 하나만 풀어서 찾았어요.</p><div class="chips" id="alt">${alt.items.map((a, i) => `<button data-i="${i}">${esc(a.title)}</button>`).join('')}</div>`;
    $('#alt').onclick = e => { const b = e.target.closest('button'); if (b) { const a = alt.items[+b.dataset.i]; seen.push(a); st.track('pick', a, { c: cond(), r: 'alt' }); card(a, 'pick'); } };
  }

  function go(re) {
    const r = $('#res');
    r.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth', block: 'start' });
    if (!re) {
      if (Date.now() - t0 > 6e5) reset(); if (!t0) t0 = Date.now();
      if (seen.length && tries >= MAX) { card(seen[seen.length - 1]); return; }
      if (seen.length) tries++;
    }
    const a = rec.next(A, S, ban, seen, st.doneSet());
    if (!a) { fallback(r); return; }
    seen.push(a); st.track('show', a, { c: cond() }); shuffleFx(r, () => card(a));
  }

  // ---- 기록·배지 ----
  let showAll = false;
  function draw() {
    const log = st.getLog(), m = st.monthLog(), n = new Set(m.map(st.key)).size, s = st.streak(), best = st.best();
    const bs = rewards.badges(log, A, st), got = bs.filter(b => b.got).length;
    $('#stats').innerHTML = log.length ? [[`${n}가지`, '📅 이번 달'], [`${s}일`, '🔥 연속 기록'], [`${best}일`, '🏆 최고 연속'], [`${got}개`, '🏅 배지']].map(([v, l]) => `<div><b>${v}</b><span>${l}</span></div>`).join('')
      : '<p class="count">📝 아직 기록이 없어요. 다녀오면 "다녀왔어요"를 눌러 보세요.</p>';
    const rows = showAll ? log.slice(0, 100) : log.slice(0, 10);
    $('#list').innerHTML = rows.map(x => `<li><span>${esc(x.t)}${x.m ? `<em>“${esc(x.m)}”</em>` : ''}</span><span>${esc(st.show(x.d))}</span></li>`).join('');
    const more = $('#more'); more.hidden = log.length <= 10; more.textContent = showAll ? '접기' : `기록 더 보기 (${log.length}개)`;
    $('#bcnt').textContent = `${bs.length}개 중 ${got}개 모았어요.`;
    $('#blist').innerHTML = bs.map(b => `<div class="badge${b.got ? ' got' : ''}" title="${esc(b.how)}"><i>${b.got ? b.icon : '🔒'}</i><b>${esc(b.name)}</b><span>${esc(b.how)}</span></div>`).join('');
  }
  $('#more').onclick = () => { showAll = !showAll; draw(); };
  // 설정의 사용 기록 요약: 가족 테스트 때 추천이 얼마나 맞았는지 보는 숫자. 자세한 건 백업 파일(events)에
  function drawEv() {
    const el = $('#evsum'); if (!el) return;
    const ev = st.getEvents(), c = e => ev.filter(x => x.e === e).length, sh = c('show'), dn = c('done');
    el.textContent = sh ? `지금까지 추천 ${sh}번 · 다른 거 ${c('skip')}번 · 지도·유튜브 ${c('open')}번 · 다녀왔어요 ${dn}번 (추천 ${Math.round(dn / sh * 100)}%를 실제로 했어요). 이 기록은 폰 안에만 있고, 백업 파일에 함께 들어가요.`
      : '추천을 받으면 여기에 횟수가 쌓여요. 폰 안에만 저장되고, 백업 파일에 함께 들어가요.';
  }
  { const tr = st.track; st.track = (...x) => { tr(...x); drawEv(); }; } drawEv();

  // ---- 다녀왔어요: 축하 + 새 배지 + 한 줄 소감 → 스탬프 ----
  const QUICK = ['😆 재밌었다', '😌 개운하다', '🔁 또 할래', '😕 생각보다 별로'];
  const dlg = $('#dlg');
  const openDlg = () => { try { if (!dlg.open) dlg.showModal(); } catch (e) { dlg.setAttribute('open', ''); } };
  const closeDlg = () => { try { dlg.close(); } catch (e) { dlg.removeAttribute('open'); } };
  function openDone(a, e, fresh) {
    const m = st.monthLog(), s = st.streak();
    $('#donebox').hidden = false; $('#stampbox').hidden = true;
    $('#donesub').textContent = `이번 달 ${new Set(m.map(st.key)).size}가지째${s > 1 ? ` · ${s}일 연속!` : ''}`;
    $('#newb').innerHTML = fresh.length ? `<div class="newb"><b>새 배지를 받았어요!</b>${fresh.map(b => `<div class="badge got"><i>${b.icon}</i><b>${esc(b.name)}</b><span>${esc(b.how)}</span></div>`).join('')}</div>` : '';
    const inp = $('#memo'); inp.value = '';
    $('#memoq').innerHTML = QUICK.map(q => `<button type="button">${q}</button>`).join('');
    $('#memoq').onclick = ev => { const b = ev.target.closest('button'); if (b) { inp.value = b.textContent; inp.focus(); } };
    const finish = () => { st.setMemo(e, inp.value); draw(); openStamp(a, e.m); };
    $('#memook').onclick = finish;
    inp.onkeydown = ev => { if (ev.key === 'Enter') { ev.preventDefault(); finish(); } };
    $('#cls0').onclick = () => { st.setMemo(e, inp.value); draw(); closeDlg(); };
    openDlg();
  }

  // ---- 스탬프 카드 ----
  const dlgMsg = t => { $('#dlgmsg').textContent = t; };
  async function openStamp(a, memo) {
    const m = st.monthLog(), title = a ? a.title : (m[0] ? m[0].t : '이번 달도 뭐 좀 해볼라꼬?');
    const act = a || (m[0] && A.find(z => z.id === m[0].i)) || A.find(z => z.title === title);
    const got = rewards.badges(st.getLog(), A, st).filter(b => b.got).length;
    const cv = await stamp.render({ title, meta: act ? metaOf(act) : '', memo: a ? memo : (m[0] && m[0].m), monthCount: new Set(m.map(st.key)).size, streak: st.streak(), badges: got });
    $('#donebox').hidden = true; $('#stampbox').hidden = false;
    $('#stampimg').src = cv.toDataURL('image/png');
    dlgMsg('이미지를 길게 눌러 저장하거나, 아래 버튼으로 공유하세요.');
    const blob = () => new Promise(res => cv.toBlob(res, 'image/png'));
    $('#dl').onclick = async () => { const r = await files.save('뭐좀해볼라꼬_미션완료.png', await blob()); dlgMsg(r === 'saved' ? '저장했어요.' : r === 'declined' ? '저장을 취소했어요.' : '여기서는 저장이 안 돼요. 이미지를 길게 눌러 저장해 주세요.'); };
    $('#shr').onclick = async () => { if (!(await files.share(await blob(), '뭐좀해볼라꼬_미션완료.png', '오늘의 미션 완료'))) dlgMsg('여기서는 바로 공유가 안 돼요. 이미지를 길게 눌러 저장한 뒤 인스타·카톡에서 올려 주세요.'); };
    openDlg();
  }
  $('#cls').onclick = closeDlg;
  $('#mstamp').onclick = () => openStamp(null);

  // ---- 설정: 배경 색 ----
  {
    const K = [['clay', '말랑 클레이', '#f8efe6', '#ffb83a'], ['clay-coral', '클레이 코랄', '#f8efe6', '#ff8a65'], ['cream', '크림', '#fdf2e1', '#ffb22c'], ['sage', '세이지 그린', '#eef3ec', '#4f8a6a'], ['sky', '하늘', '#eef3f8', '#4a82c0'], ['yellow', '처음 노랑', '#ffd23f', '#e8452c']], el = $('#skins');
    const cur = () => document.documentElement.dataset.skin || 'cream';
    const paint = () => { el.innerHTML = K.map(([v, l, b, c]) => `<button data-v="${v}" aria-pressed="${cur() === v}"><i class="sw" style="background:linear-gradient(135deg,${b} 50%,${c} 50%)" aria-hidden="true"></i>${l}</button>`).join(''); };
    el.addEventListener('click', e => {
      const b = e.target.closest('button'); if (!b) return; const v = b.dataset.v;
      if (v === 'cream') delete document.documentElement.dataset.skin; else document.documentElement.dataset.skin = v;
      st.setSkin(v); paint();
    });
    paint();
  }

  // ---- 설정: 기록 백업·복원 ----
  {
    const msg = t => { $('#bkmsg').textContent = t; };
    $('#bk').onclick = async () => {
      const data = st.backup(); $('#bkt').value = data;
      try { await navigator.clipboard.writeText(data); msg(`기록 ${st.getLog().length}개를 복사했어요. 메모나 카톡 나에게 보내기에 붙여 두세요.`); }
      catch (e) { msg(`기록 ${st.getLog().length}개 백업 내용을 위 칸에 만들었어요. 전체 선택해서 복사해 두세요.`); }
    };
    $('#bkf').onclick = async () => {
      const name = `뭐좀해볼라꼬_기록백업_${st.today()}.json`;
      const r = await files.save(name, st.backup());
      msg(r === 'saved' ? '백업 파일을 저장했어요.' : r === 'declined' ? '저장을 취소했어요.' : '여기서는 파일 저장이 안 돼요. "백업 만들기"로 복사해 두세요.');
    };
    const restore = txt => { try { const n = st.restore(txt); draw(); msg(`${n}개를 복원했어요. (이미 있던 기록은 건너뜀)`); } catch (e) { msg('백업 내용을 읽지 못했어요. 백업할 때 만든 내용 전체를 붙여 넣었는지 확인해 주세요.'); } };
    $('#rs').onclick = () => restore($('#bkt').value);
    $('#rsf').onchange = e => { const f = e.target.files[0]; if (f) f.text().then(restore); };
  }

  // ---- 웹앱: 홈 화면에 추가 안내 + 오프라인 캐시 ----
  {
    let deferred = null; const box = $('#install');
    window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); deferred = e; if (box) box.hidden = false; });
    if (box) $('#installbtn').onclick = async () => { if (!deferred) return; deferred.prompt(); await deferred.userChoice; deferred = null; box.hidden = true; };
    const standalone = matchMedia('(display-mode: standalone)').matches;
    const ios = /iphone|ipad/i.test(navigator.userAgent);
    if (box && ios && !standalone && location.protocol === 'https:' && !/claude/.test(location.host)) { box.hidden = false; $('#installbtn').hidden = true; $('#installmsg').textContent = '아이폰은 공유 버튼 → "홈 화면에 추가"를 누르면 앱처럼 쓸 수 있어요.'; }
    if ('serviceWorker' in navigator && location.protocol === 'https:' && !/claude/.test(location.host)) { const had = !!navigator.serviceWorker.controller; let done = false; navigator.serviceWorker.addEventListener('controllerchange', () => { if (had && !done) { done = true; location.reload(); } }); navigator.serviceWorker.register('sw.js').then(r => r.update()).catch(() => {}); }
  }

  // 조건 패널: 한 번 열면 다음에도 열린 채로
  { const c = $('#cond'); try { if (localStorage.getItem('nowwhat-cond') === '1') c.open = true; } catch (e) {}
    const cl = c.querySelector('.cl'), lbl = () => { if (cl) cl.textContent = c.open ? '접기' : '👆 조건 더 보기'; }; lbl();
    c.addEventListener('toggle', () => { lbl(); try { localStorage.setItem('nowwhat-cond', c.open ? '1' : '0'); } catch (e) {} }); }
  $('#go').onclick = () => go(false);
  // 프로필을 아직 안 정했으면 위에 한 줄 안내
  if (!P) { $('#pask').hidden = false; $('#paskbtn').onclick = () => { $('#profile').scrollIntoView({ behavior: 'smooth', block: 'start' }); $('#pask').hidden = true; }; }
  draw(); sumUp(); st.saveFilters(S);
})(window.YP = window.YP || {});
