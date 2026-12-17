// 기록·조건·배경색 저장 (지금은 브라우저 localStorage). 나중에 서버 저장으로 바꿀 때 이 파일만 고친다.
(function (YP) {
  const K = { profile: 'nowwhat-profile', log: 'nowwhat-log', filters: 'nowwhat-f', skin: 'nowwhat-skin', wx: 'nowwhat-wx', ev: 'nowwhat-ev' };
  const get = (k, d) => { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } };
  const set = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} };
  // 날짜는 폰 언어와 상관없이 '2026-12-15' 형식으로 저장 (v34~). 화면에는 '2026. 12. 15.'로 보여 줌
  const p2 = n => String(n).padStart(2, '0');
  const isoOf = dt => `${dt.getFullYear()}-${p2(dt.getMonth() + 1)}-${p2(dt.getDate())}`;
  const today = () => isoOf(new Date());
  // 예전 형식('2026. 12. 15.' 등 숫자 셋)도 '2026-12-15'로 바꿈. 못 읽으면 그대로
  const iso = d => { const p = String(d || '').match(/\d+/g); return p && p.length >= 3 && p[0].length === 4 ? `${p[0]}-${p2(+p[1])}-${p2(+p[2])}` : String(d || ''); };
  const show = d => { const p = String(d || '').match(/\d+/g); return p && p.length >= 3 ? `${+p[0]}. ${+p[1]}. ${+p[2]}.` : String(d || ''); };

  let log = get(K.log, []);
  // 옛 기록 날짜 바꾸기(한 번만, 바뀐 게 있을 때만 저장)
  { let ch = false; log.forEach(z => { if (z && typeof z.d === 'string') { const n = iso(z.d); if (n !== z.d) { z.d = n; ch = true; } } }); if (ch) set(K.log, log.slice(0, 500)); }
  const ym = d => { const p = (d || '').match(/\d+/g); return p ? +p[0] * 100 + +p[1] : 0; };
  // '2026-12-15' → 날짜 번호(일 단위)
  const dayNo = d => { const p = (d || '').match(/\d+/g); return p ? Math.round(Date.UTC(+p[0], +p[1] - 1, +p[2]) / 864e5) : NaN; };
  const save = () => set(K.log, log.slice(0, 500));
  // 같은 활동인지: 활동 번호(i) 우선, 없으면 이름
  const key = z => z.i || z.t;

  // 사용 기록(가족 테스트용): 추천을 보여 줌·다른 거(이유)·골라 봄·지도/유튜브 누름·다녀왔어요·맞는 게 없음
  // 항목 { at:'2026-12-15T14:03', e, i(활동 번호), r(이유), c(그때 조건 요약) }. 폰 안에만 저장, 최근 3000개
  let ev = get(K.ev, []);
  const stamp = () => { const n = new Date(); return `${isoOf(n)}T${p2(n.getHours())}:${p2(n.getMinutes())}`; };

  const api = {
    today, iso, show, key,
    getLog: () => log,
    // 기록 한 줄: t 활동 이름, d 날짜, i 활동 id, m 한 줄 소감(선택)
    addLog(a) { const e = { t: a.title, d: today() }; if (a.id) e.i = a.id; log.unshift(e); save(); return e; },
    // 옛 기록에 활동 번호가 없으면 이름으로 찾아 채움(활동 이름을 고쳐도 기록이 이어지게)
    fillIds(A) { const byT = new Map(A.map(a => [a.title, a.id])); let ch = false; log.forEach(z => { if (!z.i && byT.has(z.t)) { z.i = byT.get(z.t); ch = true; } }); if (ch) save(); },
    // 해 본 활동(번호·이름 둘 다 넣어 둠)
    doneSet() { const s = new Set(); log.forEach(z => { if (z.i) s.add(z.i); s.add(z.t); }); return s; },
    setMemo(e, memo) { const m = String(memo || '').trim().slice(0, 60); if (m) e.m = m; else delete e.m; save(); },
    monthLog() { const n = new Date(), k = n.getFullYear() * 100 + n.getMonth() + 1; return log.filter(x => ym(x.d) === k); },
    best() { const ns = [...new Set(log.map(z => dayNo(z.d)))].filter(n => !isNaN(n)).sort((a, b) => a - b); let b = 0, c = 0; ns.forEach((n, i) => { c = i && n === ns[i - 1] + 1 ? c + 1 : 1; if (c > b) b = c; }); return b; },
    dayNo,
    streak() { const days = new Set(log.map(z => z.d)); let n = 0; const d = new Date(); while (days.has(isoOf(d))) { n++; d.setDate(d.getDate() - 1); } return n; },
    backup: () => JSON.stringify({ app: 'nowwhat', v: 3, saved: new Date().toISOString(), log, events: ev }, null, 1),
    // 사용 기록 한 줄 남기기
    track(e, a, extra) { const x = { at: stamp(), e }; if (a && a.id) x.i = a.id; if (extra) Object.assign(x, extra); ev.push(x); if (ev.length > 3000) ev = ev.slice(-3000); set(K.ev, ev); },
    getEvents: () => ev,
    // 백업 합치기: 같은 날 같은 활동은 건너뜀. 반환: 추가된 개수 (형식 오류면 예외)
    restore(txt) {
      const o = JSON.parse(txt), arr = Array.isArray(o) ? o : o.log;
      if (!Array.isArray(arr)) throw new Error('format');
      const k2 = z => key(z) + '|' + z.d, have = new Set(log.map(k2)); let add = 0;
      arr.filter(z => z && typeof z.t === 'string' && typeof z.d === 'string').forEach(z => {
        const e = { t: z.t, d: iso(z.d) }; if (typeof z.i === 'string') e.i = z.i; if (typeof z.m === 'string') e.m = z.m.slice(0, 60);
        if (!have.has(k2(e))) { log.push(e); have.add(k2(e)); add++; }
      });
      log.sort((a, b) => dayNo(b.d) - dayNo(a.d)); save();
      // 사용 기록도 합치기(같은 시각·같은 일은 건너뜀)
      if (Array.isArray(o.events)) { const ek = x => x.at + x.e + (x.i || ''), eh = new Set(ev.map(ek)); o.events.filter(x => x && typeof x.at === 'string' && typeof x.e === 'string' && !eh.has(ek(x))).forEach(x => { ev.push(x); eh.add(ek(x)); }); ev.sort((a, b) => a.at < b.at ? -1 : 1); if (ev.length > 3000) ev = ev.slice(-3000); set(K.ev, ev); }
      return add;
    },
    // 내 프로필: 한 번 정해 두는 나이대·성격·평소 누구랑. null이면 아직 안 정함
    getProfile: () => get(K.profile, null),
    setProfile: p => set(K.profile, p),
    getFilters: () => get(K.filters, {}),
    saveFilters: S => set(K.filters, { ...S, day: today() }),
    // 날씨 30분 저장(같은 결과로 API를 자꾸 부르지 않게)
    getWx() { const w = get(K.wx, null); return w && Date.now() - w.at < 18e5 ? w : null; },
    setWx(w) { set(K.wx, { ...w, at: Date.now() }); },
    getSkin: () => { try { return localStorage.getItem(K.skin); } catch (e) { return null; } },
    setSkin: v => { try { localStorage.setItem(K.skin, v); } catch (e) {} },
  };
  YP.storage = api;
})(window.YP = window.YP || {});
