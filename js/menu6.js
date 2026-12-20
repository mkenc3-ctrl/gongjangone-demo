// 팩토리ONE © 2026 이상호 — 2026-12-20 사장님: 검사ONE과 같은 첫 화면
// 맨 위 알림 한 줄(접기) + 메뉴 네모 칸 6개(칸마다 작은 3D 그림, 안에 하위 메뉴) · 밝게·어둡게
'use strict';
var FTheme = {
  get: function () { try { return localStorage.getItem('fo-theme') || 'light'; } catch (e) { return 'light'; } },
  apply: function () { try { document.documentElement.setAttribute('data-theme', this.get()); } catch (e) { } try { var b = document.getElementById('thbtn'), sp = b && b.querySelector && b.querySelector('span'); if (sp) sp.textContent = this.get() === 'dark' ? '밝게' : '어둡게'; } catch (e) { } },
  toggle: function () { localStorage.setItem('fo-theme', this.get() === 'dark' ? 'light' : 'dark'); this.apply(); }
};
FTheme.apply();

var M6 = {
  /* [번호, 이름, 3D 그림, 묶음들, 관리자 표시] — 왼쪽 메뉴 묶음 12개를 6칸으로 */
  CATS: [
    ['01', '오늘·보고', 'bars', ['오늘', '결재·보고']],
    ['02', '생산·영업', 'line', ['생산', '영업·출하']],
    ['03', '자재·구매', 'boxes', ['자재·구매']],
    ['04', '현장·품질', 'scope', ['현장 관리', '품질']],
    ['05', '사람', 'people', ['사람']],
    ['06', '보안·설정', 'gear', ['보안', '설정'], 1]
  ],
  art: function (k) {
    var m = {
      bars: '<i style="--h:18px"></i><i style="--h:30px"></i><i class="hot" style="--h:44px"></i><i style="--h:24px"></i>',
      line: '<i></i><i></i><i></i><b></b>',
      boxes: '<i></i><i></i><i></i><i></i>',
      scope: '<i></i><b></b>',
      people: '<i></i><i></i><i></i>',
      gear: '<i></i><i></i>'
    };
    return '<div class="m6a m6-' + k + '">' + m[k] + '</div>';
  },
  alerts: function () {
    var A = [];
    try {
      var run = L('wo').filter(function (w) { return w.status === 'run'; }), risk = run.filter(woRisk);
      if (risk.length) A.push(['y', '납기 위험 ' + risk.length + '건', '진행 중 작업지시 가운데 납기가 빠듯한 것', "go('work')", '보기']);
      var u = urgentOpen(); if (u.length) A.push(['y', '긴급 공지 ' + u.length + '건', '아직 다 읽지 않은 긴급 지시', "go('notice')", '보기']);
      var wait = L('wo').filter(function (w) { return w.status === 'wait'; }).length;
      if (wait) A.push(['', '대기 작업지시 ' + wait + '건', '시작 전인 작업지시', "go('work')", '보기']);
    } catch (e) { }
    return A;
  },
  html: function () {
    var self = this, A = this.alerts(), open = localStorage.getItem('fo-alert-open') === '1';
    var bar = A.length
      ? '<div class="m6bar' + (A.some(function (a) { return a[0] === 'y'; }) ? '' : ' calm') + '" onclick="M6.atog()"><b>알림 ' + A.length + '건</b><span>' + A.map(function (a) { return esc(a[1]); }).join(' · ') + '</span><em id="m6tog">' + (open ? '접기 ▲' : '펴기 ▼') + '</em></div>' +
        '<div id="m6box"' + (open ? '' : ' hidden') + '>' + A.map(function (a) { return '<div class="m6al ' + a[0] + '"><b>' + esc(a[1]) + '</b><span>' + esc(a[2]) + '</span><button class="btn sm" onclick="' + a[3] + '">' + a[4] + '</button></div>'; }).join('') + '</div>'
      : '<div class="m6bar calm"><b>알림 없음</b><span>오늘 급한 일이 없습니다</span></div>';
    var tiles = this.CATS.map(function (c) {
      var items = NAV.filter(function (n) { return n[0] !== 'home' && c[3].indexOf(n[4]) >= 0 && canSee(n); });
      if (!items.length) return '';
      return '<div class="m6t' + (c[4] ? ' adm' : '') + '"><div class="m6h"><span class="no">' + c[0] + '</span><b>' + c[1] + '</b>' + (c[4] ? '<span class="m6tag">관리자</span>' : '') + self.art(c[2]) + '</div>' +
        items.map(function (n) { return '<a onclick="go(\'' + n[0] + '\')">' + esc(navLabel(n)) + (n[6] === 2 ? ' <small class="m6soon">준비 중</small>' : '') + '</a>'; }).join('') + '</div>';
    }).join('');
    return bar + '<div class="m6g">' + tiles + '</div>';
  },
  atog: function () { var b = document.getElementById('m6box'); if (!b) return; b.hidden = !b.hidden; localStorage.setItem('fo-alert-open', b.hidden ? '0' : '1'); document.getElementById('m6tog').textContent = b.hidden ? '펴기 ▼' : '접기 ▲'; }
};

/* 머리줄에 밝게·어둡게 단추 (모든 화면) */
(function () {
  if (typeof shell !== 'function') return;
  var old = shell;
  shell = function (r, title, body, back) {
    var h = old(r, title, body, back);
    var tb = '<button class="btn sm gdb" id="thbtn" onclick="FTheme.toggle()" title="화면을 밝게·어둡게">' + ic('moon') + '<span>' + (FTheme.get() === 'dark' ? '밝게' : '어둡게') + '</span></button>';
    return h.replace('<button class="btn sm gdb hvb"', tb + '<button class="btn sm gdb hvb"');
  };
})();
