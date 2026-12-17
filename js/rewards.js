// 하고 나서 보상: 배지는 저장하지 않고 기록(log)에서 매번 계산한다. 배지를 늘릴 때는 아래 목록만 고친다.
(function (YP) {
  // ctx: { log, acts(id·이름으로 찾은 활동 목록), streak, best }
  const cnt = (arr, f) => arr.filter(f).length;
  const BADGES = [
    ['first', '👣', '첫 발걸음', '처음으로 "다녀왔어요"', c => c.log.length >= 1],
    ['five', '🖐️', '다섯 번째', '다녀온 기록 5번', c => c.log.length >= 5],
    ['ten', '🔟', '열 가지 도전', '서로 다른 활동 10가지', c => c.kinds >= 10],
    ['thirty', '🏅', '서른 가지 도전', '서로 다른 활동 30가지', c => c.kinds >= 30],
    ['s3', '🔥', '3일 연속', '3일 연달아 기록', c => c.best >= 3],
    ['s7', '🗓️', '일주일 연속', '7일 연달아 기록', c => c.best >= 7],
    ['cat5', '🧭', '골고루 탐험가', '다섯 갈래 이상 해 보기', c => c.cats >= 5],
    ['out10', '🌳', '바깥 체질', '밖에서 하는 일 10번', c => cnt(c.acts, a => a.locationType === 'out') >= 10],
    ['home10', '🏠', '집콕 달인', '집에서 하는 일 10번', c => cnt(c.acts, a => a.locationType === 'home') >= 10],
    ['move10', '💪', '땀 좀 흘렸지', '운동 10번', c => cnt(c.acts, a => a.category === '운동') >= 10],
    ['quick5', '⏱️', '5분의 기적', '5분짜리 5번', c => cnt(c.acts, a => a.duration === '5m') >= 5],
    ['we5', '🎒', '주말 모험가', '주말 기록 5번', c => c.weekend >= 5],
    ['memo10', '✍️', '한 줄 작가', '소감 10번 남기기', c => cnt(c.log, z => z.m) >= 10],
    ['card20', '<i class="ic stamp" aria-hidden="true"></i>', '스탬프 한 장 꽉', '한 달에 20가지', c => c.monthMax >= 20],
  ];

  function context(log, A, st) {
    const byId = new Map(A.map(a => [a.id, a])), byT = new Map(A.map(a => [a.title, a]));
    const acts = log.map(z => byId.get(z.i) || byT.get(z.t)).filter(Boolean);
    const months = {}; log.forEach(z => { const k = (z.d.match(/\d+/g) || []).slice(0, 2).join('-'); (months[k] = months[k] || new Set()).add(z.i || z.t); });
    const weekend = cnt(log, z => { const n = st.dayNo(z.d); if (isNaN(n)) return false; const w = new Date(n * 864e5).getUTCDay(); return w === 0 || w === 6; });
    return { log, acts, kinds: new Set(log.map(z => z.i || z.t)).size, cats: new Set(acts.map(a => a.category)).size, best: st.best(), weekend, monthMax: Math.max(0, ...Object.values(months).map(s => s.size)) };
  }

  // 반환: [{ id, icon, name, how, got }]
  function badges(log, A, st) {
    const c = context(log, A, st);
    return BADGES.map(([id, icon, name, how, f]) => ({ id, icon, name, how, got: !!f(c) }));
  }
  const gotIds = list => new Set(list.filter(b => b.got).map(b => b.id));

  YP.rewards = { badges, gotIds };
})(window.YP = window.YP || {});
