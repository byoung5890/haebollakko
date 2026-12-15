// 기록·조건·배경색 저장 (지금은 브라우저 localStorage). 나중에 서버 저장으로 바꿀 때 이 파일만 고친다.
(function (YP) {
  const K = { profile: 'nowwhat-profile', log: 'nowwhat-log', filters: 'nowwhat-f', skin: 'nowwhat-skin', wx: 'nowwhat-wx' };
  const get = (k, d) => { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } };
  const set = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} };
  const today = () => new Date().toLocaleDateString('ko-KR');

  let log = get(K.log, []);
  const ym = d => { const p = (d || '').match(/\d+/g); return p ? +p[0] * 100 + +p[1] : 0; };
  // '2026. 12. 15.' → 날짜 번호(일 단위)
  const dayNo = d => { const p = (d || '').match(/\d+/g); return p ? Math.round(Date.UTC(+p[0], +p[1] - 1, +p[2]) / 864e5) : NaN; };
  const save = () => set(K.log, log.slice(0, 500));

  const api = {
    today,
    getLog: () => log,
    // 기록 한 줄: t 활동 이름, d 날짜, i 활동 id, m 한 줄 소감(선택)
    addLog(a) { const e = { t: a.title, d: today() }; if (a.id) e.i = a.id; log.unshift(e); save(); return e; },
    setMemo(e, memo) { const m = String(memo || '').trim().slice(0, 60); if (m) e.m = m; else delete e.m; save(); },
    monthLog() { const n = new Date(), k = n.getFullYear() * 100 + n.getMonth() + 1; return log.filter(x => ym(x.d) === k); },
    best() { const ns = [...new Set(log.map(z => dayNo(z.d)))].filter(n => !isNaN(n)).sort((a, b) => a - b); let b = 0, c = 0; ns.forEach((n, i) => { c = i && n === ns[i - 1] + 1 ? c + 1 : 1; if (c > b) b = c; }); return b; },
    dayNo,
    streak() { const days = new Set(log.map(z => z.d)); let n = 0; const d = new Date(); while (days.has(d.toLocaleDateString('ko-KR'))) { n++; d.setDate(d.getDate() - 1); } return n; },
    backup: () => JSON.stringify({ app: 'nowwhat', v: 2, saved: new Date().toISOString(), log }, null, 1),
    // 백업 합치기: 같은 날 같은 활동은 건너뜀. 반환: 추가된 개수 (형식 오류면 예외)
    restore(txt) {
      const o = JSON.parse(txt), arr = Array.isArray(o) ? o : o.log;
      if (!Array.isArray(arr)) throw new Error('format');
      const key = z => z.t + '|' + z.d, have = new Set(log.map(key)); let add = 0;
      arr.filter(z => z && typeof z.t === 'string' && typeof z.d === 'string').forEach(z => {
        if (!have.has(key(z))) { const e = { t: z.t, d: z.d }; if (typeof z.i === 'string') e.i = z.i; if (typeof z.m === 'string') e.m = z.m.slice(0, 60); log.push(e); have.add(key(z)); add++; }
      });
      log.sort((a, b) => dayNo(b.d) - dayNo(a.d)); save(); return add;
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
