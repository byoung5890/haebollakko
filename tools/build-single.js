// 웹앱 파일들을 한 파일(index_single.html)로 묶는 스크립트 → claude.ai 시제품 링크·가족 테스트용
// 사용법: node tools/build-single.js  (pwa 폴더에서 실행)
const fs = require('fs'), path = require('path');
const R = p => fs.readFileSync(path.join(__dirname, '..', p), 'utf8');
let h = R('index.html');
h = h.replace(/<!--PWA-->[\s\S]*?<!--\/PWA-->\n?/, '');
h = h.replace('<link rel="stylesheet" href="css/app.css">', () => `<style>\n${R('css/app.css')}</style>`);
const acts = JSON.stringify(JSON.parse(R('js/data/activities.json'))).replace(/</g, '\\u003c');
h = h.replace(/<script src="([^"]+)"><\/script>\n?/g, (m, src, off) => `<script>\n${R(src)}</script>\n`);
h = h.replace('<script>\n', () => `<script type="application/json" id="yp-acts">${acts}</script>\n<script>\n`);
fs.writeFileSync(path.join(__dirname, '..', 'index_single.html'), h);
console.log('index_single.html', h.length, 'bytes');
