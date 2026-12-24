// 팩토리ONE © 2026 이상호 — 기본 설정 / 열람·수정 기록 / 내 정보
// 법정 기준(근로시간·가산율·최저임금·휴일·외국인 신고 기한·보험 기한)은 모두 여기서 관리자가 넣음. 코드에 박지 않음.
'use strict';
var SET_TABS = [['co', '회사'], ['work', '근무·가산'], ['hol', '휴일'], ['line', LW_SAFE() + '·설비'], ['tpl', '공정 틀'], ['list', '선택 목록'], ['fr', '외국인·만료 알림'], ['sec', '보안'], ['net', '사내망·AI'], ['acct', '계정'], ['data', '자료·체험']];
function LW_SAFE() { return '작업반'; }
function linesTxt(a) { return (a || []).join('\n'); }
function txtLines(id) { return val(id).split('\n').map(function (x) { return x.trim(); }).filter(Boolean); }
V.setup = function (arg) {
  var tab = arg || 'co', c = S.cfg, w = c.work;
  var h = '<div class="tabs">' + SET_TABS.map(function (x) { return '<a class="' + (tab === x[0] ? 'on' : '') + '" onclick="go(\'setup/' + x[0] + '\')">' + (x[0] === 'line' ? LW() + '·설비' : x[1]) + '</a>'; }).join('') + '</div><div class="card">';
  var saveBtn = function (fn) { return '<div style="margin-top:16px"><button class="btn pri" onclick="' + fn + '()">' + ic('check') + '저장</button></div>'; };
  if (tab === 'co') {
    h += '<div class="fl">' + fld('회사 이름', inp('scN', S.co.name), { req: 1 }) + fld('화면 위 이름', inp('scB', S.co.brand, { ph: (S.co.name || '회사') + ' 팩토리' }), { hint: '첫 화면·메뉴 맨 위에 크게 나옴. 비우면 「회사 이름 + 팩토리」' }) + fld('주소', inp('scA', S.co.addr)) + fld('업종', inp('scI', S.co.industry), { cls: 'wf' }) + fld('작업 단위 부르는 말', '<select id="scW">' + sel(['작업반', '라인', '공정', '팀'], S.co.lineWord) + '</select>', { hint: '화면 곳곳에 이 말로 나옵니다' }) +
      fld('로트 관리', '<select id="scLot">' + sel([['1', '켬 (소재 로트·밀시트·로트 추적)'], ['', '끔']], S.co.opts && S.co.opts.lot ? '1' : '') + '</select>') + fld('시작 인트로 (3D)', '<select id="scIn">' + sel([['1', '켬 (창을 열 때 한 번, 약 6초 · 누르면 넘어감)'], ['0', '끔']], S.cfg.intro === false ? '0' : '1') + '</select>') + fld('중요 사항 음성 안내', '<select id="scV">' + sel([['1', '켬 (하루 처음 열 때 급한 일을 소리로)'], ['0', '끔 (「소리로 듣기」를 누를 때만)']], S.cfg.voiceAuto === false ? '0' : '1') + '</select>') + fld('운영 방식', '<select id="scSec">' + sel([['1', '보안 회사 (방산·대외비 도면을 다룸)'], ['', '일반 회사']], S.co.opts && S.co.opts.sec ? '1' : '') + '</select>', { cls: 'wf', hint: '<b>보안 회사</b>: 대외비 문서 대장·보안서약·보안교육·출입 구역 켜짐, 검사ONE은 이 PC 안에서만, 기존 자료에 도면·대외비를 올리면 막기 전에 확인. <b>일반 회사</b>: 보안 메뉴를 숨겨 화면이 단순해지고, 검사ONE을 사내망 다른 PC에서도 열 수 있고, 기존 자료에 「도면·작업표준」 분류가 생김.' }) + fld('메모', inp('scM', S.co.note), { cls: 'wf' }) + '</div>' + saveBtn('setCo');
  } else if (tab === 'work') {
    h += '<div class="note">근로기준법 기준 값은 바뀔 수 있습니다. 바뀌면 여기만 고치면 모든 계산에 들어갑니다 (참고: 제50조 1일 8시간·1주 40시간, 제53조 연장 한도, 제56조 가산). 노무사 확인 뒤 넣으세요.</div><div class="fl">' +
      fld('시업', inp('swS', w.start, { type: 'time' })) + fld('종업', inp('swE', w.end, { type: 'time' })) + fld('휴게 (한 줄에 「시작-끝」)', '<textarea id="swB" style="min-height:70px">' + esc((w.breaks || []).map(function (b) { return b[0] + '-' + b[1]; }).join('\n')) + '</textarea>') +
      fld('시업 전 출근은 시업부터 셈', '<select id="swF">' + sel([['1', '예'], ['', '아니오 (출근 시각부터)']], w.fromStart ? '1' : '') + '</select>') +
      fld('1일 소정 근로(시간)', inp('swD', w.day / 60, { im: 'decimal' })) + fld('1주 소정 근로(시간)', inp('swW', w.week / 60, { im: 'decimal' })) + fld('주 연장·휴일 근로 한도(시간)', inp('swOw', (w.otWeek || 720) / 60, { im: 'decimal' }), { hint: '넘으면 근태 집계에 경고' }) +
      fld('야간 시작', inp('swNf', w.nightFrom, { type: 'time' })) + fld('야간 끝', inp('swNt', w.nightTo, { type: 'time' })) +
      fld('연장 가산율(%)', inp('swRo', w.rOt, { im: 'numeric' })) + fld('야간 가산율(%)', inp('swRn', w.rNight, { im: 'numeric' })) + fld('휴일 8시간 안 가산율(%)', inp('swRh', w.rHol, { im: 'numeric' })) + fld('휴일 8시간 넘음 가산율(%)', inp('swRh8', w.rHol8, { im: 'numeric' })) +
      fld('상시 근로자 5인 이상', '<select id="sw5">' + sel([['1', '예 (가산 적용)'], ['', '아니오 (가산 없음)']], c.over5 ? '1' : '') + '</select>') + fld('최저임금(시급, 원)', inp('swMw', c.minWage, { im: 'numeric' }), { hint: '해마다 고시 확인 뒤 고침' }) + fld('연장 시간 끊는 단위(분)', inp('swRd', w.round, { im: 'numeric' }), { hint: '1이면 1분 단위' }) +
      '</div>' + saveBtn('setWork');
  } else if (tab === 'hol') {
    var wk = ['일', '월', '화', '수', '목', '금', '토'];
    h += '<div class="fl">' + fld('주 휴일 요일', wk.map(function (d, i) { return '<label class="chk"><input type="checkbox" class="shW" value="' + i + '" ' + ((c.holWeekdays || []).indexOf(i) >= 0 ? 'checked' : '') + '> ' + d + '</label>'; }).join(' '), { cls: 'wf', hint: '토요일 무급휴무일은 휴일 근로가 아니면 체크하지 않습니다 (회사 취업규칙 기준)' }) +
      fld('공휴일·회사 휴일 (한 줄에 하나, 2026-12-25)', '<textarea id="shH" style="min-height:260px">' + esc(linesTxt(c.holidays)) + '</textarea>', { cls: 'wf', hint: '해마다 관공서 공휴일·대체공휴일을 확인해 넣으세요. 지금 들어 있는 값은 예시입니다.' }) + '</div>' + saveBtn('setHol');
  } else if (tab === 'line') {
    h += '<div class="sub" style="margin-bottom:10px">' + LW() + '마다 한 줄씩: 이름, 설비 목록. 이미 쓰는 ' + LW() + '은 지우지 말고 「사용 안 함」으로 두세요 (지난 기록이 이어짐).</div><div class="tw"><table class="t"><thead><tr><th>코드</th><th>이름</th><th>반장</th><th>설비 (쉼표로)</th><th>사용</th></tr></thead><tbody>' +
      L('_line').sort(function (a, b) { return (a.order || 0) - (b.order || 0); }).map(function (l) { return '<tr><td class="sub">' + l.id + '</td><td><input class="slN" data-id="' + l.id + '" value="' + esc(l.name) + '"></td><td class="sub">' + esc(l.lead ? staffName(l.lead) : '') + '</td><td><input class="slE" data-id="' + l.id + '" value="' + esc((l.eqs || []).join(', ')) + '"></td><td><select class="slO" data-id="' + l.id + '">' + sel([['', '사용'], ['1', '사용 안 함']], l.off ? '1' : '') + '</select></td></tr>'; }).join('') +
      '<tr><td class="sub">새로</td><td><input id="slNewN" placeholder="새 ' + LW() + ' 이름"></td><td></td><td><input id="slNewE" placeholder="설비1, 설비2"></td><td></td></tr></tbody></table></div><div class="sub" style="margin-top:6px">반장 지정은 「직원 정보 → 계정·역할 바꾸기」에서 합니다.</div>' + saveBtn('setLines');
  } else if (tab === 'tpl') {
    h += '<div class="sub" style="margin-bottom:10px">작업지시를 만들 때 고르는 공정 순서 틀입니다. 틀마다 한 줄에 「공정, ' + LW() + ' 이름(또는 외주), 로트당 계획 시간」. 빈 줄 하나로 틀을 나눕니다. 첫 줄은 「# 틀 이름」.</div><textarea id="stT" style="min-height:420px;font-family:inherit">' + esc(Object.keys(c.stepTpl).map(function (k) { return '# ' + k + '\n' + c.stepTpl[k].map(function (s) { return s[0] + ', ' + (s[1] === 'OUT' ? '외주' : (lineOf(s[1]) || {}).name || s[1]) + ', ' + s[2]; }).join('\n'); }).join('\n\n')) + '</textarea>' + saveBtn('setTpl');
  } else if (tab === 'list') {
    h += '<div class="sub" style="margin-bottom:10px">한 줄에 하나. 작업자 화면에 번역해서 보이는 낱말은 언어 파일(js/lang)에 번역을 더하면 됩니다. 번역이 없으면 한국어 그대로 보입니다.</div><div class="fl">' +
      [['badTypes', '불량 유형'], ['badAct', '불량 처리'], ['delayWhy', '멈춘 이유 (설비 멈춤 코드)'], ['leaveTypes', '휴가 종류'], ['itemKinds', '품목 종류'], ['whs', '보관 위치'], ['visas', '체류자격'], ['secLevels', '보안 등급']].map(function (x) { return fld(x[1], '<textarea id="sl_' + x[0] + '" style="min-height:150px">' + esc(linesTxt(c[x[0]])) + '</textarea>'); }).join('') + '</div>' + saveBtn('setLists');
  } else if (tab === 'fr') {
    h += '<div class="note">외국인 관련 신고·신청 기한과 보험 가입 기한은 바뀔 수 있어 예시값만 넣어 두었습니다. 관할 출입국·외국인관서, 고용센터, 보험사 안내를 확인한 뒤 고치세요.</div><div class="fl">' +
      fld('만료 알림 (며칠 전, 쉼표로)', inp('sfA', (c.alertDays || []).join(', ')), { hint: '예) 90, 60, 30' }) + fld('측정구 교정 알림 (며칠 전)', inp('sfCal', c.calWarn || 30, { im: 'numeric' })) +
      fld('할 일 목록 — 한 줄에 「할 일, 기준(stayExp 체류만료 / permitExp 고용허가만료 / contractEnd 계약끝), 며칠 전, 메모」', '<textarea id="sfC" style="min-height:120px">' + esc((c.checklist || []).map(function (x) { return x.name + ', ' + x.base + ', ' + x.before + ', ' + (x.note || ''); }).join('\n')) + '</textarea>', { cls: 'wf' }) +
      fld('보험 — 한 줄에 「이름, 부담(사업주/근로자), 근로 시작 뒤 며칠 안, 메모」', '<textarea id="sfI" style="min-height:120px">' + esc((c.insItems || []).map(function (x) { return x.name + ', ' + x.who + ', ' + x.days + ', ' + (x.note || ''); }).join('\n')) + '</textarea>', { cls: 'wf' }) + '</div>' + saveBtn('setFr');
  } else if (tab === 'sec') {
    var sc = c.sec || {};
    h += '<div class="note">방산업체 보안 관리는 회사 보안 규정과 보안 담당자 기준을 따릅니다. 아래 주기는 예시입니다. 실제 서버(클라우드)를 쓸지, 사내 서버에 둘지는 보안 담당자와 먼저 정하세요.</div><div class="fl">' +
      fld('보안교육 주기(일)', inp('ssE', sc.eduEvery || '', { im: 'numeric' }), { hint: '비우면 알림 안 함' }) + fld('보안서약 주기(일)', inp('ssP', sc.pledgeEvery || '', { im: 'numeric' })) + fld('메모', inp('ssN', sc.note), { cls: 'wf' }) +
      fld('개인정보 금고 자동 잠김(분)', inp('ssPi', c.piMinutes || 10, { im: 'numeric' })) + '</div>' + saveBtn('setSec');
    h += '<h3 style="margin-top:20px">대외비 표시 규칙</h3><ul class="sub"><li>작업지시·품목의 보안 등급이 「대외비」면 작업자 화면에는 품명 없이 품번만 보입니다.</li><li>반장·관리자·공장장·대표는 품명까지 봅니다.</li><li>도면 파일은 이 프로그램에 올리지 않습니다 (2단계에서도 사내 보관 원칙).</li></ul>';
  } else if (tab === 'acct') {
    h += (typeof acctSetHtml === 'function' ? acctSetHtml() : '');
    var us = L('_user').sort(function (a, b) { return a.id < b.id ? -1 : 1; });
    h += '<div class="sub" style="margin-bottom:10px">역할: 작업자(출퇴근·실적·자재 요청) · 반장(+' + LW() + ' 승인·마감) · 관리자(+근태·직원·자재·설정·금고) · 공장장(+전체 생산, 설정·금고 없음) · 대표(전체, 금고)</div><div class="tw"><table class="t"><thead><tr><th>이름</th><th>사번</th><th>역할</th><th>맡은 ' + LW() + '</th><th>언어</th><th>상태</th><th></th></tr></thead><tbody>' +
      us.map(function (u) { var s = staffOf(u.staff) || {}; return '<tr><td><b>' + esc(u.name) + '</b></td><td class="sub">' + esc(s.no || '') + '</td><td>' + ROLES[u.role] + (typeof secRoleName === 'function' ? secRoleName(u) : '') + '</td><td class="sub">' + (u.lines || []).map(lineName).join(', ') + '</td><td class="sub">' + (LANG_NAMES[u.lang] || u.lang) + '</td><td>' + (u.off ? '<span class="tag bad">정지</span>' : u.mustPin ? '<span class="tag warn">비밀번호 바꾸기 전</span>' : '<span class="tag ok">사용</span>') + '</td><td><button class="btn sm" onclick="acctEdit(\'' + u.id + '\')">바꾸기</button> <button class="btn sm" onclick="pinReset(\'' + u.id + '\')">비밀번호</button></td></tr>'; }).join('') + '</tbody></table></div>';
  } else if (tab === 'net') {
    h += (typeof nasSetHtml === 'function' ? nasSetHtml() : '') + (typeof diagHtml === 'function' ? diagHtml() : '') + secSetHtml(); setTimeout(secVendCheck, 0);
  } else if (tab === 'data') {
    setTimeout(function () {   // 브라우저가 공간 정리 때 자료를 지우지 않게 보호됐는지
      var e = document.getElementById('gjsPer'); if (!e || !navigator.storage || !navigator.storage.persisted) return;
      navigator.storage.persisted().then(function (p) { if (typeof NAS !== 'undefined' && NAS.on) { e.innerHTML = '자료는 NAS에 저장됩니다 (이 PC 저장소는 임시 보관용).'; return; } e.innerHTML = p ? '<b style="color:#067647">이 PC 저장소 보호됨</b> — 브라우저가 공간 정리할 때 지우지 않습니다.' : '<b style="color:#B42318">이 PC 저장소 보호 안 됨</b> — 디스크가 아주 모자라면 브라우저가 지울 수 있습니다. 「전체 자료 내려받기」로 자주 백업하거나, 바탕화면 「팩토리ONE」 앱(작업 표시줄 고정)으로 쓰면 보호될 가능성이 높아집니다.'; });
    }, 0);
    var size = 0; try { size = (GJS.get(APP.key) || '').length; } catch (e) { }
    h += '<div class="g2"><div><h3>지금 자료</h3><table class="t"><tbody>' + [['직원', 'staff'], ['품목', 'item'], ['입출고', 'stockio'], ['작업지시', 'wo'], ['작업일보', 'prod'], ['출퇴근', 'att'], ['공지', 'notice'], ['바꾼 기록', 'chg']].map(function (x) { return '<tr><td>' + x[0] + '</td><td class="n">' + num(L(x[1]).length) + '</td></tr>'; }).join('') + '<tr><td>이 기기 저장 크기</td><td class="n">' + num(Math.round(size / 1024)) + 'KB / 약 5,000KB</td></tr></tbody></table></div><div><h3>자료 옮기기·처음으로</h3>' +
      '<div class="row" style="margin-bottom:10px"><button class="btn" onclick="dataExport()">' + ic('down') + '전체 자료 내려받기 (백업 파일)</button></div><div class="row" style="margin-bottom:10px"><input type="file" id="dataF" accept=".json" style="width:auto"><button class="btn" onclick="dataImport()">백업 파일 불러오기</button></div>' +
      '<div id="gjsPer" class="sub" style="margin-bottom:10px"></div>' +
      '<div class="row" style="margin-bottom:10px"><button class="btn" onclick="resetDemo()">체험 자료 처음 상태로</button></div><div class="row"><button class="btn bad" onclick="dataBlank()">빈 회사로 시작 (체험 자료 모두 지움)</button></div>' +
      '<div class="note">지금 체험판은 이 기기(브라우저)에만 저장됩니다. 실제로 쓸 때는 서버에 저장하도록 바꿉니다 (서버 연결 뒤). <a style="cursor:pointer" onclick="go(\'guide/server\')">사내 서버 설치 안내서 보기</a><br>백업 파일 안의 개인정보 금고 내용은 암호화된 채로 들어갑니다.</div></div></div>';
  }
  h += '</div>';
  return { title: '기본 설정', html: h };
};
function setDone(what) { chg('cfg', 'cfg', what + ' 설정 바꿈'); save(); toast('저장했습니다'); render(); }
function setCo() { if (!val('scN')) { toast('회사 이름을 넣어 주세요'); return; } S.co.name = val('scN'); S.co.brand = val('scB'); S.co.addr = val('scA'); S.co.industry = val('scI'); S.co.lineWord = val('scW'); S.co.opts = S.co.opts || {}; S.co.opts.lot = !!val('scLot'); S.co.opts.sec = !!val('scSec'); S.cfg.voiceAuto = val('scV') !== '0'; S.cfg.intro = val('scIn') !== '0'; S.co.note = val('scM'); setDone('회사'); }
function setWork() {
  var w = S.cfg.work, br = [], bad = false;
  val('swB').split('\n').forEach(function (x) { x = x.trim(); if (!x) return; var m = x.match(/^(\d{1,2}:\d{2})\s*[-~]\s*(\d{1,2}:\d{2})$/); if (!m) bad = true; else br.push([m[1].padStart(5, '0'), m[2].padStart(5, '0')]); });
  if (bad) { toast('휴게는 「12:00-13:00」 모양으로 넣어 주세요'); return; }
  var n = function (id) { return nval(id); };
  if ([n('swD'), n('swW'), n('swRo'), n('swRn'), n('swRh'), n('swRh8'), n('swMw')].some(function (x) { return isNaN(x) || x < 0; })) { toast('숫자 칸을 확인해 주세요'); return; }
  w.start = val('swS'); w.end = val('swE'); w.breaks = br; w.fromStart = !!val('swF'); w.day = Math.round(n('swD') * 60); w.week = Math.round(n('swW') * 60); w.otWeek = Math.round((n('swOw') || 12) * 60); w.nightFrom = val('swNf'); w.nightTo = val('swNt'); w.rOt = n('swRo'); w.rNight = n('swRn'); w.rHol = n('swRh'); w.rHol8 = n('swRh8'); w.round = Math.max(1, n('swRd') || 1);
  S.cfg.over5 = !!val('sw5'); S.cfg.minWage = n('swMw'); setDone('근무·가산');
}
function setHol() { var hs = txtLines('shH'), bad = hs.filter(function (d) { return !/^\d{4}-\d{2}-\d{2}$/.test(d); }); if (bad.length) { toast('날짜 모양 확인: ' + bad.slice(0, 3).join(', ')); return; } S.cfg.holidays = hs.sort(); S.cfg.holWeekdays = Array.prototype.map.call(document.querySelectorAll('.shW:checked'), function (c) { return +c.value; }); setDone('휴일'); }
function setLines() {
  document.querySelectorAll('.slN').forEach(function (e) { var l = lineOf(e.dataset.id); if (!e.value.trim()) return; l.name = e.value.trim(); l.eqs = document.querySelector('.slE[data-id="' + l.id + '"]').value.split(',').map(function (x) { return x.trim(); }).filter(Boolean); l.off = !!document.querySelector('.slO[data-id="' + l.id + '"]').value; l.up = nowIso(); });
  if (val('slNewN')) { var n = L('_line').length, id; do { n++; id = 'L' + n; } while (lineOf(id)); put('_line', { id: id, name: val('slNewN'), kind: '', eqs: val('slNewE').split(',').map(function (x) { return x.trim(); }).filter(Boolean), order: n }); }
  setDone(LW());
}
function setTpl() {
  var out = {}, cur = null, bad = [];
  val('stT').split('\n').forEach(function (x, i) { x = x.trim(); if (!x) return; if (x[0] === '#') { cur = x.slice(1).trim(); out[cur] = []; return; } if (!cur) { bad.push(i + 1); return; } var c = x.split(',').map(function (y) { return y.trim(); }), ln = c[1] === '외주' || c[1] === 'OUT' ? 'OUT' : ((L('_line').find(function (l) { return l.name === c[1] || l.id === c[1]; }) || {}).id); if (!c[0] || !ln) { bad.push(i + 1); return; } out[cur].push([c[0], ln, +c[2] || 0]); });
  if (bad.length) { toast(bad.slice(0, 5).join(', ') + '번째 줄 확인 (첫 줄은 「# 틀 이름」, ' + LW() + ' 이름 맞는지)'); return; }
  if (!Object.keys(out).length) { toast('틀을 하나 이상 넣어 주세요'); return; }
  S.cfg.stepTpl = out; setDone('공정 틀');
}
function setLists() { ['badTypes', 'badAct', 'delayWhy', 'leaveTypes', 'itemKinds', 'whs', 'visas', 'secLevels'].forEach(function (k) { var a = txtLines('sl_' + k); if (a.length) S.cfg[k] = a; }); setDone('선택 목록'); }
function setFr() {
  var ad = val('sfA').split(',').map(function (x) { return +x.trim(); }).filter(function (x) { return x > 0; }); if (!ad.length) { toast('알림 일수를 넣어 주세요'); return; }
  var bad = false, ck = txtLines('sfC').map(function (x) { var c = x.split(',').map(function (y) { return y.trim(); }); if (['stayExp', 'permitExp', 'contractEnd'].indexOf(c[1]) < 0) bad = true; return { name: c[0], base: c[1], before: +c[2] || 0, note: c.slice(3).join(', ') }; });
  if (bad) { toast('할 일 기준은 stayExp·permitExp·contractEnd 중 하나'); return; }
  var ins = txtLines('sfI').map(function (x) { var c = x.split(',').map(function (y) { return y.trim(); }); return { name: c[0], who: c[1] || '', days: +c[2] || 0, note: c.slice(3).join(', ') }; });
  S.cfg.alertDays = ad; S.cfg.calWarn = nval('sfCal') || 30; S.cfg.checklist = ck; S.cfg.insItems = ins; setDone('외국인·알림');
}
function setSec() { S.cfg.sec = { eduEvery: nval('ssE') || 0, pledgeEvery: nval('ssP') || 0, note: val('ssN') }; S.cfg.piMinutes = Math.max(1, nval('ssPi') || 10); setDone('보안'); }
function dataExport() { var a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify(S)], { type: 'application/json' })); a.download = '팩토리ONE_백업_' + today() + '.json'; document.body.appendChild(a); a.click(); setTimeout(function () { a.remove(); }, 500); chg('data', 'export', '전체 자료 내려받기'); localStorage.setItem('gj_bak', today()); save(); }
function dataImport() {
  var f = document.getElementById('dataF').files[0]; if (!f) { toast('파일을 골라 주세요'); return; }
  var rd = new FileReader(); rd.onload = function () { try { var x = JSON.parse(rd.result); if (!x || x.v !== 1 || !x.r) throw 0; if (!confirm('지금 자료를 이 백업 파일로 바꿀까요?')) return; impBackup('백업 파일 불러오기 전'); S = x; save(); toast('불러왔습니다'); location.hash = ''; load(); render(); } catch (e) { toast('팩토리ONE 백업 파일이 아닙니다'); } }; rd.readAsText(f);
}
function dataBlank() {
  if (!confirm('체험 자료를 모두 지우고 빈 회사로 시작할까요? (지금 내 계정만 대표로 남습니다)')) return;
  if (prompt('확인을 위해 「빈 회사」라고 적어 주세요') !== '빈 회사') return;
  impBackup('빈 회사로 시작 전');
  var me = { id: 'u001', name: '대표', role: 'ceo', staff: 's001', lines: [], lang: 'ko', langSet: true, pin: hashPin('1234'), mustPin: true };
  S = { v: 1, co: { name: '우리 회사', addr: '', industry: '', lineWord: '작업반', mode: 'job', opts: { lot: true, sec: true } }, cfg: defaultCfg(), r: {} };
  S.r._user = [me]; S.r.staff = [{ id: 's001', no: 'P001', name: '대표', ln: '', pos: '대표', hire: today(), payType: 'month', wage: 0, status: 'on' }];
  S.r._line = [{ id: 'L1', name: '가공', eqs: [], order: 1 }];
  save(); localStorage.setItem(APP.meKey, me.id); ME = me; toast('빈 회사로 시작합니다. 사번 P001 · 비밀번호 1234'); go('setup/co');
}

/* ---------- 열람·수정 기록 ---------- */
V.log = function (arg) {
  var f = arg || 'chg', tb = function (k, lb) { return '<a class="' + (f === k ? 'on' : '') + '" onclick="go(\'log/' + k + '\')">' + lb + '</a>'; };
  var h = '<div class="tabs">' + tb('chg', '고친·지운 기록') + tb('pi', '개인정보 열람 기록') + tb('acc', '접속 기록') + '</div>';
  if (f === 'acc') return { title: '열람·수정 기록', html: h + accView() };
  if (f === 'pi') return { title: '열람·수정 기록', html: h + (S.cfg.pi ? piLogView() : empty('금고를 아직 만들지 않았습니다')) };
  var cg = L('chg').slice().reverse(), names = { att: '출퇴근', prod: '작업일보', wo: '작업지시', staff: '직원', _user: '계정', item: '품목', po: '발주', cfg: '설정', count: '재고 실사', fwork: '외국인 업무', notice: '공지', dclose: '마감', import: '자료 넣기', data: '자료' };
  h += '<div class="bar"><span class="sub">근로시간·실적·재고를 고치면 이유와 함께 여기에 남습니다 (고치거나 지울 수 없음).</span><span class="sp"></span><button class="btn" onclick="logCsv()">' + ic('down') + 'CSV</button></div><div class="card"><div class="tw"><table class="t"><thead><tr><th>시각</th><th>누가</th><th>무엇</th><th>내용</th><th>이유</th></tr></thead><tbody>' +
    (cg.length ? cg.slice(0, 400).map(function (c) { return '<tr><td class="sub">' + c.at.slice(0, 16).replace('T', ' ') + '</td><td>' + esc(userName(c.by)) + '</td><td><span class="tag">' + esc(names[c.coll] || c.coll) + '</span></td><td>' + esc(c.what) + '</td><td class="sub">' + esc(c.why || '') + '</td></tr>'; }).join('') : '<tr><td colspan="5">' + empty('기록 없음') + '</td></tr>') + '</tbody></table></div></div>';
  return { title: '열람·수정 기록', html: h };
};
function logCsv() { var rows = [['시각', '누가', '종류', '대상', '내용', '이유']]; L('chg').forEach(function (c) { rows.push([c.at.replace('T', ' '), userName(c.by), c.coll, c.ref, c.what, c.why]); }); csvDown('수정기록_' + today(), rows); }

/* ---------- 내 정보 ---------- */
V.me = function () {
  var s = myStaff() || {}, big = useLang();
  var h = '<div class="card" style="max-width:640px"><h3>' + ic('user') + esc(ME.name) + ' <span class="sub">' + t('role_' + ME.role) + '</span></h3><table class="t"><tbody><tr><td class="sub">' + (big ? t('name') : '사번') + '</td><td>' + esc(s.no || '') + '</td></tr><tr><td class="sub">' + (big ? t('myLine') : LW()) + '</td><td>' + esc(lineName(s.ln)) + '</td></tr>' + (s.foreign ? '<tr><td class="sub">' + t('stayExp') + '</td><td>' + (s.stayExp || '') + ' ' + (dayDiff(today(), s.stayExp) >= 0 ? t('daysLeft', { n: dayDiff(today(), s.stayExp) }) : '') + '</td></tr>' : '') + '</tbody></table></div>';
  if (s.id) h += '<div class="card" style="max-width:640px"><h3>' + ic('card') + t('paySlip') + '</h3><button class="btn pri" style="min-height:48px;font-size:17px" onclick="go(\'payslip\')">' + ic('card') + t('paySlip') + '</button></div>';
  h += '<div class="card" style="max-width:640px"><h3>' + ic('globe') + t('language') + '</h3>' + langView(false) + '</div>';
  h += '<div class="card" style="max-width:640px"><h3>' + ic('lock') + (big ? 'PIN' : '비밀번호 바꾸기') + '</h3>' + (ME.mustPin ? '<div class="note w">처음 받은 비밀번호입니다. 바꿔 주세요.</div>' : '') + '<div class="fl" style="grid-template-columns:1fr 1fr">' + fld(big ? 'Now · 지금' : '지금 비밀번호', inp('mpO', '', { type: 'password', im: 'numeric' })) + fld(big ? 'New · 새로 (4)' : '새 비밀번호 (숫자 4자리)', inp('mpN', '', { type: 'password', im: 'numeric' })) + '</div><div style="margin-top:10px"><button class="btn pri" onclick="pinChange()">' + t('save') + '</button></div></div>';
  h += '<div style="max-width:640px"><button class="btn" style="width:100%;min-height:54px" onclick="logout()">' + ic('logout') + t('logout') + '</button></div>';
  return { title: t('nav_me'), html: h };
};
function pinChange() { if (ME.pin !== hashPin(val('mpO'))) { toast(useLang() ? '✕' : '지금 비밀번호가 맞지 않습니다'); return; } if (!/^\d{4}$/.test(val('mpN')) || val('mpN') === '1234') { toast(useLang() ? '4 digits (not 1234)' : '숫자 4자리로, 1234가 아닌 번호로 넣어 주세요'); return; } ME.pin = hashPin(val('mpN')); ME.mustPin = false; put('_user', ME); toast(t('saved')); render(); }
