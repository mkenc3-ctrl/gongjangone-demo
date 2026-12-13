// 팩토리ONE © 2026 이상호 — 검사ONE 연결 (도면 → 검사성적서)
// 검사ONE은 회사 PC에서 따로 도는 프로그램(파이썬, Documents\검사ONE, 「검사ONE 켜기」). 팩토리ONE 메뉴 안에 그 화면을 그대로 띄운다.
// 보안 회사: 검사ONE은 이 PC 안에서만(127.0.0.1) — 다른 PC·휴대폰에서 못 엶. 일반 회사: 사내망 주소를 넣어 다른 PC에서도 열 수 있음.
'use strict';
function secMode() { return !!(S.co.opts && S.co.opts.sec); }
function inspAddr() { var c = S.cfg.insp || {}; return (!secMode() && c.addr) ? c.addr.replace(/\/+$/, '') : 'http://localhost:8792'; }
V.insp = function (arg) {
  var addr = inspAddr(), pub = location.protocol === 'https:';
  var h = '<div class="card" style="padding:12px 14px"><div class="row" style="justify-content:space-between">' +
    '<div><b>검사ONE</b> <span class="sub">도면을 넣으면 치수·공차·주기를 뽑아 발주처 양식 검사성적서·작업표준서·공정도·업체정보 가린 사본을 만듭니다. <b>스캔 도면(jpg·png·tif·스캔 PDF)도 그림 판독으로 읽습니다</b> — 이 PC 안에서만, 인터넷·AI 없이. 그림에서 읽은 값은 「추정」으로 나오니 원래 그림 조각과 비교해 확인하세요. 사람이 확인한 것만 성적서에 들어갑니다.</span></div>' +
    '<div class="row"><span class="tag' + (secMode() ? ' bad' : '') + '">' + (secMode() ? '보안 운영 · 이 PC 안에서만' : '일반 운영') + '</span>' +
    (pub ? '' : '<a class="btn sm" href="' + esc(addr) + '/" target="_blank" rel="noopener">' + ic('eye') + '새 창으로 열기</a>') +
    (roleIn('adm ceo') && !secMode() ? '<button class="btn sm" onclick="inspSet()">' + ic('gear') + '주소</button>' : '') + '</div></div></div>';
  if (pub) {
    h += '<div class="card"><h3>' + ic('alert') + '체험판에서는 열리지 않습니다</h3><div class="sub" style="line-height:1.7">검사ONE은 도면을 밖으로 내보내지 않도록 <b>회사 PC 안에서만 도는 프로그램</b>입니다. 인터넷에 올린 이 체험판에서는 불러올 수 없습니다.<br>' +
      '회사 PC에 설치하면 이 자리에 검사ONE 화면이 그대로 들어옵니다.</div>' + inspHow() + '</div>';
    return { title: '검사ONE (도면 → 성적서)', html: h };
  }
  h += '<div id="inspBox"><div class="card"><div class="sub">검사ONE에 연결하는 중… (' + esc(addr) + ')</div></div></div>';
  setTimeout(function () { inspProbe(addr); }, 0);
  return { title: '검사ONE (도면 → 성적서)', html: h };
};
function inspHow() {
  return '<ol style="line-height:1.8;margin:10px 0 0 18px"><li>회사 PC 바탕화면의 <b>「검사ONE 켜기」</b>를 두 번 누릅니다 (검은 창이 뜨면 닫지 마세요).</li>' +
    '<li>이 화면에서 <b>「다시 연결」</b>을 누르면 검사ONE 화면이 아래에 들어옵니다.</li>' +
    '<li>검사ONE 로그인은 따로 합니다 (도면을 다루는 프로그램이라 팩토리ONE과 비밀번호를 나눔).</li></ol>' +
    (secMode() ? '<div class="note" style="margin-top:8px">보안 운영: 검사ONE은 이 PC 안에서만 열립니다. 도면·성적서 파일은 이 PC의 검사ONE\\data 폴더에만 저장되고, 밖으로 보내는 기능은 꺼져 있습니다.</div>' :
      '<div class="note" style="margin-top:8px">일반 운영: 검사ONE을 사내망에 열어(「--lan」으로 켜기) 「주소」에 그 PC 주소(예 http://192.168.0.10:8792)를 넣으면 다른 PC에서도 씁니다.</div>');
}
function inspProbe(addr) {
  var box = document.getElementById('inspBox'); if (!box) return;
  var done = false, tm = setTimeout(function () { if (!done) { done = true; inspOff(addr); } }, 2500);
  fetch(addr + '/api/me', { mode: 'no-cors', cache: 'no-store' }).then(function () {
    if (done) return; done = true; clearTimeout(tm);
    box.innerHTML = '<iframe src="' + esc(addr) + '/" title="검사ONE" style="width:100%;height:calc(100vh - 210px);min-height:560px;border:1px solid var(--line);background:#fff"></iframe>';
  }).catch(function () { if (done) return; done = true; clearTimeout(tm); inspOff(addr); });
}
function inspOff(addr) {
  var box = document.getElementById('inspBox'); if (!box) return;
  box.innerHTML = '<div class="card"><h3>' + ic('alert') + '검사ONE이 꺼져 있습니다</h3><div class="sub">' + esc(addr) + ' 에서 응답이 없습니다.</div>' + inspHow() +
    '<div style="margin-top:12px"><button class="btn pri" onclick="inspProbe(\'' + esc(addr) + '\');document.getElementById(\'inspBox\').innerHTML=\'<div class=card><div class=sub>다시 연결하는 중…</div></div>\'">' + ic('play') + '다시 연결</button></div></div>';
}
function inspSet() {
  var c = S.cfg.insp || {};
  var v = prompt('검사ONE 주소 (같은 PC면 비워 두세요. 사내망 PC면 예: http://192.168.0.10:8792)', c.addr || '');
  if (v === null) return;
  v = v.trim(); if (v && !/^https?:\/\/[\w.\-]+(:\d+)?\/?$/.test(v)) { toast('주소 모양이 맞지 않습니다'); return; }
  S.cfg.insp = { addr: v }; chg('cfg', 'insp', '검사ONE 주소 ' + (v || '이 PC')); save(); render();
}
