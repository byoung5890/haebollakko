// 화면: 버튼·카드·기록·설정을 그리고 다른 모듈을 연결만 한다
(async function (YP) {
  const $ = s => document.querySelector(s);
  const esc = t => String(t).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const { recommender: rec, storage: st, external: ext, stamp, files } = YP;

  // 활동 데이터: 한 파일 시제품은 페이지 안에, 웹앱은 activities.json에서
  async function loadActivities() {
    const el = document.getElementById('yp-acts');
    if (el) return JSON.parse(el.textContent);
    const r = await fetch('js/data/activities.json'); return r.json();
  }
  let A = [];
  try { A = await loadActivities(); } catch (e) { $('#res').innerHTML = '<p class="none">활동 목록을 불러오지 못했어요. 새로고침해 주세요.</p>'; return; }

  const F = {
    wx: [['sun', '맑음'], ['rain', '비·눈'], ['cold', '많이 추움'], ['hot', '많이 더움']],
    time: [['30m', '30분'], ['1h', '1시간'], ['3h', '2~3시간'], ['half', '반나절']],
    cost: [['0', '무료'], ['2', '2만 원 이하'], ['any', '상관없음']],
    who: [['solo', '혼자'], ['pair', '친구·연인'], ['kids', '아이와']],
    move: [['walk', '걸어서'], ['bike', '자전거'], ['bus', '대중교통'], ['moto', '오토바이'], ['car', '자가용']],
    place: [['in', '실내'], ['out', '실외'], ['home', '집에서 가볍게'], ['any', '상관없음']],
  };
  const TL = { '30m': '약 30분', '1h': '약 1시간', '3h': '2~3시간', half: '반나절' }, CL = { 0: '무료', 2: '2만 원 이하', 9: '2만 원 이상' };
  const PL = { in: '실내', out: '실외', home: '집에서' }, DL = { 1: '걸어서 가능', 2: '대중교통 거리', 3: '차 필요' }, GL = ['빈손 OK', '가방 하나', '짐 많음'];
  const metaOf = a => `${TL[a.duration]} · ${CL[a.budget]} · ${PL[a.locationType]}`;

  // ---- 조건: 저장값 + 하루 첫 접속이면 자동 기본값 ----
  const S = { move: 'bus', wx: 'sun', time: '1h', cost: 'any', who: 'solo', place: 'any' };
  const saved = st.getFilters(); Object.assign(S, saved); delete S.day;
  let autoMsg = '';
  if (saved.day !== st.today()) { const d = rec.autoDefaults(new Date(), saved); Object.assign(S, d.S); autoMsg = d.note; }
  const lab = (k, v) => (F[k].find(x => x[0] === v) || ['', ''])[1];
  const sumUp = () => {
    $('#sum').innerHTML = ['wx', 'time', 'cost', 'who', 'move', 'place'].map(k => `<i>${esc(k === 'place' && S[k] === 'any' ? '밖 어디든' : k === 'cost' && S[k] === 'any' ? '예산 상관없음' : lab(k, S[k]))}</i>`).join('');
    $('#auto').textContent = autoMsg;
  };
  document.querySelectorAll('.filters .chips').forEach(el => {
    const k = el.dataset.k;
    el.innerHTML = F[k].map(([v, l]) => `<button data-v="${v}" aria-pressed="${S[k] === v}">${l}</button>`).join('');
    el.addEventListener('click', e => {
      const b = e.target.closest('button'); if (!b) return; S[k] = b.dataset.v;
      el.querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', x === b));
      autoMsg = ''; st.saveFilters(S); sumUp(); reset();
    });
  });

  // ---- 추천·다시 돌리기 ----
  const MAX = 3; let seen = [], tries = 0, ban = {}, t0 = 0;
  const reset = () => { seen = []; tries = 0; ban = {}; t0 = 0; };
  const WHY = [['far', '너무 멀어요'], ['cost', '돈 쓰기 싫어요'], ['gear', '준비물 귀찮아요'], ['meh', '그냥 다른 거']];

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
    if (a.actionType === 'youtube') return `<a class="pri" href="${ext.links.youtube(a.searchKeyword)}" target="_blank" rel="noopener">유튜브에서 따라하기</a>`;
    if (a.actionType === 'map') return `<a class="pri" href="${ext.links.naverMap(a.searchKeyword)}" target="_blank" rel="noopener">네이버 지도에서 찾기</a><a href="${ext.links.kakaoMap(a.searchKeyword)}" target="_blank" rel="noopener">카카오맵</a>`;
    return '';
  }

  function card(a, mode) {
    const r = $('#res'), left = MAX - tries, home = a.locationType === 'home';
    r.innerHTML = `<p style="margin:0">${home ? '나가긴 싫다면, 이거라도 어때요?' : '오늘은 이거 어때요?'}</p><h2 class="big">${esc(a.title)}</h2>
    <div class="meta"><span>${TL[a.duration]}</span><span>${CL[a.budget]}</span><span>${PL[a.locationType]}</span>${home ? '' : `<span>${DL[a.distanceLevel]}</span><span>${GL[a.prepLevel]}</span>`}</div>
    <p class="tip">${esc(a.tip)}</p>
    <div class="acts">${actionLinks(a)}<button id="done">다녀왔어요! 🎉</button>${mode === 'pick' || left <= 0 ? '' : `<button id="again">다른 거 볼래요 (${left}번 남음)</button>`}</div>
    ${left <= 0 && mode !== 'pick' && seen.length > 1 ? `<div class="why"><b>세 번 다 돌렸어요. 본 것 중에 하나만 골라 볼까요?</b><div class="chips" id="seen">${seen.map((x, i) => `<button data-i="${i}">${esc(x.title)}</button>`).join('')}</div></div>` : ''}
    ${mode === 'pick' ? '<p class="left">좋아요, 이걸로 가요. 새로 돌리려면 조건을 바꿔 보세요.</p>' : ''}`;
    const ag = $('#again');
    if (ag) ag.onclick = () => {
      ag.remove(); const w = document.createElement('div'); w.className = 'why';
      w.innerHTML = `<b>어떤 점이 안 끌려요?</b><div class="chips">${WHY.map(([v, l]) => `<button data-v="${v}">${l}</button>`).join('')}</div>`;
      r.appendChild(w);
      w.onclick = e => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.v !== 'meh') ban[b.dataset.v] = 1; tries++; go(true); };
    };
    const sv = $('#seen'); if (sv) sv.onclick = e => { const b = e.target.closest('button'); if (b) card(seen[+b.dataset.i], 'pick'); };
    $('#done').onclick = () => { st.addLog(a.title); draw(); $('#done').textContent = '기록했어요'; $('#done').disabled = true; openStamp(a); };
  }

  function fallback(r) {
    const alt = rec.relax(A, S);
    if (!alt) { r.innerHTML = '<p class="none">조건에 맞는 게 없어요. "조건 미세조정"에서 하나를 풀어 보세요.</p>'; return; }
    r.innerHTML = `<p style="margin:0">딱 맞는 조건은 없지만, 이건 어때요?</p><p class="left" style="margin:4px 0 10px">${alt.name} 조건 하나만 풀어서 찾았어요.</p><div class="chips" id="alt">${alt.items.map((a, i) => `<button data-i="${i}">${esc(a.title)}</button>`).join('')}</div>`;
    $('#alt').onclick = e => { const b = e.target.closest('button'); if (b) { const a = alt.items[+b.dataset.i]; seen.push(a); card(a, 'pick'); } };
  }

  function go(re) {
    const r = $('#res');
    r.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth', block: 'start' });
    if (!re) {
      if (Date.now() - t0 > 6e5) reset(); if (!t0) t0 = Date.now();
      if (seen.length && tries >= MAX) { card(seen[seen.length - 1]); return; }
      if (seen.length) tries++;
    }
    const a = rec.next(A, S, ban, seen);
    if (!a) { fallback(r); return; }
    seen.push(a); shuffleFx(r, () => card(a));
  }

  // ---- 기록 ----
  function draw() {
    const m = st.monthLog(), n = new Set(m.map(x => x.t)).size, s = st.streak();
    $('#cnt').textContent = m.length ? `이번 달 ${n}가지를 새로 해봤어요.${s > 1 ? ` ${s}일 연속 기록 중!` : ''}` : '아직 기록이 없어요. 다녀오면 "다녀왔어요"를 눌러 보세요.';
    $('#list').innerHTML = m.slice(0, 10).map(x => `<li><span>${esc(x.t)}</span><span>${esc(x.d)}</span></li>`).join('');
  }

  // ---- 스탬프 카드 ----
  const dlgMsg = t => { $('#dlgmsg').textContent = t; };
  async function openStamp(a) {
    const m = st.monthLog(), title = a ? a.title : (m[0] ? m[0].t : '이번 달도 뭐 좀 해볼라꼬?');
    const act = a || A.find(z => z.title === title);
    const cv = await stamp.render({ title, meta: act ? metaOf(act) : '', monthCount: new Set(m.map(z => z.t)).size, streak: st.streak() });
    $('#stampimg').src = cv.toDataURL('image/png');
    dlgMsg('이미지를 길게 눌러 저장하거나, 아래 버튼으로 공유하세요.');
    const blob = () => new Promise(res => cv.toBlob(res, 'image/png'));
    $('#dl').onclick = async () => { const r = await files.save('뭐좀해볼라꼬_미션완료.png', await blob()); dlgMsg(r === 'saved' ? '저장했어요.' : r === 'declined' ? '저장을 취소했어요.' : '여기서는 저장이 안 돼요. 이미지를 길게 눌러 저장해 주세요.'); };
    $('#shr').onclick = async () => { if (!(await files.share(await blob(), '뭐좀해볼라꼬_미션완료.png', '오늘의 미션 완료'))) dlgMsg('여기서는 바로 공유가 안 돼요. 이미지를 길게 눌러 저장한 뒤 인스타·카톡에서 올려 주세요.'); };
    const d = $('#dlg'); try { d.showModal(); } catch (e) { d.setAttribute('open', ''); }
  }
  $('#cls').onclick = () => { const d = $('#dlg'); try { d.close(); } catch (e) { d.removeAttribute('open'); } };
  $('#mstamp').onclick = () => openStamp(null);

  // ---- 설정: 배경 색 ----
  {
    const K = [['clay', '말랑 클레이'], ['clay-coral', '클레이 코랄'], ['cream', '크림'], ['sage', '세이지 그린'], ['sky', '하늘'], ['yellow', '처음 노랑']], el = $('#skins');
    const cur = () => document.documentElement.dataset.skin || 'cream';
    const paint = () => { el.innerHTML = K.map(([v, l]) => `<button data-v="${v}" aria-pressed="${cur() === v}">${l}</button>`).join(''); };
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
      const name = `뭐좀해볼라꼬_기록백업_${new Date().toLocaleDateString('ko-KR').replace(/\.\s?/g, '-').replace(/-$/, '')}.json`;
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
    c.addEventListener('toggle', () => { try { localStorage.setItem('nowwhat-cond', c.open ? '1' : '0'); } catch (e) {} }); }
  $('#go').onclick = () => go(false);
  draw(); sumUp(); st.saveFilters(S);
})(window.YP = window.YP || {});
