// 기록·조건·배경색 저장 (지금은 브라우저 localStorage). 나중에 서버 저장으로 바꿀 때 이 파일만 고친다.
(function (YP) {
  const K = { log: 'nowwhat-log', filters: 'nowwhat-f', skin: 'nowwhat-skin' };
  const get = (k, d) => { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } };
  const set = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} };
  const today = () => new Date().toLocaleDateString('ko-KR');

  let log = get(K.log, []);
  const ym = d => { const p = (d || '').match(/\d+/g); return p ? +p[0] * 100 + +p[1] : 0; };

  const api = {
    today,
    getLog: () => log,
    addLog(title) { log.unshift({ t: title, d: today() }); set(K.log, log.slice(0, 500)); },
    monthLog() { const n = new Date(), k = n.getFullYear() * 100 + n.getMonth() + 1; return log.filter(x => ym(x.d) === k); },
    streak() { const days = new Set(log.map(z => z.d)); let n = 0; const d = new Date(); while (days.has(d.toLocaleDateString('ko-KR'))) { n++; d.setDate(d.getDate() - 1); } return n; },
    backup: () => JSON.stringify({ app: 'nowwhat', v: 1, saved: new Date().toISOString(), log }, null, 1),
    // 백업 합치기: 같은 날 같은 활동은 건너뜀. 반환: 추가된 개수 (형식 오류면 예외)
    restore(txt) {
      const o = JSON.parse(txt), arr = Array.isArray(o) ? o : o.log;
      if (!Array.isArray(arr)) throw new Error('format');
      const key = z => z.t + '|' + z.d, have = new Set(log.map(key)); let add = 0;
      arr.filter(z => z && typeof z.t === 'string' && typeof z.d === 'string').forEach(z => {
        if (!have.has(key(z))) { log.push({ t: z.t, d: z.d }); have.add(key(z)); add++; }
      });
      set(K.log, log.slice(0, 500)); return add;
    },
    getFilters: () => get(K.filters, {}),
    saveFilters: S => set(K.filters, { ...S, day: today() }),
    getSkin: () => { try { return localStorage.getItem(K.skin); } catch (e) { return null; } },
    setSkin: v => { try { localStorage.setItem(K.skin, v); } catch (e) {} },
  };
  YP.storage = api;
})(window.YP = window.YP || {});
