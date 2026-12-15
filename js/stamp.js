// 미션 완료 스탬프 카드(1080x1920, 인스타 스토리 크기)와 파일 저장·공유
(function (YP) {
  const wrap = (c, t, max) => { const out = []; let line = ''; for (const ch of t) { if (c.measureText(line + ch).width > max && line) { out.push(line); line = ch; } else line += ch; } if (line) out.push(line); return out; };

  // info: { title, meta, monthCount, streak, memo(선택), badges(선택) }
  async function render(info) {
    try { await Promise.all([document.fonts.load('80px Jua'), document.fonts.load('40px Pretendard')]); } catch (e) {}
    const W = 1080, H = 1920, cv = document.createElement('canvas'); cv.width = W; cv.height = H; const c = cv.getContext('2d');
    const F1 = 'Jua, Pretendard, sans-serif', F2 = 'Pretendard, "Noto Sans KR", sans-serif';
    c.fillStyle = '#fdf2e1'; c.fillRect(0, 0, W, H);
    c.fillStyle = '#c5b4e3'; c.globalAlpha = .5; c.beginPath(); c.arc(930, 170, 190, 0, 7); c.fill();
    c.fillStyle = '#9cd6b0'; c.globalAlpha = .55; c.beginPath(); c.arc(760, 90, 110, 0, 7); c.fill(); c.globalAlpha = 1;
    const x = 90, y = 300, w = 900, hh = 1380;
    c.fillStyle = '#fff'; c.beginPath(); c.roundRect ? c.roundRect(x, y, w, hh, 40) : c.rect(x, y, w, hh); c.fill();
    c.fillStyle = '#fdf2e1'; for (let i = 0; i < 14; i++) { c.beginPath(); c.arc(x + 32 + i * 64, y + hh, 22, 0, 7); c.fill(); }
    c.fillStyle = '#2a2320'; c.textAlign = 'center';
    c.font = `64px ${F1}`; c.fillText('오늘의 미션 완료!', W / 2, y + 130);
    c.font = `32px ${F2}`; c.fillStyle = '#8a7a6a'; c.fillText(new Date().toLocaleDateString('ko-KR', { year: 'numeric', month: 'long', day: 'numeric', weekday: 'short' }), W / 2, y + 190);
    c.strokeStyle = '#eedcbc'; c.setLineDash([14, 12]); c.lineWidth = 4; c.beginPath(); c.moveTo(x + 60, y + 240); c.lineTo(x + w - 60, y + 240); c.stroke(); c.setLineDash([]);
    c.fillStyle = '#2a2320'; c.font = `80px ${F1}`; let ls = wrap(c, info.title, w - 140).slice(0, 3), lh = 100;
    // 소감이 있고 제목이 세 줄이면 제목을 조금 작게 해서 한 장에 들어가게
    if (info.memo && ls.length >= 3) { c.font = `64px ${F1}`; ls = wrap(c, info.title, w - 140).slice(0, 3); lh = 80; }
    ls.forEach((l, i) => c.fillText(l, W / 2, y + 360 + i * lh));
    const ty = y + 360 + ls.length * lh;
    if (info.meta) { c.font = `34px ${F2}`; c.fillStyle = '#8a7a6a'; c.fillText(info.meta, W / 2, ty + 10); }
    let my = 0;
    if (info.memo) {
      c.font = `40px ${F1}`; c.fillStyle = '#5a4a3a'; const ms = wrap(c, `“${info.memo}”`, w - 180).slice(0, 2);
      ms.forEach((l, i) => c.fillText(l, W / 2, ty + 90 + i * 54)); my = ms.length * 54 + 20;
    }
    const sy = ty + (my ? 200 : 250) + my; c.save(); c.translate(W / 2, sy); c.rotate(-.14);
    c.strokeStyle = '#e0941a'; c.fillStyle = 'rgba(255,178,44,.18)'; c.lineWidth = 12; c.beginPath(); c.arc(0, 0, 150, 0, 7); c.fill(); c.stroke();
    c.lineWidth = 4; c.beginPath(); c.arc(0, 0, 122, 0, 7); c.stroke();
    c.fillStyle = '#d9800f'; c.font = `64px ${F1}`; c.fillText('해냈다!', 0, 22); c.restore();
    const cnt = info.monthCount, gy = sy + (my ? 260 : 290);
    c.fillStyle = '#2a2320'; c.font = `40px ${F1}`; c.fillText(`이번 달 새로 해본 일 ${cnt}가지${info.streak > 1 ? ` · ${info.streak}일 연속` : ''}${info.badges ? ` · 배지 ${info.badges}개` : ''}`, W / 2, gy);
    const per = 10, r = 30, gx = W / 2 - (per - 1) * 39;
    for (let i = 0; i < 20; i++) { const cx = gx + (i % per) * 78, cy = gy + 70 + Math.floor(i / per) * 78; c.beginPath(); c.arc(cx, cy, r, 0, 7); if (i < cnt) { c.fillStyle = '#ffb22c'; c.fill(); } else { c.strokeStyle = '#eedcbc'; c.lineWidth = 4; c.stroke(); } }
    c.fillStyle = '#2a2320'; c.font = `44px ${F1}`; c.fillText('뭐 좀 해볼라꼬?', W / 2, H - 150);
    c.font = `30px ${F2}`; c.fillStyle = '#8a7a6a'; c.fillText("by Yang's Picks · 심심할 때 버튼 하나", W / 2, H - 100);
    return cv;
  }

  // 파일 저장: 시제품 링크(claude.ai)에서는 downloads 기능, 웹앱·안드로이드에서는 일반 다운로드
  async function save(name, data) {
    let ns = null;
    try { if (window.claude && claude.use) ns = await claude.use('downloads'); } catch (e) {}
    if (ns) {
      try { await ns.save({ filename: name, data }); return 'saved'; }
      catch (e) { return e && e.code === 'declined' ? 'declined' : 'fail'; }
    }
    try {
      const b = data instanceof Blob ? data : new Blob([data]), u = URL.createObjectURL(b), a = document.createElement('a');
      a.href = u; a.download = name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 4000); return 'saved';
    } catch (e) { return 'fail'; }
  }

  // 공유 시트(폰): 이미지 파일 공유. 안 되면 false
  async function share(blob, name, title) {
    try {
      const f = new File([blob], name, { type: blob.type || 'image/png' });
      if (navigator.canShare && navigator.canShare({ files: [f] })) { await navigator.share({ files: [f], title }); return true; }
    } catch (e) {}
    return false;
  }

  YP.stamp = { render };
  YP.files = { save, share };
})(window.YP = window.YP || {});
