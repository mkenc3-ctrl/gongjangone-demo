// 팩토리ONE © 2026 이상호 — 화면 말풍선 안내 (2026-12-24 사장님 「각 공정에 말풍선 + 실제 하는 짧은 영상, 프로그램 전체에」)
// 화면을 처음 열면 한 번 저절로 뜸(이 기기 기억), 머리줄 「안내」 단추로 언제든 다시. 단계는 GD(메뉴 안내 글) + 화면의 큰 단추·목록에서 저절로 만들고,
// 자주 쓰는 화면은 TOUR_X 에 직접 적음. 「영상 보기」 = media/guide/<화면>.mp4 (체험판 가짜 자료로 찍음, 인터넷 없이).
'use strict';
var TOUR_X = {
  home: [['.top h1', '첫 화면 — 오늘 챙길 일이 한 화면에 모여 있습니다.'], ['.cnt .card', '카드마다 숫자를 누르면 그 일이 남은 화면으로 바로 갑니다.'], ['.side', '왼쪽 메뉴는 일 묶음(오늘·생산·자재·현장·사람·결재)대로 모여 있습니다.']],
  work: [['.top h1', '작업지시(로트)와 공정 진행 화면입니다.'], ['.cnt .btn.pri', '새 작업지시는 이 단추로 만듭니다. 품번을 고르면 BOM 공정이 저절로 채워집니다.'], ['.cnt table', '로트를 누르면 공정 순서와 진행 상황이 나옵니다. 공정을 끝내면 「완료」를 누릅니다.']],
  prod: [['.top h1', '작업일보 — 오늘 한 일을 적습니다. 작업자는 자기 휴대폰에서 씁니다.'], ['.cnt .btn.pri', '이 단추로 새 작업일보를 씁니다. 공정·시간·양품·불량을 넣습니다.'], ['.cnt table', '쓴 작업일보 목록입니다. 반장이 확인하고 승인합니다.']],
  att: [['.top h1', '출퇴근 화면입니다.'], ['.cnt .btn.pri', '출근·퇴근 때 이 단추를 누릅니다.'], ['.cnt table', '날짜별 기록입니다. 고칠 때는 이유를 꼭 남깁니다.']],
  stock: [['.top h1', '자재·재고 화면입니다. 재고 수는 입고·출고를 합쳐 저절로 계산됩니다.'], ['.cnt .btn.pri', '입고·출고는 이 단추로 넣습니다.'], ['.cnt table', '빨간 줄은 안전재고보다 적은 자재입니다. 발주 추천으로 이어집니다.']],
  appr: [['.top h1', '문서·결재 화면입니다.'], ['.cnt .btn.pri', '휴가·구매 요청·지출결의는 이 단추로 올립니다. 결재선은 저절로 붙습니다.'], ['.cnt table', '올린 문서와 결재할 문서 목록입니다. 누르면 승인·반려합니다.']]
};
var Tour = (function () {
  var cur = null, idx = 0, bub = null, ring = null, tm = 0, last = '';
  function route() { return ((location.hash || '#home').slice(1).split('/')[0]) || 'home'; }
  function seen(k) { try { return localStorage.getItem('fo-tour-' + k) === '1'; } catch (e) { return true; } }
  function mark(k) { try { localStorage.setItem('fo-tour-' + k, '1'); } catch (e) { } }
  function off() { try { return localStorage.getItem('fo-tour-off') === '1'; } catch (e) { return false; } }
  function vis(e) { if (!e) return false; var r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0; }
  function q(sel, txt) { var L = document.querySelectorAll(sel); for (var i = 0; i < L.length; i++) if (vis(L[i]) && (!txt || L[i].textContent.indexOf(txt) >= 0)) return L[i]; return null; }
  function label(e) { return (e.textContent || '').replace(/\s+/g, ' ').trim().slice(0, 18); }
  // 화면마다 단계: 직접 적은 것 → 없으면 GD 글 + 큰 단추 + 목록에서 저절로
  function steps(r) {
    var g = (typeof GD !== 'undefined' && GD[r]) || null, n = typeof navOf === 'function' ? navOf(r) : null, name = n ? navLabel(n) : r;
    var out = [];
    if (TOUR_X[r]) TOUR_X[r].forEach(function (s) { if (q(s[0])) out.push({ sel: s[0], text: s[1] }); });
    if (!out.length) {
      out.push({ sel: '.top h1', text: name + (g ? ' — ' + g[0] + '.' : ' 화면입니다.') + (g && g[1] ? ' ' + g[1] + '.' : '') });
      var b = q('.cnt .btn.pri'); if (b) out.push({ sel: '.cnt .btn.pri', text: '「' + label(b) + '」 — 이 화면에서 가장 많이 쓰는 단추입니다. 눌러서 새로 넣거나 만듭니다.' });
      var tb = q('.cnt table'); if (tb) out.push({ sel: '.cnt table', text: '목록입니다. 줄을 누르면 자세히 보고 고칠 수 있습니다.' });
    }
    if (q('.top .tourb')) out.push({ sel: '.top .tourb', text: '이 「안내」 단추를 누르면 지금 화면 안내를 언제든 다시 봅니다.' });
    return { key: r, name: name, steps: out };
  }
  function close(done) { if (cur && done) mark(cur.key); cur = null; if (bub) bub.remove(); if (ring) ring.remove(); bub = ring = null; }
  function place() {
    if (!cur || !bub) return;
    var st = cur.steps[idx], e = q(st.sel), bw = Math.min(360, innerWidth - 24);
    if (ring) ring.remove(); ring = null; bub.style.width = bw + 'px';
    if (e) {
      var r = e.getBoundingClientRect();
      if (r.top < 0 || r.bottom > innerHeight) { e.scrollIntoView({ block: 'center' }); r = e.getBoundingClientRect(); }
      ring = document.createElement('div'); ring.className = 'tr-ring';
      ring.style.cssText = 'left:' + (r.left - 4) + 'px;top:' + (r.top - 4) + 'px;width:' + (r.width + 8) + 'px;height:' + (Math.min(r.height, innerHeight * .7) + 8) + 'px';
      document.body.appendChild(ring);
      var bh = bub.offsetHeight || 150, h = Math.min(r.height, innerHeight * .7), below = r.top + h + 14 + bh < innerHeight, above = r.top - 14 - bh > 0;
      var x = Math.max(12, Math.min(innerWidth - bw - 12, r.left + r.width / 2 - bw / 2));
      var y = below ? r.top + h + 14 : above ? r.top - 14 - bh : Math.max(12, innerHeight - bh - 20);
      bub.className = 'tr-bub ' + (below ? 'up' : above ? 'down' : '');
      bub.style.left = x + 'px'; bub.style.top = y + 'px';
      bub.style.setProperty('--ax', Math.max(16, Math.min(bw - 16, r.left + r.width / 2 - x)) + 'px');
    } else { bub.className = 'tr-bub'; bub.style.left = (innerWidth - bw) / 2 + 'px'; bub.style.top = '80px'; }
  }
  function show(t, i) {
    close(false); if (!t.steps.length) return; cur = t; idx = i || 0;
    var st = t.steps[idx], n = t.steps.length;
    bub = document.createElement('div'); bub.className = 'tr-bub';
    bub.innerHTML = '<div class="tr-h"><b>' + esc(t.name) + '</b><span>' + (idx + 1) + ' / ' + n + '</span></div><div class="tr-t">' + esc(st.text) + '</div>' +
      '<div class="tr-f"><button type="button" class="btn sm" data-a="v">영상 보기</button><span style="flex:1"></span>' + (idx ? '<button type="button" class="btn sm" data-a="p">이전</button>' : '') +
      '<button type="button" class="btn sm pri" data-a="n">' + (idx < n - 1 ? '다음' : '알겠어요') + '</button></div>' +
      '<label class="tr-off"><input type="checkbox"' + (off() ? ' checked' : '') + '> 처음 화면에서 저절로 띄우지 않기 (머리줄 「안내」로는 계속 볼 수 있음)</label>';
    bub.onclick = function (e) {
      var a = e.target.getAttribute && e.target.getAttribute('data-a');
      if (a === 'n') { if (idx < n - 1) show(t, idx + 1); else close(true); }
      else if (a === 'p') show(t, idx - 1);
      else if (a === 'v') video(t);
    };
    bub.querySelector('.tr-off input').onchange = function (e) { try { localStorage.setItem('fo-tour-off', e.target.checked ? '1' : '0'); } catch (x) { } };
    document.body.appendChild(bub); place();
    var vb = bub.querySelector('[data-a="v"]'); fetch('media/guide/' + t.key + '.mp4', { method: 'HEAD' }).then(function (r) { if (!r.ok) vb.remove(); }).catch(function () { vb.remove(); });   // 영상이 있을 때만
    if (typeof VOICE_OK !== 'undefined' && VOICE_OK && localStorage.getItem('fo-tour-voice') !== '0') try { speechSynthesis.cancel(); var u = new SpeechSynthesisUtterance(st.text.replace(/[「」]/g, '')); u.lang = 'ko-KR'; speechSynthesis.speak(u); } catch (e) { }
  }
  function video(t) {
    var w = document.createElement('div'); w.className = 'tr-vid';
    w.innerHTML = '<div class="tr-vbox"><div class="tr-h"><b>' + esc(t.name) + ' — 따라 하기 영상</b><button type="button" class="btn sm">닫기</button></div>' +
      '<video src="media/guide/' + t.key + '.mp4" controls autoplay playsinline style="width:100%;max-height:72vh;background:#111"></video>' +
      '<div class="sub" style="margin-top:4px">체험판 가짜 자료로 찍은 영상입니다. 실제 회사 자료는 들어 있지 않습니다.</div></div>';
    w.querySelector('video').onerror = function () { this.outerHTML = '<div class="sub">이 화면 영상은 아직 만들지 않았습니다.</div>'; };
    w.onclick = function (e) { if (e.target === w || e.target.tagName === 'BUTTON') w.remove(); };
    document.body.appendChild(w);
  }
  function tick() {
    clearTimeout(tm);
    tm = setTimeout(function () {
      if (typeof ME === 'undefined' || !ME || document.getElementById('mdl')) return;
      var r = route();
      if (cur && cur.key !== r) close(false);
      if (cur) { place(); return; }
      if (r !== last) { last = r; if (!seen(r) && !off()) show(steps(r)); }
    }, 600);
  }
  function open() { show(steps(route())); }
  function reset() { Object.keys(localStorage).filter(function (k) { return k.indexOf('fo-tour-') === 0; }).forEach(function (k) { localStorage.removeItem(k); }); last = ''; tick(); }
  document.addEventListener('keydown', function (e) {      // Esc 닫기 · ←→ 이전·다음 (세무ONE과 같게)
    if (!cur || /INPUT|TEXTAREA|SELECT/.test((e.target || {}).tagName || '')) return;
    if (e.key === 'Escape') close(true); else if (e.key === 'ArrowRight') { if (idx < cur.steps.length - 1) show(cur, idx + 1); else close(true); } else if (e.key === 'ArrowLeft' && idx) show(cur, idx - 1); else return;
    e.preventDefault();
  });
  window.addEventListener('hashchange', tick);
  window.addEventListener('resize', place);
  document.addEventListener('scroll', place, true);
  document.addEventListener('DOMContentLoaded', function () { new MutationObserver(tick).observe(document.getElementById('app') || document.body, { childList: true }); tick(); });
  return { open: open, reset: reset, steps: steps, close: close, play: function (k) { video(steps(k)); } };
})();
