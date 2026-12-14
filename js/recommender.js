// 추천 엔진: 화면과 상관없이 조건(S)과 활동 목록만으로 동작
// 활동 형식은 js/data/activities.json 참고
(function (YP) {
  const R = { '30m': 0, '1h': 1, '3h': 2, half: 3 };
  const WHO = { solo: 'solo', pair: 'pair', kids: 'kids' };

  // 조건 하나하나
  const timeOk = (a, S) => R[a.duration] <= R[S.time];
  const costOk = (a, S) => S.cost === 'any' || (S.cost === '2' ? a.budget <= 2 : a.budget === 0);
  const whoOk = (a, S) => a.companion.includes(WHO[S.who]);
  const placeOk = (a, S) => (S.place === 'any' ? a.locationType !== 'home' : a.locationType === S.place);
  const weatherOk = (a, S) => {
    if (a.locationType === 'home' || S.wx === 'sun') return true;
    if (S.wx === 'rain') return a.locationType === 'in';
    if (S.wx === 'cold') return a.locationType === 'in' || R[a.duration] <= 1;
    return a.locationType === 'in' || a.coolOff || a.duration === '30m'; // hot
  };
  // 이동 수단: distanceLevel(1 걸어서, 2 대중교통 거리, 3 차 필요)과 prepLevel(짐)로 판단
  const moveOk = (a, S) => {
    const d = a.distanceLevel, g = a.prepLevel;
    if (a.locationType === 'home' || S.move === 'car') return true;
    if (S.move === 'moto') return g < 2;
    if (S.move === 'bus') return d < 3 && g < 2;
    if (S.move === 'bike') return d === 1 || (d === 2 && g === 0);
    return d === 1; // walk
  };
  // 거절 사유로 생긴 임시 조건
  const banOk = (a, ban) =>
    (!ban.far || a.locationType === 'home' || a.distanceLevel <= 1) &&
    (!ban.cost || a.budget === 0) &&
    (!ban.gear || a.prepLevel === 0);

  const filter = (acts, S) => acts.filter(a => weatherOk(a, S) && moveOk(a, S) && timeOk(a, S) && costOk(a, S) && whoOk(a, S) && placeOk(a, S));

  // 다음 추천 하나 고르기: 거절 사유 반영, 이미 본 것 피하기
  function next(acts, S, ban, seen) {
    const base = filter(acts, S);
    if (!base.length) return null;
    let p = base.filter(a => banOk(a, ban));
    if (!p.length) p = base;
    const fresh = p.filter(a => !seen.includes(a));
    if (fresh.length) p = fresh;
    return p[Math.floor(Math.random() * p.length)];
  }

  // 0건일 때: 조건 하나만 풀어서 대안 n개
  const RELAX = [['cost', 'any', '예산'], ['place', 'any', '장소'], ['time', 'half', '시간'], ['move', 'car', '이동 수단'], ['wx', 'sun', '날씨'], ['place', 'home', '장소']];
  function relax(acts, S, n = 3) {
    for (const [k, v, name] of RELAX) {
      if (S[k] === v) continue;
      const p = filter(acts, { ...S, [k]: v });
      if (p.length) return { name, items: p.slice().sort(() => Math.random() - 0.5).slice(0, n) };
    }
    return null;
  }

  // 접속 시각·계절로 기본 조건 정하기 (하루 첫 접속 때만)
  function autoDefaults(now, saved) {
    const S = {}, h = now.getHours(), wd = now.getDay(), we = wd === 0 || wd === 6, mo = now.getMonth() + 1, night = h >= 22 || h < 6;
    S.time = night ? '30m' : we && h < 15 ? '3h' : '1h';
    S.wx = [12, 1, 2].includes(mo) ? 'cold' : [7, 8].includes(mo) ? 'hot' : 'sun';
    S.place = night ? 'home' : saved.place === 'home' ? 'any' : saved.place || 'any';
    if (!we && h >= 18 && !night && saved.move !== 'car') S.move = 'walk';
    const when = night ? '늦은 밤' : (we ? '주말 ' : '평일 ') + (h < 12 ? '오전' : h < 17 ? '오후' : '저녁');
    return { S, note: `지금 시간(${when})과 계절에 맞춰 골라 뒀어요. 실제 날씨가 다르면 바꿔 주세요.` };
  }

  YP.recommender = { filter, next, relax, autoDefaults };
})(window.YP = window.YP || {});
