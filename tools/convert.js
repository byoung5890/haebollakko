// 기존 시제품의 활동 배열(한 줄 = 10칸)을 새 activities.json 형식으로 바꾸는 스크립트
// 사용법: node tools/convert.js 기존배열.js > js/data/activities.json
// 기존 칸: [제목, 팁, 지도검색어, 시간, 예산, 누구, 장소, 이동(w/t/c/-), 짐(0~2), 시원(0/1)]
const fs = require('fs');
const src = process.argv[2];
const old = require(require('path').resolve(src));

const DIST = { '-': 0, w: 1, t: 2, c: 3 };          // 0 집 / 1 걸어서 / 2 대중교통 거리 / 3 차 필요
const WHO = { s: 'solo', p: 'pair', k: 'kids' };

// 제목·검색어로 분류를 자동 추정 (틀린 건 json에서 직접 고치면 됨)
const CATS = [
  ['아이', /아이와|어린이|키즈|놀이터|모래|비눗방울|솔방울|블록|직업체험|안전체험|인형극|풍선|종이컵|신문지|클레이|역할극|이불 텐트/],
  ['운동', /헬스|러닝|요가|필라테스|홈트|플랭크|스쿼트|스트레칭|폼롤러|배드민턴|테니스|탁구|볼링|클라이밍|수영|줄넘기|계단|철봉|배팅|당구|양궁|카트|서핑|스키|스케이트|트램펄린|자전거|춤|체조|제자리 걷기/],
  ['자연·산책', /산책|걷기|둘레길|공원|숲|수목원|식물원|휴양림|계곡|바닷가|호숫가|하천|황톳길|노을|야경|전망|출렁다리|캠핑|피크닉|드라이브|골목|정거장|다른 길|기차|당일치기/],
  ['맛집·카페', /카페|빵집|맛집|혼밥|브런치|찻집|편의점|붕어빵|아이스크림|시장|커피|라면|요리|쿠키|빵 굽기|달고나/],
  ['문화·배움', /서점|도서관|미술관|갤러리|전시|박물관|과학관|영화|공연|연극|재즈|버스킹|강좌|강의|다큐|LP|고궁|한옥|벽화|템플|박람회|영어|책|만화/],
  ['놀이·체험', /노래방|방탈출|보드게임|오락실|VR|스크린|인형뽑기|사진관|클래스|공방|낚시|승마|체험|동물|아쿠아리움|농장|눈썰매|플리마켓|다이소|쇼룸|가구/],
  ['정리·생활', /정리|옷장|중고거래|지출|운동화|세차|빨래|화분|화원|꽃집|문구점|일기장|미용실|네일|헌혈/],
  ['휴식', /.*/],
];
const cat = t => CATS.find(([, re]) => re.test(t))[0];

const out = old.map((a, i) => {
  const [title, tip, kw, time, cost, who, place, reach, gear, cool] = a;
  return {
    id: 'act_' + String(i + 1).padStart(3, '0'),
    title, tip,
    category: cat(title + ' ' + kw),
    duration: time,                       // 30m / 1h / 3h / half
    budget: cost,                         // 0 무료 / 2 2만 원 이하 / 9 그 이상
    companion: [...who].map(c => WHO[c]),
    locationType: place,                  // in / out / home
    distanceLevel: DIST[reach],
    prepLevel: gear,                      // 0 빈손 / 1 가방 하나 / 2 짐 많음
    coolOff: !!cool,                      // 더운 날에도 괜찮은 물놀이 계열
    actionType: place === 'home' ? (kw ? 'youtube' : 'none') : 'map',
    searchKeyword: kw,
  };
});
process.stdout.write(JSON.stringify(out, null, 1) + '\n');
