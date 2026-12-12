// 팩토리ONE © 2026 이상호 — 챗봇 (모든 화면 머리줄 「챗봇」 단추)
// 인터넷·AI 없이 이 프로그램 안에서 답함: ① 회사 자료 물음(재고·출근·결재·불량 등)은 지금 숫자로 ② 사용법은 메뉴·안내글에서 찾아 바로가기
// 사내 AI 서버가 연결돼 있으면 「사내 AI에게 묻기」(숫자 요약만 보냄) — 대외비 원문·이름은 보내지 않음
'use strict';
var CB = { log: [], open: false, voice: false };

function cbOpen() {
  if (CB.open) { cbClose(); return; }
  CB.open = true;
  var d = document.createElement('div'); d.id = 'cbBox';
  d.innerHTML = '<div class="cbh"><b>' + ic('help') + ' 팩토리ONE 챗봇</b><span class="cbs">인터넷 없이 이 프로그램 안에서 답합니다</span>' +
    '<label class="cbv"><input type="checkbox" id="cbVo"' + (CB.voice ? ' checked' : '') + ' onchange="CB.voice=this.checked"> 소리</label>' +
    '<button class="btn sm" onclick="cbClose()" aria-label="닫기">' + ic('x') + '</button></div>' +
    '<div id="cbMsg" class="cbm"></div>' +
    '<div class="cbq">' + CB_CHIPS.map(function (c) { return '<button class="btn sm" onclick="cbAsk(\'' + c + '\')">' + c + '</button>'; }).join('') + '</div>' +
    '<div class="cbi"><input id="cbIn" placeholder="예) 재고 부족한 것? / 휴가 신청은 어디서? / 백업 방법" onkeydown="if(event.key===\'Enter\'&&!event.isComposing)cbSend()">' +
    '<button class="btn pri" onclick="cbSend()">묻기</button></div>';
  document.body.appendChild(d);
  if (!CB.log.length) CB.log.push(['b', '무엇을 도와 드릴까요? 회사 자료(재고·출근·결재·불량·명세서 등)는 지금 숫자로, 사용법은 해당 화면을 찾아 알려 드립니다.']);
  cbDraw(); setTimeout(function () { var i = document.getElementById('cbIn'); if (i) i.focus(); }, 50);
}
function cbClose() { CB.open = false; var d = document.getElementById('cbBox'); if (d) d.remove(); if (typeof speechSynthesis !== 'undefined') speechSynthesis.cancel(); }
var CB_CHIPS = ['오늘 챙길 일', '재고 부족', '오늘 출근', '결재 대기', '이번 달 불량', '미처리 명세서', '백업 방법'];

function cbDraw() {
  var m = document.getElementById('cbMsg'); if (!m) return;
  m.innerHTML = CB.log.map(function (x) { return '<div class="cb' + x[0] + '">' + (x[0] === 'u' ? esc(x[1]) : x[1]) + '</div>'; }).join('');
  m.scrollTop = m.scrollHeight;
}
function cbSend() { var i = document.getElementById('cbIn'); if (!i || !i.value.trim()) return; var q = i.value.trim(); i.value = ''; cbAsk(q); }
function cbAsk(q) {
  CB.log.push(['u', q]);
  var a; try { a = cbAnswer(q); } catch (e) { a = { h: '답을 만드는 중 문제가 생겼습니다. 메뉴에서 직접 찾아 주세요. (' + esc(e.message || e) + ')' }; }
  CB.log.push(['b', a.h]); if (CB.log.length > 60) CB.log = CB.log.slice(-60);
  cbDraw();
  if (CB.voice && a.say && typeof voiceSay === 'function') voiceSay([a.say]);
}
function cbGo(r) { cbClose(); go(r); }
function cbLink(r, lb) { return '<button class="btn sm cbl" onclick="cbGo(\'' + r + '\')">' + ic('arru') + esc(lb || cbNavName(r)) + ' 화면으로</button>'; }
function cbNav(r) { return NAV.find(function (n) { return n[0] === r.split('/')[0]; }); }
function cbNavName(r) { var n = cbNav(r); return n ? n[1] : r; }
function cbCan(r) { var n = cbNav(r); return !!n && canSee(n); }
function cbList(a, f, more) { return '<ul class="cbli">' + a.map(function (x) { return '<li>' + f(x) + '</li>'; }).join('') + '</ul>' + (more ? '<div class="sub">외 ' + more + '건</div>' : ''); }
function cbNo(r) { return { h: '이 내용은 「' + esc(cbNavName(r)) + '」 화면 권한이 있는 사람만 볼 수 있습니다.' }; }

// 회사 자료 물음 — [낱말, 화면, 답 만들기]
var CB_DATA = [
  [/챙길|할\s*일|오늘\s*일|급한/, 'home', function () {
    if (!HOME_TODO.length && V.home) V.home('');
    var ts = HOME_TODO.slice(0, 8);
    if (!ts.length) return { h: '오늘 급하게 챙길 일은 없습니다.', say: '오늘 급하게 챙길 일은 없습니다.' };
    return { h: '<b>오늘 챙길 일 ' + HOME_TODO.length + '가지</b>' + cbList(ts, function (x) { return (x[0] === 'bad' ? '<span class="tag bad">급함</span> ' : '') + esc(x[1]) + (x[3] ? ' <a href="#" onclick="cbGo(\'' + x[3] + '\');return false">보기</a>' : ''); }, HOME_TODO.length - ts.length),
      say: '오늘 챙길 일 ' + HOME_TODO.length + '가지입니다. ' + ts.slice(0, 3).map(function (x, i) { return (i + 1) + '번, ' + x[1]; }).join('. ') };
  }],
  [/재고|안전\s*재고|부족|발주\s*추천/, 'stock', function () {
    var lo = stockLow();
    if (!lo.length) return { h: '안전재고보다 적은 자재가 없습니다.' + cbLink('stock'), say: '안전재고 미달 자재가 없습니다.' };
    return { h: '<b>안전재고 미달 ' + lo.length + '품목</b>' + cbList(lo.slice(0, 8), function (i) { return esc((i.code ? i.code + ' ' : '') + i.name) + ' — 현재 ' + num(stockOf(i.id)) + ' / 안전 ' + num(i.safe || 0); }, lo.length - 8 > 0 ? lo.length - 8 : 0) +
      (cbCan('buy') ? cbLink('buy', '구매·발주(발주 추천)') : cbLink('stock')), say: '안전재고 미달 자재가 ' + lo.length + '품목 있습니다.' };
  }],
  [/출근|미출근|결근|지각|근태/, 'attsum', function () {
    var st = activeStaff(), td = attOfDay(today()), inn = {}; td.forEach(function (a) { if (a.in) inn[a.staff] = a; });
    var no = st.filter(function (s) { return !inn[s.id] && !(attOfDay(today()).find(function (a) { return a.staff === s.id && a.leave; })); });
    return { h: '<b>오늘 출근 ' + Object.keys(inn).length + ' / ' + st.length + '명</b>' + (no.length ? '<div class="sub" style="margin-top:4px">아직 출근 기록 없음 ' + no.length + '명: ' + esc(no.slice(0, 12).map(function (s) { return s.name; }).join(', ')) + (no.length > 12 ? ' 외' : '') + '</div>' : '') + cbLink('att'),
      say: '오늘 출근 ' + Object.keys(inn).length + '명, 출근 기록 없는 사람 ' + no.length + '명입니다.' };
  }],
  [/결재|승인\s*대기|기안/, 'appr', function () {
    var a = apMine();
    if (!a.length) return { h: '지금 결재할 문서가 없습니다.' + cbLink('appr'), say: '결재할 문서가 없습니다.' };
    return { h: '<b>결재 대기 ' + a.length + '건</b>' + cbList(a.slice(0, 8), function (x) { return esc((x.kind || '') + ' · ' + (x.title || '')) + ' <span class="sub">' + esc(userName(x.by)) + '</span>'; }) + cbLink('appr'), say: '결재 대기 문서가 ' + a.length + '건 있습니다.' };
  }],
  [/불량|부적합|ncr|품질/i, 'qc', function () {
    var m = today().slice(0, 7), g = 0, b = 0; L('prod').forEach(function (x) { if (x.date.slice(0, 7) === m) { g += x.good || 0; b += x.bad || 0; } });
    var nc = L('ncr').filter(function (x) { return x.date >= addDays(today(), -30); });
    var r = g + b ? (b * 100 / (g + b)).toFixed(1) : '0';
    return { h: '<b>이번 달 불량률 ' + r + '%</b> (양품 ' + num(g) + ' · 불량 ' + num(b) + ')<div class="sub" style="margin-top:4px">최근 30일 부적합 보고 ' + nc.length + '건' + (nc.filter(function (x) { return x.status !== 'done'; }).length ? ', 처리 안 끝난 것 ' + nc.filter(function (x) { return x.status !== 'done'; }).length + '건' : '') + '</div>' + cbLink('qc'),
      say: '이번 달 불량률은 ' + r + '퍼센트입니다. 최근 삼십일 부적합 보고는 ' + nc.length + '건입니다.' };
  }],
  [/명세서|거래\s*명세|입고\s*처리/, 'stmt', function () {
    var a = L('arch').filter(function (x) { return typeof stIsDoc === 'function' && stIsDoc(x) && (x.st || 'new') !== 'done'; });
    return { h: a.length ? '<b>처리 안 끝난 거래명세서 ' + a.length + '건</b> — 확인·저장 → 발주서 대조 → 입고 처리 순서입니다.' + cbLink('stmt') : '처리할 거래명세서가 없습니다.' + cbLink('stmt'), say: '처리 안 끝난 거래명세서가 ' + a.length + '건입니다.' };
  }],
  [/납기|지연|늦/, 'work', function () {
    var w = L('wo').filter(function (x) { return typeof woRisk === 'function' && woRisk(x); });
    return { h: w.length ? '<b>납기 위험 작업지시 ' + w.length + '건</b>' + cbList(w.slice(0, 8), function (x) { return esc((x.no || '') + ' ' + (x.name || x.part || '')) + ' — 납기 ' + esc(x.due || ''); }) + cbLink('work') : '납기가 위험한 작업지시가 없습니다.' + cbLink('work'), say: '납기 위험 작업지시가 ' + w.length + '건입니다.' };
  }],
  [/설비|고장|수리/, 'equip', function () {
    var f = L('eqfail').filter(function (x) { return x.status !== 'done'; });
    return { h: f.length ? '<b>수리 안 끝난 설비 고장 ' + f.length + '건</b>' + cbList(f.slice(0, 8), function (x) { var e = byId('equip', x.eq) || {}; return esc((e.name || '') + ' — ' + (x.symptom || '')); }) + cbLink('equip') : '수리 중인 설비 고장이 없습니다.' + cbLink('equip'), say: '수리 안 끝난 설비 고장이 ' + f.length + '건입니다.' };
  }],
  [/반출|반입|usb|외부\s*반출/i, 'secout', function () {
    var a = L('secout'), w = a.filter(function (x) { return x.status === 'req'; }), od = a.filter(function (x) { return x.status === 'out' && x.ret && x.ret < today(); });
    return { h: '<b>자료 반출</b> 승인 대기 ' + w.length + '건 · 회수 기한 지남 ' + od.length + '건<div class="sub" style="margin-top:4px">반출은 신청 → 다른 사람 승인 → 반출 → 회수 확인 순서입니다.</div>' + cbLink('secout'), say: '반출 승인 대기 ' + w.length + '건, 회수 기한 지난 것 ' + od.length + '건입니다.' };
  }],
  [/연차|남은\s*휴가|휴가\s*며칠/, 'staff', function (q) {
    var st = activeStaff(), hit = st.filter(function (s) { return s.name && q.indexOf(s.name) >= 0; });
    if (!hit.length) return { h: '누구의 연차인지 이름을 같이 적어 주세요. 예) 「' + esc((st[0] || {}).name || '홍길동') + ' 연차」' + cbLink('staff') };
    return { h: cbList(hit, function (s) { var e = lvEntitle(s); if (!e) return esc(s.name) + ' — 입사일이 없어 계산할 수 없습니다.'; var u = lvUsed(s, e.from, e.to); return '<b>' + esc(s.name) + '</b> 연차 ' + e.days + '일 중 ' + u + '일 사용, <b>남은 ' + (e.days - u) + '일</b> <span class="sub">(' + esc(e.kind) + ', ' + e.from + '~' + e.to + ')</span>'; }) + cbLink('staff'),
      say: hit.map(function (s) { var e = lvEntitle(s); return e ? s.name + ' 남은 연차 ' + (e.days - lvUsed(s, e.from, e.to)) + '일' : ''; }).join('. ') };
  }]
];

// 사용법 묻기 — 자주 묻는 것
var CB_FAQ = [
  [/백업|자료\s*보관|날아|복구|되돌/, '자료 백업', '설정 → 자료에서 「전체 자료 내려받기」로 백업 파일을 받습니다. NAS를 쓰면 매일 새벽 2시에 자동 백업(30일 보관)되고 「지금 백업」 단추도 있습니다. 되돌릴 때는 같은 화면 「백업 파일 불러오기」.', 'setup'],
  [/비밀번호|암호|로그인\s*안|잠김/, '비밀번호', '처음 비밀번호는 1234이고 첫 로그인 때 바꿉니다. 잊었으면 시스템 관리자가 설정 → 계정에서 다시 정해 줍니다.', 'setup/acct'],
  [/nas|사내\s*서버|여러\s*pc|동기화/i, 'NAS(사내 서버)', '사내 NAS에 팩토리ONE 서버를 두면 모든 PC가 같은 자료를 씁니다. 인터넷이 끊겨도 그 PC에 보관했다가 다시 연결되면 자동으로 올립니다. 설치 순서는 「NAS_설치안내」 문서를 보세요.', 'setup'],
  [/엑셀|기존\s*자료|처음\s*자료|올리기|가져오/, '기존 자료 넣기', '직원·품목·거래처 같은 기존 엑셀은 설정 → 처음 자료 넣기에서, 스캔·사진·문서 파일은 「기존 자료 올리기」에서 넣으면 종류를 알아서 나눕니다.', 'archive'],
  [/휴가\s*신청|연차\s*신청|휴가\s*쓰/, '휴가 신청', '문서·결재 → 휴가 신청으로 올리고 결재가 끝나면 출퇴근 기록에 자동으로 들어갑니다.', 'appr'],
  [/급여|월급|명세서\s*인쇄|4대\s*보험/, '급여', '급여 화면에서 근태를 불러와 자동 계산하고, 확인 후 마감하면 급여명세서·은행 이체 파일을 받을 수 있습니다.', 'pay'],
  [/캡스|근태\s*엑셀|노무사/, '캡스 근태 정리', '캡스 근태 엑셀을 올리면 확인이 필요한 줄만 고친 뒤 노무사 양식 엑셀로 받습니다.', 'caps'],
  [/영상|작동법|사용법|처음\s*써/, '작동법 영상', '머리줄 「작동법 영상」(약 2분 40초)을 보시거나 「프로그램 안내」에서 메뉴별 설명을 보세요.', 'guide'],
  [/검사\s*one|검사성적서|도면/i, '검사ONE', '검사ONE은 도면을 넣으면 치수·공차를 읽어 검사성적서·공정도를 만듭니다. 메뉴 「검사ONE」에서 엽니다. 도면은 회사 PC 안에만 둡니다.', 'insp'],
  [/보안|대외비|등급|보안\s*점검/, '보안', '대외비 문서 대장, 자료 반출입, 보안 점검 보고서, 접속 기록은 메뉴 「보안」 묶음에 있습니다. 보안 점검 보고서는 달·분기를 고르면 자동으로 채워집니다.', 'secrep'],
  [/인쇄|pdf|출력/i, '인쇄', '대부분 화면 오른쪽 위 「인쇄」 단추로 A4 인쇄하거나 PDF로 저장할 수 있습니다.', '']
];

function cbGrams(s) { s = String(s || '').toLowerCase().replace(/[^0-9a-z가-힣]/g, ''); var g = {}; for (var i = 0; i < s.length - 1; i++) g[s.substr(i, 2)] = 1; if (s.length === 1) g[s] = 1; return g; }
function cbScore(qg, text) { var t = cbGrams(text), n = 0; for (var k in qg) if (t[k]) n++; return n; }

function cbAnswer(q) {
  // 1) 회사 자료
  for (var i = 0; i < CB_DATA.length; i++) {
    var d = CB_DATA[i];
    if (d[0].test(q) && !/어디|어떻게|방법|하려면|하는\s*법/.test(q)) return cbCan(d[1]) ? d[2](q) : cbNo(d[1]);
  }
  // 2) 자주 묻는 사용법
  for (var j = 0; j < CB_FAQ.length; j++) {
    var f = CB_FAQ[j];
    if (f[0].test(q)) return { h: '<b>' + esc(f[1]) + '</b><div style="margin-top:4px">' + esc(f[2]) + '</div>' + (f[3] && cbCan(f[3]) ? cbLink(f[3]) : ''), say: f[2] };
  }
  // 3) 메뉴·안내글 찾기
  var qg = cbGrams(q), hits = NAV.filter(function (n) { return canSee(n); }).map(function (n) {
    var g = (typeof GD !== 'undefined' && GD[n[0]]) || ['', ''];
    return [n, cbScore(qg, n[1]) * 3 + cbScore(qg, g[0]) * 2 + cbScore(qg, g[1]) + cbScore(qg, n[4] || '')];
  }).filter(function (x) { return x[1] >= 2; }).sort(function (a, b) { return b[1] - a[1]; }).slice(0, 3);
  var h = '';
  if (hits.length) {
    h = '이 화면들에서 할 수 있습니다.' + cbList(hits, function (x) { var g = (typeof GD !== 'undefined' && GD[x[0][0]]) || ['', '']; return '<b>' + esc(x[0][1]) + '</b> — ' + esc(g[0] || '') + (g[1] ? '<div class="sub">' + esc(g[1]) + '</div>' : '') + cbLink(x[0][0], x[0][1]); });
  } else h = '딱 맞는 답을 찾지 못했습니다. 낱말을 바꿔 물어보시거나 「프로그램 안내」에서 메뉴별 설명을 보세요.' + cbLink('guide');
  // 4) 사내 AI (연결돼 있을 때만)
  if (typeof aiOn === 'function' && aiOn() && cbCan('ai')) {
    var id = 'cbA' + Date.now();
    h += '<div style="margin-top:6px"><button class="btn sm" onclick="cbAi(\'' + id + '\', ' + esc(JSON.stringify(q)).replace(/'/g, '&#39;') + ')">' + ic('star') + '사내 AI에게 묻기</button> <span class="sub">숫자 요약만 보냄</span><div id="' + id + '"></div></div>';
  }
  return { h: h, say: hits.length ? hits.map(function (x) { return x[0][1]; }).join(', ') + ' 화면을 보세요.' : '' };
}
function cbAi(id, q) {
  var o = document.getElementById(id); if (!o) return; o.innerHTML = '<div class="sub">사내 AI에 묻는 중…</div>';
  var ctx = aiCtx(['prod', 'qc', 'stock', 'eq', 'todo']);
  aiAsk('질문', ctx + '\n\n질문: ' + q, 'chat').then(function (s) {
    o.innerHTML = '<pre class="cbp">' + esc(s || '(빈 답변)') + '</pre><div class="sub">AI 답변은 초안입니다. 확인 후 쓰세요.</div>';
    var m = document.getElementById('cbMsg'); if (m) m.scrollTop = m.scrollHeight;
    var last = CB.log[CB.log.length - 1]; if (last) last[1] = document.getElementById(id).parentNode.parentNode.innerHTML;
  }).catch(function (e) { o.innerHTML = '<div class="sub" style="color:#b91c1c">사내 AI에 연결하지 못했습니다 — ' + esc(e.message || e) + '</div>'; });
}
