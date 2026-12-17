// 추천 엔진: 화면과 상관없이 조건(S)과 활동 목록만으로 동작
// 활동 형식은 js/data/activities.json 참고. 기분·날씨 적합도는 저장하지 않고 아래 규칙으로 계산한다.
(function (YP) {
  const R = { '5m': -1, '30m': 0, '1h': 1, '3h': 2, half: 3 };
  // 누구랑: 부모님=둘이 하는 것 중 몸이 힘든 것 제외, 유아=아이랑 하는 것 중 짧고 가까운 것, kids=초등생
  const WHO = { solo: 'solo', pair: 'pair', couple: 'pair', parents: 'pair', toddler: 'kids', kids: 'kids' };
  const HARD = a => a.category === '운동' && (a.locationType === 'out' || a.prepLevel >= 1);

  // 기분 → 활동 분류(category)·장소로 계산하는 규칙
  const MOOD = {
    rest: a => ['휴식', '문화·배움', '맛집·카페'].includes(a.category) || (a.category === '자연·산책' && a.prepLevel === 0) || (a.category === '아이' && a.locationType === 'home'),
    active: a => ['운동', '자연·산책'].includes(a.category) || (['아이', '놀이·체험'].includes(a.category) && a.locationType === 'out'),
    new: a => ['놀이·체험', '문화·배움', '맛집·카페', '아이'].includes(a.category) || (a.locationType !== 'home' && a.category === '자연·산책' && a.distanceLevel >= 2),
    done: a => ['정리·생활', '문화·배움'].includes(a.category) || (a.category === '운동' && a.locationType === 'home'),
  };

  // 성격: 거르지 않고 맞는 활동이 더 자주 나오게(가중치 3배). 활동 분류·제목으로 계산
  const MAKE = /만들|굽|그리|접기|요리|레시피|꾸미|공방|뜨개|클레이|쿠키|빵|커피 내리/;
  const STYLE = {
    cozy: a => a.locationType === 'home' || ['휴식', '맛집·카페'].includes(a.category),
    social: a => a.companion.includes('pair') && ['놀이·체험', '운동', '맛집·카페'].includes(a.category),
    maker: a => MAKE.test(a.title),
    learner: a => a.category === '문화·배움',
    nature: a => a.category === '자연·산책',
  };
  // 오늘 기운 추가분: 졸림=잠 깨는 가벼운 것, 머리 복잡=마음 가라앉는 것, 답답=밖으로
  const WAKE = /스트레칭|환기|걷|산책|커피|차 |점프|계단|바람/, CALM = /명상|호흡|정리|산책|걷|차 |음악|노래|그림|감사/;
  const ENERGY_W = {
    sleepy: a => (WAKE.test(a.title) || a.category === '자연·산책' || (a.category === '운동' && a.locationType === 'home') ? 2.5 : 1),
    busy: a => (a.category === '휴식' || a.category === '자연·산책' || CALM.test(a.title) ? 3 : 1),
    stuffy: a => (a.locationType === 'out' ? 3 : 1),
  };
  // 나이대·누구랑: 거르지 않고 더 자주 나오게
  const AGE_W = {
    teen: a => (['놀이·체험', '운동'].includes(a.category) ? 2 : 1) * (a.budget === 9 ? 0.3 : 1),
    young: a => (['맛집·카페', '놀이·체험', '문화·배움'].includes(a.category) ? 1.6 : 1),
    mid: a => (['자연·산책', '문화·배움', '휴식'].includes(a.category) ? 2 : 1),
    senior: a => (HARD(a) ? 0.2 : ['자연·산책', '문화·배움', '휴식', '맛집·카페'].includes(a.category) ? 2 : 1),
  };
  const DATE = /데이트|야경|노을|사진|전시|공방|카페|찻집|산책|영화|맛집|브런치|꽃|드라이브/;
  const WHO_W = { pair: a => (['놀이·체험', '운동', '맛집·카페'].includes(a.category) ? 2 : 1), couple: a => (DATE.test(a.title) || ['맛집·카페', '문화·배움'].includes(a.category) ? 2.5 : 1), parents: a => (['자연·산책', '맛집·카페', '문화·배움'].includes(a.category) ? 2 : 1), toddler: a => (a.kidAge === 'toddler' ? 3 : a.locationType === 'home' || a.category === '아이' ? 2 : 1), kids: a => (a.kidAge === 'toddler' ? 0.3 : a.kidAge === 'school' ? 1.5 : 1) };
  const weight = (a, S, done) => (AGE_W[S.age] ? AGE_W[S.age](a) : 1) * (WHO_W[S.who] ? WHO_W[S.who](a) : 1) * (S.cost === 'save' && won(a) === 0 ? 3 : 1) * (ENERGY_W[S.energy] ? ENERGY_W[S.energy](a) : 1) * (S.style && STYLE[S.style] && STYLE[S.style](a) ? 3 : 1) * (S.energy === 'high' && (a.category === '운동' || MOOD.active(a)) ? 2 : 1) * (S.fresh === 'new' && done && (done.has(a.id) || done.has(a.title)) ? 0.15 : 1);
  const pickW = (p, S, done) => { const w = p.map(a => weight(a, S, done)); let r = Math.random() * w.reduce((x, y) => x + y, 0); for (let i = 0; i < p.length; i++) { r -= w[i]; if (r < 0) return p[i]; } return p[p.length - 1]; };

  // 조건 하나하나
  // 5분은 5분짜리만, 다른 시간에는 5분짜리를 빼고 그 시간 안에 끝나는 것
  const timeOk = (a, S) => (S.time === '5m' ? a.duration === '5m' : a.duration !== '5m' && R[a.duration] <= R[S.time]);
  // 예산: 0 무료, 2 2만 원 이하, 9 2만 원 이상(제대로 쓰기), save 아끼는 중(2만 원 이하 중 무료 3배)
  // price(1인 예상 원)가 있으면 금액으로, 없으면 budget 단계로
  const won = a => (typeof a.price === 'number' ? a.price : a.budget === 0 ? 0 : a.budget === 2 ? 20000 : 30000);
  const CAP = { 0: 0, '5k': 5000, '10k': 10000, save: 10000, 2: 20000 };
  const costOk = (a, S) => S.cost === 'any' || (S.cost === '9' ? won(a) > 20000 : won(a) <= (CAP[S.cost] ?? 20000));
  const whoOk = (a, S) => a.companion.includes(WHO[S.who] || 'solo') &&
    (S.who !== 'parents' || !HARD(a)) &&
    (S.who !== 'toddler' || (a.kidAge !== 'school' && a.duration !== 'half' && a.distanceLevel <= 2 && a.prepLevel < 2));
  // 5분일 때는 '집에서'도 실내·어디든에 포함
  const placeOk = (a, S) => (S.time === '5m' && a.locationType === 'home' && S.place !== 'out') || (S.place === 'any' ? a.locationType !== 'home' : a.locationType === S.place);
  // 기운 없음: 운동·짐 많은 것·반나절 빼기
  const energyOk = (a, S) => (S.energy !== 'low' || (a.category !== '운동' && a.prepLevel < 2 && a.duration !== 'half')) && (S.energy !== 'sleepy' || (a.prepLevel < 2 && a.duration !== 'half'));
  const moodOk = (a, S) => !S.mood || S.mood === 'any' || !MOOD[S.mood] || MOOD[S.mood](a);
  const weatherOk = (a, S) => {
    if (a.locationType === 'home' || S.wx === 'sun') return true;
    if (S.wx === 'rain') return a.locationType === 'in';
    if (S.wx === 'cool') return a.locationType === 'in' || R[a.duration] <= 2; // 서늘: 밖은 2~3시간까지
    if (S.wx === 'cold') return a.locationType === 'in' || R[a.duration] <= 1;
    return a.locationType === 'in' || a.coolOff || R[a.duration] <= 0; // hot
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

  const filter = (acts, S) => acts.filter(a => weatherOk(a, S) && moveOk(a, S) && timeOk(a, S) && costOk(a, S) && whoOk(a, S) && placeOk(a, S) && moodOk(a, S) && energyOk(a, S));

  // 다음 추천 하나 고르기: 거절 사유 반영, 이미 본 것 피하기
  // done: 이미 해 본 활동 번호·이름 Set (새로움 '안 해본 것 위주'에 사용)
  function next(acts, S, ban, seen, done) {
    const base = filter(acts, S);
    if (!base.length) return null;
    let p = base.filter(a => banOk(a, ban));
    if (!p.length) p = base;
    const fresh = p.filter(a => !seen.includes(a));
    if (fresh.length) p = fresh;
    return pickW(p, S, done);
  }

  // 0건일 때: 조건 하나만 풀어서 대안 n개
  const RELAX = [['mood', 'any', '기분'], ['energy', 'any', '기운'], ['cost', 'any', '예산'], ['place', 'any', '장소'], ['time', 'half', '시간'], ['move', 'car', '이동 수단'], ['wx', 'sun', '날씨'], ['place', 'home', '장소']];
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
    S.mood = night ? 'rest' : 'any';
    if (!we && h >= 18 && !night && saved.move !== 'car') S.move = 'walk';
    const when = night ? '늦은 밤' : (we ? '주말 ' : '평일 ') + (h < 12 ? '오전' : h < 17 ? '오후' : '저녁');
    return { S, note: `지금 시간(${when})과 계절에 맞춰 골라 뒀어요.` };
  }

  YP.recommender = { filter, next, relax, autoDefaults, MOOD, STYLE };
})(window.YP = window.YP || {});
