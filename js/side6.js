// 팩토리ONE © 2026 이상호 — 왼쪽 메뉴를 첫 화면 6칸과 같은 묶음으로 (2026-12-20 사장님 「위에 카테고리로 정리된 거 아닌가」)
// 한국어 화면만. 업무 현황 · 자주 보는 화면 · 6묶음(누르면 펼침, 지금 보는 화면이 든 묶음은 저절로 펼침). 외국어 작업자 화면은 예전 그대로.
'use strict';
(function () {
  if (typeof sideHtml !== 'function' || typeof M6 === 'undefined') return;
  var old = sideHtml;
  function cats() {
    return M6.CATS.map(function (c) {
      var items = NAV.filter(function (n) { return n[0] !== 'home' && c[3].indexOf(n[4]) >= 0 && canSee(n); });
      return items.length ? { k: c[0], nm: c[1], items: items } : null;
    }).filter(Boolean);
  }
  window.side6Toggle = function (k) { var u = uiGet(); u.s6 = u.s6 === k ? '' : k; uiSet(u); sideRedraw(); };
  sideHtml = function (r) {
    if (useLang() || sideMini()) return old(r);
    var full = old(r), brand = full.slice(0, full.indexOf('<div class="ngrp'));   // 이름 줄은 예전 것 그대로
    var me = full.slice(full.lastIndexOf('<div class="me">'));
    var C = cats(), mine = C.find(function (c) { return c.items.some(function (n) { return n[0] === r; }); }), open = (mine && mine.k) || uiGet().s6 || '';
    var h = brand + '<a class="nit' + (r === 'home' ? ' on' : '') + '" onclick="sideClose();go(\'home\')">' + ic('home') + '<span>업무 현황</span></a>' + favSide(r);
    h += '<div class="ngrp"><span>메뉴</span></div>';
    C.forEach(function (c) {
      var on = c.k === open;
      h += '<a class="ngrp gt' + (on ? '' : ' f') + '" onclick="side6Toggle(\'' + c.k + '\')" aria-expanded="' + on + '"><span>' + esc(c.nm) + ' <small style="opacity:.55">' + c.items.length + '</small></span>' + ic(on ? 'chevu' : 'chevd') + '</a>';
      if (on) c.items.forEach(function (n) { h += '<a class="nit' + (n[0] === r ? ' on' : '') + '" title="' + esc(navLabel(n)) + '" onclick="sideClose();go(\'' + n[0] + '\')">' + ic(n[2]) + '<span>' + navLabel(n) + '</span></a>'; });
    });
    return h + me;
  };
})();
