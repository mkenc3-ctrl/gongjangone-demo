// 팩토리ONE © 2026 이상호 — 시작 인트로 (3D 산업단지 위로 내려오며 회사 이름)
// 프로그램을 켤 때 한 번(창을 새로 열 때마다), 누르거나 아무 키나 누르면 넘어감. 설정 → 회사 「시작 인트로」로 끔.
// 3D는 lg3d.js 장면을 그대로 씀. 인터넷이 없어 3D를 못 불러오면 노을 그라데이션 위 글자만 나옴.
'use strict';
function introRun() {
  if (S.cfg && S.cfg.intro === false) return;
  if (sessionStorage.getItem('gj_intro')) return;
  sessionStorage.setItem('gj_intro', '1');
  var d = new Date(), wk = '일월화수목금토'.charAt(d.getDay());
  var el = document.createElement('div');
  el.id = 'intro';
  el.innerHTML = '<div class="lg3"><canvas id="lg3c" aria-hidden="true"></canvas><div class="itv"></div></div>' +
    '<div class="itx"><div class="itk">' + esc(S.co.industry ? S.co.industry.split(/[,·]/)[0] : '스마트 공장 운영') + '</div>' +
    '<div class="itn">' + esc(brandName()) + '</div><div class="itl"></div>' +
    '<div class="its">팩토리ONE <span>' + (d.getMonth() + 1) + '월 ' + d.getDate() + '일 ' + wk + '요일</span></div></div>' +
    '<button class="itskip" onclick="introEnd()">건너뛰기</button>';
  document.body.appendChild(el);
  if (typeof lg3dStart === 'function') lg3dStart(true);
  INTRO_T = setTimeout(introEnd, 6200);
  setTimeout(function () { document.addEventListener('keydown', introEnd, { once: true }); el.addEventListener('click', introEnd); }, 400);
}
var INTRO_T = 0;
function introEnd() {
  var el = document.getElementById('intro'); if (!el || el.classList.contains('out')) return;
  clearTimeout(INTRO_T); el.classList.add('out');
  setTimeout(function () { if (el.parentNode) el.parentNode.removeChild(el); }, 700);   // 캔버스가 없어지면 3D도 멈춤
}
