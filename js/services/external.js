// 외부 연결 어댑터: 화면은 이 함수들만 부른다.
// 지금은 지도·유튜브 검색 링크와 가짜(Mock) 응답. 나중에 실제 API로 이 파일만 바꾸면 된다.
// 주의: API 키는 앱 코드에 넣지 말고, 작은 서버(예: Cloudflare Workers)를 거쳐 호출할 것.
(function (YP) {
  const enc = encodeURIComponent;

  // 지금 쓰는 링크 연결
  const links = {
    naverMap: kw => `https://map.naver.com/p/search/${enc('내 주변 ' + kw)}`,
    kakaoMap: kw => `https://map.kakao.com/?q=${enc('내 주변 ' + kw)}`,
    youtube: kw => `https://www.youtube.com/results?search_query=${enc(kw)}`,
  };

  // 1) 위치 기반 날씨 → 앱의 날씨 칩 값('sun'|'rain'|'cold'|'hot')으로 돌려준다
  //    후보: 기상청 단기예보(공공데이터포털), OpenWeather
  async function getCurrentWeather(lat, lon) {
    // TODO 실제 호출. 반환 형식은 유지할 것
    return { wx: null, tempC: null, desc: '', source: 'mock' }; // wx:null 이면 사용자가 고른 값을 그대로 씀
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
      navigator.geolocation.getCurrentPosition(p => res({ lat: p.coords.latitude, lon: p.coords.longitude }), () => res(null), { timeout: 8000, maximumAge: 600000 });
    });
  }

  YP.external = { links, getCurrentWeather, searchNearbyPlaces, fetchLocalEvents, getLocation };
})(window.YP = window.YP || {});
