// 팩토리ONE © 2026 이상호 — 젬마봇 (모든 화면 머리줄 「젬마봇」 단추)
// 인터넷·AI 없이 이 프로그램 안에서 답함: ① 회사 자료 물음(재고·출근·결재·불량 등)은 지금 숫자로 ② 사용법은 메뉴·안내글에서 찾아 바로가기
// 사내 AI 서버가 연결돼 있으면 「사내 AI에게 묻기」(숫자 요약만 보냄) — 대외비 원문·이름은 보내지 않음
'use strict';
var CB = { log: (function () { try { return JSON.parse(sessionStorage.getItem('fo-cb') || '[]'); } catch (e) { return []; } })(), open: false, voice: false, last: null, full: false, hist: [], hi: -1 };

function cbOpen() {
  if (CB.open) { cbClose(); return; }
  CB.open = true;
  var d = document.createElement('div'); d.id = 'cbBox';
  d.innerHTML = '<div class="cbh"><b>' + ic('help') + ' 팩토리ONE 젬마봇</b><span class="cbs">인터넷 없이 이 프로그램 안에서 답합니다</span>' +
    '<label class="cbv"><input type="checkbox" id="cbVo"' + (CB.voice ? ' checked' : '') + ' onchange="CB.voice=this.checked"> 소리</label>' +
    (cbTeachOk() ? '<button class="btn sm" onclick="cbTeach()" title="회사 답 가르치기·못 답한 질문">' + ic('pen') + '</button>' : '') +
    '<button class="btn sm" onclick="cbClose()" aria-label="닫기">' + ic('x') + '</button></div>' +
    '<div id="cbMsg" class="cbm"></div>' +
    '<div class="cbq">' + CB_CHIPS.filter(function (c) { return !c[1] || cbCan(c[1]); }).map(function (c) { return c[0]; }).map(function (c) { return '<button class="btn sm" onclick="cbAsk(\'' + c + '\')">' + c + '</button>'; }).join('') + '</div>' +
    '<div class="cbi"><input id="cbIn" placeholder="예) 재고 부족한 것? / 휴가 신청은 어디서? / 백업 방법" onkeydown="cbKey(event)">' +
    '<button class="btn pri" onclick="cbSend()">묻기</button></div>';
  document.body.appendChild(d);
  if (!CB.log.length) CB.log.push(['b', '무엇을 도와 드릴까요? 회사 자료(재고·출근·결재·불량·명세서 등)는 지금 숫자로, 사용법은 해당 화면을 찾아 알려 드립니다.']);
  cbDraw(); setTimeout(function () { var i = document.getElementById('cbIn'); if (i) i.focus(); }, 50);
}
function cbClose() { CB.open = false; var d = document.getElementById('cbBox'); if (d) d.remove(); if (typeof speechSynthesis !== 'undefined') speechSynthesis.cancel(); }
var CB_CHIPS = [['시킬 수 있는 일', 'home'], ['오늘 챙길 일', 'home'], ['재고 부족', 'stock'], ['오늘 출근', 'att'], ['결재 대기', 'appr'], ['이번 달 매출', 'sales'], ['이번 달 불량', 'qc'], ['체류 만료', 'foreign'], ['교정 기한', 'stock'], ['백업 방법', '']];
function cbKey(e) {
  var i = e.target;
  if (e.key === 'Enter' && !e.isComposing) { cbSend(); return; }
  if (e.key === 'ArrowUp' && CB.hist.length) { CB.hi = Math.min(CB.hist.length - 1, CB.hi + 1); i.value = CB.hist[CB.hist.length - 1 - CB.hi]; e.preventDefault(); }
  if (e.key === 'ArrowDown') { CB.hi = Math.max(-1, CB.hi - 1); i.value = CB.hi < 0 ? '' : CB.hist[CB.hist.length - 1 - CB.hi]; e.preventDefault(); }
}

function cbDraw() {
  var m = document.getElementById('cbMsg'); if (!m) return;
  m.innerHTML = CB.log.map(function (x) { return '<div class="cb' + x[0] + '">' + (x[0] === 'u' ? esc(x[1]) : x[1]) + '</div>'; }).join('');
  m.scrollTop = m.scrollHeight;
  // 긴 답은 끝이 아니라 물음부터 보이게
  var k = m.children, u = k.length - 1; while (u > 0 && CB.log[u] && CB.log[u][0] !== 'u') u--;
  if (u > 0 && k[u] && k[u].getBoundingClientRect) { var y = k[u].getBoundingClientRect().top - m.getBoundingClientRect().top; if (y < 0) m.scrollTop += y - 8; }
}
function cbSend() { var i = document.getElementById('cbIn'); if (!i || !i.value.trim()) return; var q = i.value.trim(); i.value = ''; cbAsk(q); }
function cbAsk(q) {
  CB.log.push(['u', q]); CB.hist.push(q); if (CB.hist.length > 30) CB.hist.shift(); CB.hi = -1;
  var a; try { a = cbFollow(q) || cbAnswer(q); } catch (e) { a = { h: '답을 만드는 중 문제가 생겼습니다. 메뉴에서 직접 찾아 주세요. (' + esc(e.message || e) + ')' }; }
  CB.log.push(['b', a.h]); if (CB.log.length > 60) CB.log = CB.log.slice(-60);
  try { sessionStorage.setItem('fo-cb', JSON.stringify(CB.log.slice(-30))); } catch (e) { }
  if (a.miss) cbMiss(q);
  cbDraw();
  if (CB.voice && a.say && typeof voiceSay === 'function') voiceSay([a.say]);
}
function cbGo(r) { cbClose(); go(r); }
function cbLink(r, lb) { return '<button class="btn sm cbl" onclick="cbGo(\'' + r + '\')">' + ic('arru') + esc(lb || cbNavName(r)) + ' 화면으로</button>'; }
function cbNav(r) { return NAV.find(function (n) { return n[0] === r.split('/')[0]; }); }
function cbNavName(r) { var n = cbNav(r); return n ? n[1] : r; }
function cbCan(r) { var n = cbNav(r); return !!n && canSee(n); }
function cbN() { return CB.full ? 60 : 8; }
function cbList(a, f, more) { return '<ul class="cbli">' + a.map(function (x) { return '<li>' + f(x) + '</li>'; }).join('') + '</ul>' + (more > 0 ? '<div class="sub">외 ' + more + '건 <a href="#" onclick="cbAsk(\'더 보여줘\');return false">전부 보기</a></div>' : ''); }
function cbNo(r) { return { h: '이 내용은 「' + esc(cbNavName(r)) + '」 화면 권한이 있는 사람만 볼 수 있습니다.' }; }

// 회사 자료 물음 — [낱말, 화면, 답 만들기]
var CB_DATA = [
  [/챙길|할\s*일|오늘\s*일|급한/, 'home', function () {
    if (!HOME_TODO.length && V.home) V.home('');
    var ts = HOME_TODO.slice(0, cbN());
    if (!ts.length) return { h: '오늘 급하게 챙길 일은 없습니다.', say: '오늘 급하게 챙길 일은 없습니다.' };
    return { h: '<b>오늘 챙길 일 ' + HOME_TODO.length + '가지</b>' + cbList(ts, function (x) { return (x[0] === 'bad' ? '<span class="tag bad">급함</span> ' : '') + esc(x[1]) + (x[3] ? ' <a href="#" onclick="cbGo(\'' + x[3] + '\');return false">보기</a>' : ''); }, HOME_TODO.length - ts.length),
      say: '오늘 챙길 일 ' + HOME_TODO.length + '가지입니다. ' + ts.slice(0, 3).map(function (x, i) { return (i + 1) + '번, ' + x[1]; }).join('. ') };
  }],
  [/재고|안전\s*재고|부족|발주\s*추천/, 'stock', function () {
    var lo = stockLow();
    if (!lo.length) return { h: '안전재고보다 적은 자재가 없습니다.' + cbLink('stock'), say: '안전재고 미달 자재가 없습니다.' };
    return { h: '<b>안전재고 미달 ' + lo.length + '품목</b>' + cbList(lo.slice(0, cbN()), function (i) { return esc((i.code ? i.code + ' ' : '') + i.name) + ' — 현재 ' + num(stockOf(i.id)) + ' / 안전 ' + num(i.safe || 0); }, lo.length - cbN()) +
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
    return { h: '<b>결재 대기 ' + a.length + '건</b>' + cbList(a.slice(0, cbN()), function (x) { return esc((x.kind || '') + ' · ' + (x.title || '')) + ' <span class="sub">' + esc(userName(x.by)) + '</span>'; }) + cbLink('appr'), say: '결재 대기 문서가 ' + a.length + '건 있습니다.' };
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
    return { h: w.length ? '<b>납기 위험 작업지시 ' + w.length + '건</b>' + cbList(w.slice(0, cbN()), function (x) { return esc((x.no || '') + ' ' + (x.name || x.part || '')) + ' — 납기 ' + esc(x.due || ''); }) + cbLink('work') : '납기가 위험한 작업지시가 없습니다.' + cbLink('work'), say: '납기 위험 작업지시가 ' + w.length + '건입니다.' };
  }],
  [/설비|고장|수리/, 'equip', function () {
    var f = L('eqfail').filter(function (x) { return x.status !== 'done'; });
    return { h: f.length ? '<b>수리 안 끝난 설비 고장 ' + f.length + '건</b>' + cbList(f.slice(0, cbN()), function (x) { var e = byId('equip', x.eq) || {}; return esc((e.name || '') + ' — ' + (x.symptom || '')); }) + cbLink('equip') : '수리 중인 설비 고장이 없습니다.' + cbLink('equip'), say: '수리 안 끝난 설비 고장이 ' + f.length + '건입니다.' };
  }],
  [/반출|반입|usb|외부\s*반출/i, 'secout', function () {
    var a = L('secout'), w = a.filter(function (x) { return x.status === 'req'; }), od = a.filter(function (x) { return x.status === 'out' && x.ret && x.ret < today(); });
    return { h: '<b>자료 반출</b> 승인 대기 ' + w.length + '건 · 회수 기한 지남 ' + od.length + '건<div class="sub" style="margin-top:4px">반출은 신청 → 다른 사람 승인 → 반출 → 회수 확인 순서입니다.</div>' + cbLink('secout'), say: '반출 승인 대기 ' + w.length + '건, 회수 기한 지난 것 ' + od.length + '건입니다.' };
  }],
  [/연차|남은\s*휴가|휴가\s*며칠/, 'staff', function (q) {
    var st = activeStaff(), hit = st.filter(function (s) { return s.name && q.indexOf(s.name) >= 0; });
    if (!hit.length && typeof cbFuzzyName === 'function') { var fz = cbFuzzyName(q, st, 'name'); if (fz) hit = [fz]; }
    if (!hit.length) return { h: '누구의 연차인지 이름을 같이 적어 주세요. 예) 「' + esc((st[0] || {}).name || '홍길동') + ' 연차」' + cbLink('staff') };
    return { h: cbList(hit, function (s) { var e = lvEntitle(s); if (!e) return esc(s.name) + ' — 입사일이 없어 계산할 수 없습니다.'; var u = lvUsed(s, e.from, e.to); return '<b>' + esc(s.name) + '</b> 연차 ' + e.days + '일 중 ' + u + '일 사용, <b>남은 ' + (e.days - u) + '일</b> <span class="sub">(' + esc(e.kind) + ', ' + e.from + '~' + e.to + ')</span>'; }) + cbLink('staff'),
      say: hit.map(function (s) { var e = lvEntitle(s); return e ? s.name + ' 남은 연차 ' + (e.days - lvUsed(s, e.from, e.to)) + '일' : ''; }).join('. ') };
  }]
];

// 사용법 묻기 — 자주 묻는 것
var CB_FAQ = [
  [/어느\s*프로그램|어디서\s*(해|하|처리)|검사\s*one.*팩토리|팩토리.*검사\s*one|일\s*나누|프로그램\s*(구분|나누)/i, '팩토리ONE과 검사ONE 나누기', '도면 내용이 들어가는 일은 검사ONE, 그 밖의 장부 일은 팩토리ONE에서 합니다.\n· 검사ONE: 도면 읽기, 치수 확인, 검사성적서(초도품·정기·수입·출하), 공정도·작업지시서·작업표준서·3D 그림\n· 팩토리ONE: 견적·수주·소재·외주·생산·납품·재고·인사·결재 같은 도면 없는 일\n· 두 프로그램은 품번으로 이어집니다. 팩토리ONE 「품번 한눈에 보기」에 검사ONE 결과가 한 줄(도면 상태·성적서·합격 여부)로 나오고, 치수는 넘어오지 않습니다.', 'part'],
  [/초도품|초도\s*검사|fai/i, '초도품 검사', '초도품 검사는 이제 검사ONE에서 합니다. 도면 치수를 읽어 성적서를 만들고, 「검사성적서 만들기」 창에서 검사 구분을 「초도품」으로 고르면 됩니다.\n결과(합격·불합격, 발행 여부)는 팩토리ONE 「품번 한눈에 보기」의 「도면·검사」 칸에 한 줄로 나옵니다. 예전에 팩토리ONE에서 적은 초도품 기록은 지우지 않고 품질관리 「초도품 검사(예전 기록)」에 남아 있습니다.', 'insp'],
  [/품번\s*한눈|한눈에|품번.*(모아|전부|한\s*번에)|품번으로\s*찾/, '품번 한눈에 보기', '품번 하나를 넣으면 견적·수주·소재·가공·외주·검사·납품을 한 화면에 모아 봅니다.\n· 「도면·검사」 칸: 검사ONE에서 받은 결과 한 줄. 검사ONE이 꺼져 있거나 그 품번 도면이 없으면 그렇다고 알려 줍니다.\n· 「NAS 장부」 칸: 「여기에 넣기」나 NAS에서 받은 엑셀 장부 중 그 품번이 든 줄\n발주처가 18일 마감 뒤 원하는 모양을 정하면 그에 맞춰 바꿀 예정입니다(지금은 초안).', 'part'],
  [/여기에\s*넣기|창구|아무\s*파일|파일\s*(넣|정리|나누)|자료\s*넣는\s*곳/, '「여기에 넣기」 창구', '바탕화면 「여기에 넣기」 폴더에 무엇이든 넣으면 저절로 나눕니다(이 PC 안에서만).\n· 도면 → 「검사ONE으로 보냄」 → 검사ONE이 가져가 읽음\n· 엑셀 장부 → 「팩토리ONE으로 보냄」 → 팩토리ONE 「NAS 장부」에 나옴\n· 서류(성적서 스캔 등) → 「서류 정리」\n· 모르겠는 것 → 「확인 필요」 → 「정리 도우미」에서 한 번 골라 주면 다음부터 같은 모양은 저절로 갑니다.\n파일은 지우지 않고 옮기기만 하며, 어디로 보냈는지 「나눈 기록.txt」에 남습니다.', 'nasbook'],
  [/확인\s*필요|정리\s*도우미|잘못\s*나눠|엉뚱한\s*곳/, '정리 도우미', '「확인 필요」 폴더에 간 파일은 바탕화면 「정리 도우미」를 눌러 하나씩 고릅니다(도면·장부 종류·서류 종류). 엑셀 장부는 칸 짝(품번·수량·날짜 등)도 맞춰 줍니다.\n한 번 고르면 배워서, 다음부터 같은 모양의 파일은 저절로 알맞은 곳으로 갑니다. 잘못 고른 것은 정리 도우미에서 지우면 됩니다.', 'nasbook'],
  [/nas\s*장부|nas.*엑셀|장부\s*(받|읽|넘)|지켜보기/i, 'NAS 장부', 'NAS에 있는 엑셀 장부를 읽기만 해서 팩토리ONE으로 넘깁니다. NAS 원본은 고치지 않습니다.\n· 처음 한 번: 바탕화면 「NAS 처음 설정 도우미」에서 읽을 폴더를 정함\n· 그 뒤: 「세 프로그램 켜기」를 누르면 뒤에서 정해진 간격마다 저절로 읽음\n· 결과: 메뉴 「NAS 장부 (읽기만)」와 「품번 한눈에 보기」의 NAS 장부 칸', 'nasbook'],
  [/안\s*될\s*때|오류|에러|멈췄|먹통|안\s*켜|켜지지\s*않|점검\s*보고서/, '안 될 때 (점검 보고서)', '① 화면을 새로 고침(F5) ② 「세 프로그램 켜기」 다시 누르기\n③ 그래도 안 되면 바탕화면 「점검 보고서 만들기」를 누릅니다. 파일 이름·도번·내용은 빼고 「무슨 오류가 몇 번, 무엇이 켜져 있는지」만 바탕화면에 글 파일로 만듭니다.\n④ 「제작자에게 보낼 것 담기」를 누르면 점검 보고서·뼈대·메모를 USB(없으면 바탕화면)에 한 폴더로 모읍니다. 그 폴더만 제작자에게 가져가면 됩니다.', ''],
  [/뼈대|방산|바깥\s*ai|외부\s*ai|ai로\s*고치|업그레이드/i, '방산 자료로 고쳐야 할 때 (뼈대)', '방산 도면·자료는 회사 PC 밖으로 내보내지 않습니다. 프로그램이 잘 못 알아보는 파일이 있으면:\n1. 바탕화면 「방산 자료 뼈대 만들기」에 그 파일이나 폴더를 끌어다 놓습니다(두 번 누르면 폴더를 고름).\n2. 엑셀은 칸 종류만(숫자·날짜·글 모양), 스캔·PDF는 표 선과 글자 자리만 남긴 「뼈대」가 만들어집니다. 실제 값·이름·부품 모양은 빠집니다.\n3. 「제작자에게 보낼 것 담기」로 뼈대를 USB에 모아 제작자에게 가져가면, 그 뼈대로 프로그램을 고칩니다.\n도면은 뼈대에도 선을 그리지 않습니다.', ''],
  [/백업|자료\s*보관|날아|복구|되돌/, '자료 백업', '설정 → 자료에서 「전체 자료 내려받기」로 백업 파일을 받습니다. NAS를 쓰면 매일 새벽 2시에 자동 백업(30일 보관)되고 「지금 백업」 단추도 있습니다. 되돌릴 때는 같은 화면 「백업 파일 불러오기」.', 'setup'],
  [/비밀번호|암호|로그인\s*안|잠김/, '비밀번호', '처음 비밀번호는 1234이고 첫 로그인 때 바꿉니다. 잊었으면 시스템 관리자가 설정 → 계정에서 다시 정해 줍니다.', 'setup/acct'],
  [/nas|사내\s*서버|여러\s*pc|동기화/i, 'NAS(사내 서버)', '사내 NAS에 팩토리ONE 서버를 두면 모든 PC가 같은 자료를 씁니다. 인터넷이 끊겨도 그 PC에 보관했다가 다시 연결되면 자동으로 올립니다. 설치 순서는 「NAS_설치안내」 문서를 보세요.', 'setup'],
  [/엑셀|기존\s*자료|처음\s*자료|올리기|가져오/, '기존 자료 넣기', '직원·품목·거래처 같은 기존 엑셀은 설정 → 처음 자료 넣기에서, 스캔·사진·문서 파일은 「기존 자료 올리기」에서 넣으면 종류를 알아서 나눕니다.', 'archive'],
  [/휴가\s*신청|연차\s*신청|휴가\s*쓰/, '휴가 신청', '문서·결재 → 휴가 신청으로 올리고 결재가 끝나면 출퇴근 기록에 자동으로 들어갑니다.', 'appr'],
  [/급여|월급|명세서\s*인쇄|4대\s*보험/, '급여', '급여 화면에서 근태를 불러와 자동 계산하고, 확인 후 마감하면 급여명세서·은행 이체 파일을 받을 수 있습니다.', 'pay'],
  [/캡스|근태\s*엑셀|노무사/, '캡스 근태 정리', '캡스 근태 엑셀을 올리면 확인이 필요한 줄만 고친 뒤 노무사 양식 엑셀로 받습니다.', 'caps'],
  [/영상|작동법|사용법|처음\s*써/, '작동법 영상', '머리줄 「작동법 영상」(약 2분 40초)을 보시거나 「프로그램 안내」에서 메뉴별 설명을 보세요.', 'guide'],
  [/검사\s*one|검사성적서|도면|성적서|공정도|작업지시서|작업표준서/i, '검사ONE', '도면이 들어가는 일은 모두 검사ONE에서 합니다. 도면을 넣으면 치수·공차를 읽어 검사성적서 초안·공정도·작업지시서·작업표준서·3D 예상 그림을 저절로 만들고, 사람이 치수를 확인하면 「완성」판이 됩니다. 메뉴 「검사ONE (도면→성적서)」에서 엽니다. 도면은 회사 PC 밖으로 나가지 않으며, 팩토리ONE에는 결과 한 줄만 넘어옵니다.', 'insp'],
  [/보안|대외비|등급|보안\s*점검/, '보안', '대외비 문서 대장, 자료 반출입, 보안 점검 보고서, 접속 기록은 메뉴 「보안」 묶음에 있습니다. 보안 점검 보고서는 달·분기를 고르면 자동으로 채워집니다.', 'secrep'],
  [/인쇄|pdf|출력/i, '인쇄', '대부분 화면 오른쪽 위 「인쇄」 단추로 A4 인쇄하거나 PDF로 저장할 수 있습니다.', '']
];

function cbGrams(s) { s = String(s || '').toLowerCase().replace(/[^0-9a-z가-힣]/g, ''); var g = {}; for (var i = 0; i < s.length - 1; i++) g[s.substr(i, 2)] = 1; if (s.length === 1) g[s] = 1; return g; }
function cbScore(qg, text) { var t = cbGrams(text), n = 0; for (var k in qg) if (t[k]) n++; return n; }

function cbAnswer(q0) {
  var q = cbNorm(q0), how = /어디서|어디에서|어디에|어디야|어떻게|방법|하려면|하는\s*법|뭐야|란\s*\??$/.test(q);
  CB.full = false;
  // 0) 회사가 가르친 답
  var cu = cbCustom(q); if (cu) return cu;
  // 1) 번호·품번·사람·거래처·설비 이름으로 찾기
  if (!how) { var en = cbEntity(q); if (en) return en; }
  // 2) 회사 자료
  for (var i = 0; i < CB_DATA.length; i++) {
    var d = CB_DATA[i];
    if (d[0].test(q) && !how) { CB.last = { i: i, q: q, r: d[1] }; return cbCan(d[1]) ? d[2](q) : cbNo(d[1]); }
  }
  // 2) 자주 묻는 사용법
  for (var j = 0; j < CB_FAQ.length; j++) {
    var f = CB_FAQ[j];
    if (f[0].test(q)) return { h: '<b>' + esc(f[1]) + '</b><div style="margin-top:4px">' + esc(f[2]).replace(/\n/g, '<br>') + '</div>' + (f[3] && cbCan(f[3]) ? cbLink(f[3]) : ''), say: f[2] };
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
  if (hits.length) CB.last = { r: hits[0][0][0] };
  // 4) 사내 AI (연결돼 있을 때만)
  if (typeof aiOn === 'function' && aiOn() && cbCan('ai')) {
    var id = 'cbA' + Date.now();
    h += '<div style="margin-top:6px"><button class="btn sm" onclick="cbAi(\'' + id + '\', ' + esc(JSON.stringify(q)).replace(/'/g, '&#39;') + ')">' + ic('star') + '사내 AI에게 묻기</button> <span class="sub">숫자 요약만 보냄</span><div id="' + id + '"></div></div>';
  }
  return { h: h, miss: !hits.length, say: hits.length ? hits.map(function (x) { return x[0][1]; }).join(', ') + ' 화면을 보세요.' : '' };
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

// ---------- 고도화: 비슷한 말·기간·이어 묻기·찾기·회사가 가르친 답 ----------
var CB_SYN = [[/월급|봉급|임금/g, '급여'], [/구입|구매\s*요청|주문서/g, '발주'], [/납품|배송/g, '출하'], [/판매|매상|수입금/g, '매출'], [/비자|외국인\s*등록|고용\s*허가/g, '체류'],
  [/교육\s*안\s*받|교육\s*미|이수/g, '교육 미이수'], [/캘리퍼|마이크로미터|게이지|측정\s*장비/g, '측정구'], [/기계/g, '설비'], [/쉬는\s*날|휴무/g, '휴가'], [/승인\s*할|도장/g, '결재']];
function cbNorm(q) { q = String(q || '').trim(); CB_SYN.forEach(function (s) { q = q.replace(s[0], s[1]); }); return q; }
function cbRange(q, def) {   // 기간 알아듣기 → {from,to,lb}
  var t = today(), y = +t.slice(0, 4), m = +t.slice(5, 7), pad = function (n) { return (n < 10 ? '0' : '') + n; };
  var mEnd = function (yy, mm) { return addDays((mm === 12 ? (yy + 1) + '-01' : yy + '-' + pad(mm + 1)) + '-01', -1); };
  var wd = (pd(t).getDay() + 6) % 7, mon = addDays(t, -wd);
  if (/어제/.test(q)) { var a = addDays(t, -1); return { from: a, to: a, lb: '어제' }; }
  if (/오늘/.test(q)) return { from: t, to: t, lb: '오늘' };
  if (/지난\s*주|저번\s*주/.test(q)) return { from: addDays(mon, -7), to: addDays(mon, -1), lb: '지난주' };
  if (/이번\s*주|금주/.test(q)) return { from: mon, to: t, lb: '이번 주' };
  if (/지난\s*달|저번\s*달|전월/.test(q)) { var py = m === 1 ? y - 1 : y, pm = m === 1 ? 12 : m - 1; return { from: py + '-' + pad(pm) + '-01', to: mEnd(py, pm), lb: '지난달' }; }
  if (/올해|금년|연간/.test(q)) return { from: y + '-01-01', to: t, lb: '올해' };
  var mm = q.match(/(\d{1,2})\s*월/); if (mm && +mm[1] >= 1 && +mm[1] <= 12) { var yy = +mm[1] > m ? y - 1 : y; return { from: yy + '-' + pad(+mm[1]) + '-01', to: mEnd(yy, +mm[1]), lb: (+mm[1]) + '월' }; }
  if (def === 'day') return { from: t, to: t, lb: '오늘' };
  return { from: t.slice(0, 7) + '-01', to: t, lb: '이번 달' };
}
function cbFollow(q) {   // 「더 보여줘」「그 화면 열어 줘」
  if (/^(더|전부|다|모두)\s*(보여|보기|알려)?|더\s*보여|전부\s*보여|목록\s*전부/.test(q) && CB.last && CB.last.i != null) {
    var d = CB_DATA[CB.last.i]; if (!cbCan(d[1])) return cbNo(d[1]);
    CB.full = true; var a = d[2](CB.last.q); CB.full = false; return a;
  }
  if (/(그|이)\s*(화면|메뉴).*(열|가|보여)|화면\s*(열어|가\s*줘|으로)$|^(열어|가\s*줘|이동)/.test(q) && CB.last && CB.last.r) {
    setTimeout(function () { cbGo(CB.last.r); }, 400); return { h: '「' + esc(cbNavName(CB.last.r)) + '」 화면으로 갑니다.' };
  }
  return null;
}
function cbMoney(n) { return n >= 1e8 ? (n / 1e8).toFixed(n >= 1e9 ? 1 : 2).replace(/\.?0+$/, '') + '억 원' : n >= 1e4 ? num(Math.round(n / 1e4)) + '만 원' : num(n) + '원'; }

CB_DATA.unshift(
  [/매출|출하\s*(금액|실적)|얼마\s*팔/, 'sales', function (q) {
    var r = cbRange(q), sh = L('ship').filter(function (x) { return x.status === 'done' && x.date >= r.from && x.date <= r.to; }), sum = 0, byC = {};
    sh.forEach(function (x) { var a = shipAmt(x).sup; sum += a; byC[x.cust] = (byC[x.cust] || 0) + a; });
    var top = Object.keys(byC).sort(function (a, b) { return byC[b] - byC[a]; });
    return { h: '<b>' + r.lb + ' 매출(출하 확정) ' + cbMoney(sum) + '</b> <span class="sub">공급가 · ' + sh.length + '건</span>' + (top.length ? cbList(top.slice(0, cbN()), function (c) { return esc((byId('cust', c) || {}).name || '') + ' ' + cbMoney(byC[c]); }, top.length - cbN()) : '') + cbLink('sales'),
      say: r.lb + ' 매출은 ' + cbMoney(sum) + '입니다.' };
  }],
  [/생산|실적|양품|불량률|불량\s*(얼마|몇)|(어제|지난|이번|올해|\d+\s*월).*불량/, 'prod', function (q) {
    var r = cbRange(q, /어제|오늘/.test(q) ? 'day' : ''), g = 0, b = 0, h = 0, byS = {};
    L('prod').forEach(function (x) { if (x.date >= r.from && x.date <= r.to) { g += x.good || 0; b += x.bad || 0; h += +x.hrs || 0; if (x.bad) { var k = x.stepName || '기타'; byS[k] = (byS[k] || 0) + x.bad; } } });
    var rt = g + b ? (b * 100 / (g + b)).toFixed(1) : '0', ks = Object.keys(byS).sort(function (a, c) { return byS[c] - byS[a]; });
    return { h: '<b>' + r.lb + ' 생산</b> 양품 ' + num(g) + ' · 불량 ' + num(b) + ' · <b>불량률 ' + rt + '%</b> · 작업 ' + num(Math.round(h)) + '시간' + (ks.length ? '<div class="sub" style="margin-top:4px">불량 많은 공정: ' + esc(ks.slice(0, 4).map(function (k) { return k + ' ' + byS[k]; }).join(', ')) + '</div>' : '') + cbLink('prod'),
      say: r.lb + ' 양품 ' + g + '개, 불량 ' + b + '개, 불량률 ' + rt + '퍼센트입니다.' };
  }],
  [/체류|여권|외국인.*(만료|기한)|만료.*외국인/, 'foreign', function () {
    var t = today(), lim = addDays(t, 60), a = [];
    activeStaff().forEach(function (s) { if (!s.foreign) return; [['체류', s.stayExp], ['고용허가', s.permitExp], ['근로계약', s.contractEnd]].forEach(function (k) { if (k[1] && k[1] <= lim) a.push([s, k[0], k[1]]); }); });
    a.sort(function (x, y) { return x[2] < y[2] ? -1 : 1; });
    var fw = L('fwork').filter(function (x) { return !x.done; });
    return { h: a.length ? '<b>60일 안 만료 ' + a.length + '건</b>' + cbList(a.slice(0, cbN()), function (x) { var n = dayDiff(t, x[2]); return esc(x[0].name) + ' — ' + x[1] + ' ' + x[2] + ' <span class="tag ' + (n < 0 ? 'bad' : n <= 14 ? 'warn' : '') + '">' + (n < 0 ? (-n) + '일 지남' : n + '일 남음') + '</span>'; }, a.length - cbN()) + (fw.length ? '<div class="sub">처리 안 끝난 외국인 업무 ' + fw.length + '건</div>' : '') + cbLink('foreign') : '60일 안에 만료되는 체류·고용허가·계약이 없습니다.' + cbLink('foreign'),
      say: '육십일 안에 만료되는 것이 ' + a.length + '건입니다.' };
  }],
  [/교육\s*미이수|안전\s*교육|교육\s*시간/, 'safety', function () {
    var h2 = half(today()), a = activeStaff().map(function (s) { return [s, eduHrs(s.id, h2), eduNeed(s)]; }).filter(function (x) { return x[2] && x[1] < x[2]; });
    return { h: a.length ? '<b>이번 반기 정기 안전교육 미달 ' + a.length + '명</b>' + cbList(a.slice(0, cbN()), function (x) { return esc(x[0].name) + ' — ' + x[1] + ' / ' + x[2] + '시간'; }, a.length - cbN()) + cbLink('safety') : '이번 반기 정기 안전교육 시간이 모자란 사람이 없습니다.' + cbLink('safety'),
      say: '정기 안전교육 시간이 모자란 사람이 ' + a.length + '명입니다.' };
  }],
  [/교정|측정구/, 'stock', function () {
    var t = today(), a = L('item').filter(function (i) { return i.kind === '측정구' && !i.off && i.calDue && i.calDue <= addDays(t, 30); }).sort(function (x, y) { return x.calDue < y.calDue ? -1 : 1; });
    return { h: a.length ? '<b>30일 안 교정 기한 ' + a.length + '개</b>' + cbList(a.slice(0, cbN()), function (i) { var n = dayDiff(t, i.calDue); return esc(i.code + ' ' + i.name) + ' — ' + i.calDue + ' <span class="tag ' + (n < 0 ? 'bad' : 'warn') + '">' + (n < 0 ? (-n) + '일 지남' : n + '일 남음') + '</span>'; }, a.length - cbN()) + cbLink('stock') : '30일 안에 교정할 측정구가 없습니다.' + cbLink('stock'),
      say: '삼십일 안에 교정할 측정구가 ' + a.length + '개입니다.' };
  }]
);

function cbEntity(q) {
  var t = today(), U = q.toUpperCase();
  // 작업지시 번호
  var w = L('wo').find(function (x) { return x.no && U.indexOf(x.no.toUpperCase()) >= 0; });
  if (w) {
    if (!cbCan('work')) return cbNo('work');
    var c = woCur(w), n = dayDiff(t, w.due); CB.last = { r: 'work' };
    return { h: '<b>' + esc(w.no + ' ' + (w.name || '')) + '</b> ' + w.qty + (w.unit || '개') + (w.sec ? ' <span class="tag warn">' + esc(w.sec) + '</span>' : '') +
      '<div>진행 ' + woPct(w) + '% · ' + (w.status === 'done' ? '완료' : c ? '지금 공정 「' + esc(c.name) + '」' : '') + ' · 납기 ' + esc(w.due || '') + ' (' + (n < 0 ? (-n) + '일 지남' : 'D-' + n) + ')</div>' + cbLink('work'),
      say: w.no + ' 진행 ' + woPct(w) + '퍼센트, 납기까지 ' + n + '일입니다.' };
  }
  // 품번·자재 코드 또는 이름
  var it = L('item').find(function (i) { return i.code && U.indexOf(i.code.toUpperCase()) >= 0; });
  var same = it ? [] : L('item').filter(function (i) { return !i.off && i.name && i.name.length >= 3 && q.indexOf(i.name) >= 0; });
  if (same.length > 1) {
    if (!cbCan('stock')) return cbNo('stock'); CB.last = { r: 'stock' };
    return { h: '<b>「' + esc(same[0].name) + '」 ' + same.length + '가지</b>' + cbList(same.slice(0, cbN()), function (i) { return esc(i.code + (i.spec ? ' ' + i.spec : '')) + ' — 재고 <b>' + num(stockOf(i.id)) + '</b>' + (i.safe && stockOf(i.id) < i.safe ? ' <span class="tag bad">부족</span>' : ''); }, same.length - cbN()) + cbLink('stock') };
  }
  it = it || same[0];
  if (it) {
    if (!cbCan('stock')) return cbNo('stock');
    var ws = L('wo').filter(function (x) { return x.item === it.id && x.status !== 'done'; }); CB.last = { r: 'stock' };
    return { h: '<b>' + esc((it.code || '') + ' ' + it.name) + '</b> <span class="sub">' + esc(it.kind || '') + (it.spec ? ' · ' + esc(it.spec) : '') + '</span>' +
      '<div>현재 재고 <b>' + num(stockOf(it.id)) + '</b>' + (it.unit ? ' ' + esc(it.unit) : '') + (it.safe ? ' / 안전재고 ' + num(it.safe) + (stockOf(it.id) < it.safe ? ' <span class="tag bad">부족</span>' : '') : '') + '</div>' +
      (it.calDue ? '<div>교정 기한 ' + esc(it.calDue) + '</div>' : '') + (ws.length ? '<div class="sub">진행 중 작업지시 ' + ws.map(function (x) { return x.no; }).join(', ') + '</div>' : '') + cbLink('stock'),
      say: it.name + ' 재고는 ' + stockOf(it.id) + '입니다.' };
  }
  // 거래처
  var cu = L('cust').find(function (c) { var nm = (c.name || '').replace(/\(주\)|주식회사|\s/g, ''); return nm.length >= 2 && q.replace(/\s/g, '').indexOf(nm) >= 0; });
  if (cu) {
    if (!cbCan('sales')) return cbNo('sales');
    var r = cbRange(q), sh = L('ship').filter(function (x) { return x.cust === cu.id && x.status === 'done' && x.date >= r.from && x.date <= r.to; }), s = 0; sh.forEach(function (x) { s += shipAmt(x).sup; });
    var ow = L('wo').filter(function (x) { return x.cust === cu.id && x.status !== 'done'; }); CB.last = { r: 'sales' };
    return { h: '<b>' + esc(cu.name) + '</b> <span class="sub">' + esc(cu.kind === '매출' ? '고객사' : cu.kind === '매입' ? '공급사' : (cu.kind || '')) + (cu.person ? ' · ' + esc(cu.person) : '') + (cu.tel ? ' · ' + esc(cu.tel) : '') + '</span>' +
      '<div>' + r.lb + ' 출하 ' + sh.length + '건 · ' + cbMoney(s) + '</div>' + (ow.length ? '<div class="sub">진행 중 작업지시 ' + ow.length + '건: ' + esc(ow.slice(0, 6).map(function (x) { return x.no + ' ' + (x.name || ''); }).join(', ')) + '</div>' : '') + cbLink('sales'),
      say: cu.name + ' ' + r.lb + ' 출하는 ' + sh.length + '건, ' + cbMoney(s) + '입니다.' };
  }
  // 설비
  var eq = L('equip').find(function (e) { return e.name && e.name.length >= 2 && q.indexOf(e.name) >= 0; });
  if (eq && /설비|고장|상태|점검|정비/.test(q)) {
    if (!cbCan('equip')) return cbNo('equip');
    var f = L('eqfail').filter(function (x) { return x.eq === eq.id; }).sort(function (a, b) { return a.at < b.at ? 1 : -1; }); CB.last = { r: 'equip' };
    return { h: '<b>' + esc(eq.name) + '</b> <span class="sub">' + esc([eq.maker, eq.model].filter(Boolean).join(' ')) + '</span><div>상태 ' + esc(({ run: '가동', stop: '정지', fix: '수리 중', repair: '수리 중', idle: '대기', off: '사용 안 함', pm: '정비 중' })[eq.status] || eq.status || '가동') + (eq.lastPm ? ' · 마지막 정비 ' + esc(eq.lastPm) : '') + '</div>' +
      (f.length ? '<div class="sub">최근 고장: ' + esc(f[0].at.slice(0, 10) + ' ' + (f[0].symptom || '') + (f[0].status === 'done' ? ' (수리 끝)' : ' (수리 중)')) + ' · 모두 ' + f.length + '건</div>' : '') + cbLink('equip') };
  }
  // 사람 (연차 묻기는 아래 자료 물음에서)
  if (!/연차|휴가/.test(q)) {
    var st = activeStaff().find(function (s) { return s.name && s.name.length >= 2 && q.indexOf(s.name) >= 0; });
    if (st) {
      if (!cbCan('staff')) return cbNo('staff');
      var ad = attOfDay(t).find(function (a) { return a.staff === st.id; }); CB.last = { r: 'staff' };
      var ln = typeof lineName === 'function' ? lineName(st.ln) : (st.ln || '');
      return { h: '<b>' + esc(st.name) + '</b> <span class="sub">' + esc([st.pos, ln].filter(Boolean).join(' · ')) + '</span>' +
        '<div>오늘 ' + (ad ? (ad.leave ? esc(ad.leave) : ad.out ? '퇴근 ' + esc(String(ad.out).slice(-5)) : ad.in ? '출근 ' + esc(String(ad.in).slice(-5)) : '기록 없음') : '출근 기록 없음') + '</div>' +
        (st.foreign && st.stayExp ? '<div class="sub">체류 만료 ' + esc(st.stayExp) + '</div>' : '') + cbLink('staff'), say: st.name + ' ' + (ad && ad.in ? '오늘 출근했습니다.' : '오늘 출근 기록이 없습니다.') };
    }
  }
  return null;
}

// 회사가 가르친 답 (설정에 저장, 관리자·대표만 고침) + 못 답한 질문 기록
function cbTeachOk() { return !!ME && (roleIn('adm ceo', ME) || SOLO); }
function cbCustom(q) {
  var a = (S.cfg.cbFaq || []).filter(function (x) { return (x.k || '').split(/[,，]/).map(function (s) { return s.trim(); }).filter(Boolean).some(function (k) { return q.indexOf(k) >= 0; }); })[0];
  if (!a) return null;
  if (a.r && a.r !== '') CB.last = { r: a.r };
  return { h: '<div>' + esc(a.a).replace(/\n/g, '<br>') + '</div><div class="sub" style="margin-top:4px">회사에서 정한 답</div>' + (a.r && cbCan(a.r) ? cbLink(a.r) : ''), say: a.a };
}
function cbMiss(q) {
  var m = S.cfg.cbMiss || (S.cfg.cbMiss = []);
  if (!m.some(function (x) { return x.q === q; })) { m.push({ q: q.slice(0, 80), at: nowIso().slice(0, 16), by: ME ? ME.id : '' }); if (m.length > 100) m.shift(); save(); }
}
function cbTeach(pre) {
  var f = S.cfg.cbFaq || [], m = (S.cfg.cbMiss || []).slice().reverse();
  var opt = '<option value="">(바로가기 없음)</option>' + NAV.map(function (n) { return '<option value="' + n[0] + '">' + esc(n[1]) + '</option>'; }).join('');
  modal('<h3>젬마봇에 회사 답 가르치기</h3><div class="sub">질문에 아래 낱말이 들어 있으면 이 답을 먼저 보여 줍니다. 인터넷·AI 없이 이 회사 안에만 저장됩니다.</div>' +
    '<div class="card" style="margin-top:8px"><label>낱말 (쉼표로 여러 개)<input id="cbK" value="' + esc(pre || '') + '" placeholder="예) 주차, 주차장"></label>' +
    '<label>답<textarea id="cbA" rows="3" placeholder="예) 직원 주차는 공장 뒤편 2구역입니다. 손님 차는 정문 앞."></textarea></label>' +
    '<label>바로가기 화면<select id="cbR">' + opt + '</select></label><div class="row" style="justify-content:flex-end;margin-top:6px"><button class="btn pri" onclick="cbFaqAdd()">더하기</button></div></div>' +
    '<h4 style="margin:12px 0 4px">가르친 답 ' + f.length + '개</h4>' + (f.length ? '<table class="t"><tbody>' + f.map(function (x, i) { return '<tr><td><b>' + esc(x.k) + '</b><div class="sub">' + esc(x.a) + '</div></td><td style="width:60px"><button class="btn sm" onclick="cbFaqDel(' + i + ')">지우기</button></td></tr>'; }).join('') + '</tbody></table>' : '<div class="sub">아직 없습니다.</div>') +
    '<h4 style="margin:12px 0 4px">젬마봇이 못 답한 질문 ' + m.length + '개' + (m.length ? ' <button class="btn sm" onclick="cbMissCopy()">고칠 사람에게 보낼 글 복사 (이름·번호 가림)</button>' : '') + '</h4>' + (m.length ? '<table class="t"><tbody>' + m.slice(0, 30).map(function (x) { return '<tr><td>' + esc(x.q) + '<div class="sub">' + esc(x.at.replace('T', ' ')) + '</div></td><td style="width:80px"><button class="btn sm" onclick="cbTeach(' + esc(JSON.stringify(x.q.slice(0, 12))).replace(/'/g, '&#39;') + ')">답 달기</button></td></tr>'; }).join('') + '</tbody></table><div class="row" style="justify-content:flex-end;margin-top:6px"><button class="btn sm" onclick="cbMissClear()">목록 비우기</button></div>' : '<div class="sub">없습니다.</div>') +
    '<div class="row" style="justify-content:flex-end;margin-top:10px"><button class="btn" onclick="closeModal()">닫기</button></div>');
}
function cbFaqAdd() {
  var k = val('cbK').trim(), a = val('cbA').trim(); if (!k || !a) { toast('낱말과 답을 넣어 주세요'); return; }
  if (/\d{6}\s*-\s*[1-4]\d{6}/.test(a)) { toast('주민번호 모양은 넣을 수 없습니다'); return; }
  (S.cfg.cbFaq = S.cfg.cbFaq || []).push({ k: k, a: a.slice(0, 500), r: val('cbR'), at: nowIso(), by: ME ? ME.id : '' });
  S.cfg.cbMiss = (S.cfg.cbMiss || []).filter(function (x) { return !k.split(/[,，]/).some(function (w) { w = w.trim(); return w && x.q.indexOf(w) >= 0; }); });
  chg('cfg', 'cbFaq', '젬마봇 답 더함', k); save(); toast('가르쳤습니다'); cbTeach();
}
function cbFaqDel(i) { var f = S.cfg.cbFaq || []; var x = f.splice(i, 1)[0]; if (x) chg('cfg', 'cbFaq', '젬마봇 답 지움', x.k); save(); cbTeach(); }
function cbMissClear() { S.cfg.cbMiss = []; save(); cbTeach(); }
