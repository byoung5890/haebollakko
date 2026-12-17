# 뭐 좀 해볼라꼬? by Yang's Picks — 웹앱(PWA) 폴더

## 폴더 구조
| 파일 | 하는 일 |
|---|---|
| index.html | 화면 뼈대 |
| css/app.css | 디자인 (크림 바탕·노랑 알약 버튼, Jua·Pretendard) |
| js/data/activities.json | 활동 173개 (아래 형식) |
| js/recommender.js | 추천 규칙: 조건 거르기, 다시 돌리기, 0건일 때 대안, 시간대 자동 기본값 |
| js/services/external.js | 외부 연결: 지도·유튜브 링크, 날씨·근처 장소·행사 함수 자리(지금은 가짜 응답) |
| js/storage.js | 기록·조건·배경색 저장, 백업·복원 |
| js/stamp.js | 미션 완료 스탬프 카드 이미지, 파일 저장·공유 |
| js/app.js | 화면 연결 |
| manifest.webmanifest, sw.js, icons/ | 홈 화면 추가·오프라인 실행(웹앱) |
| tools/convert.js | 예전 활동 배열 → activities.json 변환 |
| tools/build-single.js | 전부 한 파일(index_single.html)로 묶기 → claude.ai 시제품 링크용 |

## 활동 형식 (activities.json)
```
id            act_001
title, tip    제목, 한 줄 팁
category      운동 / 자연·산책 / 맛집·카페 / 아이 / 문화·배움 / 놀이·체험 / 정리·생활 / 휴식 (자동 분류, 틀리면 직접 수정)
duration      30m / 1h / 3h / half
budget        0 무료 / 2 2만 원 이하 / 9 그 이상
companion     ["solo","pair","kids"] 중 가능한 것
locationType  in 실내 / out 실외 / home 집
distanceLevel 0 집 / 1 걸어서 / 2 대중교통 거리 / 3 차 필요
prepLevel     0 빈손 / 1 가방 하나 / 2 짐 많음
coolOff       true = 물놀이 계열(더운 날에도 추천)
actionType    map 지도 검색 / youtube 따라하기 / none
searchKeyword 지도·유튜브 검색어
```
날씨·이동 수단 가능 여부는 저장하지 않고 recommender.js 규칙으로 계산합니다(운영자 결정, 2026-12-14).
활동을 추가할 때는 위 칸만 채우면 됩니다.

## 내 PC에서 열어 보기
폴더에서 `python -m http.server 8000` 실행 후 브라우저로 http://localhost:8000 접속.
(파일을 더블클릭해서 열면 활동 목록을 못 불러옵니다. 그때는 index_single.html을 여세요.)

## 인터넷에 올리기 (운영자 계정 필요)
| 방법 | 비용 | 특징 |
|---|---|---|
| GitHub Pages (추천) | 무료 | 폴더를 그대로 올리면 끝. 구글 플레이 연결에 필요한 /.well-known 파일을 두려면 `아이디.github.io` 저장소를 쓰거나 개인 도메인 연결 |
| Netlify | 무료 | 폴더 끌어다 놓기로 배포, 주소 자유 |
| Cloudflare Pages | 무료 | 빠름, 나중에 API 중계(Workers)까지 한곳에서 |

## 구글 플레이용 앱 파일 만들기 (PWABuilder)
1. 위에서 올린 주소를 https://www.pwabuilder.com 에 넣고 점검
2. Android → 패키지 이름 예: `com.yangspicks.mwohalkka` → .aab 파일과 서명 키 받기 (서명 키 파일은 꼭 따로 보관)
3. 함께 받은 `assetlinks.json`을 사이트의 `/.well-known/assetlinks.json`에 올리기 (주소창이 안 보이는 진짜 앱 화면이 되려면 필수)
4. Play Console에서 앱 만들기 → 비공개 테스트에 .aab 올리기 → 테스터 12명 이상(이탈 대비 16~18명) 14일 → 프로덕션 신청

## 나중에 실제 API 붙이기
external.js의 세 함수만 바꾸면 됩니다. 반환 형식은 그대로 두세요.
- getCurrentWeather(lat, lon) → { wx:'sun'|'rain'|'cold'|'hot', tempC, desc }  (기상청 단기예보)
- searchNearbyPlaces(keyword, lat, lon) → { places:[{ name, distanceM, walkMin, mapUrl }] }  (카카오 로컬)
- fetchLocalEvents(lat, lon) → { events:[{ title, startDate, endDate, place, distanceKm, url }] }  (TourAPI, 주 1회 받아 정리 권장)
API 키는 앱 코드에 넣지 말고 Cloudflare Workers 같은 작은 중계 서버에 두세요.

## 업데이트할 때
파일을 고친 뒤 sw.js의 `VERSION`(yp-v1 → yp-v2)을 올리고 다시 올리면, 사용자 폰의 앱도 새 버전을 받습니다.


## v12~v32 (2026-12-15) 바뀐 점
- 지금 어때요?: 시간(5분 추가)·기분·어디서·날씨(Open-Meteo, 위치 허용 시 자동, 서늘함 포함)
- 조건 더 보기: 예산(아끼는 중·좀 써 볼래)·누구랑(친구/연인/부모님/유아/초등)·나이대·성격·오늘 기운(6가지)·새로움. 성격·나이·기운 일부는 거르지 않고 가중치
- 하고 나서 보상: js/rewards.js 배지 14종, 한 줄 소감, 연속·최고 연속, 스탬프에 소감·배지 수
- 화면: 단어 맞춤 이모지, 직접 만든 아이콘(css .ic: ₩ 동전·도장), 추천 제목 번쩍, 말풍선 설명(191개 말투 재작성), 물결 글자 버튼 + Click! + 상황 줄/다시 누르기 안내
- 배포 시 sw.js VERSION 올리기

## v34 (2026-12-17, sw yp-v31) 바뀐 점
- 날짜를 폰 언어와 상관없이 2026-12-15 형식으로 저장. 예전 기록('2026. 12. 15.')은 열 때 자동으로 바뀜. 화면에는 예전처럼 '2026. 12. 15.'
- 해 본 활동·이번 달 가짓수·배지를 활동 번호(id)로 셈. 예전 기록에 번호가 없으면 이름으로 찾아 채움 → 활동 이름을 고쳐도 기록이 이어짐
- 사용 기록(nowwhat-ev, 폰 안에만, 최근 3000개): show 추천 보여 줌(c=조건 요약 시간/기분/어디서/날씨/누구랑/예산), skip 다른 거(r=far·cost·gear·meh), pick 본 것·대안에서 고름, open 지도·유튜브 누름(r=naver·kakao·yt), done 다녀왔어요, none 맞는 게 없음
- 설정 > 📊 사용 기록에 추천·다른 거·다녀왔어요 횟수와 비율. 백업 파일(v3)에 events로 함께 들어가고, 복원 때 합쳐짐
- 현재 sw VERSION: yp-v31
