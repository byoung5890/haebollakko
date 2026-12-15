// 외부 연결 어댑터: 화면은 이 함수들만 부른다.
// 날씨는 Open-Meteo 실제 연결, 장소·행사는 아직 가짜(Mock) 응답. 나중에 실제 API로 이 파일만 바꾸면 된다.
// 주의: API 키는 앱 코드에 넣지 말고, 작은 서버(예: Cloudflare Workers)를 거쳐 호출할 것.
(function (YP) {
  const enc = encodeURIComponent;

  // 지금 쓰는 링크 연결
  const links = {
    naverMap: kw => `https://map.naver.com/p/search/${enc('내 주변 ' + kw)}`,
    kakaoMap: kw => `https://map.kakao.com/?q=${enc('내 주변 ' + kw)}`,
    youtube: kw => `https://www.youtube.com/results?search_query=${enc(kw)}`,
  };

  // 1) 위치 기반 날씨 → 앱의 날씨 칩 값('sun'|'cool'|'rain'|'cold'|'hot')으로 돌려준다
  //    Open-Meteo(키 불필요, 무료). 정식 출시(상업용) 때는 유료 플랜이나 기상청 단기예보로 바꿀 것. 반환 형식은 유지
  const WX_DESC = c => c === 0 ? '맑음' : c <= 3 ? '구름 조금' : c <= 48 ? '안개' : c <= 57 ? '이슬비' : c <= 67 ? '비' : c <= 77 ? '눈' : c <= 82 ? '소나기' : c <= 86 ? '눈 소나기' : '천둥번개';
  const WX_WET = c => (c >= 51 && c <= 67) || (c >= 71 && c <= 77) || (c >= 80 && c <= 86) || c >= 95;
  // 비·눈이면 rain, 체감 3도 이하 cold, 4~12도 cool, 체감 28도 이상 hot, 나머지 sun
  const toChip = (code, feel, rainMm) => WX_WET(code) || rainMm > 0.2 ? 'rain' : feel <= 3 ? 'cold' : feel <= 12 ? 'cool' : feel >= 28 ? 'hot' : 'sun';
  async function getCurrentWeather(lat, lon) {
    const u = `https://api.open-meteo.com/v1/forecast?latitude=${lat.toFixed(3)}&longitude=${lon.toFixed(3)}&current=temperature_2m,apparent_temperature,weather_code,precipitation&timezone=auto`;
    try {
      const ctl = new AbortController(), t = setTimeout(() => ctl.abort(), 8000);
      const r = await fetch(u, { signal: ctl.signal }); clearTimeout(t);
      if (!r.ok) throw new Error(r.status);
      const c = (await r.json()).current;
      return { wx: toChip(c.weather_code, c.apparent_temperature, c.precipitation), tempC: Math.round(c.temperature_2m), feelC: Math.round(c.apparent_temperature), desc: WX_DESC(c.weather_code), source: 'open-meteo' };
    } catch (e) {
      return { wx: null, tempC: null, desc: '', source: 'error' }; // wx:null 이면 사용자가 고른 값을 그대로 씀
    }
  }

  // 위치 권한이 이미 허용돼 있는지(묻지 않고 확인). 'granted'|'denied'|'prompt'|'unknown'
  async function locationPermission() {
    try { return (await navigator.permissions.query({ name: 'geolocation' })).state; } catch (e) { return 'unknown'; }
  }

  // 2) 근처 장소 검색 → 결과 카드에 "걸어서 7분 ○○카페"처럼 표시
  //    후보: 카카오 로컬 키워드 검색(/v2/local/search/keyword.json, x·y·radius·sort=distance)
  async function searchNearbyPlaces(keyword, lat, lon, opts = {}) {
    return {
      source: 'mock',
      places: [
        // { name:'○○카페', distanceM:520, walkMin:7, address:'', phone:'', mapUrl:'https://place.map.kakao.com/...' }
      ],
    };
  }

  // 3) 근처 축제·공연·행사 → 추천 후보에 "이번 주 행사"로 섞기
  //    후보: 한국관광공사 TourAPI(위치기반 관광정보 locationBasedList, 행사정보 searchFestival)
  //    실시간 호출 대신 주 1회 받아 정리해 두는 방식 권장(끝난 행사 섞임 방지)
  async function fetchLocalEvents(lat, lon, opts = {}) {
    return {
      source: 'mock',
      events: [
        // { title:'○○ 겨울 축제', startDate:'2026-12-20', endDate:'2026-12-31', place:'', distanceKm:3.2, url:'' }
      ],
    };
  }

  // 위치 얻기 (웹앱·안드로이드 앱에서 동작, 시제품 링크에서는 막혀 있음)
  function getLocation() {
    return new Promise(res => {
      if (!navigator.geolocation) return res(null);
      navigator.geolocation.getCurrentPosition(p => res({ lat: p.coords.latitude, lon: p.coords.longitude }), err => res(err && err.code === 1 ? { denied: true } : null), { timeout: 8000, maximumAge: 600000 });
    });
  }

  YP.external = { links, getCurrentWeather, locationPermission, searchNearbyPlaces, fetchLocalEvents, getLocation, toChip };
})(window.YP = window.YP || {});
